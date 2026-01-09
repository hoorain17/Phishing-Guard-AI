
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { AnalysisView } from './components/AnalysisView';
import { EmailList } from './components/EmailList';
import { SettingsModal } from './components/SettingsModal';
import { Login } from './components/Login';
import { Signup } from './components/Signup';
import { analyzeEmail } from './services/geminiService';
import { initGmailAuth, handleAuthClick, isConfigured } from './services/gmailService';
import { syncInbox } from './services/mailService';
import { authService, User } from './services/authService';
import { AnalysisResult, EmailData, ConnectionMode, AppPage, RiskLevel, MailConfig } from './types';

const DEFAULT_CONFIG: MailConfig = {
  imapHost: 'imap.gmail.com',
  imapPort: 993,
  smtpHost: 'smtp.gmail.com',
  smtpPort: 465,
  username: '',
  password: '',
  useSsl: true,
  syncFrequency: '5m', // Default to 5 minutes
  autoAnalyze: true // Enable auto-analysis by default
};

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => authService.isAuthenticated());
  const [currentUser, setCurrentUser] = useState<User | null>(() => authService.getCurrentUser());
  const [showSignup, setShowSignup] = useState(false);
  const [activePage, setActivePage] = useState<AppPage>(AppPage.DASHBOARD);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>(ConnectionMode.NONE);
  const [emails, setEmails] = useState<EmailData[]>([]);
  const [isFetchingEmails, setIsFetchingEmails] = useState(false);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [mailConfig, setMailConfig] = useState<MailConfig>(() => {
    const saved = localStorage.getItem('phishguard_mail_config');
    return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG;
  });
  const [threatNotification, setThreatNotification] = useState<AnalysisResult | null>(null);
  const [analyzedEmailIds, setAnalyzedEmailIds] = useState<Set<string>>(() => {
    // Load previously analyzed email IDs from localStorage
    const saved = localStorage.getItem('phishguard_analyzed_emails');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });
  const [emailRiskLevels, setEmailRiskLevels] = useState<Map<string, RiskLevel>>(() => {
    // Load email risk levels from history
    const saved = localStorage.getItem('phishguard_history');
    if (!saved) return new Map();
    try {
      const history: AnalysisResult[] = JSON.parse(saved);
      const riskMap = new Map<string, RiskLevel>();
      // Map emails by subject+sender to risk level (since we don't store email ID in history)
      history.forEach(item => {
        const key = `${item.subject}|${item.sender}`;
        riskMap.set(key, item.riskLevel);
      });
      return riskMap;
    } catch {
      return new Map();
    }
  });

  // Telemetry Stats
  const stats = {
    scanned: history.length,
    threats: history.filter(h => h.riskLevel === RiskLevel.HIGH || h.riskLevel === RiskLevel.CRITICAL).length,
    safe: history.filter(h => h.riskLevel === RiskLevel.LOW).length,
    avgRisk: history.length ? Math.round(history.reduce((a, b) => a + b.riskScore, 0) / history.length) : 0
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    
    const saved = localStorage.getItem('phishguard_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
    initGmailAuth().catch((err: any) => {
      // Background initialization errors don't block the UI unless interaction happens,
      // but we log them for debugging.
      console.warn("Auth initialization delayed:", err.message);
    });
  }, [isAuthenticated]);

  /**
   * Set up automatic email polling based on syncFrequency
   */
  useEffect(() => {
    if (connectionMode === ConnectionMode.NONE || !mailConfig.autoAnalyze) {
      return;
    }

    // Calculate polling interval based on syncFrequency
    const getPollingInterval = () => {
      switch (mailConfig.syncFrequency) {
        case 'realtime':
          return 30000; // 30 seconds for "realtime"
        case '5m':
          return 5 * 60 * 1000; // 5 minutes
        case '15m':
          return 15 * 60 * 1000; // 15 minutes
        case 'manual':
        default:
          return null; // No polling for manual
      }
    };

    const interval = getPollingInterval();
    if (!interval) return;

    // Initial scan after a short delay to ensure connection is established
    const initialTimer = setTimeout(() => {
      autoScanNewEmails();
    }, 1000);

    // Set up polling interval
    const pollingTimer = setInterval(() => {
      autoScanNewEmails();
    }, interval);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(pollingTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectionMode, mailConfig.syncFrequency, mailConfig.autoAnalyze]);

  /**
   * Persists forensic results to local storage.
   * Includes sender and subject metadata as requested.
   */
  const saveToHistory = (result: AnalysisResult) => {
    // Result object already contains sender and subject via handleAnalysis bundling
    const updated = [result, ...history].slice(0, 50);
    setHistory(updated);
    localStorage.setItem('phishguard_history', JSON.stringify(updated));
  };

  /**
   * Track analyzed email IDs to avoid duplicate scans
   */
  const markEmailAsAnalyzed = (emailId: string) => {
    const updated = new Set(analyzedEmailIds);
    updated.add(emailId);
    setAnalyzedEmailIds(updated);
    localStorage.setItem('phishguard_analyzed_emails', JSON.stringify(Array.from(updated)));
  };

  /**
   * Automatically scan new emails that haven't been analyzed yet
   */
  const autoScanNewEmails = async () => {
    if (connectionMode === ConnectionMode.NONE || !mailConfig.autoAnalyze) {
      return;
    }

    try {
      const currentEmails = await syncInbox(connectionMode);
      
      // Update email list immediately so inbox is visible
      setEmails(currentEmails);
      
      // Then analyze new emails in the background
      const newEmails = currentEmails.filter(email => !analyzedEmailIds.has(email.id));
      
      if (newEmails.length > 0) {
        console.log(`Auto-scanning ${newEmails.length} new email(s)...`);
        
        // Analyze each new email in parallel (non-blocking)
        Promise.all(
          newEmails.map(email => 
            handleAnalysis(
              email.rawContent,
              email.subject,
              email.sender,
              email.id,
              true // autoScan flag
            )
          )
        ).catch(err => {
          console.error("Error during parallel auto-scan:", err);
        });
      }
    } catch (err: any) {
      console.error("Auto-scan error:", err);
    }
  };

  const handleConnectGmail = async () => {
    if (!isConfigured()) {
      setError("Configuration Fault: GMail API Client ID missing.");
      return;
    }
    setError(null);
    try {
      const success = await handleAuthClick();
      if (success) {
        setConnectionMode(ConnectionMode.GMAIL_OAUTH);
        // Fetch and display emails immediately
        await fetchInbox(ConnectionMode.GMAIL_OAUTH);
        // Auto-scan new emails in background if enabled
        if (mailConfig.autoAnalyze) {
          setTimeout(() => autoScanNewEmails(), 500);
        }
      }
    } catch (err: any) {
      setError(err.message || "Failed to establish secure connection.");
    }
  };

  const fetchInbox = async (mode: ConnectionMode = connectionMode) => {
    if (mode === ConnectionMode.NONE) return;
    setIsFetchingEmails(true);
    setError(null);
    try {
      // syncInbox internally calls fetchRecentEmails which now defaults to 25
      const data = await syncInbox(mode);
      setEmails(data);
      return data;
    } catch (err: any) {
      setError(`Telemetry Error: ${err.message}`);
      return [];
    } finally {
      setIsFetchingEmails(false);
    }
  };

  const handleAnalysis = async (content: string, subject: string, sender: string, emailId?: string, autoScan: boolean = false) => {
    // Skip if already analyzed (for auto-scan)
    if (emailId && analyzedEmailIds.has(emailId)) {
      return;
    }

    // Only show loading overlay for manual scans, not auto-scans
    if (!autoScan) {
      setIsAnalyzing(true);
    }
    
    setError(null);
    
    // Don't clear existing notification during auto-scan to avoid interrupting user
    if (!autoScan) {
      setThreatNotification(null);
    }

    try {
      const result = await analyzeEmail(content);
      // Bundle subject and sender directly into the forensic record
      const fullResult: AnalysisResult = {
        ...result,
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        subject,
        sender
      };
      
      // Mark email as analyzed
      if (emailId) {
        markEmailAsAnalyzed(emailId);
        // Store risk level for this email
        setEmailRiskLevels(prev => {
          const updated = new Map(prev);
          updated.set(emailId, fullResult.riskLevel);
          return updated;
        });
      }

      // Only set as active result if manually triggered (not auto-scan)
      if (!autoScan) {
        setAnalysisResult(fullResult);
      }
      
      saveToHistory(fullResult);

      // Show threat notification ONLY for HIGH and CRITICAL threats
      if (fullResult.riskLevel === RiskLevel.HIGH || fullResult.riskLevel === RiskLevel.CRITICAL) {
        setThreatNotification(fullResult);
        // Auto-dismiss after 10 seconds for auto-scans, 8 seconds for manual
        setTimeout(() => setThreatNotification(null), autoScan ? 10000 : 8000);
      }
    } catch (err: any) {
      // Only show errors for manual scans, not auto-scans
      if (!autoScan) {
        setError(`Forensic Error: ${err.message}`);
      } else {
        console.error(`Auto-scan failed for email ${emailId}:`, err);
      }
    } finally {
      // Only clear loading state for manual scans
      if (!autoScan) {
        setIsAnalyzing(false);
      }
    }
  };

  const getRiskColor = (level: RiskLevel) => {
    switch(level) {
      case RiskLevel.CRITICAL: return 'text-red-500';
      case RiskLevel.HIGH: return 'text-red-400';
      case RiskLevel.MEDIUM: return 'text-amber-400';
      default: return 'text-emerald-400';
    }
  };

  const handleSaveSettings = (newConfig: MailConfig) => {
    setMailConfig(newConfig);
    localStorage.setItem('phishguard_mail_config', JSON.stringify(newConfig));
  };

  const renderDashboard = () => (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Analytic Cycles', val: stats.scanned, color: 'text-indigo-400' },
          { label: 'Threats Neutralized', val: stats.threats, color: 'text-red-400' },
          { label: 'Entities Verified', val: stats.safe, color: 'text-emerald-400' },
          { label: 'Avg Risk Index', val: `${stats.avgRisk}%`, color: 'text-white' },
        ].map((stat, i) => (
          <div key={i} className="bg-[#0a0a0a] border border-white/5 rounded-2xl p-6 shadow-sm">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</span>
            <div className={`text-2xl font-black mt-1 ${stat.color}`}>{stat.val}</div>
          </div>
        ))}
      </div>

      {connectionMode === ConnectionMode.NONE ? (
        <div className="bg-[#0a0a0a] border border-white/5 rounded-[2.5rem] p-16 text-center space-y-8 shadow-2xl relative overflow-hidden group">
          <div className="relative space-y-6 z-10">
            <div className="w-20 h-20 bg-indigo-600/10 rounded-[2rem] flex items-center justify-center mx-auto border border-indigo-500/20 shadow-inner">
              <svg className="w-10 h-10 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            </div>
            <h3 className="text-4xl font-black text-white tracking-tight">Establish Uplink</h3>
            <p className="text-slate-500 text-sm max-w-sm mx-auto font-medium">Connect official security nodes to begin real-time packet inspection and threat neutralizing.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={handleConnectGmail} 
                className="px-12 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 active:scale-95"
              >
                Connect Production GMail API
              </button>
              <button 
                onClick={() => setShowSettings(true)} 
                className="px-12 py-4 bg-[#111] border border-white/5 hover:bg-white/5 text-slate-400 hover:text-white rounded-2xl font-black uppercase tracking-widest transition-all active:scale-95"
              >
                Configure Manual Bridge
              </button>
            </div>
          </div>
          <div className="absolute top-0 right-0 p-20 opacity-[0.02] pointer-events-none group-hover:opacity-[0.05] transition-opacity">
            <svg className="w-80 h-80 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
          </div>
        </div>
      ) : (
        <EmailList 
          emails={emails} 
          onSelect={(e) => handleAnalysis(e.rawContent, e.subject, e.sender, e.id, false)} 
          isLoading={isFetchingEmails} 
          onRefresh={() => fetchInbox()}
          analyzedEmails={analyzedEmailIds}
          emailRiskLevels={emailRiskLevels}
        />
      )}
    </div>
  );

  const renderHistory = () => (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Incident Logs</h2>
          <p className="text-xs text-slate-500">Comprehensive database of all processed forensic investigations.</p>
        </div>
        <button 
          onClick={() => { setHistory([]); localStorage.removeItem('phishguard_history'); }}
          className="text-[10px] font-black uppercase text-slate-600 hover:text-red-400 transition-colors"
        >
          Purge Logs
        </button>
      </div>

      <div className="bg-[#0a0a0a] border border-white/5 rounded-2xl overflow-hidden divide-y divide-white/5">
        {history.length === 0 ? (
          <div className="p-20 text-center text-xs font-bold text-slate-700 uppercase tracking-widest">Archive Empty</div>
        ) : (
          history.map((item) => (
            <div key={item.id} className="p-6 flex items-center justify-between hover:bg-white/[0.02] transition-all group">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-black uppercase tracking-tighter px-2 py-0.5 rounded bg-black border border-white/5 ${getRiskColor(item.riskLevel)}`}>
                    {item.riskLevel} Risk
                  </span>
                  <span className="text-[10px] text-slate-600 font-mono">{new Date(item.timestamp).toLocaleString()}</span>
                </div>
                {/* Subject and Sender are retrieved from stored AnalysisResult */}
                <h4 className="text-sm font-bold text-slate-200">{item.subject}</h4>
                <p className="text-[11px] text-slate-600 font-mono truncate max-w-sm">{item.sender}</p>
              </div>
              <button 
                onClick={() => setAnalysisResult(item)}
                className="px-6 py-2 bg-[#111] hover:bg-white/5 text-[10px] font-black uppercase text-white rounded-xl transition-all border border-white/5"
              >
                Inspect Report
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  // Show authentication pages if not logged in
  if (!isAuthenticated) {
    return showSignup ? (
      <Signup 
        onSignup={() => {
          setIsAuthenticated(true);
          setCurrentUser(authService.getCurrentUser());
          setShowSignup(false);
        }}
        onSwitchToLogin={() => setShowSignup(false)}
      />
    ) : (
      <Login 
        onLogin={() => {
          setIsAuthenticated(true);
          setCurrentUser(authService.getCurrentUser());
        }}
        onSwitchToSignup={() => setShowSignup(true)}
      />
    );
  }

  return (
    <Layout 
      activePage={activePage} 
      onPageChange={(p) => { setActivePage(p); setAnalysisResult(null); }} 
      isConnected={connectionMode === ConnectionMode.GMAIL_OAUTH}
      syncFrequency={mailConfig.syncFrequency}
      onOpenSettings={() => setShowSettings(true)}
      currentUser={currentUser}
      onLogout={() => {
        authService.logout();
        setIsAuthenticated(false);
        setCurrentUser(null);
        setConnectionMode(ConnectionMode.NONE);
        setEmails([]);
        setAnalysisResult(null);
        setHistory([]);
      }}
    >
      {analysisResult ? (
        <AnalysisView result={analysisResult} onReset={() => setAnalysisResult(null)} />
      ) : activePage === AppPage.DASHBOARD ? (
        renderDashboard()
      ) : activePage === AppPage.HISTORY ? (
        renderHistory()
      ) : null}

      {showSettings && (
        <SettingsModal 
          config={mailConfig} 
          onSave={handleSaveSettings} 
          onClose={() => setShowSettings(false)} 
        />
      )}

      {isAnalyzing && (
        <div className="fixed inset-0 bg-[#050505]/95 backdrop-blur-3xl z-[100] flex items-center justify-center animate-in fade-in duration-500">
          <div className="text-center space-y-8">
            <div className="relative">
              <div className="w-20 h-20 border-2 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin mx-auto" />
              <div className="absolute inset-0 flex items-center justify-center">
                <svg className="w-8 h-8 text-indigo-400 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-black text-white uppercase tracking-[0.2em]">Analyzing Entropy</h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.3em]">Processing Behavioral Heuristics...</p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="fixed bottom-10 right-10 w-full max-w-sm p-6 bg-red-900/90 backdrop-blur-xl border border-red-500/30 rounded-2xl flex items-start gap-4 text-red-200 text-sm animate-in slide-in-from-right-10 shadow-2xl z-[110]">
          <div className="space-y-1">
            <h4 className="font-black uppercase tracking-widest text-[10px] text-red-400">Security Fault</h4>
            <p className="font-medium text-xs">{error}</p>
            <button onClick={() => setError(null)} className="text-[10px] font-black uppercase text-white mt-2 hover:underline">Acknowledge</button>
          </div>
        </div>
      )}

      {threatNotification && (
        <div className="fixed top-10 right-10 w-full max-w-md p-6 bg-red-950/95 backdrop-blur-xl border-2 border-red-500 rounded-2xl shadow-2xl z-[110] animate-in slide-in-from-top-10">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center border border-red-500/50">
                <svg className="w-6 h-6 text-red-400 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-black uppercase tracking-widest text-[10px] text-red-400">THREAT DETECTED</h4>
                <button
                  onClick={() => setThreatNotification(null)}
                  className="text-red-400 hover:text-red-300 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                    threatNotification.riskLevel === RiskLevel.CRITICAL
                      ? 'bg-red-600 text-white'
                      : 'bg-red-500/30 text-red-300 border border-red-500/50'
                  }`}>
                    {threatNotification.riskLevel} RISK
                  </span>
                  <span className="text-xl font-black text-red-400">{threatNotification.riskScore}% Risk Score</span>
                </div>
                <p className="text-sm font-bold text-white">{threatNotification.subject}</p>
                <p className="text-xs text-red-300 font-mono truncate">{threatNotification.sender}</p>
                <p className="text-xs text-red-200/80 mt-2 leading-relaxed">{threatNotification.verdict}</p>
              </div>
              <div className="pt-2 border-t border-red-500/30">
                <p className="text-[10px] font-bold text-red-300 uppercase tracking-widest">
                  ⚠ {threatNotification.flags.length} Security Anomalies Detected
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default App;
