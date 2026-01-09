
import React from 'react';
import { EmailData } from '../types';

interface EmailListProps {
  emails: EmailData[];
  onSelect: (email: EmailData) => void;
  isLoading: boolean;
  onRefresh: () => void;
}

export const EmailList: React.FC<EmailListProps> = ({ emails, onSelect, isLoading, onRefresh }) => {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="w-8 h-8 border-2 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Hydrating Security Grid...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Email Intercept Grid</h2>
          <p className="text-xs text-slate-500">Live feed of incoming packets awaiting forensic inspection.</p>
        </div>
        <button 
          onClick={onRefresh}
          className="px-4 py-2 bg-[#111] border border-white/10 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-all flex items-center gap-2"
        >
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          Re-Sync Feed
        </button>
      </div>

      <div className="bg-[#0a0a0a] border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-[#111] border-b border-white/5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          <div className="col-span-1">Status</div>
          <div className="col-span-3">Entity Sender</div>
          <div className="col-span-5">Subject Header</div>
          <div className="col-span-2">Logged At</div>
          <div className="col-span-1 text-right">Action</div>
        </div>
        
        <div className="divide-y divide-white/5">
          {emails.length === 0 ? (
            <div className="p-20 text-center">
              <p className="text-slate-600 font-bold text-xs uppercase tracking-widest">No Active Packets in Queue</p>
            </div>
          ) : (
            emails.map((email) => (
              <div
                key={email.id}
                className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-white/[0.02] transition-colors group"
              >
                <div className="col-span-1 flex items-center">
                   <div className={`w-2 h-2 rounded-full ${email.isRead ? 'bg-slate-800' : 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]'}`} />
                </div>
                <div className="col-span-3 truncate text-sm font-bold text-slate-300">
                  {email.sender.split('<')[0] || email.sender}
                </div>
                <div className="col-span-5 truncate text-sm text-slate-400 font-medium group-hover:text-white transition-colors">
                  {email.subject}
                </div>
                <div className="col-span-2 text-[11px] font-mono text-slate-600">
                  {new Date(email.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="col-span-1 text-right">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(email);
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-[10px] font-black uppercase text-white rounded-lg transition-all active:scale-95"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
