
import { EmailData, ConnectionMode } from "../types";
import { fetchRecentEmails as fetchGmail } from "./gmailService";

/**
 * PRODUCTION GMAIL SERVICE
 * Only handles authenticated Gmail API requests.
 */
export const syncInbox = async (
  mode: ConnectionMode
): Promise<EmailData[]> => {
  if (mode === ConnectionMode.GMAIL_OAUTH) {
    return await fetchGmail(25);
  }
  return [];
};
