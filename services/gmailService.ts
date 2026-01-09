
import { EmailData } from "../types";

/**
 * PRODUCTION GMAIL CONFIGURATION
 * Integrated from provided Google Cloud credentials.
 */
const CLIENT_ID: string = '939679231663-ak1hhsmvg6ittu474fae3m45jv65kglg.apps.googleusercontent.com'; 
const SCOPES = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send';

let tokenClient: any;
let gapiInited = false;
let gisInited = false;

export const isConfigured = () => 
  CLIENT_ID !== 'YOUR_GMAIL_CLIENT_ID' && 
  CLIENT_ID.trim() !== '' && 
  !CLIENT_ID.includes('YOUR_');

export const initGmailAuth = (): Promise<void> => {
  return new Promise<void>((resolve, reject) => {
    if (!isConfigured()) {
      console.warn("Gmail Client ID is not configured.");
      resolve();
      return;
    }

    const maybeResolve = () => {
      if (gapiInited && gisInited) resolve();
    };

    const loadGapi = () => {
      // @ts-ignore
      if (typeof gapi === 'undefined') return;
      // @ts-ignore
      gapi.load('client', async () => {
        try {
          // @ts-ignore
          await gapi.client.init({
            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/gmail/v1/rest'],
          });
          gapiInited = true;
          maybeResolve();
        } catch (e) {
          console.error("GAPI init error", e);
          reject(new Error("GAPI Protocol Error: Failed to initialize Gmail discovery service."));
        }
      });
    };

    const loadGis = () => {
      // @ts-ignore
      if (typeof google === 'undefined' || !google.accounts) return;
      try {
        // @ts-ignore
        tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: SCOPES,
          callback: '', 
        });
        gisInited = true;
        maybeResolve();
      } catch (e) {
        console.error("GIS init error", e);
        reject(new Error("Identity Service Error: Failed to initialize Google OAuth client."));
      }
    };

    const checkInterval = setInterval(() => {
      // @ts-ignore
      if (typeof gapi !== 'undefined' && typeof google !== 'undefined' && google.accounts) {
        clearInterval(checkInterval);
        loadGapi();
        loadGis();
      }
    }, 100);

    setTimeout(() => {
      clearInterval(checkInterval);
      if (!gapiInited || !gisInited) {
        reject(new Error("Security Library Fault: Google authentication libraries failed to load. Please check your internet connection or disable ad-blockers for this domain."));
      }
    }, 5000);
  });
};

export const handleAuthClick = (): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    if (!tokenClient) {
      reject(new Error("System Error: Authentication client not initialized."));
      return;
    }

    tokenClient.callback = async (resp: any) => {
      if (resp.error !== undefined) {
        console.error("Auth error", resp.error);
        if (resp.error === 'access_denied') {
          reject(new Error("Authentication Denied: Access was refused. PhishGuard requires read permissions to scan for threats."));
        } else if (resp.error === 'popup_closed_by_user') {
          reject(new Error("Uplink Cancelled: The authentication window was closed before completion."));
        } else {
          reject(new Error(`Auth Failed: ${resp.error_description || resp.error}`));
        }
        return;
      }
      resolve(true);
    };

    try {
      // @ts-ignore
      if (gapi.client.getToken() === null) {
        tokenClient.requestAccessToken({ prompt: 'consent' });
      } else {
        tokenClient.requestAccessToken({ prompt: '' });
      }
    } catch (e) {
      reject(new Error("Browser Fault: Unable to trigger authentication popup."));
    }
  });
};

const decodeGmailBody = (data: string): string => {
  try {
    const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
    return decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
  } catch (e) {
    try {
      return atob(data.replace(/-/g, '+').replace(/_/g, '/'));
    } catch (err) {
      return "[Decoding Error]";
    }
  }
};

/**
 * Fetches recent emails from ALL categories.
 * Default results increased to 25 as requested.
 * includeSpamTrash: true ensures we capture threats in Spam/Trash folders.
 */
export const fetchRecentEmails = async (maxResults = 25): Promise<EmailData[]> => {
  // @ts-ignore
  const listResponse = await gapi.client.gmail.users.messages.list({
    'userId': 'me',
    'maxResults': maxResults,
    'includeSpamTrash': true,
    'q': '' // Empty query fetches across all categories and labels
  });

  const messages = listResponse.result.messages || [];
  const emails: EmailData[] = [];

  for (const msg of messages) {
    try {
      // @ts-ignore
      const detail = await gapi.client.gmail.users.messages.get({
        'userId': 'me',
        'id': msg.id,
        'format': 'full'
      });

      const headers = detail.result.payload.headers;
      const subject = headers.find((h: any) => h.name.toLowerCase() === 'subject')?.value || '(No Subject)';
      const from = headers.find((h: any) => h.name.toLowerCase() === 'from')?.value || 'Unknown Sender';
      
      const findBody = (payload: any): string => {
        if (payload.body && payload.body.data) {
          return decodeGmailBody(payload.body.data);
        }
        if (payload.parts) {
          const plainPart = payload.parts.find((p: any) => p.mimeType === 'text/plain');
          if (plainPart && plainPart.body && plainPart.body.data) {
            return decodeGmailBody(plainPart.body.data);
          }
          const htmlPart = payload.parts.find((p: any) => p.mimeType === 'text/html');
          if (htmlPart && htmlPart.body && htmlPart.body.data) {
            return decodeGmailBody(htmlPart.body.data);
          }
          for (const part of payload.parts) {
            const b = findBody(part);
            if (b) return b;
          }
        }
        return "";
      };

      const body = findBody(detail.result.payload);
      const headerStr = headers.map((h: any) => `${h.name}: ${h.value}`).join('\n');
      const rawContent = `${headerStr}\n\n${body}`;

      emails.push({
        id: detail.result.id,
        threadId: detail.result.threadId,
        timestamp: parseInt(detail.result.internalDate),
        subject,
        sender: from,
        snippet: detail.result.snippet,
        rawContent: rawContent,
        isRead: detail.result.labelIds ? !detail.result.labelIds.includes('UNREAD') : true
      });
    } catch (e) {
      console.error(`Failed to fetch message ${msg.id}`, e);
    }
  }

  return emails;
};
