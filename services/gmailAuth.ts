import { EmailData } from "../types";

/**
 * PRODUCTION GMAIL CONFIGURATION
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
      if (gapiInited && gisInited) {
        console.log("✅ Gmail Auth initialized successfully");
        resolve();
      }
    };

    const loadGapi = () => {
      // @ts-ignore
      if (typeof gapi === 'undefined') {
        console.error("GAPI not loaded");
        return;
      }
      
      console.log("Loading GAPI client...");
      // @ts-ignore
      gapi.load('client', async () => {
        try {
          console.log("Initializing GAPI client...");
          // @ts-ignore
          await gapi.client.init({
            apiKey: '', // No API key needed for OAuth
            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/gmail/v1/rest'],
          });
          
          console.log("✅ GAPI client initialized");
          gapiInited = true;
          maybeResolve();
        } catch (e: any) {
          console.error("❌ GAPI init error:", e);
          console.error("Error details:", e.details || e.result || e);
          reject(new Error("Failed to initialize Gmail API client. Check console for details."));
        }
      });
    };

    const loadGis = () => {
      // @ts-ignore
      if (typeof google === 'undefined' || !google.accounts) {
        console.error("Google Identity Services not loaded");
        return;
      }
      
      try {
        console.log("Initializing Google Identity Services...");
        // @ts-ignore
        tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: SCOPES,
          callback: '', 
        });
        
        console.log("✅ GIS initialized");
        gisInited = true;
        maybeResolve();
      } catch (e: any) {
        console.error("❌ GIS init error:", e);
        reject(new Error("Failed to initialize Google OAuth client."));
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
        reject(new Error("Google authentication libraries failed to load. Check your internet connection."));
      }
    }, 10000);
  });
};

export const handleAuthClick = (): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    if (!tokenClient) {
      reject(new Error("Authentication client not initialized."));
      return;
    }

    tokenClient.callback = async (resp: any) => {
      console.log("Auth callback received:", resp);
      
      if (resp.error !== undefined) {
        console.error("❌ Auth error:", resp);
        if (resp.error === 'access_denied') {
          reject(new Error("Access denied. PhishGuard requires Gmail permissions to scan for threats."));
        } else if (resp.error === 'popup_closed_by_user') {
          reject(new Error("Authentication cancelled."));
        } else {
          reject(new Error(`Authentication failed: ${resp.error_description || resp.error}`));
        }
        return;
      }
      
      console.log("✅ Authentication successful");
      resolve(true);
    };

    try {
      // @ts-ignore
      const token = gapi.client.getToken();
      console.log("Current token:", token);
      
      if (token === null) {
        console.log("Requesting new access token...");
        tokenClient.requestAccessToken({ prompt: 'consent' });
      } else {
        console.log("Refreshing access token...");
        tokenClient.requestAccessToken({ prompt: '' });
      }
    } catch (e: any) {
      console.error("❌ Error triggering auth:", e);
      reject(new Error("Unable to trigger authentication popup."));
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

export const fetchRecentEmails = async (maxResults = 25): Promise<EmailData[]> => {
  try {
    console.log(`Fetching ${maxResults} recent emails...`);
    
    // @ts-ignore
    if (!gapi.client.gmail) {
      throw new Error("Gmail API client not initialized");
    }
    
    // @ts-ignore
    const listResponse = await gapi.client.gmail.users.messages.list({
      'userId': 'me',
      'maxResults': maxResults,
      'includeSpamTrash': true,
      'q': ''
    });

    console.log("List response:", listResponse);
    const messages = listResponse.result.messages || [];
    console.log(`Found ${messages.length} messages`);
    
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
        console.error(`Failed to fetch message ${msg.id}:`, e);
      }
    }

    console.log(`✅ Successfully fetched ${emails.length} emails`);
    return emails;
  } catch (error: any) {
    console.error("❌ Error fetching emails:", error);
    if (error.result) {
      console.error("Error details:", error.result);
    }
    throw new Error(`Failed to fetch emails: ${error.message || 'Unknown error'}`);
  }
};