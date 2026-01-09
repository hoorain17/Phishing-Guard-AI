
export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum ConnectionMode {
  NONE = 'NONE',
  GMAIL_OAUTH = 'GMAIL_OAUTH',
  CUSTOM_PROTOCOL = 'CUSTOM_PROTOCOL'
}

export enum AppPage {
  DASHBOARD = 'DASHBOARD',
  FORENSICS = 'FORENSICS',
  HISTORY = 'HISTORY'
}

export interface PhishingFlag {
  category: string;
  severity: RiskLevel;
  description: string;
  evidence: string;
}

export interface AnalysisResult {
  id?: string;
  timestamp: number;
  subject: string;
  sender: string;
  riskScore: number;
  riskLevel: RiskLevel;
  summary: string;
  senderAnalysis: {
    isSpoofed: boolean;
    authenticityScore: number;
    details: string;
  };
  contentAnalysis: {
    urgencyLevel: string;
    psychologicalTriggers: string[];
    grammaticalIssues: boolean;
  };
  urlAnalysis: {
    suspiciousLinks: string[];
    isMisleading: boolean;
  };
  flags: PhishingFlag[];
  verdict: string;
  recommendations: string[];
}

export interface EmailData {
  id: string;
  threadId?: string;
  timestamp: number;
  subject: string;
  sender: string;
  snippet?: string;
  rawContent: string;
  isRead?: boolean;
}

export interface MailConfig {
  imapHost: string;
  imapPort: number;
  smtpHost: string;
  smtpPort: number;
  username: string;
  password?: string;
  useSsl: boolean;
  syncFrequency: 'realtime' | '5m' | '15m' | 'manual';
  autoAnalyze: boolean;
}
