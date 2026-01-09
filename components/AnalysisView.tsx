
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { AnalysisResult, RiskLevel } from '../types';

interface AnalysisViewProps {
  result: AnalysisResult;
  onReset: () => void;
}

const COLORS = {
  [RiskLevel.LOW]: '#10b981',      // Emerald 500
  [RiskLevel.MEDIUM]: '#f59e0b',   // Amber 500
  [RiskLevel.HIGH]: '#ef4444',     // Red 500
  [RiskLevel.CRITICAL]: '#991b1b', // Red 800
};

const BG_COLORS = {
  [RiskLevel.LOW]: 'rgba(16, 185, 129, 0.1)',
  [RiskLevel.MEDIUM]: 'rgba(245, 158, 11, 0.1)',
  [RiskLevel.HIGH]: 'rgba(239, 68, 68, 0.1)',
  [RiskLevel.CRITICAL]: 'rgba(153, 27, 27, 0.1)',
};

export const AnalysisView: React.FC<AnalysisViewProps> = ({ result, onReset }) => {
  const chartData = [
    { name: 'Risk Score', value: result.riskScore },
    { name: 'Remaining', value: 100 - result.riskScore },
  ];

  const getRiskColor = (level: RiskLevel) => COLORS[level];
  const getRiskBg = (level: RiskLevel) => BG_COLORS[level];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Top Banner: Verdict & Core Risk */}
      <div className="relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <svg className="w-48 h-48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        </div>

        <div className="flex flex-col lg:flex-row items-center gap-10">
          {/* Main Risk Dial */}
          <div className="relative flex-shrink-0">
            <div className="w-56 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    startAngle={225}
                    endAngle={-45}
                    innerRadius={75}
                    outerRadius={95}
                    paddingAngle={0}
                    dataKey="value"
                    stroke="none"
                  >
                    <Cell 
                      fill={getRiskColor(result.riskLevel)} 
                      className="drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]"
                    />
                    <Cell fill="#1e293b" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black tracking-tighter">{result.riskScore}</span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Risk Index</span>
              </div>
            </div>
            {/* Pulsing Status Ring */}
            <div 
              className="absolute inset-0 rounded-full animate-pulse border-2 pointer-events-none"
              style={{ borderColor: getRiskColor(result.riskLevel), opacity: 0.2 }}
            />
          </div>

          <div className="flex-1 text-center lg:text-left space-y-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 mb-2">
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75`} style={{ backgroundColor: getRiskColor(result.riskLevel) }}></span>
                  <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: getRiskColor(result.riskLevel) }}></span>
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: getRiskColor(result.riskLevel) }}>
                  {result.riskLevel} THREAT DETECTED
                </span>
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">{result.verdict}</h2>
              <p className="text-slate-400 leading-relaxed text-sm max-w-2xl">
                {result.summary}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
          <div className="flex justify-between items-start mb-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Sender Authenticity</h4>
            <div className={`p-1.5 rounded-lg ${result.senderAnalysis.isSpoofed ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={result.senderAnalysis.isSpoofed ? "M6 18L18 6M6 6l12 12" : "M5 13l4 4L19 7"} />
              </svg>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <span className="text-2xl font-bold text-white">{result.senderAnalysis.authenticityScore}%</span>
            <span className="text-xs text-slate-400 mb-1">Confidence</span>
          </div>
          <div className="mt-3 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
             <div 
               className="h-full bg-indigo-500 transition-all duration-1000" 
               style={{ width: `${result.senderAnalysis.authenticityScore}%` }} 
             />
          </div>
          <p className="mt-4 text-xs text-slate-500 line-clamp-2">{result.senderAnalysis.details}</p>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
          <div className="flex justify-between items-start mb-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Content Pressure</h4>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="px-2.5 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold rounded-lg border border-indigo-500/20">
              {result.contentAnalysis.urgencyLevel} URGENCY
            </span>
            {result.contentAnalysis.psychologicalTriggers.map((trigger, i) => (
              <span key={i} className="px-2.5 py-1 bg-slate-800 text-slate-300 text-[10px] font-bold rounded-lg border border-slate-700">
                {trigger}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${result.contentAnalysis.grammaticalIssues ? 'bg-red-500' : 'bg-emerald-500'}`} />
            <span className="text-xs text-slate-400">
              {result.contentAnalysis.grammaticalIssues ? 'Linguistic Anomaly Detected' : 'Grammar Patterns Normal'}
            </span>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
          <div className="flex justify-between items-start mb-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">URL Integrity</h4>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.828a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
          </div>
          <div className="space-y-3">
             <div className="flex items-center justify-between">
               <span className="text-xs text-slate-300">Suspicious Links</span>
               <span className="text-xs font-bold text-white">{result.urlAnalysis.suspiciousLinks.length}</span>
             </div>
             <div className="flex items-center justify-between">
               <span className="text-xs text-slate-300">Masked Domains</span>
               <span className={`text-xs font-bold ${result.urlAnalysis.isMisleading ? 'text-red-400' : 'text-emerald-400'}`}>
                 {result.urlAnalysis.isMisleading ? 'DETECTED' : 'NONE'}
               </span>
             </div>
          </div>
        </div>
      </div>

      {/* Threat Anomaly Log */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            Forensic Findings
          </h3>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em]">{result.flags.length} ANOMALIES LOGGED</span>
        </div>
        
        <div className="grid grid-cols-1 gap-4">
          {result.flags.map((flag, idx) => (
            <div 
              key={idx} 
              className="group relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden transition-all hover:border-slate-700 shadow-lg"
            >
              <div 
                className="absolute left-0 top-0 bottom-0 w-1.5" 
                style={{ backgroundColor: getRiskColor(flag.severity) }} 
              />
              <div className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {flag.category}
                    </span>
                    <h4 className="font-bold text-white">{flag.description}</h4>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded bg-slate-950" style={{ color: getRiskColor(flag.severity) }}>
                    {flag.severity}
                  </span>
                </div>
                <div className="relative group/evidence">
                  <div className="absolute -left-1 top-0 bottom-0 w-0.5 bg-slate-700 group-hover/evidence:bg-indigo-500 transition-colors" />
                  <p className="text-xs text-slate-400 italic pl-4 mono leading-relaxed">
                    <span className="text-slate-600 mr-2">EV:</span>
                    {flag.evidence}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Security Protocol Recommendations */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="bg-indigo-600/10 border-b border-slate-800 px-8 py-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            Active Defense Protocol
          </h3>
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Security Recommendations</span>
        </div>
        <div className="p-8 space-y-4">
          {result.recommendations.map((rec, idx) => (
            <div key={idx} className="flex items-center gap-4 group cursor-default">
              <div className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-[10px] font-black text-indigo-400 group-hover:border-indigo-500/50 transition-colors">
                {idx + 1}
              </div>
              <p className="text-sm text-slate-300 group-hover:text-white transition-colors">
                {rec}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
        <button 
          onClick={onReset}
          className="w-full sm:w-auto px-10 py-4 bg-white text-slate-950 hover:bg-slate-100 rounded-2xl font-bold transition-all shadow-xl flex items-center justify-center gap-2 active:scale-95"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          New Analysis Session
        </button>
        <button 
          onClick={() => window.print()}
          className="w-full sm:w-auto px-10 py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-bold border border-slate-700 transition-all flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Export Report
        </button>
      </div>
    </div>
  );
};
