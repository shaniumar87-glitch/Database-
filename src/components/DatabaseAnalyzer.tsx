import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Server, 
  Table, 
  Layers, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Search, 
  BarChart3, 
  PieChart as PieIcon, 
  Cpu, 
  ShieldCheck, 
  ChevronRight, 
  Hash, 
  Type, 
  Key, 
  Zap, 
  Info,
  TrendingUp,
  Inbox,
  Download,
  AlertTriangle,
  Users,
  Briefcase,
  Landmark,
  Receipt,
  Package,
  DollarSign,
  Calendar,
  Sparkles,
  Filter,
  Check,
  FileSpreadsheet
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  CartesianGrid, 
  AreaChart,
  Area,
  Legend 
} from 'recharts';
import { UserProfile } from '../types';
import { 
  getStoredSupabaseConfig
} from '../lib/supabase';
import {
  runFullDatabaseAnalysis,
  exportAnalysisToCSV,
  FullDatabaseAnalysisReport,
  TableAnalysisResult,
  ColumnAnalysis,
  NumericMetric
} from '../lib/databaseAnalysisEngine';

interface DatabaseAnalyzerProps {
  user: UserProfile;
  onNavigateToSettings: () => void;
  onExportPDF?: () => void;
  onExportExcel?: () => void;
}

