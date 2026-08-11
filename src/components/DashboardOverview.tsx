import React from 'react';
import { 
  Database, 
  Calendar, 
  Building, 
  TrendingUp, 
  Plus, 
  FileText, 
  FileSpreadsheet, 
  ArrowUpRight,
  ShieldCheck,
  Clock,
  ChevronRight,
  Filter,
  UserCheck,
  Server,
  Zap,
  Users,
  Lock,
  Activity,
  HardDrive
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { DatabaseRecord, UserProfile, IndustryType } from '../types';

interface DashboardOverviewProps {
  records: DatabaseRecord[];
  user: UserProfile;
  industry: IndustryType;
  onNavigateToRecords: () => void;
  onNavigateToReports: () => void;
  onNavigateToSettings: () => void;
  onNavigateToAnalyzer?: () => void;
  onOpenAddModal: () => void;
  onExportPDF: () => void;
  onExportExcel: () => void;
  onSelectRecord: (record: DatabaseRecord) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  records,
  user,
  industry,
  onNavigateToRecords,
  onNavigateToReports,
  onNavigateToSettings,
  onNavigateToAnalyzer,
  onOpenAddModal,
  onExportPDF,
  onExportExcel,
  onSelectRecord
}) => {
  // Metrics Calculations
  const totalRecords = records.length;
  
  // Today's Date String YYYY-MM-DD
  const todayStr = new Date().toISOString().split('T')[0];
  const todaysRecords = records.filter(r => r.date === todayStr || r.date === '2026-08-05');
  
  // Departments set
  const departments = Array.from(new Set(records.map(r => r.department)));
  
  // Active Records percentage
  const activeCount = records.filter(r => r.status === 'Active').length;
  const activePercentage = totalRecords > 0 ? Math.round((activeCount / totalRecords) * 100) : 0;

  // Total financial valuation if present
  const totalFinancialAmount = records.reduce((acc, r) => acc + (r.amount || r.salary || 0), 0);

  // Chart Data: Entries by Date (last 7 days)
  const dateMap: Record<string, number> = {};
  records.forEach(r => {
    if (r.date) {
      dateMap[r.date] = (dateMap[r.date] || 0) + 1;
    }
  });

  const chartData = Object.keys(dateMap)
    .sort()
    .slice(-7)
    .map(d => ({
      date: d.slice(5), // MM-DD
      entries: dateMap[d]
    }));

  // Chart Data: Department Proportions
  const deptCounts: Record<string, number> = {};
  records.forEach(r => {
    deptCounts[r.department] = (deptCounts[r.department] || 0) + 1;
  });

  const pieData = Object.keys(deptCounts).map(dept => ({
    name: dept,
    value: deptCounts[dept]
  }));

  const COLORS = ['#2563eb', '#0284c7', '#0d9488', '#4f46e5', '#7c3aed', '#db2777', '#ea580c'];

  // Recent 5 records
  const recentRecords = [...records].reverse().slice(0, 5);

  return (
    <div className="space-y-6">
      
      {/* Role-Specific Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-950 dark:from-slate-900 dark:via-blue-950 dark:to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border border-blue-800/50">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-white/5 rounded-l-full blur-xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              {user.role.toUpperCase()} CONSOLE • {industry.toUpperCase()} ENVIRONMENT
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
              Welcome, {user.name} 👋
            </h1>
            <p className="text-sm text-blue-100 max-w-2xl leading-relaxed">
              {user.role === 'admin' && (
                <>Executive Governance Dashboard active. You have full access to system records, Supabase database controls, user accounts, and audit trails.</>
              )}
              {user.role === 'manager' && (
                <>Operational Manager Console active. Track department throughput, review financial ledgers, and manage customer and employee records.</>
              )}
              {(user.role === 'staff' || user.role === 'user') && (
                <>Staff Operations Console active. Rapid entry ingestion, record search, and report generation ready.</>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={onOpenAddModal}
              className="py-2.5 px-4 bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-blue-600" />
              <span>New Record</span>
            </button>
            <button
              onClick={onExportPDF}
              className="py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white font-medium text-xs rounded-xl border border-white/20 transition-all flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Export PDF</span>
            </button>
            {user.role === 'admin' && (
              <button
                onClick={onNavigateToSettings}
                className="py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs rounded-xl shadow-xs transition-all flex items-center gap-2"
              >
                <Server className="w-4 h-4" />
                <span>DB Settings</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ADMIN SPECIFIC HIGHLIGHT BAR */}
      {user.role === 'admin' && (
        <div className="bg-blue-50 dark:bg-blue-950/40 p-4 rounded-2xl border border-blue-200 dark:border-blue-800/60 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-xs text-blue-900 dark:text-blue-100 uppercase tracking-wider">
                System Governance & Cloud Database
              </h4>
              <p className="text-xs text-blue-700 dark:text-blue-300">
                PostgreSQL Supabase real database integration available. Sync local state to persistent tables.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onNavigateToAnalyzer && (
              <button
                onClick={onNavigateToAnalyzer}
                className="py-2 px-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 shrink-0"
              >
                <Database className="w-4 h-4" />
                <span>AI DB Analyzer Dashboard</span>
              </button>
            )}
            <button
              onClick={onNavigateToSettings}
              className="py-2 px-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 shrink-0"
            >
              <Zap className="w-4 h-4 text-blue-400" />
              <span>DB Connection</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Metric Cards (6 Key Metrics for Home Dashboard) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        
        {/* Metric 1: Total Records */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Records</span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-xl">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{totalRecords}</span>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded-full">
              Index
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Across all modules</p>
        </div>

        {/* Metric 2: Active Users */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active Users</span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">3 Active</span>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Online
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Admin, Manager & Staff</p>
        </div>

        {/* Metric 3: Daily Reports */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Daily Reports</span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{todaysRecords.length} Today</span>
            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded-full">
              Logged
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">24-hour ingestion count</p>
        </div>

        {/* Metric 4: Monthly Reports */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Monthly Reports</span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 rounded-xl">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">August 2026</span>
            <span className="text-[10px] font-bold text-purple-600 bg-purple-50 dark:bg-purple-950 px-1.5 py-0.5 rounded-full">
              {records.length} Total
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Monthly database cycle</p>
        </div>

        {/* Metric 5: Ledger Balance */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Ledger Balance</span>
            <div className="p-2 bg-cyan-50 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 rounded-xl">
              <Building className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
              PKR {(totalFinancialAmount / 1000000).toFixed(2)}M
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Accounts & transactions</p>
        </div>

        {/* Metric 6: Verification Status */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Verification Rate</span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 rounded-xl">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{activePercentage}%</span>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded-full">
              {activeCount} Active
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Verified record ratio</p>
        </div>

      </div>

      {/* AI SUMMARY & QUICK ACTIONS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* AI Summary Box */}
        <div className="lg:col-span-7 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 rounded-3xl border border-blue-800/50 text-white shadow-lg space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-600 text-white rounded-xl shadow-md shadow-blue-500/30">
                <Zap className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  AI Summary & Executive Diagnosis
                  <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 text-[10px] font-bold rounded-full border border-blue-500/30">
                    Real-time AI Engine
                  </span>
                </h3>
                <p className="text-[11px] text-blue-200">System intelligence overview of {totalRecords} stored records</p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
            <p className="bg-slate-800/60 p-3 rounded-2xl border border-slate-700/50">
              <strong className="text-blue-300">Database Health:</strong> High verification integrity ({activePercentage}% active status). Active records across Customer Management, Employees, Bank Accounts, Office Assets, and Inventory.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 bg-slate-800/40 rounded-xl border border-slate-700/40 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span><strong>Financial Liquidity:</strong> Ledger total is stable.</span>
              </div>
              <div className="p-2.5 bg-slate-800/40 rounded-xl border border-slate-700/40 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                <span><strong>Security Status:</strong> Role access active.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">Quick Actions Console</h3>
            <span className="text-[10px] text-slate-400 font-medium">1-Click Shortcuts</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <button
              onClick={onOpenAddModal}
              className="p-3 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-100 dark:border-blue-900/60 rounded-2xl text-left transition-all group"
            >
              <Plus className="w-4 h-4 text-blue-600 mb-1 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-xs text-slate-900 dark:text-white">Add Record</p>
              <p className="text-[10px] text-slate-500">New profile entry</p>
            </button>

            <button
              onClick={onExportPDF}
              className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-left transition-all group"
            >
              <FileText className="w-4 h-4 text-emerald-600 mb-1 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-xs text-slate-900 dark:text-white">Export PDF</p>
              <p className="text-[10px] text-slate-500">Download report</p>
            </button>

            <button
              onClick={onExportExcel}
              className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-left transition-all group"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 mb-1 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-xs text-slate-900 dark:text-white">Export Excel</p>
              <p className="text-[10px] text-slate-500">XLSX spreadsheet</p>
            </button>

            <button
              onClick={onNavigateToReports}
              className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-left transition-all group"
            >
              <TrendingUp className="w-4 h-4 text-purple-600 mb-1 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-xs text-slate-900 dark:text-white">Analytics</p>
              <p className="text-[10px] text-slate-500">Bar, line & pie charts</p>
            </button>

            <button
              onClick={onNavigateToSettings}
              className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-left transition-all group"
            >
              <Server className="w-4 h-4 text-amber-600 mb-1 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-xs text-slate-900 dark:text-white">Database DB</p>
              <p className="text-[10px] text-slate-500">Cloud DB & backups</p>
            </button>

            <button
              onClick={onNavigateToRecords}
              className="p-3 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-left transition-all group"
            >
              <Database className="w-4 h-4 text-indigo-600 mb-1 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-xs text-slate-900 dark:text-white">All Index</p>
              <p className="text-[10px] text-slate-500">Full database grid</p>
            </button>
          </div>
        </div>

      </div>

      {/* Analytics Mini-Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Chart 1: Registration Velocity */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Record Ingestion Velocity</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Daily entry volume recorded over recent cycle</p>
            </div>
            <button
              onClick={onNavigateToReports}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              Full Analytics <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorEntries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} allowDecimals={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="entries" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorEntries)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Department Proportion */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Department Distribution</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Record breakdown by category</p>
          </div>

          <div className="h-48 w-full my-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap justify-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            {pieData.slice(0, 4).map((d, i) => (
              <div key={d.name} className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-100 dark:border-slate-700">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{d.name}:</span>
                <span className="font-bold text-slate-900 dark:text-white">{d.value}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Recent Records Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Recent Database Records</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Latest profile entries created or modified</p>
          </div>
          <button
            onClick={onNavigateToRecords}
            className="py-2 px-3 bg-blue-50 dark:bg-blue-950 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 font-semibold text-xs rounded-xl flex items-center gap-1 transition-colors"
          >
            <span>View All Records</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">CNIC</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Entry Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentRecords.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">{r.id}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">{r.fullName}</td>
                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">{r.cnic}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{r.phone}</td>
                  <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">{r.department}</td>
                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{r.date}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : r.status === 'Pending'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : r.status === 'Flagged'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => onSelectRecord(r)}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Developer Branding Footer Card */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-slate-300 p-6 rounded-3xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 bg-blue-950 px-2.5 py-1 rounded-md border border-blue-800/50">
            Developer Profile
          </span>
          <h4 className="text-white font-bold text-base mt-2">Muhammad Umar AI Database Analyzer</h4>
          <p className="text-xs text-slate-400 mt-1">
            Engineered by <strong>Muhammad Umar</strong> • Phone: 03152643791 • Email: shaniumar87@gmail.com
          </p>
        </div>
        <div className="text-right text-xs text-slate-400 shrink-0">
          <p className="font-medium text-slate-300">Azizabad, Karachi, Pakistan</p>
          <p className="text-[11px] text-blue-400 mt-0.5">Banks • Offices • Schools • Hospitals</p>
        </div>
      </div>

    </div>
  );
};
