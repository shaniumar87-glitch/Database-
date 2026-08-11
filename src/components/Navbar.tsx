import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  Building2, 
  Stethoscope, 
  GraduationCap, 
  Briefcase,
  Menu,
  FileSpreadsheet,
  FileText,
  Bell,
  Moon,
  Sun,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
  Check,
  Clock,
  Database
} from 'lucide-react';
import { IndustryType, UserProfile, AppNotification } from '../types';

interface NavbarProps {
  currentTitle: string;
  industry: IndustryType;
  onIndustryChange: (ind: IndustryType) => void;
  user: UserProfile;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenAddModal: () => void;
  onExportPDF: () => void;
  onExportExcel: () => void;
  onToggleMobileMenu: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  notifications: AppNotification[];
  onClearNotifications: () => void;
  onMarkNotificationRead: (id: string) => void;
  sessionTime: string;
  isSupabaseConnected?: boolean;
  onNavigateToSettings?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTitle,
  industry,
  onIndustryChange,
  user,
  searchQuery,
  onSearchChange,
  onOpenAddModal,
  onExportPDF,
  onExportExcel,
  onToggleMobileMenu,
  darkMode,
  onToggleDarkMode,
  notifications,
  onClearNotifications,
  onMarkNotificationRead,
  sessionTime,
  isSupabaseConnected = false,
  onNavigateToSettings
}) => {
  const [showNotificationDrawer, setShowNotificationDrawer] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  const getIndustryIcon = (ind: IndustryType) => {
    switch (ind) {
      case 'bank': return <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'hospital': return <Stethoscope className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'school': return <GraduationCap className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'office': return <Briefcase className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return (
          <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-bold rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-blue-600" /> Admin
          </span>
        );
      case 'manager':
        return (
          <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-[10px] font-bold rounded-full flex items-center gap-1">
            <UserCheck className="w-3 h-3 text-purple-600" /> Manager
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-bold rounded-full">
            Staff
          </span>
        );
    }
  };

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20 px-4 md:px-8 py-3.5 flex items-center justify-between gap-4 shadow-xs transition-colors">
      
      {/* Left: Mobile Menu Toggle + View Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileMenu}
          className="md:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white leading-tight">
              {currentTitle}
            </h2>
            {getRoleBadge(user.role)}

            {/* Supabase Connection Status Indicator */}
            <button
              onClick={onNavigateToSettings}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
                isSupabaseConnected
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700 hover:bg-slate-200'
              }`}
              title={isSupabaseConnected ? 'Connected to live Supabase PostgreSQL DB (Click for configuration)' : 'Running on Local Storage Mode (Click to connect Supabase)'}
            >
              <Database className={`w-3 h-3 ${isSupabaseConnected ? 'text-emerald-500 animate-pulse' : 'text-slate-400'}`} />
              <span>{isSupabaseConnected ? 'Supabase: Live' : 'Supabase: Local'}</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:flex items-center gap-2 mt-0.5">
            <span>Muhammad Umar AI Database Analyzer</span>
            <span>•</span>
            <span>Sector: <strong className="text-blue-600 dark:text-blue-400 uppercase">{industry}</strong></span>
            <span>•</span>
            <span className="flex items-center gap-1 font-mono text-[11px] text-slate-400">
              <Clock className="w-3 h-3 text-emerald-500" /> Active: {sessionTime}
            </span>
          </p>
        </div>
      </div>

      {/* Middle: Global Search Input */}
      <div className="hidden lg:flex items-center flex-1 max-w-md mx-4">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search records by Name, CNIC, Phone, Email, ID..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 transition-all"
          />
        </div>
      </div>

      {/* Right: Actions Header */}
      <div className="flex items-center gap-2">
        
        {/* Dark Mode Toggle */}
        <button
          onClick={onToggleDarkMode}
          className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition-all"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotificationDrawer(!showNotificationDrawer)}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition-all relative"
            title="System Notifications & Activity Stream"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Drawer Popover */}
          {showNotificationDrawer && (
            <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                    Notifications ({notifications.length})
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {notifications.length > 0 && (
                    <button
                      onClick={onClearNotifications}
                      className="text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      Clear All
                    </button>
                  )}
                  <button
                    onClick={() => setShowNotificationDrawer(false)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No active notifications. Actions will log here in real-time.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => onMarkNotificationRead(n.id)}
                      className={`p-3.5 text-xs transition-colors cursor-pointer flex gap-3 ${
                        n.read 
                          ? 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400' 
                          : 'bg-blue-50/60 dark:bg-blue-950/30 text-slate-900 dark:text-slate-200 font-semibold'
                      }`}
                    >
                      <div className="mt-0.5">
                        {n.type === 'success' && <Check className="w-4 h-4 text-emerald-500" />}
                        {n.type === 'warning' && <ShieldAlert className="w-4 h-4 text-amber-500" />}
                        {n.type === 'info' && <Bell className="w-4 h-4 text-blue-500" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-slate-900 dark:text-white text-xs">{n.title}</p>
                          <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{n.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Industry Sector Switcher */}
        <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
          {(['bank', 'hospital', 'school', 'office'] as IndustryType[]).map((ind) => (
            <button
              key={ind}
              onClick={() => onIndustryChange(ind)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                industry === ind
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs ring-1 ring-slate-200 dark:ring-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={`Switch to ${ind} sector presets`}
            >
              {getIndustryIcon(ind)}
              <span className="hidden xl:inline">{ind}</span>
            </button>
          ))}
        </div>

        {/* Quick Export Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={onExportExcel}
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1 text-xs font-semibold"
            title="Export to Excel Spreadsheet (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden md:inline">Excel</span>
          </button>

          <button
            onClick={onExportPDF}
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1 text-xs font-semibold"
            title="Export to PDF Document (.pdf)"
          >
            <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span className="hidden md:inline">PDF</span>
          </button>
        </div>

        {/* Add Record (Role Permission) */}
        <button
          onClick={onOpenAddModal}
          className="py-2 px-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md shadow-blue-600/20 flex items-center gap-1.5 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Record</span>
        </button>

      </div>
    </header>
  );
};