export const DatabaseAnalyzer: React.FC<DatabaseAnalyzerProps> = ({
  user,
  onNavigateToSettings
}) => {
  const [report, setReport] = useState<FullDatabaseAnalysisReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'tables' | 'quality' | 'numeric' | 'domains' | 'insights'>('dashboard');
  const [selectedTableName, setSelectedTableName] = useState<string>('customers');
  const [selectedDomain, setSelectedDomain] = useState<'customers' | 'transactions' | 'inventory' | 'bank' | 'employees' | 'financials'>('customers');
  const [searchTableQuery, setSearchTableQuery] = useState<string>('');
  const [searchColumnQuery, setSearchColumnQuery] = useState<string>('');
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);

  const config = getStoredSupabaseConfig();

  const loadAnalysis = async () => {
    setLoading(true);
    try {
      const res = await runFullDatabaseAnalysis();
      setReport(res);
      if (res.tableAnalyses.length > 0 && !res.tableAnalyses.some(t => t.tableName === selectedTableName)) {
        setSelectedTableName(res.tableAnalyses[0].tableName);
      }
    } catch (err) {
      console.error('Error running full database analysis:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysis();
  }, []);

  const handleExportCSV = () => {
    if (!report) return;
    const csvContent = exportAnalysisToCSV(report);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Muhammad_Umar_AI_DB_Analysis_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 3000);
  };

  const selectedTable = report?.tableAnalyses.find(t => t.tableName === selectedTableName) || report?.tableAnalyses[0];

  const filteredTables = report?.tableAnalyses.filter(t => 
    t.tableName.toLowerCase().includes(searchTableQuery.toLowerCase())
  ) || [];

  const filteredColumns = selectedTable?.columns.filter(c => 
    c.columnName.toLowerCase().includes(searchColumnQuery.toLowerCase()) ||
    c.dataType.toLowerCase().includes(searchColumnQuery.toLowerCase())
  ) || [];

  // Colors for Recharts
  const COLORS = ['#2563eb', '#0284c7', '#0d9488', '#4f46e5', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#ca8a04'];

  // Chart Data: Records by Table
  const tableChartData = report?.tableAnalyses.map(t => ({
    name: t.tableName,
    records: t.rowCount,
    columns: t.columnCount
  })) || [];

  // Chart Data: Financial Numeric Aggregates
  const numericSumChartData = report?.numericMetrics
    .filter(n => n.sum > 0)
    .map(n => ({
      name: `${n.tableName}.${n.columnName}`,
      sum: Math.round(n.sum),
      avg: Math.round(n.avg)
    })) || [];

  // Chart Data: Date Trends (Aggregated across date metrics)
  const combinedMonthlyMap: Record<string, number> = {};
  report?.dateMetrics.forEach(dm => {
    dm.recordsByMonth.forEach(rm => {
      combinedMonthlyMap[rm.month] = (combinedMonthlyMap[rm.month] || 0) + rm.count;
    });
  });
  const dateTrendData = Object.entries(combinedMonthlyMap)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-950 dark:from-slate-900 dark:via-blue-950 dark:to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border border-blue-800/50">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 rounded-l-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              MUHAMMAD UMAR REAL DATABASE ANALYZER • {user.role.toUpperCase()}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
              <Database className="w-8 h-8 text-blue-400 shrink-0" />
              Real Supabase Database Inspector & Analytics
            </h1>
            <p className="text-sm text-blue-100 max-w-2xl leading-relaxed">
              Live schema inspection, null frequency analysis, numeric aggregations, quality scores and domain insights computed directly from your Supabase PostgreSQL instance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={loadAnalysis}
              disabled={loading}
              className="py-2.5 px-4 bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 text-blue-600 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Analyzing DB...' : 'Refresh Analysis'}</span>
            </button>

            <button
              onClick={handleExportCSV}
              disabled={!report || loading}
              className="py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {copiedNotification ? <Check className="w-4 h-4 text-white" /> : <Download className="w-4 h-4" />}
              <span>{copiedNotification ? 'CSV Exported!' : 'Export CSV Report'}</span>
            </button>

            <button
              onClick={onNavigateToSettings}
              className="py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white font-medium text-xs rounded-xl border border-white/20 transition-all flex items-center gap-2"
            >
              <Server className="w-4 h-4" />
              <span>DB Config</span>
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Authenticated Supabase Connection
            </span>

            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full font-semibold">
              <Zap className="w-3.5 h-3.5 text-blue-400" /> Data Quality Score: {report?.qualityScore || 100}/100
            </span>
          </div>

          <div className="flex items-center gap-2 text-blue-200 text-[11px] font-mono">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>Analysis Time: {report?.timestamp || 'Just now'}</span>
          </div>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto custom-scrollbar">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'dashboard'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Visual Dashboard</span>
        </button>

        <button
          onClick={() => setActiveTab('tables')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'tables'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Table className="w-4 h-4" />
          <span>Schema & Table Analysis</span>
          <span className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 rounded-md text-[10px]">
            {report?.totalTables || 9}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('quality')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'quality'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Data Quality & Null Detector</span>
          {(report?.qualityIssues.length || 0) > 0 && (
            <span className="px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 rounded-md text-[10px] font-bold">
              {report?.qualityIssues.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('numeric')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'numeric'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Numeric & Stats Analysis</span>
        </button>

        <button
          onClick={() => setActiveTab('domains')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'domains'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Domain Deep Dives</span>
        </button>

        <button
          onClick={() => setActiveTab('insights')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'insights'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>AI Insights & Observations</span>
        </button>
      </div>

      {/* Loading Placeholder */}
      {loading && (
        <div className="p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <RefreshCw className="w-10 h-10 text-blue-600 animate-spin mx-auto" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Performing Real Database Analysis...</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Inspecting public tables, column data types, row counts, numeric aggregates, null frequencies, and domain metrics from Supabase PostgreSQL.
          </p>
        </div>
      )}

      {!loading && report && (
        <>
          {/* TAB 1: VISUAL DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase">Inspected Tables</span>
                    <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-xl">
                      <Table className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                      {report.totalTables}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Public Schema Tables</p>
                </div>

                <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase">Total Real Records</span>
                    <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-xl">
                      <Layers className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                      {report.totalRecords.toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Sum of rows in database</p>
                </div>

                <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase">Data Quality Score</span>
                    <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-xl">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                      {report.qualityScore}%
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Based on schema integrity & nulls</p>
                </div>

                <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 uppercase">Numeric Sum Aggregates</span>
                    <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 rounded-xl">
                      <DollarSign className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-xl font-extrabold text-slate-900 dark:text-white font-mono">
                      PKR {report.numericMetrics.reduce((acc, n) => acc + n.sum, 0).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Total of monetary & stock fields</p>
                </div>
              </div>

              {/* Main Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Bar Chart: Row Volume by Table */}
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-blue-600" /> Database Row Volume by Table
                    </h3>
                    <span className="text-[11px] text-slate-500 font-mono">Real Rows</span>
                  </div>

                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={tableChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                        <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', borderRadius: '12px', fontSize: '12px' }} />
                        <Bar dataKey="records" fill="#2563eb" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Area Chart: Activity Trend across Date Columns */}
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-indigo-600" /> Activity Timeline Trend
                    </h3>
                    <span className="text-[11px] text-slate-500 font-mono">Monthly Records</span>
                  </div>

                  <div className="h-64">
                    {dateTrendData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                        No date fields available for trend rendering.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dateTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                          <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', borderRadius: '12px', fontSize: '12px' }} />
                          <Area type="monotone" dataKey="count" stroke="#6366f1" fill="#818cf8" fillOpacity={0.3} />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

              </div>

              {/* Top AI Insights Snippet on Dashboard */}
              <div className="p-6 bg-slate-900 text-white rounded-2xl space-y-4 shadow-md border border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base flex items-center gap-2 text-amber-400">
                    <Sparkles className="w-5 h-5" /> Executive AI Observations
                  </h3>
                  <button 
                    onClick={() => setActiveTab('insights')}
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                  >
                    View All Observations <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {report.aiInsights.slice(0, 4).map(insight => (
                    <div key={insight.id} className="p-4 bg-slate-800/80 rounded-xl border border-slate-700/60 space-y-1">
                      <h4 className="font-bold text-xs text-blue-300">{insight.title}</h4>
                      <p className="text-xs text-slate-300 leading-relaxed">{insight.description}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: SCHEMA & TABLE ANALYSIS */}
          {activeTab === 'tables' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Table Selector */}
              <div className="lg:col-span-4 space-y-3">
                <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                    <Table className="w-4 h-4 text-blue-600" /> Database Tables ({report.tableAnalyses.length})
                  </h3>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Filter tables..."
                      value={searchTableQuery}
                      onChange={(e) => setSearchTableQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5 max-h-[550px] overflow-y-auto custom-scrollbar">
                    {filteredTables.map(t => (
                      <button
                        key={t.tableName}
                        onClick={() => setSelectedTableName(t.tableName)}
                        className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between ${
                          selectedTableName === t.tableName
                            ? 'bg-blue-50 dark:bg-blue-950/80 border-blue-500 text-blue-900 dark:text-blue-200 font-bold shadow-xs'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="font-mono text-xs font-bold flex items-center gap-2">
                            <Table className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            <span>{t.tableName}</span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-normal">
                            {t.columnCount} columns
                          </span>
                        </div>

                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          t.rowCount > 0 ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}>
                          {t.rowCount} rows
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Table Column Inspector */}
              <div className="lg:col-span-8 space-y-4">
                {selectedTable ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-mono text-xs font-bold rounded-lg border border-blue-300 dark:border-blue-800">
                            public.{selectedTable.tableName}
                          </span>
                          <span className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-lg">
                            {selectedTable.rowCount} Total Rows
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                          Detailed column-level schema analysis and null frequency inspection.
                        </p>
                      </div>

                      <div className="relative shrink-0">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          placeholder="Search columns..."
                          value={searchColumnQuery}
                          onChange={(e) => setSearchColumnQuery(e.target.value)}
                          className="pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Column Table */}
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                          <tr>
                            <th className="p-3">Column</th>
                            <th className="p-3">Type</th>
                            <th className="p-3">Null Frequency</th>
                            <th className="p-3">Unique / Sample Data</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                          {filteredColumns.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="p-8 text-center text-slate-500">
                                No columns matching query.
                              </td>
                            </tr>
                          ) : (
                            filteredColumns.map(col => (
                              <tr key={col.columnName} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                                <td className="p-3 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                  {col.columnName === 'id' ? (
                                    <Key className="w-3.5 h-3.5 text-amber-500 shrink-0" title="Primary Key" />
                                  ) : (
                                    <Type className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                  )}
                                  <span>{col.columnName}</span>
                                </td>
                                <td className="p-3 font-semibold text-blue-600 dark:text-blue-400">
                                  {col.dataType}
                                </td>
                                <td className="p-3">
                                  <div className="flex items-center gap-2">
                                    <div className="w-16 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                      <div 
                                        className={`h-full ${col.nullPercentage > 50 ? 'bg-rose-500' : col.nullPercentage > 20 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                        style={{ width: `${col.nullPercentage}%` }}
                                      ></div>
                                    </div>
                                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                      {col.nullPercentage}% Null ({col.nullCount}/{col.totalRows})
                                    </span>
                                  </div>
                                </td>
                                <td className="p-3">
                                  <div className="space-y-0.5 text-[11px]">
                                    <span className="text-slate-500 block">
                                      {col.uniqueCount} unique values
                                    </span>
                                    {col.sampleValues.length > 0 && (
                                      <span className="text-slate-700 dark:text-slate-300 font-sans block truncate max-w-xs">
                                        E.g.: {col.sampleValues.join(', ')}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                  </div>
                ) : (
                  <div className="p-12 text-center text-slate-500 bg-white dark:bg-slate-900 rounded-2xl">
                    Select a table to view schema details.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 3: DATA QUALITY & NULL DETECTOR */}
          {activeTab === 'quality' && (
            <div className="space-y-6">
              
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    Data Quality & Null Value Audit
                  </h3>
                  <span className="px-3 py-1 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 font-bold text-xs rounded-full">
                    {report.qualityIssues.length} Detected Observations
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Automated scan detecting empty tables, missing fields, and high NULL frequency across database columns.
                </p>

                <div className="space-y-3 pt-2">
                  {report.qualityIssues.length === 0 ? (
                    <div className="p-8 text-center bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-300 space-y-1">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                      <h4 className="font-bold text-sm">Pristine Database Quality</h4>
                      <p className="text-xs">No empty tables or high-null columns detected across your Supabase instance.</p>
                    </div>
                  ) : (
                    report.qualityIssues.map((issue, idx) => (
                      <div 
                        key={idx} 
                        className={`p-4 rounded-xl border flex items-start gap-3 ${
                          issue.severity === 'high' 
                            ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200' 
                            : issue.severity === 'medium'
                            ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                            : 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200'
                        }`}
                      >
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <div className="flex-1 space-y-1 text-xs">
                          <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[10px]">
                            <span>{issue.type.replace('_', ' ')}</span>
                            <span>•</span>
                            <span>Table: public.{issue.tableName}</span>
                          </div>
                          <p className="font-medium leading-relaxed">{issue.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: NUMERIC & STATS ANALYSIS */}
          {activeTab === 'numeric' && (
            <div className="space-y-6">
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                    Automated Numeric Column Statistics
                  </h3>
                  <span className="text-xs text-slate-500 font-mono">
                    {report.numericMetrics.length} Numeric Fields Evaluated
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Calculated Count, Min, Max, Average and Sum for all detected numeric columns across all 9 tables.
                </p>

                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="p-3">Table</th>
                        <th className="p-3">Numeric Column</th>
                        <th className="p-3">Count</th>
                        <th className="p-3">Minimum</th>
                        <th className="p-3">Maximum</th>
                        <th className="p-3">Average</th>
                        <th className="p-3">Total Sum</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                      {report.numericMetrics.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-500">
                            No numeric columns detected in active records.
                          </td>
                        </tr>
                      ) : (
                        report.numericMetrics.map(num => (
                          <tr key={`${num.tableName}-${num.columnName}`} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                            <td className="p-3 font-bold text-blue-600 dark:text-blue-400">
                              {num.tableName}
                            </td>
                            <td className="p-3 font-bold text-slate-900 dark:text-white">
                              {num.columnName}
                            </td>
                            <td className="p-3 text-slate-600 dark:text-slate-400">
                              {num.count}
                            </td>
                            <td className="p-3 text-slate-700 dark:text-slate-300">
                              {num.min.toLocaleString()}
                            </td>
                            <td className="p-3 text-slate-700 dark:text-slate-300">
                              {num.max.toLocaleString()}
                            </td>
                            <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">
                              {num.avg.toFixed(2)}
                            </td>
                            <td className="p-3 font-bold text-emerald-600 dark:text-emerald-400">
                              {num.sum.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DOMAIN DEEP DIVES */}
          {activeTab === 'domains' && (
            <div className="space-y-6">
              
              {/* Domain Switcher */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
                <button
                  onClick={() => setSelectedDomain('customers')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                    selectedDomain === 'customers' ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Users className="w-4 h-4" /> Customer Analysis
                </button>

                <button
                  onClick={() => setSelectedDomain('transactions')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                    selectedDomain === 'transactions' ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Receipt className="w-4 h-4" /> Transaction Analysis
                </button>

                <button
                  onClick={() => setSelectedDomain('inventory')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                    selectedDomain === 'inventory' ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Package className="w-4 h-4" /> Inventory Analysis
                </button>

                <button
                  onClick={() => setSelectedDomain('bank')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                    selectedDomain === 'bank' ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Landmark className="w-4 h-4" /> Bank Accounts
                </button>

                <button
                  onClick={() => setSelectedDomain('employees')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                    selectedDomain === 'employees' ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Briefcase className="w-4 h-4" /> Employee Directory
                </button>

                <button
                  onClick={() => setSelectedDomain('financials')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                    selectedDomain === 'financials' ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4" /> Financial Analysis
                </button>
              </div>

              {/* DOMAIN 1: CUSTOMERS */}
              {selectedDomain === 'customers' && (
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-sm">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-600" /> Real Customer Dataset Analysis
                  </h3>

                  {report.domainAnalysis.customers ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-3">
                        <span className="text-xs font-semibold text-slate-500 uppercase">Customer Summary</span>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">
                          {report.domainAnalysis.customers.total} Total Registered Customers
                        </div>
                        <div className="text-sm font-semibold text-emerald-600">
                          PKR {report.domainAnalysis.customers.totalSpent.toLocaleString()} Total Spending/Volume
                        </div>
                      </div>

                      <div className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-3">
                        <span className="text-xs font-semibold text-slate-500 uppercase">Top Customers by Amount</span>
                        <div className="space-y-2 text-xs font-mono">
                          {report.domainAnalysis.customers.topCustomers.map((c, i) => (
                            <div key={i} className="flex items-center justify-between">
                              <span className="font-bold text-slate-800 dark:text-slate-200">{c.name} ({c.cnic})</span>
                              <span className="text-blue-600 dark:text-blue-400 font-bold">PKR {c.amount.toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Customer table analysis unavailable or table is empty.</p>
                  )}
                </div>
              )}

              {/* DOMAIN 2: TRANSACTIONS */}
              {selectedDomain === 'transactions' && (
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-sm">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-indigo-600" /> Real Transaction Ledger Analytics
                  </h3>

                  {report.domainAnalysis.transactions ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                        <span className="text-xs text-slate-500 uppercase">Transaction Volume</span>
                        <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                          {report.domainAnalysis.transactions.total} Transactions
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                        <span className="text-xs text-slate-500 uppercase">Total Sum Amount</span>
                        <div className="text-xl font-bold text-emerald-600 mt-1">
                          PKR {report.domainAnalysis.transactions.totalAmount.toLocaleString()}
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                        <span className="text-xs text-slate-500 uppercase">Average Amount</span>
                        <div className="text-xl font-bold text-blue-600 mt-1">
                          PKR {Math.round(report.domainAnalysis.transactions.avgAmount).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Transaction table analysis unavailable or table is empty.</p>
                  )}
                </div>
              )}

              {/* DOMAIN 3: INVENTORY */}
              {selectedDomain === 'inventory' && (
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-sm">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <Package className="w-5 h-5 text-amber-500" /> Stock & Inventory Diagnostics
                  </h3>

                  {report.domainAnalysis.inventory ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                          <span className="text-xs text-slate-500 uppercase">Total Inventory Items</span>
                          <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                            {report.domainAnalysis.inventory.totalItems} Items
                          </div>
                        </div>

                        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                          <span className="text-xs text-slate-500 uppercase">Total Stock Quantity</span>
                          <div className="text-xl font-bold text-blue-600 mt-1">
                            {report.domainAnalysis.inventory.totalStock.toLocaleString()} Units
                          </div>
                        </div>

                        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                          <span className="text-xs text-slate-500 uppercase">Low Stock Alerts (≤ 5)</span>
                          <div className="text-xl font-bold text-amber-600 mt-1">
                            {report.domainAnalysis.inventory.lowStockCount} Items
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Inventory analysis unavailable or table is empty.</p>
                  )}
                </div>
              )}

              {/* DOMAIN 4: BANK ACCOUNTS */}
              {selectedDomain === 'bank' && (
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-sm">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <Landmark className="w-5 h-5 text-emerald-600" /> Corporate & Client Bank Accounts
                  </h3>

                  {report.domainAnalysis.bank ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                        <span className="text-xs text-slate-500 uppercase">Bank Accounts</span>
                        <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                          {report.domainAnalysis.bank.totalAccounts} Accounts
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                        <span className="text-xs text-slate-500 uppercase">Total Combined Balance</span>
                        <div className="text-xl font-bold text-emerald-600 mt-1">
                          PKR {report.domainAnalysis.bank.totalBalance.toLocaleString()}
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                        <span className="text-xs text-slate-500 uppercase">Average Balance</span>
                        <div className="text-xl font-bold text-blue-600 mt-1">
                          PKR {Math.round(report.domainAnalysis.bank.avgBalance).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Bank accounts analysis unavailable or table is empty.</p>
                  )}
                </div>
              )}

              {/* DOMAIN 5: EMPLOYEES */}
              {selectedDomain === 'employees' && (
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-sm">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-purple-600" /> HR & Employee Directory Analysis
                  </h3>

                  {report.domainAnalysis.employees ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                          <span className="text-xs text-slate-500 uppercase">Total Employees</span>
                          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                            {report.domainAnalysis.employees.totalEmployees} Employees
                          </div>
                        </div>

                        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                          <span className="text-xs text-slate-500 uppercase">Average Salary</span>
                          <div className="text-2xl font-bold text-indigo-600 mt-1">
                            PKR {Math.round(report.domainAnalysis.employees.avgSalary).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Employee directory analysis unavailable or table is empty.</p>
                  )}
                </div>
              )}

              {/* DOMAIN 6: FINANCIAL REPORTS */}
              {selectedDomain === 'financials' && (
                <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 shadow-sm">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-600" /> Financial Reports & Fiscal Analysis
                  </h3>

                  {report.domainAnalysis.financials ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                        <span className="text-xs text-slate-500 uppercase">Total Financial Statements</span>
                        <div className="text-2xl font-bold text-slate-900 dark:text-white">
                          {report.domainAnalysis.financials.totalReports} Reports
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                        <span className="text-xs text-slate-500 uppercase">Cumulative Monetary Amount</span>
                        <div className="text-2xl font-bold text-emerald-600">
                          PKR {report.domainAnalysis.financials.totalAmount.toLocaleString()}
                        </div>
                      </div>

                      {Object.keys(report.domainAnalysis.financials.categoryBreakdown).length > 0 && (
                        <div className="md:col-span-2 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
                          <span className="text-xs font-semibold text-slate-500 uppercase">Financial Category Distribution</span>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                            {Object.entries(report.domainAnalysis.financials.categoryBreakdown).map(([cat, count]) => (
                              <div key={cat} className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                                <span className="font-bold text-slate-700 dark:text-slate-300">{cat}</span>
                                <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold rounded">{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Financial reports table analysis unavailable or table is empty.</p>
                  )}
                </div>
              )}

            </div>
          )}

          {/* TAB 6: AI INSIGHTS & OBSERVATIONS */}
          {activeTab === 'insights' && (
            <div className="space-y-6">
              <div className="p-6 bg-slate-900 rounded-2xl text-white space-y-6 shadow-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg flex items-center gap-2 text-amber-400">
                    <Sparkles className="w-6 h-6" /> Generated Plain-English AI Database Insights
                  </h3>
                  <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-xs font-bold rounded-full">
                    {report.aiInsights.length} Observations
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Automated findings generated purely from real computed database records without fabricated metrics.
                </p>

                <div className="space-y-4">
                  {report.aiInsights.map((insight) => (
                    <div 
                      key={insight.id} 
                      className={`p-5 rounded-2xl border flex items-start gap-4 ${
                        insight.severity === 'warning'
                          ? 'bg-amber-950/40 border-amber-800/60 text-amber-200'
                          : insight.severity === 'success'
                          ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
                          : 'bg-blue-950/40 border-blue-800/60 text-blue-200'
                      }`}
                    >
                      <Info className="w-6 h-6 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h4 className="font-bold text-sm text-white">{insight.title}</h4>
                        <p className="text-xs leading-relaxed text-slate-200">{insight.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </>
      )}

    </div>
  );
};
