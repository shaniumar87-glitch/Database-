import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Stethoscope, 
  GraduationCap, 
  Briefcase, 
  RefreshCw, 
  Download, 
  Upload, 
  ShieldAlert,
  CheckCircle,
  Database,
  Link,
  Server,
  FileCode,
  Check,
  XCircle,
  Zap,
  Users,
  ShieldCheck,
  UserPlus,
  Trash2,
  Lock,
  Moon,
  Sun,
  Clock,
  UserCheck
} from 'lucide-react';
import { IndustryType, DatabaseRecord, UserProfile, Role, UserAccount } from '../types';
import { 
  getStoredSupabaseConfig, 
  saveSupabaseConfig, 
  testSupabaseConnection, 
  GENERATED_SUPABASE_SQL,
  GENERATED_RLS_POLICIES_SQL,
  syncRecordToSupabase,
  checkSupabaseTablesStatus,
  TableStatus,
  normalizeSupabaseUrl,
  normalizeSupabaseAnonKey
} from '../lib/supabase';

interface IndustrySettingsProps {
  currentIndustry: IndustryType;
  onIndustryChange: (ind: IndustryType) => void;
  onResetData: () => void;
  records: DatabaseRecord[];
  onImportData: (records: DatabaseRecord[]) => void;
  user: UserProfile;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

type SettingsTab = 'developer' | 'users' | 'supabase' | 'security' | 'backup';

export const IndustrySettings: React.FC<IndustrySettingsProps> = ({
  currentIndustry,
  onIndustryChange,
  onResetData,
  records,
  onImportData,
  user,
  darkMode,
  onToggleDarkMode
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('developer');
  const [importedStatus, setImportedStatus] = useState<string>('');

  // Supabase state
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncProgress, setSyncProgress] = useState('');
  const [tableStatuses, setTableStatuses] = useState<TableStatus[] | null>(null);
  const [isVerifyingTables, setIsVerifyingTables] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedRlsSql, setCopiedRlsSql] = useState(false);
  const [showSqlViewer, setShowSqlViewer] = useState(false);
  const [activeSqlTab, setActiveSqlTab] = useState<'rls' | 'full'>('rls');

  // User Management state
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<Role>('staff');
  const [newUserDept, setNewUserDept] = useState('Operations');
  const [userMgmtMsg, setUserMgmtMsg] = useState('');

  // Security policy settings
  const [sessionTimeout, setSessionTimeout] = useState('30');
  const [requireSpecialChar, setRequireSpecialChar] = useState(true);

  useEffect(() => {
    const config = getStoredSupabaseConfig();
    setSupabaseUrl(config.url);
    setSupabaseAnonKey(config.anonKey);

    // Load registered users from localStorage or set defaults
    const storedUsers = localStorage.getItem('mu_registered_users');
    if (storedUsers) {
      try {
        setUsersList(JSON.parse(storedUsers));
      } catch (e) {
        initDefaultUsers();
      }
    } else {
      initDefaultUsers();
    }
  }, []);

  const initDefaultUsers = () => {
    const defaults: UserAccount[] = [
      {
        id: 'USR-ADMIN-1',
        name: 'Muhammad Umar',
        email: 'admin@mu-analyzer.com',
        role: 'admin',
        department: 'Executive Oversight',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
        createdAt: '2026-08-01',
        lastLogin: '2026-08-05 08:30 AM',
        status: 'active'
      },
      {
        id: 'USR-MGR-1',
        name: 'Ayesha Khan',
        email: 'manager@mu-analyzer.com',
        role: 'manager',
        department: 'Operations & Verification',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
        createdAt: '2026-08-02',
        lastLogin: '2026-08-05 09:15 AM',
        status: 'active'
      },
      {
        id: 'USR-STF-1',
        name: 'Bilal Ahmed',
        email: 'staff@mu-analyzer.com',
        role: 'staff',
        department: 'Customer Service',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
        createdAt: '2026-08-03',
        lastLogin: '2026-08-05 10:00 AM',
        status: 'active'
      }
    ];
    setUsersList(defaults);
    localStorage.setItem('mu_registered_users', JSON.stringify(defaults));
  };

