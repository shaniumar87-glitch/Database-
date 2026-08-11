import React, { useState } from 'react';
import { 
  Sparkles, 
  BrainCircuit, 
  TrendingUp, 
  AlertTriangle, 
  Send, 
  Copy, 
  Check, 
  RefreshCw, 
  FileSpreadsheet, 
  ShieldCheck, 
  HelpCircle,
  Database,
  Search,
  User,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { DatabaseRecord, IndustryType, DEVELOPER_DETAILS } from '../types';

interface AIInsightsProps {
  records: DatabaseRecord[];
  industry: IndustryType;
}

export const AIInsights: React.FC<AIInsightsProps> = ({ records, industry }) => {
  const [insightText, setInsightText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activePromptType, setActivePromptType] = useState<string>('summary');
  const [customQuery, setCustomQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [isFallback, setIsFallback] = useState<boolean>(false);

  const fetchAIInsights = async (promptType: string, customText?: string) => {
    setIsLoading(true);
    setActivePromptType(promptType);
    try {
      const response = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records,
          sector: industry,
          promptType,
          customPrompt: customText || customQuery
        })
      });
      const data = await response.json();
      if (data.success) {
        setInsightText(data.insight);
        setIsFallback(!!data.isFallback);
      } else {
        setInsightText(data.insight || 'Failed to retrieve AI analysis.');
      }
    } catch (err) {
      console.error('Error fetching AI insights:', err);
      setInsightText(`### ⚠️ Network Error\nUnable to reach server AI endpoint. Displaying offline records overview:\n\n- Total Records: ${records.length}\n- Active Status Ratio: ${records.filter(r => r.status === 'Active').length} / ${records.length}`);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchAIInsights('summary');
  }, [industry]);

  const handleCopy = () => {
    if (!insightText) return;
    navigator.clipboard.writeText(insightText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customQuery.trim()) return;
    fetchAIInsights('custom', customQuery);
  };

  return (
    <div className="space-y-6 animate-slide-up">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white rounded-2xl p-6 shadow-xl border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="space-y-2 z-10">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-blue-600 text-white text-[10px] font-bold uppercase tracking-wider rounded-md flex items-center gap-1 shadow-sm">
              <Sparkles className="w-3 h-3" /> AI Engine 3.6
            </span>
            <span className="text-xs text-blue-300 font-mono">
              Sector: <strong className="uppercase text-white">{industry}</strong>
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            AI Database Insights & Automated Analytics
          </h2>
          <p className="text-slate-300 text-sm max-w-2xl">
            Powered by <strong>Muhammad Umar AI Database Analyzer</strong>. Automatically extract statistical summaries, anomaly flags, and predictive trend forecasts from your dataset.
          </p>
        </div>

        {/* Developer Attribution Mini Badge */}
        <div className="bg-slate-800/80 backdrop-blur-md border border-slate-700/80 p-3.5 rounded-xl text-xs space-y-1 shrink-0 z-10">
          <p className="font-semibold text-blue-400 text-[11px] uppercase tracking-wider">Developer Profile</p>
          <p className="font-bold text-white text-sm">{DEVELOPER_DETAILS.name}</p>
          <p className="text-slate-300 flex items-center gap-1.5"><Phone className="w-3 h-3 text-blue-400 shrink-0" /> {DEVELOPER_DETAILS.phone}</p>
          <p className="text-slate-300 flex items-center gap-1.5"><Mail className="w-3 h-3 text-blue-400 shrink-0" /> {DEVELOPER_DETAILS.email}</p>
        </div>
      </div>

      {/* Preset Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <button
          onClick={() => fetchAIInsights('summary')}
          className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
            activePromptType === 'summary'
              ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20 ring-2 ring-blue-400'
              : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300 hover:bg-slate-50/80'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <span className={`p-2 rounded-lg ${activePromptType === 'summary' ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'}`}>
              <BrainCircuit className="w-5 h-5" />
            </span>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${activePromptType === 'summary' ? 'text-blue-100' : 'text-slate-400'}`}>Overview</span>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-1">Executive Summary</h3>
            <p className={`text-xs ${activePromptType === 'summary' ? 'text-blue-100' : 'text-slate-500'}`}>
              General distribution, record health, and sector statistics
            </p>
          </div>
        </button>

        <button
          onClick={() => fetchAIInsights('anomalies')}
          className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
            activePromptType === 'anomalies'
              ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20 ring-2 ring-blue-400'
              : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300 hover:bg-slate-50/80'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <span className={`p-2 rounded-lg ${activePromptType === 'anomalies' ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-600'}`}>
              <AlertTriangle className="w-5 h-5" />
            </span>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${activePromptType === 'anomalies' ? 'text-blue-100' : 'text-slate-400'}`}>Risk Analysis</span>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-1">Anomalies & Compliance</h3>
            <p className={`text-xs ${activePromptType === 'anomalies' ? 'text-blue-100' : 'text-slate-500'}`}>
              Detect flagged items, CNIC formatting, and duplicates
            </p>
          </div>
        </button>

        <button
          onClick={() => fetchAIInsights('forecast')}
          className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
            activePromptType === 'forecast'
              ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20 ring-2 ring-blue-400'
              : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300 hover:bg-slate-50/80'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <span className={`p-2 rounded-lg ${activePromptType === 'forecast' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-600'}`}>
              <TrendingUp className="w-5 h-5" />
            </span>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${activePromptType === 'forecast' ? 'text-blue-100' : 'text-slate-400'}`}>Predictive</span>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-1">Growth & Capacity</h3>
            <p className={`text-xs ${activePromptType === 'forecast' ? 'text-blue-100' : 'text-slate-500'}`}>
              Department load balance, growth pace, and resource advice
            </p>
          </div>
        </button>

        <button
          onClick={() => fetchAIInsights('custom', 'Provide a high-priority list of actionable recommendations for the administrator.')}
          className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
            activePromptType === 'custom'
              ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20 ring-2 ring-blue-400'
              : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300 hover:bg-slate-50/80'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <span className={`p-2 rounded-lg ${activePromptType === 'custom' ? 'bg-white/20 text-white' : 'bg-purple-50 text-purple-600'}`}>
              <ShieldCheck className="w-5 h-5" />
            </span>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${activePromptType === 'custom' ? 'text-blue-100' : 'text-slate-400'}`}>Strategy</span>
          </div>
          <div>
            <h3 className="font-bold text-sm mb-1">Admin Action Plan</h3>
            <p className={`text-xs ${activePromptType === 'custom' ? 'text-blue-100' : 'text-slate-500'}`}>
              Step-by-step optimization recommendations for management
            </p>
          </div>
        </button>

      </div>

      {/* Custom Query Bar */}
      <form onSubmit={handleCustomSubmit} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={customQuery}
            onChange={(e) => setCustomQuery(e.target.value)}
            placeholder={`Ask AI anything about the ${records.length} records (e.g. "Find duplicates in CNICs", "Which department is fastest growing?")...`}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !customQuery.trim()}
          className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 shrink-0 shadow-sm"
        >
          {isLoading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          Ask AI Engine
        </button>
      </form>

      {/* Main Analysis Display Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        
        {/* Header Bar */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-base">Generated AI Analysis Report</h3>
            {isFallback && (
              <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-md uppercase">
                Fast Engine
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchAIInsights(activePromptType)}
              disabled={isLoading}
              className="px-3 py-1.5 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Refresh AI Analysis"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Re-analyze
            </button>
            <button
              onClick={handleCopy}
              disabled={!insightText}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Report'}
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 min-h-[280px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
              <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
              <div>
                <p className="font-bold text-slate-800 text-base">Processing Database Records with Gemini AI...</p>
                <p className="text-xs text-slate-500 mt-1">Analyzing CNICs, departments, statuses, and historical register trends.</p>
              </div>
            </div>
          ) : insightText ? (
            <div className="prose prose-slate max-w-none text-slate-700 text-sm leading-relaxed space-y-3">
              {insightText.split('\n').map((line, idx) => {
                if (line.startsWith('### ')) {
                  return <h3 key={idx} className="text-lg font-bold text-slate-900 mt-4 mb-2 pb-1 border-b border-slate-100">{line.replace('### ', '')}</h3>;
                }
                if (line.startsWith('#### ')) {
                  return <h4 key={idx} className="text-base font-bold text-blue-900 mt-3 mb-1.5">{line.replace('#### ', '')}</h4>;
                }
                if (line.startsWith('- ') || line.startsWith('* ')) {
                  return (
                    <li key={idx} className="ml-4 list-disc text-slate-700 my-0.5">
                      {line.substring(2)}
                    </li>
                  );
                }
                if (line.startsWith('> ')) {
                  return (
                    <blockquote key={idx} className="pl-4 border-l-4 border-blue-500 bg-blue-50/50 py-2 my-2 text-blue-900 font-medium rounded-r-lg text-xs">
                      {line.replace('> ', '')}
                    </blockquote>
                  );
                }
                if (!line.trim()) {
                  return <div key={idx} className="h-1"></div>;
                }
                return <p key={idx} className="my-1">{line}</p>;
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">
              Click any button above or submit a custom prompt to generate an AI analysis.
            </div>
          )}
        </div>

        {/* Footer Credit Bar */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <span>
            System: <strong>Muhammad Umar AI Database Analyzer</strong>
          </span>
          <span>
            Developer: <strong>Muhammad Umar</strong> ({DEVELOPER_DETAILS.phone} • {DEVELOPER_DETAILS.address})
          </span>
        </div>

      </div>

    </div>
  );
};
