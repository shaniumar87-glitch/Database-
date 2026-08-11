import { DatabaseRecord, AuditLog, IndustryType, UserProfile } from '../types';
import { INITIAL_RECORDS } from '../data/initialData';
import { syncRecordToSupabase, deleteRecordFromSupabase } from './supabase';

const RECORDS_KEY = 'sda_database_records';
const LOGS_KEY = 'sda_audit_logs';
const INDUSTRY_KEY = 'sda_selected_industry';
const USER_KEY = 'sda_current_user';

export const getStoredRecords = (): DatabaseRecord[] => {
  try {
    const data = localStorage.getItem(RECORDS_KEY);
    if (!data) {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(INITIAL_RECORDS));
      return INITIAL_RECORDS;
    }
    return JSON.parse(data);
  } catch (err) {
    console.error('Failed to parse records from storage', err);
    return INITIAL_RECORDS;
  }
};

export const saveStoredRecords = (records: DatabaseRecord[]): void => {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch (err) {
    console.error('Failed to save records to storage', err);
  }
};

export const saveAndSyncRecord = async (record: DatabaseRecord, currentRecords: DatabaseRecord[]): Promise<DatabaseRecord[]> => {
  const existingIdx = currentRecords.findIndex(r => r.id === record.id);
  let updatedList: DatabaseRecord[];
  
  if (existingIdx >= 0) {
    updatedList = [...currentRecords];
    updatedList[existingIdx] = record;
  } else {
    updatedList = [record, ...currentRecords];
  }

  saveStoredRecords(updatedList);
  // Asynchronously attempt Supabase sync
  syncRecordToSupabase(record).catch(e => console.warn('Supabase sync background notice:', e));

  return updatedList;
};

export const deleteAndSyncRecord = async (id: string, recordType: any, currentRecords: DatabaseRecord[]): Promise<DatabaseRecord[]> => {
  const updatedList = currentRecords.filter(r => r.id !== id);
  saveStoredRecords(updatedList);
  // Asynchronously attempt Supabase delete
  deleteRecordFromSupabase(id, recordType).catch(e => console.warn('Supabase delete background notice:', e));

  return updatedList;
};

export const getStoredLogs = (): AuditLog[] => {
  try {
    const data = localStorage.getItem(LOGS_KEY);
    if (!data) {
      const defaultLogs: AuditLog[] = [
        {
          id: 'LOG-101',
          action: 'LOGIN',
          description: 'Admin user logged into Smart Database Analyzer',
          performedBy: 'System Admin',
          timestamp: new Date().toISOString()
        },
        {
          id: 'LOG-100',
          action: 'CREATE',
          description: 'Database initialized with seed records',
          performedBy: 'System Initialization',
          timestamp: new Date(Date.now() - 3600000).toISOString()
        }
      ];
      localStorage.setItem(LOGS_KEY, JSON.stringify(defaultLogs));
      return defaultLogs;
    }
    return JSON.parse(data);
  } catch (err) {
    console.error('Failed to parse logs from storage', err);
    return [];
  }
};

export const addAuditLog = (
  action: AuditLog['action'],
  description: string,
  performedBy: string,
  recordId?: string
): void => {
  try {
    const logs = getStoredLogs();
    const newLog: AuditLog = {
      id: `LOG-${Date.now().toString().slice(-4)}`,
      action,
      description,
      performedBy,
      timestamp: new Date().toISOString(),
      recordId
    };
    const updated = [newLog, ...logs].slice(0, 100); // Keep last 100 logs
    localStorage.setItem(LOGS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to add audit log', err);
  }
};

export const getStoredIndustry = (): IndustryType => {
  try {
    const ind = localStorage.getItem(INDUSTRY_KEY);
    return (ind as IndustryType) || 'bank';
  } catch {
    return 'bank';
  }
};

export const saveStoredIndustry = (industry: IndustryType): void => {
  localStorage.setItem(INDUSTRY_KEY, industry);
};

export const getStoredUser = (): UserProfile | null => {
  try {
    const data = localStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const saveStoredUser = (user: UserProfile | null): void => {
  if (!user) {
    localStorage.removeItem(USER_KEY);
  } else {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
};

export const resetToDefaultData = (): DatabaseRecord[] => {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(INITIAL_RECORDS));
  addAuditLog('SETTINGS', 'Database reset to initial default records', 'Admin');
  return INITIAL_RECORDS;
};
