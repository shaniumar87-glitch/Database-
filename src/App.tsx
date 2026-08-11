/**
 * Muhammad Umar AI Database Analyzer
 * Enterprise React Application with Advanced Security, Role-Based Access, and Audit Logs.
 */

import React, { useState, useEffect } from 'react';
import { UserProfile, DatabaseRecord, IndustryType, AuditLog, RecordType, AppNotification } from './types';
import { 
  getStoredRecords, 
  saveStoredRecords, 
  saveAndSyncRecord,
  deleteAndSyncRecord,
  getStoredLogs, 
  addAuditLog, 
  getStoredIndustry, 
  saveStoredIndustry, 
  getStoredUser, 
  saveStoredUser, 
  resetToDefaultData 
} from './lib/storage';
import { exportToPDF, exportToExcel, parseCSVToRecords } from './lib/exportUtils';
import { getStoredSupabaseConfig, fetchRecordsFromSupabase, syncRecordToSupabase, deleteRecordFromSupabase } from './lib/supabase';

import { LoginPage } from './components/LoginPage';
import { Sidebar, NavTab } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { DashboardOverview } from './components/DashboardOverview';
import { DatabaseAnalyzer } from './components/DatabaseAnalyzer';
import { RecordsTable } from './components/RecordsTable';
import { RecordModal } from './components/RecordModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { ReportsAnalytics } from './components/ReportsAnalytics';
import { AIInsights } from './components/AIInsights';
import { AuditLogs } from './components/AuditLogs';
import { IndustrySettings } from './components/IndustrySettings';
import { ToastContainer, ToastMessage } from './components/Toast';

