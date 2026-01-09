
import React from 'react';
import { AppPage } from '../types';
import { User } from '../services/authService';

interface LayoutProps {
  children: React.ReactNode;
  activePage: AppPage;
  onPageChange: (page: AppPage) => void;
  isConnected: boolean;
  syncFrequency?: string;
  onOpenSettings?: () => void;
  currentUser: User | null;
  onLogout: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  activePage, 
  onPageChange, 
  isConnected, 
  syncFrequency,
  onOpenSettings,
  currentUser,
  onLogout
}) => {
  const navItems = [
    { id: AppPage.DASHBOARD, label: 'Control Center', icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
    )},
    { id: AppPage.HISTORY, label: 'Incident Logs', icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
    )},
  ];

  const isRealtime = isConnected && syncFrequency === 'realtime';

  return (
    <div className="flex h-screen bg-[#050505] text-slate-300 font-inter overflow-hidden">
      {/* Side Navigation Bar */}
      <aside className="w-64 bg-[#0a0a0a] border-r border-white/5 flex flex-col z-50">
        <div className="p-6 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/10">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-black tracking-widest text-white uppercase">PhishGuard</h1>
              <p className="text-[9px] text-slate-600 font-bold uppercase tracking-[0.2em]">SOC Terminal v3.2</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onPageChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all group ${
                activePage === item.id 
                ? 'bg-indigo-600/10 text-white border border-indigo-500/20' 
                : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'
              }`}
            >
              <span className={activePage === item.id ? 'text-indigo-400' : 'text-slate-600 group-hover:text-slate-400'}>
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5 space-y-4">
          <div className={`px-4 py-3 rounded-2xl border transition-all duration-500 ${isRealtime ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-[#111] border-white/5'}`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-[10px] font-bold uppercase transition-colors ${isRealtime ? 'text-emerald-500' : 'text-slate-500'}`}>System Status</span>
              <div className={`w-1.5 h-1.5 rounded-full transition-all duration-500 ${
                !isConnected ? 'bg-red-500' : 
                isRealtime ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse' : 
                'bg-emerald-500'
              }`} />
            </div>
            <p className={`text-[11px] font-bold uppercase tracking-tighter transition-colors ${
              !isConnected ? 'text-slate-400' : 
              isRealtime ? 'text-emerald-400' : 
              'text-slate-300'
            }`}>
              {!isConnected ? 'Offline' : isRealtime ? 'LIVE SYNC ACTIVE' : 'Uplink Established'}
            </p>
          </div>
          <button 
            onClick={onOpenSettings}
            className="w-full py-2.5 px-4 text-xs font-bold text-slate-500 hover:text-white transition-colors text-left flex items-center gap-2 group"
          >
            <svg className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            Preferences
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Global Toolbar */}
        <header className="h-16 border-b border-white/5 bg-[#0a0a0a] flex items-center justify-between px-8 z-40">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
             <div className="relative w-full">
               <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
               <input 
                 type="text" 
                 placeholder="Filter entities, IDs, or timestamps..." 
                 className="w-full bg-[#111] border border-white/5 rounded-lg py-1.5 pl-10 pr-4 text-sm focus:border-indigo-500/50 outline-none transition-all"
               />
             </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full transition-colors ${isConnected ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]' : 'bg-slate-700'}`} />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Scan Nodes: {isConnected ? '12' : '0'}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs font-bold text-white">{currentUser?.name || 'User'}</p>
                <p className="text-[10px] text-slate-500 font-mono">{currentUser?.email || ''}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 text-xs font-bold">
                {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <button
                onClick={onLogout}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-red-400 transition-colors uppercase tracking-widest"
                title="Logout"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-[#050505] p-8">
          {children}
        </div>
      </main>
    </div>
  );
};
