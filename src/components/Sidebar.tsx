import React from 'react';
import { 
  LayoutDashboard, 
  Database, 
  BarChart3, 
  Settings, 
  LogOut, 
  Users,
  Briefcase,
  Landmark,
  Building2,
  Package,
  FileSpreadsheet,
  PieChart,
  ShieldCheck,
  Sparkles,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { UserProfile } from '../types';

export type NavTab = 
  | 'dashboard' 
  | 'db-analyzer'
  | 'customers' 
  | 'employees' 
  | 'banks' 
  | 'offices' 
  | 'inventory' 
  | 'financials' 
  | 'analytics' 
  | 'security' 
  | 'settings'
  | 'records';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  user: UserProfile;
  onLogout: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  recordsCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  user,
  onLogout,
  collapsed,
  onToggleCollapse,
  recordsCount
}) => {
  const navItems = [
    { id: 'dashboard' as NavTab, label: 'Home Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'db-analyzer' as NavTab, label: 'AI DB Analyzer', icon: Database, badge: 'RPC' },
    { id: 'customers' as NavTab, label: 'Customer Management', icon: Users, badge: null },
    { id: 'employees' as NavTab, label: 'Employee Management', icon: Briefcase, badge: null },
    { id: 'banks' as NavTab, label: 'Bank Management', icon: Landmark, badge: null },
    { id: 'offices' as NavTab, label: 'Office Management', icon: Building2, badge: null },
    { id: 'inventory' as NavTab, label: 'Inventory Management', icon: Package, badge: null },
    { id: 'financials' as NavTab, label: 'Financial Reports', icon: FileSpreadsheet, badge: null },
    { id: 'analytics' as NavTab, label: 'Analytics Dashboard', icon: PieChart, badge: 'Charts' },
    { id: 'security' as NavTab, label: 'Security & 2FA', icon: ShieldCheck, badge: user.role.toUpperCase() },
    { id: 'settings' as NavTab, label: 'System Settings', icon: Settings, badge: null },
    { id: 'records' as NavTab, label: 'All Database Index', icon: Database, badge: recordsCount },
  ];

  return (
    <aside
      className={`bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col justify-between transition-all duration-300 relative z-30 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Collapse Toggle Button */}
      <button
        onClick={onToggleCollapse}
        className="hidden md:flex absolute -right-3.5 top-7 bg-blue-600 hover:bg-blue-500 text-white p-1 rounded-full shadow-md border border-slate-900 transition-transform z-40"
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      <div>
        {/* Logo Branding */}
        <div className={`p-4 flex items-center gap-3 border-b border-slate-800 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center font-bold text-lg shadow-lg shadow-blue-500/20 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="font-bold text-white text-sm leading-snug tracking-tight truncate">
                Muhammad Umar
              </h1>
              <p className="text-[10px] text-blue-400 font-semibold tracking-wider uppercase truncate">
                AI DB Analyzer Pro
              </p>
            </div>
          )}
        </div>

        {/* Navigation Section */}
        <nav className="p-3 space-y-1 max-h-[calc(100vh-160px)] overflow-y-auto custom-scrollbar">
          {!collapsed && (
            <p className="px-3 py-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Enterprise Modules
            </p>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-xs transition-all relative ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                } ${collapsed ? 'justify-center' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}

                {!collapsed && item.badge !== null && (
                  <span
                    className={`ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-blue-400 border border-slate-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Profile Footer */}
      <div className="p-3 border-t border-slate-800 bg-slate-900/90">
        <div className={`p-2 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
          <img
            src={user.avatar}
            alt={user.name}
            className="w-8 h-8 rounded-lg object-cover ring-2 ring-blue-500/30 shrink-0"
          />
          {!collapsed && (
            <div className="flex-1 min-w-0 overflow-hidden">
              <div className="flex items-center gap-1">
                <span className="font-semibold text-xs text-white truncate">{user.name}</span>
                <span
                  className={`px-1 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider ${
                    user.role === 'admin'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {user.role}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
            </div>
          )}
        </div>

        <button
          onClick={onLogout}
          className={`w-full mt-2 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors ${
            collapsed ? 'justify-center' : ''
          }`}
          title="Sign out of application"
        >
          <LogOut className="w-3.5 h-3.5" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};