export default function App() {
  // User Authentication State
  const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());
  const [industry, setIndustry] = useState<IndustryType>(() => getStoredIndustry());

  // Dark Mode State
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('mu_dark_mode') === 'true';
  });

  // Session Time
  const [sessionStartTime, setSessionStartTime] = useState<number>(Date.now());
  const [sessionTimeStr, setSessionTimeStr] = useState<string>('0m active');

  // Notifications State
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-1',
      title: 'Enterprise Security Active',
      message: 'Role-based access controls and audit log stream online.',
      timestamp: 'Just now',
      type: 'security',
      read: false
    },
    {
      id: 'notif-2',
      title: 'Database Engine Initialized',
      message: 'Multi-sector presets loaded for Bank, Hospital, School, & Office.',
      timestamp: '1 min ago',
      type: 'info',
      read: false
    }
  ]);

  // Records & Logs State
  const [records, setRecords] = useState<DatabaseRecord[]>(() => getStoredRecords());
  const [logs, setLogs] = useState<AuditLog[]>(() => getStoredLogs());

  // Supabase Live Connection State
  const [isSupabaseConnected, setIsSupabaseConnected] = useState<boolean>(() => getStoredSupabaseConfig().isConnected);

  // Helper to fetch and sync live records directly from Supabase database
  const refreshFromSupabase = async () => {
    const config = getStoredSupabaseConfig();
    setIsSupabaseConnected(config.isConnected);

    if (config.isConnected) {
      try {
        const liveRecords = await fetchRecordsFromSupabase();
        if (liveRecords && liveRecords.length > 0) {
          setRecords(liveRecords);
          saveStoredRecords(liveRecords);
          return liveRecords;
        }
      } catch (err) {
        console.warn('Supabase fetch notice:', err);
      }
    }
    return null;
  };

  // Fetch live Supabase records on mount if connected
  useEffect(() => {
    const config = getStoredSupabaseConfig();
    setIsSupabaseConnected(config.isConnected);

    if (config.isConnected) {
      refreshFromSupabase().then(liveRecords => {
        if (liveRecords && liveRecords.length > 0) {
          addNotification('Supabase Live Data Sync', `Loaded ${liveRecords.length} live records from Supabase PostgreSQL database.`, 'success');
        }
      });
    }
  }, []);

  // Navigation State
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Search State
  const [globalSearch, setGlobalSearch] = useState('');

  // Modals State
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DatabaseRecord | null>(null);
  const [modalDefaultRecordType, setModalDefaultRecordType] = useState<RecordType>('customer');

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState<DatabaseRecord | null>(null);

  // Toast Notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Dark mode effect
  useEffect(() => {
    localStorage.setItem('mu_dark_mode', darkMode ? 'true' : 'false');
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Session timer ticker
  useEffect(() => {
    const timer = setInterval(() => {
      const elapsedMs = Date.now() - sessionStartTime;
      const mins = Math.floor(elapsedMs / 60000);
      setSessionTimeStr(`${mins}m active`);
    }, 15000);
    return () => clearInterval(timer);
  }, [sessionStartTime]);

  const addNotification = (title: string, message: string, type: 'info' | 'success' | 'warning' | 'security' = 'info') => {
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      title,
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type,
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const addToast = (type: 'success' | 'error' | 'info', message: string) => {
    const newToast: ToastMessage = {
      id: Date.now().toString(),
      type,
      message
    };
    setToasts(prev => [...prev, newToast]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== newToast.id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Sync state to local storage on changes
  useEffect(() => {
    saveStoredRecords(records);
  }, [records]);

  useEffect(() => {
    saveStoredIndustry(industry);
  }, [industry]);

  useEffect(() => {
    saveStoredUser(user);
  }, [user]);

  // CSV File upload listener
  useEffect(() => {
    (window as any).__onCSVUpload = (file: File, targetType?: RecordType) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        if (text) {
          const parsed = parseCSVToRecords(text, targetType || 'customer');
          if (parsed.length > 0) {
            setRecords(prev => {
              const updated = [...prev, ...parsed];
              saveStoredRecords(updated);
              return updated;
            });
            // Sync imported records to Supabase
            parsed.forEach(r => {
              syncRecordToSupabase(r).catch(e => console.warn('Supabase CSV sync notice:', e));
            });
            addAuditLog('CREATE', `Imported ${parsed.length} records via CSV file: ${file.name}`, user?.name || 'Operator');
            addNotification('CSV Import Complete', `Added ${parsed.length} new records from ${file.name}`, 'success');
            refreshLogs();
            addToast('success', `Imported ${parsed.length} records from ${file.name}!`);
          } else {
            addToast('error', 'Could not parse records from CSV file. Please check format.');
          }
        }
      };
      reader.readAsText(file);
    };
  }, [user]);

  const refreshLogs = () => {
    setLogs(getStoredLogs());
  };

  // Handle Login
  const handleLogin = (newUser: UserProfile, selectedIndustry: IndustryType) => {
    setUser(newUser);
    setIndustry(selectedIndustry);
    setSessionStartTime(Date.now());
    addAuditLog('LOGIN', `${newUser.role.toUpperCase()} security session initiated`, newUser.name);
    addNotification('User Signed In', `${newUser.name} authenticated as ${newUser.role.toUpperCase()}`, 'security');
    refreshLogs();
    addToast('success', `Welcome back, ${newUser.name}! Signed in as ${newUser.role.toUpperCase()}.`);
  };

  // Handle Logout
  const handleLogout = () => {
    if (user) {
      addAuditLog('LOGIN', `User signed out of system`, user.name);
      refreshLogs();
    }
    setUser(null);
    addToast('info', 'Signed out successfully.');
  };

  // Handle Industry Change
  const handleIndustryChange = (newIndustry: IndustryType) => {
    setIndustry(newIndustry);
    addAuditLog('SETTINGS', `Switched sector environment to ${newIndustry.toUpperCase()}`, user?.name || 'User');
    addNotification('Sector Preset Updated', `Environment set to ${newIndustry.toUpperCase()}`, 'info');
    refreshLogs();
    addToast('info', `Environment set to ${newIndustry.toUpperCase()} preset.`);
  };

  // Open modal with explicit default record type
  const handleOpenAddModalWithType = (type?: RecordType) => {
    setEditingRecord(null);
    setModalDefaultRecordType(type || 'customer');
    setIsRecordModalOpen(true);
  };

  // Handle Save Record (Create or Update)
  const handleSaveRecord = async (record: DatabaseRecord) => {
    const isEdit = records.some(r => r.id === record.id);
    const recType = record.recordType || 'customer';
    const isCustomer = recType === 'customer';
    const config = getStoredSupabaseConfig();

    // 1. Immediately update local state & local storage
    const existingIdx = records.findIndex(r => r.id === record.id);
    let updatedList: DatabaseRecord[];
    if (existingIdx >= 0) {
      updatedList = [...records];
      updatedList[existingIdx] = record;
    } else {
      updatedList = [record, ...records];
    }
    setRecords(updatedList);
    saveStoredRecords(updatedList);

    // 2. Perform live Supabase insert/update if connected
    if (config.isConnected) {
      const syncRes = await syncRecordToSupabase(record);

      if (syncRes.success) {
        addToast('success', `${isCustomer ? 'Customer' : 'Record'} ${record.id} successfully ${isEdit ? 'updated in' : 'inserted into'} Supabase customers table!`);
        addAuditLog(isEdit ? 'UPDATE' : 'CREATE', `${isEdit ? 'Updated' : 'Inserted'} ${recType} ${record.id} (${record.fullName}) in Supabase database`, user?.name || 'Operator', record.id);
        addNotification('Supabase DB Sync', `${record.fullName} (${record.id}) saved to Supabase`, 'success');

        // Refresh list automatically from Supabase
        await refreshFromSupabase();
      } else {
        addToast('error', `Supabase Error: ${syncRes.error || 'Failed to save to database'}`);
        addAuditLog('SECURITY', `Failed Supabase save for ${record.id}: ${syncRes.error}`, user?.name || 'Operator', record.id);
        addNotification('Database Error', `Failed to insert/update ${record.id} in Supabase: ${syncRes.error}`, 'warning');
      }
    } else {
      addToast('info', `${isCustomer ? 'Customer' : 'Record'} ${record.id} saved locally. Connect Supabase in Settings for live cloud database sync.`);
      addAuditLog(isEdit ? 'UPDATE' : 'CREATE', `Saved ${record.id} (${record.fullName}) in local storage`, user?.name || 'Operator', record.id);
    }

    refreshLogs();
  };

  // Handle Delete Single Record
  const handleConfirmDelete = async (recordId: string) => {
    const recToDelete = records.find(r => r.id === recordId);
    const recType = recToDelete?.recordType || 'customer';
    const isCustomer = recType === 'customer';
    const config = getStoredSupabaseConfig();

    // 1. Update local state
    const updatedList = records.filter(r => r.id !== recordId);
    setRecords(updatedList);
    saveStoredRecords(updatedList);

    // 2. Perform live Supabase deletion
    if (config.isConnected) {
      const delRes = await deleteRecordFromSupabase(recordId, recType);

      if (delRes.success) {
        addToast('success', `${isCustomer ? 'Customer' : 'Record'} ${recordId} deleted from Supabase database!`);
        addAuditLog('DELETE', `Deleted ${recordId} (${recToDelete?.fullName || ''}) from Supabase`, user?.name || 'Admin', recordId);
        addNotification('Record Deleted', `Removed ${recordId} from Supabase database`, 'warning');

        // Refresh list automatically from Supabase
        await refreshFromSupabase();
      } else {
        addToast('error', `Failed to delete from Supabase: ${delRes.error || 'Delete error'}`);
        addAuditLog('SECURITY', `Failed Supabase delete for ${recordId}: ${delRes.error}`, user?.name || 'Admin', recordId);
      }
    } else {
      addToast('error', `Record ${recordId} deleted locally.`);
      addAuditLog('DELETE', `Deleted ${recordId} from local storage`, user?.name || 'Admin', recordId);
    }

    refreshLogs();
  };

  // Handle Bulk Delete
  const handleBulkDelete = (recordIds: string[]) => {
    const recsToDelete = records.filter(r => recordIds.includes(r.id));
    const updated = records.filter(r => !recordIds.includes(r.id));
    saveStoredRecords(updated);
    setRecords(updated);

    // Sync bulk deletions with Supabase
    recsToDelete.forEach(r => {
      deleteRecordFromSupabase(r.id, r.recordType).catch(e => console.warn('Supabase bulk delete notice:', e));
    });

    addAuditLog('DELETE', `Bulk deleted ${recordIds.length} records: [${recordIds.join(', ')}]`, user?.name || 'Admin');
    addNotification('Bulk Deletion', `Removed ${recordIds.length} records from index`, 'warning');
    refreshLogs();
    addToast('error', `${recordIds.length} records deleted.`);
  };

  // Handle Reset Data
  const handleResetData = () => {
    const def = resetToDefaultData();
    setRecords(def);
    refreshLogs();
    addNotification('Database Reset', 'Factory sample dataset restored', 'warning');
    addToast('info', 'Database reset to default sample dataset.');
  };

  // Handle Import JSON
  const handleImportData = (importedRecords: DatabaseRecord[]) => {
    setRecords(importedRecords);
    addAuditLog('CREATE', `Imported ${importedRecords.length} records from JSON backup file`, user?.name || 'Admin');
    addNotification('Backup Restored', `Successfully loaded ${importedRecords.length} records from backup`, 'success');
    refreshLogs();
    addToast('success', `Imported ${importedRecords.length} records successfully.`);
  };

  // Export handlers
  const handleExportPDF = (customRecords?: DatabaseRecord[]) => {
    const list = customRecords || records;
    exportToPDF(list, `Muhammad Umar AI DB Analyzer Report - ${industry.toUpperCase()}`);
    addAuditLog('EXPORT', `Exported ${list.length} records to PDF document`, user?.name || 'Operator');
    addNotification('PDF Export Generated', `Exported ${list.length} records to PDF document`, 'info');
    refreshLogs();
    addToast('success', `Exported ${list.length} records to PDF!`);
  };

  const handleExportExcel = (customRecords?: DatabaseRecord[]) => {
    const list = customRecords || records;
    exportToExcel(list, `Muhammad_Umar_AI_DB_${industry}_${Date.now()}.xlsx`);
    addAuditLog('EXPORT', `Exported ${list.length} records to Excel spreadsheet`, user?.name || 'Operator');
    addNotification('Excel Export Generated', `Exported ${list.length} records to Excel spreadsheet`, 'info');
    refreshLogs();
    addToast('success', `Exported ${list.length} records to Excel!`);
  };

  // If not logged in, render LoginPage
  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  // Active View Title mapping
  const viewTitles: Record<NavTab, string> = {
    dashboard: user.role === 'admin' ? 'Admin Executive Dashboard' : user.role === 'manager' ? 'Manager Operations Console' : 'Staff Workspace Dashboard',
    'db-analyzer': 'AI Database Structure Analyzer & Row Count Inspector',
    customers: 'Customer Management Module',
    employees: 'Employee Management Module',
    banks: 'Bank Accounts Management Module',
    offices: 'Office Assets & Facilities Management',
    inventory: 'Inventory & Stock Management',
    financials: 'Financial Reports & Ledger Module',
    analytics: 'Analytics & Visual Data Trends',
    security: 'Security, Audit Logs & 2FA Controls',
    settings: 'System Settings, Supabase DB & Users',
    records: 'All Enterprise Database Index'
  };

  return (
    <div className={`min-h-screen flex text-slate-900 dark:text-slate-100 font-sans antialiased transition-colors ${
      darkMode ? 'bg-slate-950 dark' : 'bg-slate-100'
    }`}>
      
      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* Desktop Sidebar */}
      <div className="hidden md:flex shrink-0">
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          user={user}
          onLogout={handleLogout}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          recordsCount={records.length}
        />
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          ></div>
          <div className="relative z-10 w-72 bg-slate-900 h-full">
            <Sidebar
              activeTab={activeTab}
              onTabChange={(tab) => {
                setActiveTab(tab);
                setMobileMenuOpen(false);
              }}
              user={user}
              onLogout={handleLogout}
              collapsed={false}
              onToggleCollapse={() => {}}
              recordsCount={records.length}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Top Header Navbar */}
        <Navbar
          currentTitle={viewTitles[activeTab]}
          industry={industry}
          onIndustryChange={handleIndustryChange}
          user={user}
          searchQuery={globalSearch}
          onSearchChange={(q) => {
            setGlobalSearch(q);
            if (activeTab !== 'customers' && activeTab !== 'employees' && activeTab !== 'accounts' && activeTab !== 'transactions' && activeTab !== 'records') {
              setActiveTab('records');
            }
          }}
          onOpenAddModal={() => handleOpenAddModalWithType('customer')}
          onExportPDF={() => handleExportPDF()}
          onExportExcel={() => handleExportExcel()}
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          notifications={notifications}
          onClearNotifications={() => setNotifications([])}
          onMarkNotificationRead={(id) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))}
          sessionTime={sessionTimeStr}
          isSupabaseConnected={isSupabaseConnected}
          onNavigateToSettings={() => setActiveTab('settings')}
        />

        {/* View Content Body */}
        <main className="p-4 md:p-8 flex-1">
          {activeTab === 'dashboard' && (
            <DashboardOverview
              records={records}
              user={user}
              industry={industry}
              onNavigateToRecords={() => setActiveTab('records')}
              onNavigateToReports={() => setActiveTab('analytics')}
              onNavigateToSettings={() => setActiveTab('settings')}
              onNavigateToAnalyzer={() => setActiveTab('db-analyzer')}
              onOpenAddModal={() => handleOpenAddModalWithType('customer')}
              onExportPDF={() => handleExportPDF()}
              onExportExcel={() => handleExportExcel()}
              onSelectRecord={(r) => {
                setEditingRecord(r);
                if (r.recordType) setActiveTab(r.recordType as any);
                else setActiveTab('records');
              }}
            />
          )}

          {activeTab === 'db-analyzer' && (
            <DatabaseAnalyzer
              user={user}
              onNavigateToSettings={() => setActiveTab('settings')}
              onExportPDF={() => handleExportPDF()}
              onExportExcel={() => handleExportExcel()}
            />
          )}

          {activeTab === 'customers' && (
            <RecordsTable
              records={records}
              user={user}
              industry={industry}
              globalSearchQuery={globalSearch}
              filterRecordType="customer"
              titleOverride="Customer Management"
              defaultAddType="customer"
              onRefreshSupabase={refreshFromSupabase}
              onOpenAddModal={() => handleOpenAddModalWithType('customer')}
              onOpenEditModal={(r) => {
                setEditingRecord(r);
                setIsRecordModalOpen(true);
              }}
              onOpenDeleteModal={(r) => {
                setDeletingRecord(r);
                setIsDeleteModalOpen(true);
              }}
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              onBulkDelete={handleBulkDelete}
            />
          )}

          {activeTab === 'employees' && (
            <RecordsTable
              records={records}
              user={user}
              industry={industry}
              globalSearchQuery={globalSearch}
              filterRecordType="employee"
              titleOverride="Employee Management"
              defaultAddType="employee"
              onOpenAddModal={() => handleOpenAddModalWithType('employee')}
              onOpenEditModal={(r) => {
                setEditingRecord(r);
                setIsRecordModalOpen(true);
              }}
              onOpenDeleteModal={(r) => {
                setDeletingRecord(r);
                setIsDeleteModalOpen(true);
              }}
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              onBulkDelete={handleBulkDelete}
            />
          )}

          {activeTab === 'banks' && (
            <RecordsTable
              records={records}
              user={user}
              industry={industry}
              globalSearchQuery={globalSearch}
              filterRecordType="account"
              titleOverride="Bank Accounts Management"
              defaultAddType="account"
              onOpenAddModal={() => handleOpenAddModalWithType('account')}
              onOpenEditModal={(r) => {
                setEditingRecord(r);
                setIsRecordModalOpen(true);
              }}
              onOpenDeleteModal={(r) => {
                setDeletingRecord(r);
                setIsDeleteModalOpen(true);
              }}
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              onBulkDelete={handleBulkDelete}
            />
          )}

          {activeTab === 'offices' && (
            <RecordsTable
              records={records}
              user={user}
              industry={industry}
              globalSearchQuery={globalSearch}
              filterRecordType="office"
              titleOverride="Office Assets & Facilities"
              defaultAddType="office"
              onOpenAddModal={() => handleOpenAddModalWithType('office')}
              onOpenEditModal={(r) => {
                setEditingRecord(r);
                setIsRecordModalOpen(true);
              }}
              onOpenDeleteModal={(r) => {
                setDeletingRecord(r);
                setIsDeleteModalOpen(true);
              }}
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              onBulkDelete={handleBulkDelete}
            />
          )}

          {activeTab === 'inventory' && (
            <RecordsTable
              records={records}
              user={user}
              industry={industry}
              globalSearchQuery={globalSearch}
              filterRecordType="inventory"
              titleOverride="Inventory & Stock Management"
              defaultAddType="inventory"
              onOpenAddModal={() => handleOpenAddModalWithType('inventory')}
              onOpenEditModal={(r) => {
                setEditingRecord(r);
                setIsRecordModalOpen(true);
              }}
              onOpenDeleteModal={(r) => {
                setDeletingRecord(r);
                setIsDeleteModalOpen(true);
              }}
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              onBulkDelete={handleBulkDelete}
            />
          )}

          {activeTab === 'financials' && (
            <RecordsTable
              records={records}
              user={user}
              industry={industry}
              globalSearchQuery={globalSearch}
              filterRecordType="financial"
              titleOverride="Financial Ledger & Reports"
              defaultAddType="financial"
              onOpenAddModal={() => handleOpenAddModalWithType('financial')}
              onOpenEditModal={(r) => {
                setEditingRecord(r);
                setIsRecordModalOpen(true);
              }}
              onOpenDeleteModal={(r) => {
                setDeletingRecord(r);
                setIsDeleteModalOpen(true);
              }}
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              onBulkDelete={handleBulkDelete}
            />
          )}

          {activeTab === 'analytics' && (
            <ReportsAnalytics
              records={records}
              industry={industry}
              onExportPDF={() => handleExportPDF()}
              onExportExcel={() => handleExportExcel()}
            />
          )}

          {activeTab === 'security' && (
            <AuditLogs logs={logs} />
          )}

          {activeTab === 'records' && (
            <RecordsTable
              records={records}
              user={user}
              industry={industry}
              globalSearchQuery={globalSearch}
              titleOverride="All Database Index"
              onRefreshSupabase={refreshFromSupabase}
              onOpenAddModal={() => handleOpenAddModalWithType('customer')}
              onOpenEditModal={(r) => {
                setEditingRecord(r);
                setIsRecordModalOpen(true);
              }}
              onOpenDeleteModal={(r) => {
                setDeletingRecord(r);
                setIsDeleteModalOpen(true);
              }}
              onExportPDF={handleExportPDF}
              onExportExcel={handleExportExcel}
              onBulkDelete={handleBulkDelete}
            />
          )}

          {activeTab === 'settings' && (
            <IndustrySettings
              currentIndustry={industry}
              onIndustryChange={handleIndustryChange}
              onResetData={handleResetData}
              records={records}
              onImportData={handleImportData}
              user={user}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode(!darkMode)}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="p-4 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 flex flex-col sm:flex-row justify-between items-center gap-2">
          <div>
            <strong>Muhammad Umar AI Database Analyzer</strong> • Enterprise Security Build v3.6
          </div>
          <div>
            Developer: <strong>Muhammad Umar</strong> • Phone: 03152643791 • Azizabad, Karachi, Pakistan
          </div>
        </footer>

      </div>

      {/* Add / Edit Record Modal */}
      <RecordModal
        isOpen={isRecordModalOpen}
        onClose={() => {
          setIsRecordModalOpen(false);
          setEditingRecord(null);
        }}
        onSave={handleSaveRecord}
        editingRecord={editingRecord}
        industry={industry}
        existingCount={records.length}
        defaultRecordType={modalDefaultRecordType}
      />

      {/* Delete Record Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        record={deletingRecord}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeletingRecord(null);
        }}
        onConfirm={handleConfirmDelete}
      />

    </div>
  );
}