  const saveUsersToStorage = (updated: UserAccount[]) => {
    setUsersList(updated);
    localStorage.setItem('mu_registered_users', JSON.stringify(updated));
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail) return;

    const newUserObj: UserAccount = {
      id: `USR-${Date.now().toString().slice(-4)}`,
      name: newUserName,
      email: newUserEmail,
      role: newUserRole,
      department: newUserDept,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
      createdAt: new Date().toISOString().split('T')[0],
      lastLogin: 'Never',
      status: 'active'
    };

    const updated = [newUserObj, ...usersList];
    saveUsersToStorage(updated);
    setNewUserName('');
    setNewUserEmail('');
    setUserMgmtMsg(`User ${newUserName} created successfully with role ${newUserRole.toUpperCase()}!`);
    setTimeout(() => setUserMgmtMsg(''), 3000);
  };

  const handleChangeRole = (userId: string, newRole: Role) => {
    const updated = usersList.map(u => u.id === userId ? { ...u, role: newRole } : u);
    saveUsersToStorage(updated);
    setUserMgmtMsg('User role updated successfully.');
    setTimeout(() => setUserMgmtMsg(''), 3000);
  };

  const handleToggleUserStatus = (userId: string) => {
    const updated = usersList.map(u => {
      if (u.id === userId) {
        return { ...u, status: u.status === 'active' ? 'suspended' : 'active' as 'active' | 'suspended' };
      }
      return u;
    });
    saveUsersToStorage(updated);
  };

  const handleDeleteUser = (userId: string) => {
    const updated = usersList.filter(u => u.id !== userId);
    saveUsersToStorage(updated);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    const cleanUrl = normalizeSupabaseUrl(supabaseUrl);
    const cleanKey = normalizeSupabaseAnonKey(supabaseAnonKey);
    setSupabaseUrl(cleanUrl);
    setSupabaseAnonKey(cleanKey);

    const result = await testSupabaseConnection(cleanUrl, cleanKey);
    setTestResult(result);
    setIsTesting(false);
    if (result.success) {
      saveSupabaseConfig(cleanUrl, cleanKey);
    }
  };

  const handleSaveSupabaseCredentials = () => {
    const cleanUrl = normalizeSupabaseUrl(supabaseUrl);
    const cleanKey = normalizeSupabaseAnonKey(supabaseAnonKey);
    setSupabaseUrl(cleanUrl);
    setSupabaseAnonKey(cleanKey);

    saveSupabaseConfig(cleanUrl, cleanKey);
    setTestResult({ success: true, message: `Database Connection Credentials Saved (${cleanUrl})!` });
  };

  const handleVerifyTables = async () => {
    setIsVerifyingTables(true);
    const statuses = await checkSupabaseTablesStatus();
    setTableStatuses(statuses);
    setIsVerifyingTables(false);
  };

  const handleCopySqlSchema = () => {
    navigator.clipboard.writeText(GENERATED_SUPABASE_SQL);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const handleCopyRlsSql = () => {
    navigator.clipboard.writeText(GENERATED_RLS_POLICIES_SQL);
    setCopiedRlsSql(true);
    setTimeout(() => setCopiedRlsSql(false), 3000);
  };

  const handleDownloadSqlSchema = () => {
    const blob = new Blob([GENERATED_SUPABASE_SQL], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Muhammad_Umar_AI_DB_Supabase_Schema.sql`;
    a.click();
  };

  const handleDownloadRlsSql = () => {
    const blob = new Blob([GENERATED_RLS_POLICIES_SQL], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Muhammad_Umar_AI_DB_Supabase_RLS_Policies.sql`;
    a.click();
  };

  const handleSyncAllToSupabase = async () => {
    if (!supabaseUrl || !supabaseAnonKey) {
      setTestResult({ success: false, message: 'Please set up Supabase credentials first.' });
      return;
    }
    setIsSyncingAll(true);
    setSyncProgress('Beginning database synchronization...');
    let successCount = 0;

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      setSyncProgress(`Syncing record ${i + 1} of ${records.length} (${rec.id})...`);
      const ok = await syncRecordToSupabase(rec);
      if (ok.success) successCount++;
    }

    setIsSyncingAll(false);
    setSyncProgress(`Completed! ${successCount} of ${records.length} records successfully written to Supabase.`);
  };

  const handleExportJson = () => {
    const dataStr = JSON.stringify(records, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Muhammad_Umar_AI_DB_${currentIndustry}_Backup.json`;
    link.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id && parsed[0].fullName) {
          onImportData(parsed);
          setImportedStatus(`Successfully imported ${parsed.length} records!`);
        } else {
          setImportedStatus('Error: Invalid JSON database structure.');
        }
      } catch (err) {
        setImportedStatus('Error parsing JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-5xl space-y-6">
      
      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <button
          onClick={() => setActiveTab('developer')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'developer'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Developer & System</span>
        </button>

        {user.role === 'admin' && (
          <button
            onClick={() => setActiveTab('users')}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              activeTab === 'users'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>User Management</span>
          </button>
        )}

        <button
          onClick={() => setActiveTab('supabase')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'supabase'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Supabase DB Config</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'security'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>Security & Sessions</span>
        </button>

        <button
          onClick={() => setActiveTab('backup')}
          className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            activeTab === 'backup'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>Backup & Reset</span>
        </button>
      </div>

      {/* TAB 1: DEVELOPER & SYSTEM BRANDING */}
      {activeTab === 'developer' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 md:p-8 rounded-3xl border border-slate-800 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="px-2.5 py-1 bg-blue-600 text-white text-[10px] font-bold uppercase tracking-wider rounded-md">
                  Lead Systems Developer
                </span>
                <h2 className="text-2xl font-bold text-white mt-2">Muhammad Umar</h2>
                <p className="text-xs text-blue-200">Muhammad Umar AI Database Analyzer Engine</p>
              </div>
              <div className="hidden sm:block text-right">
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/80 px-3 py-1.5 rounded-full border border-emerald-800">
                  Verified Enterprise Build v3.5
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-800/80 text-xs text-slate-300">
              <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider block mb-0.5">Phone Number</span>
                <span className="font-semibold text-white">03152643791</span>
              </div>
              <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider block mb-0.5">Email Address</span>
                <span className="font-semibold text-white">shaniumar87@gmail.com</span>
              </div>
              <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider block mb-0.5">Physical Address</span>
                <span className="font-semibold text-white">Azizabad, Karachi, Pakistan</span>
              </div>
            </div>
          </div>

          {/* Sector Preset Box */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Active Sector Preset Template</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch sector presets to tailor field naming conventions and department dropdown options.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { id: 'bank', title: 'Banking & Financial Services', desc: 'Accounts, Loans, Compliance, Customer Care, Treasury', icon: Building2 },
                { id: 'hospital', title: 'Healthcare & Hospitals', desc: 'OPD, Cardiology, ICU, Emergency, Administration', icon: Stethoscope },
                { id: 'school', title: 'Educational Institutions', desc: 'Student Affairs, Academics, Finance, Science Dept', icon: GraduationCap },
                { id: 'office', title: 'Corporate Offices & IT', desc: 'HR, Software Engineering, Marketing, Operations', icon: Briefcase }
              ].map((ind) => {
                const Icon = ind.icon;
                const isSelected = currentIndustry === ind.id;
                return (
                  <div
                    key={ind.id}
                    onClick={() => onIndustryChange(ind.id as IndustryType)}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-4 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 shadow-md ring-2 ring-blue-600/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className={`p-3 rounded-xl shrink-0 ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">{ind.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{ind.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER MANAGEMENT (ADMIN ONLY) */}
      {activeTab === 'users' && user.role === 'admin' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" /> System Accounts & Role Access
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage registered users, update permissions (Admin, Manager, Staff), or suspend access.
                </p>
              </div>
            </div>

            {userMgmtMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold rounded-xl">
                {userMgmtMsg}
              </div>
            )}

            {/* Add User Form */}
            <form onSubmit={handleAddUser} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
              <h4 className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-blue-600" /> Provision New User Account
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="py-2 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  required
                />
                <input
                  type="email"
                  placeholder="user@mu-analyzer.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="py-2 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  required
                />
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as Role)}
                  className="py-2 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                >
                  <option value="staff">Staff Officer</option>
                  <option value="manager">Operations Manager</option>
                  <option value="admin">System Administrator</option>
                </select>
                <button
                  type="submit"
                  className="py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all"
                >
                  Create User
                </button>
              </div>
            </form>

            {/* Users Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 uppercase tracking-wider text-[10px] font-bold">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Last Login</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <img src={u.avatar} alt="" className="w-7 h-7 rounded-full object-cover" />
                        <div>
                          <p>{u.name}</p>
                          <p className="text-[10px] text-slate-400 font-normal">{u.email}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          onChange={(e) => handleChangeRole(u.id, e.target.value as Role)}
                          className="py-1 px-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-blue-600 dark:text-blue-400"
                        >
                          <option value="admin">ADMIN</option>
                          <option value="manager">MANAGER</option>
                          <option value="staff">STAFF</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{u.department}</td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{u.lastLogin}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.status === 'active' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleToggleUserStatus(u.id)}
                          className="text-xs text-slate-600 dark:text-slate-300 hover:underline"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="text-xs text-rose-600 hover:underline"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}

      {/* TAB 3: SUPABASE CLOUD DB */}
      {activeTab === 'supabase' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-blue-200 dark:border-slate-800 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 text-white rounded-2xl shadow-md shadow-blue-600/20">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Supabase Real Database Integration
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                    9 Tables Configured
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Connect your cloud Supabase PostgreSQL database and verify live schema tables.
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyRlsSql}
                className="py-2 px-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-xs"
                title="Copy RLS Policies SQL Script to fix permission denied errors"
              >
                {copiedRlsSql ? <Check className="w-4 h-4 text-emerald-300" /> : <ShieldCheck className="w-4 h-4" />}
                <span>{copiedRlsSql ? 'RLS Fix Copied!' : 'Copy RLS Fix Script'}</span>
              </button>
              <button
                onClick={handleCopySqlSchema}
                className="py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-xs"
              >
                {copiedSql ? <Check className="w-4 h-4" /> : <FileCode className="w-4 h-4" />}
                <span>{copiedSql ? 'Full DDL Copied!' : 'Copy Full Schema'}</span>
              </button>
              <button
                onClick={handleDownloadSqlSchema}
                className="py-2 px-3 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all"
              >
                <Download className="w-4 h-4 text-blue-400" />
                <span>Download SQL</span>
              </button>
            </div>
          </div>

          <div className="space-y-5">
            {/* Credentials Form */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Supabase Project URL
                </label>
                <input
                  type="text"
                  placeholder="https://your-project.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  className="w-full py-2.5 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Supabase Anon API Key
                </label>
                <input
                  type="password"
                  placeholder="eyJhY2Nlc3NfdG9rZW4iOi..."
                  value={supabaseAnonKey}
                  onChange={(e) => setSupabaseAnonKey(e.target.value)}
                  className="w-full py-2.5 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {testResult && (
              <div className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                testResult.success 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200' 
                  : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950 dark:text-rose-200'
              }`}>
                {testResult.success ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                <span>{testResult.message}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={handleTestConnection}
                disabled={isTesting}
                className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all disabled:opacity-50"
              >
                <Server className="w-4 h-4" />
                <span>{isTesting ? 'Testing Connection...' : 'Test Connection'}</span>
              </button>

              <button
                onClick={handleSaveSupabaseCredentials}
                className="py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-all"
              >
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Save Credentials</span>
              </button>

              <button
                onClick={handleVerifyTables}
                disabled={isVerifyingTables}
                className="py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isVerifyingTables ? 'animate-spin' : ''}`} />
                <span>{isVerifyingTables ? 'Verifying Tables...' : 'Verify All 9 Supabase Tables'}</span>
              </button>

              <button
                onClick={handleSyncAllToSupabase}
                disabled={isSyncingAll}
                className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all disabled:opacity-50"
              >
                <Zap className="w-4 h-4" />
                <span>{isSyncingAll ? 'Syncing Records...' : 'Push Local Records to Supabase'}</span>
              </button>
            </div>

            {syncProgress && (
              <p className="text-xs font-mono font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 p-2.5 rounded-xl border border-blue-100 dark:border-blue-900">
                {syncProgress}
              </p>
            )}

            {/* Table Existence Inspector */}
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-600" /> Supabase Database Schema Verification
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Inspector status for all 9 required PostgreSQL database tables:
                  </p>
                </div>
                <button
                  onClick={handleVerifyTables}
                  className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                >
                  Refresh Table Check
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  'customers',
                  'employees',
                  'bank_accounts',
                  'transactions',
                  'office_assets',
                  'inventory',
                  'financial_reports',
                  'reports',
                  'users'
                ].map((tableName) => {
                  const statusItem = tableStatuses?.find(st => st.name === tableName);
                  return (
                    <div
                      key={tableName}
                      className={`p-3 rounded-2xl border transition-all ${
                        statusItem?.isRlsRestricted
                          ? 'bg-amber-50/70 border-amber-300 dark:bg-amber-950/40 dark:border-amber-800'
                          : statusItem?.exists
                          ? 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800'
                          : statusItem?.exists === false
                          ? 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/40 dark:border-rose-900'
                          : 'bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {tableName}
                        </span>
                        {statusItem?.isRlsRestricted ? (
                          <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200 text-[10px] font-bold rounded-full flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-amber-600" /> RLS Restricted
                          </span>
                        ) : statusItem?.exists ? (
                          <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold rounded-full flex items-center gap-1">
                            <Check className="w-3 h-3" /> Live Exists
                          </span>
                        ) : statusItem?.exists === false ? (
                          <span className="px-2 py-0.5 bg-rose-100 dark:bg-rose-900/80 text-rose-800 dark:text-rose-300 text-[10px] font-bold rounded-full flex items-center gap-1">
                            <XCircle className="w-3 h-3" /> Missing
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold rounded-full">
                            Unverified
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {statusItem?.isRlsRestricted
                          ? 'Permission denied (RLS policy missing)'
                          : statusItem?.exists
                          ? `${statusItem.count ?? 0} records stored`
                          : statusItem?.error || 'Run SQL script to create table'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SQL Execution Guide & Direct Viewer */}
            <div className="p-5 bg-gradient-to-br from-blue-50/80 to-indigo-50/80 dark:from-slate-800 dark:to-slate-800/80 rounded-2xl border border-blue-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-blue-900 dark:text-blue-200 flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Supabase SQL Scripts & Permission Fix Guide
                </h4>
                <button
                  onClick={() => setShowSqlViewer(!showSqlViewer)}
                  className="text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline"
                >
                  {showSqlViewer ? 'Hide SQL Code' : 'View SQL Scripts'}
                </button>
              </div>

              <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 leading-relaxed">
                <p><strong>Fixing Permission Denied Errors:</strong> If you see "permission denied for table customers", click <button onClick={handleCopyRlsSql} className="text-amber-600 dark:text-amber-400 underline font-bold">Copy RLS Fix Script</button> and run it in Supabase SQL Editor.</p>
                <p><strong>Step 1:</strong> Go to your <strong>Supabase Dashboard</strong> &rarr; Select Project &rarr; Click <strong>SQL Editor</strong> &rarr; Click <strong>New Query</strong>.</p>
                <p><strong>Step 2:</strong> Paste the copied SQL script and click <strong>Run</strong> (CTRL + Enter). Grants public INSERT, SELECT, UPDATE, DELETE permissions immediately!</p>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs"
                >
                  <Link className="w-3.5 h-3.5" />
                  <span>Open Supabase Dashboard</span>
                </a>
                <button
                  onClick={handleCopyRlsSql}
                  className="py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
                >
                  {copiedRlsSql ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  <span>{copiedRlsSql ? 'RLS Fix Copied!' : 'Copy RLS Fix Script'}</span>
                </button>
                <button
                  onClick={handleCopySqlSchema}
                  className="py-1.5 px-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <FileCode className="w-3.5 h-3.5 text-blue-600" />}
                  <span>{copiedSql ? 'Full Schema Copied!' : 'Copy Full Schema'}</span>
                </button>
              </div>

              {showSqlViewer && (
                <div className="mt-4 pt-3 border-t border-blue-200 dark:border-slate-700">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setActiveSqlTab('rls')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                          activeSqlTab === 'rls'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        RLS Policies Fix SQL
                      </button>
                      <button
                        onClick={() => setActiveSqlTab('full')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                          activeSqlTab === 'full'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Full 9-Table DDL Schema
                      </button>
                    </div>

                    <button
                      onClick={activeSqlTab === 'rls' ? handleCopyRlsSql : handleCopySqlSchema}
                      className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-1"
                    >
                      {activeSqlTab === 'rls' ? (copiedRlsSql ? 'Copied RLS!' : 'Copy RLS Script') : (copiedSql ? 'Copied Full!' : 'Copy Full Script')}
                    </button>
                  </div>

                  <pre className="p-3 bg-slate-950 text-emerald-400 font-mono text-[11px] rounded-xl overflow-x-auto max-h-72 border border-slate-800">
                    {activeSqlTab === 'rls' ? GENERATED_RLS_POLICIES_SQL : GENERATED_SUPABASE_SQL}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SECURITY & SESSIONS */}
      {activeTab === 'security' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-blue-600" /> Security Policies & Theme Controls
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure session expiration timers, dark mode preferences, and authentication security rules.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs text-slate-900 dark:text-white">Dark Mode Interface</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Toggle dark canvas mode across all screens.</p>
              </div>
              <button
                onClick={onToggleDarkMode}
                className="py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
                <span>{darkMode ? 'Switch to Light' : 'Switch to Dark'}</span>
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs text-slate-900 dark:text-white">Auto Session Expiration Timeout</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Inactivity duration before requiring re-authentication.</p>
              </div>
              <select
                value={sessionTimeout}
                onChange={(e) => setSessionTimeout(e.target.value)}
                className="py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="15">15 Minutes</option>
                <option value="30">30 Minutes</option>
                <option value="60">60 Minutes</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: BACKUP & RESET */}
      {activeTab === 'backup' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Database Backup & Recovery</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Export complete database state as JSON or restore records from a saved backup file.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                  <Download className="w-4 h-4 text-blue-600" /> Export Database Backup
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Download all {records.length} stored records in JSON format.
                </p>
                <button
                  onClick={handleExportJson}
                  className="py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-all"
                >
                  Download JSON Backup
                </button>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-emerald-600" /> Restore / Import Records
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Upload a valid database `.json` backup file.
                </p>
                <label className="inline-block py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs cursor-pointer transition-all">
                  <span>Select Backup File</span>
                  <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
                </label>
                {importedStatus && (
                  <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1">{importedStatus}</p>
                )}
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          {user.role === 'admin' && (
            <div className="bg-rose-50/60 dark:bg-rose-950/40 p-6 rounded-3xl border border-rose-200 dark:border-rose-900 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-rose-600" /> Danger Zone
                </h2>
                <p className="text-xs text-rose-700 dark:text-rose-300">
                  Resetting database will clear custom modifications and reload default sample records.
                </p>
              </div>

              <button
                onClick={onResetData}
                className="py-2.5 px-5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reset to Factory Sample Dataset</span>
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
