import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { DatabaseRecord, RecordType } from '../types';

const SUPABASE_URL_KEY = 'mu_supabase_url';
const SUPABASE_KEY_KEY = 'mu_supabase_anon_key';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConnected: boolean;
}

/**
 * Normalizes a Supabase Project URL to ensure it has no trailing slashes, 
 * duplicated endpoint suffixes like /rest/v1 or dashboard subpaths.
 * Passing /rest/v1 in the base URL causes @supabase/supabase-js to request
 * /rest/v1/rest/v1/customers which triggers Kong's "invalid path specified in request" error.
 */
export const normalizeSupabaseUrl = (inputUrl: string): string => {
  if (!inputUrl) return '';
  let url = inputUrl.trim().replace(/^["']|["']$/g, '').trim();
  if (!url) return '';

  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = `https://${url}`;
  }

  try {
    const parsed = new URL(url);

    // Extract project reference if user pasted a Supabase dashboard URL
    if (parsed.hostname.includes('supabase.com') || parsed.hostname.includes('supabase.io')) {
      const projectMatch = parsed.pathname.match(/\/project\/([a-zA-Z0-9_-]+)/);
      if (projectMatch && projectMatch[1]) {
        return `https://${projectMatch[1]}.supabase.co`;
      }
    }

    // Standard Supabase Cloud projects ending in .supabase.co / .supabase.in / .supabase.net
    if (parsed.hostname.endsWith('.supabase.co') || parsed.hostname.endsWith('.supabase.in') || parsed.hostname.endsWith('.supabase.net')) {
      return parsed.origin;
    }

    // Strip rest/v1, auth/v1, storage/v1 and trailing slashes from custom domains
    const cleanPath = parsed.pathname
      .replace(/\/(rest|auth|storage)\/v1.*$/i, '')
      .replace(/\/+$/, '');

    return `${parsed.origin}${cleanPath}`;
  } catch (e) {
    return url
      .replace(/\/+$/, '')
      .replace(/\/(rest|auth|storage)\/v1.*$/i, '')
      .replace(/\/+$/, '');
  }
};

export const isServiceRoleKey = (key: string): boolean => {
  if (!key) return false;
  const cleanKey = key.trim().replace(/^["']|["']$/g, '');
  if (!cleanKey) return false;

  if (cleanKey.toLowerCase().includes('service_role')) return true;

  try {
    const parts = cleanKey.split('.');
    if (parts.length === 3) {
      const payloadBase64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payloadJson = JSON.parse(atob(payloadBase64));
      if (payloadJson?.role === 'service_role') {
        return true;
      }
    }
  } catch {
    // Ignore JWT parse error for non-JWT strings
  }

  return false;
};

export const normalizeSupabaseAnonKey = (inputKey: string): string => {
  if (!inputKey) return '';
  const cleaned = inputKey.trim().replace(/^["']|["']$/g, '').trim();
  if (isServiceRoleKey(cleaned)) {
    console.error('SECURITY WARNING: Service role key detected and blocked from client side.');
    return '';
  }
  return cleaned;
};

export const getStoredSupabaseConfig = (): SupabaseConfig => {
  const metaEnv = (import.meta as any).env || {};
  const procEnv = (typeof process !== 'undefined' && process.env) ? process.env : {};

  const rawUrl = localStorage.getItem(SUPABASE_URL_KEY) || 
                 metaEnv.VITE_SUPABASE_URL || 
                 procEnv.VITE_SUPABASE_URL || 
                 procEnv.SUPABASE_URL || 
                 '';

  const rawAnonKey = localStorage.getItem(SUPABASE_KEY_KEY) || 
                     metaEnv.VITE_SUPABASE_ANON_KEY || 
                     procEnv.VITE_SUPABASE_ANON_KEY || 
                     procEnv.SUPABASE_ANON_KEY || 
                     '';

  const url = normalizeSupabaseUrl(rawUrl);
  
  if (isServiceRoleKey(rawAnonKey)) {
    console.error('SECURITY RISK PREVENTED: Supabase service_role key found in configuration. Service role keys must NEVER be exposed to frontend client code.');
    localStorage.removeItem(SUPABASE_KEY_KEY);
    return { url, anonKey: '', isConnected: false };
  }

  const anonKey = normalizeSupabaseAnonKey(rawAnonKey);

  // Immediately overwrite invalid/un-normalized strings in localStorage
  if (rawUrl && rawUrl !== url && localStorage.getItem(SUPABASE_URL_KEY)) {
    localStorage.setItem(SUPABASE_URL_KEY, url);
  }
  if (rawAnonKey && rawAnonKey !== anonKey && localStorage.getItem(SUPABASE_KEY_KEY)) {
    localStorage.setItem(SUPABASE_KEY_KEY, anonKey);
  }

  return {
    url,
    anonKey,
    isConnected: Boolean(url && anonKey)
  };
};

export const saveSupabaseConfig = (url: string, anonKey: string): void => {
  const cleanUrl = normalizeSupabaseUrl(url);

  if (isServiceRoleKey(anonKey)) {
    console.error('SECURITY BLOCKED: Refusing to save service_role key to browser local storage.');
    localStorage.removeItem(SUPABASE_KEY_KEY);
    cachedClientInstance = null;
    return;
  }

  const cleanKey = normalizeSupabaseAnonKey(anonKey);

  if (cleanUrl) localStorage.setItem(SUPABASE_URL_KEY, cleanUrl);
  else localStorage.removeItem(SUPABASE_URL_KEY);

  if (cleanKey) localStorage.setItem(SUPABASE_KEY_KEY, cleanKey);
  else localStorage.removeItem(SUPABASE_KEY_KEY);

  // Invalidate cached client so new configuration is applied immediately
  cachedClientInstance = null;
};

let cachedClientInstance: { url: string; key: string; client: SupabaseClient } | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  const config = getStoredSupabaseConfig();
  if (!config.url || !config.anonKey) return null;

  if (
    cachedClientInstance &&
    cachedClientInstance.url === config.url &&
    cachedClientInstance.key === config.anonKey
  ) {
    return cachedClientInstance.client;
  }

  try {
    const client = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: false
      }
    });
    cachedClientInstance = { url: config.url, key: config.anonKey, client };
    return client;
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    return null;
  }
};

export interface TableStatus {
  name: string;
  exists: boolean;
  count?: number;
  error?: string;
  isRlsRestricted?: boolean;
}

/**
 * Detect if error is caused by Supabase Row Level Security (RLS) or Permission Denied (42501)
 */
export const isPermissionError = (err: any): boolean => {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  const code = String(err.code || '');
  return (
    code === '42501' ||
    msg.includes('permission denied') ||
    msg.includes('row-level security') ||
    msg.includes('violates row-level security policy') ||
    msg.includes('pgrst301')
  );
};

/**
 * Verify existence, RLS restrictions, and count of all 9 required Supabase tables
 */
export const checkSupabaseTablesStatus = async (): Promise<TableStatus[]> => {
  const supabase = getSupabaseClient();
  const tables = [
    'customers',
    'employees',
    'bank_accounts',
    'transactions',
    'office_assets',
    'inventory',
    'financial_reports',
    'reports',
    'users'
  ];

  if (!supabase) {
    return tables.map(name => ({ name, exists: false, error: 'Supabase credentials not configured' }));
  }

  const results: TableStatus[] = [];

  for (const tableName of tables) {
    try {
      const { count, error } = await supabase
        .from(tableName)
        .select('id', { count: 'exact', head: true });

      if (error) {
        if (isPermissionError(error)) {
          results.push({ name: tableName, exists: true, isRlsRestricted: true, error: 'Permission Denied (RLS active - missing policy)' });
        } else if (error.message.includes('does not exist') || error.code === 'PGRST116' || error.code === '42P01') {
          results.push({ name: tableName, exists: false, error: 'Table missing - run SQL schema script' });
        } else {
          results.push({ name: tableName, exists: false, error: error.message });
        }
      } else {
        results.push({ name: tableName, exists: true, count: count ?? 0 });
      }
    } catch (e: any) {
      if (isPermissionError(e)) {
        results.push({ name: tableName, exists: true, isRlsRestricted: true, error: 'Permission Denied (RLS active - missing policy)' });
      } else {
        results.push({ name: tableName, exists: false, error: e?.message || 'Check failed' });
      }
    }
  }

  return results;
};

/**
 * Test real Supabase database connectivity with RLS permission inspection
 */
export const testSupabaseConnection = async (url: string, anonKey: string): Promise<{ success: boolean; message: string; isRlsError?: boolean }> => {
  if (isServiceRoleKey(anonKey)) {
    return {
      success: false,
      message: 'SECURITY RISK: Service Role Key Detected! Service role keys bypass Row Level Security and must NEVER be used on the client-side. Please use the public anon key (VITE_SUPABASE_ANON_KEY) instead.'
    };
  }

  const cleanUrl = normalizeSupabaseUrl(url);
  const cleanKey = normalizeSupabaseAnonKey(anonKey);

  if (!cleanUrl || !cleanKey) {
    return { success: false, message: 'Please provide both Supabase Project URL and Public Anon API Key.' };
  }

  try {
    const tempClient = createClient(cleanUrl, cleanKey, {
      auth: { persistSession: false }
    });
    const { error } = await tempClient.from('customers').select('id').limit(1);
    
    if (error) {
      if (isPermissionError(error)) {
        return {
          success: false,
          isRlsError: true,
          message: 'Permission Denied: Row Level Security (RLS) is enabled on "customers" table without active SELECT/INSERT/UPDATE policies for the anon role. Please run the RLS SQL script in Settings.'
        };
      }

      if (error.code !== 'PGRST116' && !error.message.includes('relation "public.customers" does not exist')) {
        return { success: false, message: `Connection Failed: ${error.message}` };
      }
      
      if (error.message.includes('relation "public.customers" does not exist')) {
        return { 
          success: true, 
          message: 'Connected to Supabase project! Note: Tables need to be initialized using the SQL script provided below.' 
        };
      }
    }

    return { success: true, message: `Successfully connected to Supabase Database (${cleanUrl})!` };
  } catch (err: any) {
    return { success: false, message: `Connection error: ${err.message || 'Unable to connect'}` };
  }
};

/**
 * Map record type to corresponding table name
 */
export const getTableNameForType = (type: RecordType): string => {
  switch (type) {
    case 'customer': return 'customers';
    case 'employee': return 'employees';
    case 'account': return 'bank_accounts';
    case 'transaction': return 'transactions';
    case 'office': return 'office_assets';
    case 'inventory': return 'inventory';
    case 'financial': return 'financial_reports';
    default: return 'customers';
  }
};

export interface SupabaseOperationResult {
  success: boolean;
  error?: string;
  isRlsError?: boolean;
}

export interface ColumnMetadata {
  columnName: string;
  dataType: string;
  isNullable: boolean;
  defaultValue?: string;
  isPrimaryKey?: boolean;
}

export interface TableOverviewData {
  tableName: string;
  rowCount: number;
  columnCount: number;
  columns: ColumnMetadata[];
  description?: string;
  status: 'active' | 'empty' | 'restricted' | 'missing';
}

export interface DatabaseOverviewResponse {
  success: boolean;
  totalTables: number;
  totalRecords: number;
  activeStatus: boolean;
  lastAnalysisTime: string;
  tables: TableOverviewData[];
  rpcSuccess: boolean;
  error?: string;
}

export const KNOWN_TABLE_SCHEMAS: Record<string, { description: string; columns: ColumnMetadata[] }> = {
  customers: {
    description: 'Customer profiles, CNIC, phone numbers, addresses and account balance.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'full_name', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'cnic', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'phone', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'email', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'address', dataType: 'TEXT', isNullable: false },
      { columnName: 'department', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'date', dataType: 'DATE', isNullable: false },
      { columnName: 'status', dataType: 'VARCHAR(50)', isNullable: true, defaultValue: "'Active'" },
      { columnName: 'account_number', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'amount', dataType: 'NUMERIC(15,2)', isNullable: true, defaultValue: '0.00' },
      { columnName: 'notes', dataType: 'TEXT', isNullable: true },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true },
      { columnName: 'updated_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  },
  employees: {
    description: 'Employee directory, designations, departments, salary packages and HR records.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'full_name', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'cnic', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'phone', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'email', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'address', dataType: 'TEXT', isNullable: false },
      { columnName: 'department', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'date', dataType: 'DATE', isNullable: false },
      { columnName: 'status', dataType: 'VARCHAR(50)', isNullable: true, defaultValue: "'Active'" },
      { columnName: 'role', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'salary', dataType: 'NUMERIC(15,2)', isNullable: true, defaultValue: '0.00' },
      { columnName: 'notes', dataType: 'TEXT', isNullable: true },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true },
      { columnName: 'updated_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  },
  bank_accounts: {
    description: 'Corporate and client bank accounts, account numbers, branches and total balance.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'full_name', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'cnic', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'phone', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'email', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'address', dataType: 'TEXT', isNullable: false },
      { columnName: 'department', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'date', dataType: 'DATE', isNullable: false },
      { columnName: 'status', dataType: 'VARCHAR(50)', isNullable: true, defaultValue: "'Active'" },
      { columnName: 'account_number', dataType: 'VARCHAR(100)', isNullable: false },
      { columnName: 'amount', dataType: 'NUMERIC(15,2)', isNullable: true, defaultValue: '0.00' },
      { columnName: 'notes', dataType: 'TEXT', isNullable: true },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true },
      { columnName: 'updated_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  },
  transactions: {
    description: 'Financial transactions, transaction histories, debit/credit records and amounts.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'full_name', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'cnic', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'phone', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'email', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'address', dataType: 'TEXT', isNullable: false },
      { columnName: 'department', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'date', dataType: 'DATE', isNullable: false },
      { columnName: 'status', dataType: 'VARCHAR(50)', isNullable: true },
      { columnName: 'account_number', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'amount', dataType: 'NUMERIC(15,2)', isNullable: false, defaultValue: '0.00' },
      { columnName: 'notes', dataType: 'TEXT', isNullable: true },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true },
      { columnName: 'updated_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  },
  office_assets: {
    description: 'Hardware assets, computers, furniture, asset tags and physical office locations.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'full_name', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'cnic', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'phone', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'email', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'address', dataType: 'TEXT', isNullable: false },
      { columnName: 'department', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'date', dataType: 'DATE', isNullable: false },
      { columnName: 'status', dataType: 'VARCHAR(50)', isNullable: true },
      { columnName: 'office_location', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'asset_tag', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'notes', dataType: 'TEXT', isNullable: true },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true },
      { columnName: 'updated_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  },
  inventory: {
    description: 'Product inventory, item titles, categories, stock quantities and status.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'full_name', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'cnic', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'phone', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'email', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'address', dataType: 'TEXT', isNullable: false },
      { columnName: 'department', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'date', dataType: 'DATE', isNullable: false },
      { columnName: 'status', dataType: 'VARCHAR(50)', isNullable: true, defaultValue: "'In Stock'" },
      { columnName: 'item_name', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'category', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'stock_quantity', dataType: 'INT', isNullable: true, defaultValue: '0' },
      { columnName: 'notes', dataType: 'TEXT', isNullable: true },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true },
      { columnName: 'updated_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  },
  financial_reports: {
    description: 'Executive financial balance sheets, revenue categories, and expenses.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'full_name', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'cnic', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'phone', dataType: 'VARCHAR(30)', isNullable: false },
      { columnName: 'email', dataType: 'VARCHAR(255)', isNullable: true },
      { columnName: 'address', dataType: 'TEXT', isNullable: false },
      { columnName: 'department', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'date', dataType: 'DATE', isNullable: false },
      { columnName: 'status', dataType: 'VARCHAR(50)', isNullable: true, defaultValue: "'Paid'" },
      { columnName: 'amount', dataType: 'NUMERIC(15,2)', isNullable: true, defaultValue: '0.00' },
      { columnName: 'category', dataType: 'VARCHAR(100)', isNullable: true },
      { columnName: 'notes', dataType: 'TEXT', isNullable: true },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true },
      { columnName: 'updated_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  },
  reports: {
    description: 'Automated audit logs, system report summaries and analytical JSON metadata.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'title', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'category', dataType: 'VARCHAR(100)', isNullable: false },
      { columnName: 'total_records', dataType: 'INT', isNullable: true, defaultValue: '0' },
      { columnName: 'generated_by', dataType: 'VARCHAR(100)', isNullable: true, defaultValue: "'System'" },
      { columnName: 'summary_data', dataType: 'JSONB', isNullable: true },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  },
  users: {
    description: 'System user accounts, roles, access permissions and authentication settings.',
    columns: [
      { columnName: 'id', dataType: 'VARCHAR(50)', isNullable: false, isPrimaryKey: true },
      { columnName: 'name', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'email', dataType: 'VARCHAR(255)', isNullable: false },
      { columnName: 'role', dataType: 'VARCHAR(50)', isNullable: true, defaultValue: "'staff'" },
      { columnName: 'avatar', dataType: 'TEXT', isNullable: true },
      { columnName: 'two_factor_enabled', dataType: 'BOOLEAN', isNullable: true, defaultValue: 'false' },
      { columnName: 'created_at', dataType: 'TIMESTAMPTZ', isNullable: true }
    ]
  }
};

/**
 * Fetch database overview using public.get_database_overview() RPC or fallback table queries
 */
export const fetchDatabaseOverviewFromSupabase = async (): Promise<DatabaseOverviewResponse> => {
  const supabase = getSupabaseClient();
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  const lastAnalysisTime = `${timeStr} on ${dateStr}`;

  if (!supabase) {
    return {
      success: false,
      totalTables: 0,
      totalRecords: 0,
      activeStatus: false,
      lastAnalysisTime,
      tables: [],
      rpcSuccess: false,
      error: 'Supabase credentials not configured in System Settings.'
    };
  }

  let rpcSuccess = false;
  let rpcError: string | undefined = undefined;
  let rpcTablesData: any[] = [];

  // 1. Invoke RPC public.get_database_overview()
  try {
    const { data, error } = await supabase.rpc('get_database_overview');
    if (error) {
      rpcError = `RPC Execution Note: ${error.message}`;
      console.warn('RPC public.get_database_overview() error:', error.message);
    } else if (data) {
      rpcSuccess = true;
      if (Array.isArray(data)) {
        rpcTablesData = data;
      } else if (typeof data === 'object' && Array.isArray((data as any).tables)) {
        rpcTablesData = (data as any).tables;
      } else if (typeof data === 'object') {
        rpcTablesData = [data];
      }
    }
  } catch (err: any) {
    rpcError = `RPC Call Failed: ${err?.message || 'Unknown error'}`;
    console.warn('RPC public.get_database_overview() exception:', err);
  }

  // 2. Aggregate tables
  const targetTables = [
    'customers',
    'employees',
    'bank_accounts',
    'transactions',
    'office_assets',
    'inventory',
    'financial_reports',
    'reports',
    'users'
  ];

  const tableResults: TableOverviewData[] = [];
  let aggregateRecordsCount = 0;

  for (const tableName of targetTables) {
    const rpcItem = rpcTablesData.find(item => 
      (item.table_name || item.tableName || item.name || '').toLowerCase() === tableName.toLowerCase()
    );

    let rowCount = rpcItem ? Number(rpcItem.row_count ?? rpcItem.rowCount ?? rpcItem.rows ?? rpcItem.count ?? 0) : 0;
    
    // Always fallback to exact head query if count is missing from RPC
    if (!rpcItem || rpcItem.row_count === undefined) {
      try {
        const { count, error } = await supabase.from(tableName).select('id', { count: 'exact', head: true });
        if (!error && count !== null) {
          rowCount = count;
        }
      } catch (e) {
        // ignore
      }
    }

    let columns: ColumnMetadata[] = [];
    if (rpcItem && Array.isArray(rpcItem.columns) && rpcItem.columns.length > 0) {
      columns = rpcItem.columns.map((col: any) => ({
        columnName: col.column_name || col.columnName || col.name || 'field',
        dataType: col.data_type || col.dataType || col.type || 'VARCHAR',
        isNullable: col.is_nullable === 'YES' || col.isNullable === true || col.nullable === true,
        defaultValue: col.column_default || col.defaultValue || col.default_value,
        isPrimaryKey: col.is_primary_key || col.isPrimaryKey || col.column_name === 'id' || col.name === 'id'
      }));
    }

    if (columns.length === 0 && KNOWN_TABLE_SCHEMAS[tableName]) {
      columns = KNOWN_TABLE_SCHEMAS[tableName].columns;
    }

    const knownDesc = KNOWN_TABLE_SCHEMAS[tableName]?.description || 'Supabase PostgreSQL database table.';

    aggregateRecordsCount += rowCount;

    tableResults.push({
      tableName,
      rowCount,
      columnCount: columns.length,
      columns,
      description: knownDesc,
      status: rowCount > 0 ? 'active' : 'empty'
    });
  }

  return {
    success: true,
    totalTables: tableResults.length,
    totalRecords: aggregateRecordsCount,
    activeStatus: true,
    lastAnalysisTime,
    tables: tableResults,
    rpcSuccess,
    error: rpcError
  };
};

/**
 * Sync single record to Supabase with table-specific column mapping
 */
export const syncRecordToSupabase = async (record: DatabaseRecord): Promise<SupabaseOperationResult> => {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: false, error: 'Supabase credentials not configured in settings.' };
  }

  const recordType = record.recordType || 'customer';
  const tableName = getTableNameForType(recordType);

  let payload: Record<string, any> = {};

  if (tableName === 'customers') {
    payload = {
      id: record.id,
      full_name: record.fullName,
      cnic: record.cnic,
      phone: record.phone,
      email: record.email || null,
      address: record.address,
      department: record.department,
      date: record.date,
      status: record.status,
      account_number: record.accountNumber || null,
      amount: record.amount !== undefined && record.amount !== null ? Number(record.amount) : 0,
      notes: record.notes || null,
      updated_at: new Date().toISOString()
    };
  } else if (tableName === 'employees') {
    payload = {
      id: record.id,
      full_name: record.fullName,
      cnic: record.cnic,
      phone: record.phone,
      email: record.email || null,
      address: record.address,
      department: record.department,
      date: record.date,
      status: record.status,
      role: record.role || null,
      salary: record.salary !== undefined && record.salary !== null ? Number(record.salary) : 0,
      notes: record.notes || null,
      updated_at: new Date().toISOString()
    };
  } else if (tableName === 'bank_accounts') {
    payload = {
      id: record.id,
      full_name: record.fullName,
      account_number: record.accountNumber || record.id,
      cnic: record.cnic,
      phone: record.phone,
      email: record.email || null,
      department: record.department,
      date: record.date,
      status: record.status,
      balance: record.amount !== undefined && record.amount !== null ? Number(record.amount) : 0,
      notes: record.notes || null,
      updated_at: new Date().toISOString()
    };
  } else if (tableName === 'transactions') {
    payload = {
      id: record.id,
      full_name: record.fullName,
      account_number: record.accountNumber || null,
      amount: record.amount !== undefined && record.amount !== null ? Number(record.amount) : 0,
      department: record.department,
      date: record.date,
      status: record.status,
      notes: record.notes || null,
      updated_at: new Date().toISOString()
    };
  } else if (tableName === 'office_assets') {
    payload = {
      id: record.id,
      full_name: record.fullName,
      office_location: record.officeLocation || null,
      asset_tag: record.assetTag || null,
      department: record.department,
      date: record.date,
      status: record.status,
      notes: record.notes || null,
      updated_at: new Date().toISOString()
    };
  } else if (tableName === 'inventory') {
    payload = {
      id: record.id,
      item_name: record.itemName || record.fullName,
      category: record.category || null,
      stock_quantity: record.stockQuantity !== undefined && record.stockQuantity !== null ? Number(record.stockQuantity) : 0,
      unit_price: record.amount !== undefined && record.amount !== null ? Number(record.amount) : 0,
      department: record.department,
      date: record.date,
      status: record.status,
      notes: record.notes || null,
      updated_at: new Date().toISOString()
    };
  } else if (tableName === 'financial_reports') {
    payload = {
      id: record.id,
      full_name: record.fullName,
      amount: record.amount !== undefined && record.amount !== null ? Number(record.amount) : 0,
      category: record.category || null,
      department: record.department,
      date: record.date,
      status: record.status,
      notes: record.notes || null,
      updated_at: new Date().toISOString()
    };
  } else {
    payload = {
      id: record.id,
      full_name: record.fullName,
      cnic: record.cnic,
      phone: record.phone,
      email: record.email || null,
      address: record.address,
      department: record.department,
      date: record.date,
      status: record.status,
      notes: record.notes || null,
      updated_at: new Date().toISOString()
    };
  }

  try {
    // 1. Primary insert operation into existing Supabase table
    const { error: insertErr } = await supabase.from(tableName).insert(payload);

    if (!insertErr) {
      return { success: true };
    }

    if (isPermissionError(insertErr)) {
      return {
        success: false,
        isRlsError: true,
        error: `Permission Denied for table '${tableName}': Row Level Security (RLS) is enabled without INSERT access policy. Please run the RLS SQL policies script in Settings.`
      };
    }

    const errMsg = insertErr.message || '';
    const errCode = insertErr.code || '';

    // 2. If record already exists (duplicate primary key), perform update
    if (
      errCode === '23505' || 
      errMsg.includes('duplicate key') || 
      errMsg.includes('already exists') ||
      errMsg.includes('violates unique constraint')
    ) {
      const { error: updateErr } = await supabase.from(tableName).update(payload).eq('id', record.id);
      if (!updateErr) {
        return { success: true };
      }
      if (isPermissionError(updateErr)) {
        return {
          success: false,
          isRlsError: true,
          error: `Permission Denied for table '${tableName}': Row Level Security (RLS) is enabled without UPDATE access policy. Please run the RLS SQL policies script in Settings.`
        };
      }
      return { success: false, error: updateErr.message };
    }

    // 3. Handle column mismatch if table lacks optional fields (like address, account_number, amount, or updated_at)
    if (
      errMsg.includes('column') || 
      errMsg.includes('schema cache') || 
      errMsg.includes('does not exist') ||
      errCode === 'PGRST204' ||
      errCode === '42703'
    ) {
      // Step 3a: Try with standard fields including address
      const standardPayload: Record<string, any> = {
        id: record.id,
        full_name: record.fullName,
        cnic: record.cnic,
        phone: record.phone,
        email: record.email || null,
        address: record.address,
        department: record.department,
        date: record.date,
        status: record.status,
        notes: record.notes || null
      };

      const { error: standardInsertErr } = await supabase.from(tableName).insert(standardPayload);
      if (!standardInsertErr) {
        return { success: true };
      }
      if (isPermissionError(standardInsertErr)) {
        return {
          success: false,
          isRlsError: true,
          error: `Permission Denied for table '${tableName}': Row Level Security (RLS) is active without access policies.`
        };
      }

      if (
        standardInsertErr.code === '23505' || 
        standardInsertErr.message.includes('duplicate key') || 
        standardInsertErr.message.includes('already exists')
      ) {
        const { error: standardUpdateErr } = await supabase.from(tableName).update(standardPayload).eq('id', record.id);
        if (!standardUpdateErr) {
          return { success: true };
        }
        if (isPermissionError(standardUpdateErr)) {
          return {
            success: false,
            isRlsError: true,
            error: `Permission Denied for table '${tableName}': Row Level Security (RLS) is active without access policies.`
          };
        }
      }

      // Step 3b: If address column or other optional fields are missing in existing customers table
      const corePayload: Record<string, any> = {
        id: record.id,
        full_name: record.fullName,
        cnic: record.cnic,
        phone: record.phone,
        email: record.email || null,
        department: record.department,
        date: record.date,
        status: record.status
      };

      const { error: coreInsertErr } = await supabase.from(tableName).insert(corePayload);
      if (!coreInsertErr) {
        return { success: true };
      }
      if (isPermissionError(coreInsertErr)) {
        return {
          success: false,
          isRlsError: true,
          error: `Permission Denied for table '${tableName}': Row Level Security (RLS) is active without access policies.`
        };
      }

      if (
        coreInsertErr.code === '23505' || 
        coreInsertErr.message.includes('duplicate key') || 
        coreInsertErr.message.includes('already exists')
      ) {
        const { error: coreUpdateErr } = await supabase.from(tableName).update(corePayload).eq('id', record.id);
        if (!coreUpdateErr) {
          return { success: true };
        }
        return { success: false, error: coreUpdateErr.message };
      }

      return { success: false, error: coreInsertErr.message };
    }

    // 4. Fallback upsert
    const { error: upsertErr } = await supabase.from(tableName).upsert(payload, { onConflict: 'id' });
    if (!upsertErr) {
      return { success: true };
    }
    if (isPermissionError(upsertErr)) {
      return {
        success: false,
        isRlsError: true,
        error: `Permission Denied for table '${tableName}': Row Level Security (RLS) is enabled without write access policies.`
      };
    }

    return { success: false, error: insertErr.message || upsertErr.message };
  } catch (e: any) {
    console.error('Supabase sync exception:', e);
    return { success: false, error: e?.message || 'Database operation failed' };
  }
};

/**
 * Delete record from Supabase
 */
export const deleteRecordFromSupabase = async (id: string, type?: RecordType): Promise<SupabaseOperationResult> => {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: false, error: 'Supabase credentials not configured' };
  }

  const tableName = getTableNameForType(type || 'customer');
  try {
    const { error } = await supabase.from(tableName).delete().eq('id', id);
    if (error) {
      if (isPermissionError(error)) {
        return {
          success: false,
          isRlsError: true,
          error: `Permission Denied for table '${tableName}': Row Level Security (RLS) is enabled without DELETE access policy.`
        };
      }
      console.error(`Supabase delete error for ${tableName}:`, error.message);
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (e: any) {
    console.error('Supabase delete exception:', e);
    return { success: false, error: e?.message || 'Delete operation failed' };
  }
};

/**
 * Fetch live records from all Supabase tables
 */
export const fetchRecordsFromSupabase = async (): Promise<DatabaseRecord[] | null> => {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const tables: { name: string; type: RecordType }[] = [
    { name: 'customers', type: 'customer' },
    { name: 'employees', type: 'employee' },
    { name: 'bank_accounts', type: 'account' },
    { name: 'transactions', type: 'transaction' },
    { name: 'office_assets', type: 'office' },
    { name: 'inventory', type: 'inventory' },
    { name: 'financial_reports', type: 'financial' }
  ];

  try {
    const allRecords: DatabaseRecord[] = [];

    for (const table of tables) {
      const { data, error } = await supabase.from(table.name).select('*');
      if (error) {
        console.warn(`Could not fetch table ${table.name} from Supabase:`, error.message);
        continue;
      }

      if (data && Array.isArray(data)) {
        data.forEach((row: any) => {
          allRecords.push({
            id: row.id,
            fullName: row.full_name || row.fullName || row.item_name || 'Unnamed',
            cnic: row.cnic || 'N/A',
            phone: row.phone || 'N/A',
            email: row.email || '',
            address: row.address || '',
            department: row.department || 'General',
            date: row.date || new Date().toISOString().split('T')[0],
            status: row.status || 'Active',
            notes: row.notes || '',
            recordType: table.type,
            accountNumber: row.account_number || row.accountNumber,
            amount: row.amount !== undefined ? Number(row.amount) : (row.balance !== undefined ? Number(row.balance) : undefined),
            salary: row.salary !== undefined ? Number(row.salary) : undefined,
            role: row.role,
            officeLocation: row.office_location,
            assetTag: row.asset_tag,
            itemName: row.item_name,
            category: row.category,
            stockQuantity: row.stock_quantity !== undefined ? Number(row.stock_quantity) : undefined,
            createdAt: row.created_at || new Date().toISOString(),
            updatedAt: row.updated_at || new Date().toISOString(),
            createdBy: 'Supabase Sync'
          });
        });
      }
    }

    return allRecords.length > 0 ? allRecords : [];
  } catch (err) {
    console.error('Error fetching records from Supabase:', err);
    return null;
  }
};

/**
 * Dedicated RLS Permission Fix SQL Script for Supabase
 */
export const GENERATED_RLS_POLICIES_SQL = `-- =========================================================
-- SUPABASE ROW LEVEL SECURITY (RLS) PERMISSION FIX & POLICIES
-- Run this in Supabase SQL Editor to resolve 'permission denied for table customers'
-- Developer: Muhammad Umar (03152643791 | shaniumar87@gmail.com)
-- =========================================================

-- Step 1: Grant permissions to default roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role, postgres;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role, postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role, postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role, postgres;

-- Step 2: Enable Row Level Security (RLS) on all 9 tables
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.office_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Step 3: Clean up previous policies to allow fresh policy creation
DROP POLICY IF EXISTS "Allow public select access" ON public.customers;
DROP POLICY IF EXISTS "Allow public insert access" ON public.customers;
DROP POLICY IF EXISTS "Allow public update access" ON public.customers;
DROP POLICY IF EXISTS "Allow public delete access" ON public.customers;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.customers;

DROP POLICY IF EXISTS "Allow public select access" ON public.employees;
DROP POLICY IF EXISTS "Allow public insert access" ON public.employees;
DROP POLICY IF EXISTS "Allow public update access" ON public.employees;
DROP POLICY IF EXISTS "Allow public delete access" ON public.employees;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.employees;

DROP POLICY IF EXISTS "Allow public select access" ON public.bank_accounts;
DROP POLICY IF EXISTS "Allow public insert access" ON public.bank_accounts;
DROP POLICY IF EXISTS "Allow public update access" ON public.bank_accounts;
DROP POLICY IF EXISTS "Allow public delete access" ON public.bank_accounts;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.bank_accounts;

DROP POLICY IF EXISTS "Allow public select access" ON public.transactions;
DROP POLICY IF EXISTS "Allow public insert access" ON public.transactions;
DROP POLICY IF EXISTS "Allow public update access" ON public.transactions;
DROP POLICY IF EXISTS "Allow public delete access" ON public.transactions;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.transactions;

DROP POLICY IF EXISTS "Allow public select access" ON public.office_assets;
DROP POLICY IF EXISTS "Allow public insert access" ON public.office_assets;
DROP POLICY IF EXISTS "Allow public update access" ON public.office_assets;
DROP POLICY IF EXISTS "Allow public delete access" ON public.office_assets;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.office_assets;

DROP POLICY IF EXISTS "Allow public select access" ON public.inventory;
DROP POLICY IF EXISTS "Allow public insert access" ON public.inventory;
DROP POLICY IF EXISTS "Allow public update access" ON public.inventory;
DROP POLICY IF EXISTS "Allow public delete access" ON public.inventory;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.inventory;

DROP POLICY IF EXISTS "Allow public select access" ON public.financial_reports;
DROP POLICY IF EXISTS "Allow public insert access" ON public.financial_reports;
DROP POLICY IF EXISTS "Allow public update access" ON public.financial_reports;
DROP POLICY IF EXISTS "Allow public delete access" ON public.financial_reports;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.financial_reports;

DROP POLICY IF EXISTS "Allow public select access" ON public.reports;
DROP POLICY IF EXISTS "Allow public insert access" ON public.reports;
DROP POLICY IF EXISTS "Allow public update access" ON public.reports;
DROP POLICY IF EXISTS "Allow public delete access" ON public.reports;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.reports;

DROP POLICY IF EXISTS "Allow public select access" ON public.users;
DROP POLICY IF EXISTS "Allow public insert access" ON public.users;
DROP POLICY IF EXISTS "Allow public update access" ON public.users;
DROP POLICY IF EXISTS "Allow public delete access" ON public.users;
DROP POLICY IF EXISTS "Allow public read/write access" ON public.users;

-- Step 4: Create SELECT, INSERT, UPDATE, DELETE policies for anon & authenticated roles

-- CUSTOMERS POLICIES
CREATE POLICY "Allow public select access" ON public.customers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.customers FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.customers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.customers FOR DELETE TO anon, authenticated USING (true);

-- EMPLOYEES POLICIES
CREATE POLICY "Allow public select access" ON public.employees FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.employees FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.employees FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.employees FOR DELETE TO anon, authenticated USING (true);

-- BANK ACCOUNTS POLICIES
CREATE POLICY "Allow public select access" ON public.bank_accounts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.bank_accounts FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.bank_accounts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.bank_accounts FOR DELETE TO anon, authenticated USING (true);

-- TRANSACTIONS POLICIES
CREATE POLICY "Allow public select access" ON public.transactions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.transactions FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.transactions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.transactions FOR DELETE TO anon, authenticated USING (true);

-- OFFICE ASSETS POLICIES
CREATE POLICY "Allow public select access" ON public.office_assets FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.office_assets FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.office_assets FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.office_assets FOR DELETE TO anon, authenticated USING (true);

-- INVENTORY POLICIES
CREATE POLICY "Allow public select access" ON public.inventory FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.inventory FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.inventory FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.inventory FOR DELETE TO anon, authenticated USING (true);

-- FINANCIAL REPORTS POLICIES
CREATE POLICY "Allow public select access" ON public.financial_reports FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.financial_reports FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.financial_reports FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.financial_reports FOR DELETE TO anon, authenticated USING (true);

-- REPORTS POLICIES
CREATE POLICY "Allow public select access" ON public.reports FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.reports FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.reports FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.reports FOR DELETE TO anon, authenticated USING (true);

-- USERS POLICIES
CREATE POLICY "Allow public select access" ON public.users FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert access" ON public.users FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.users FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access" ON public.users FOR DELETE TO anon, authenticated USING (true);
`;

/**
 * SQL Schema generator for Supabase
 */
export const GENERATED_SUPABASE_SQL = `-- =========================================================
-- MUHAMMAD UMAR AI DATABASE ANALYZER PRO
-- Complete PostgreSQL DDL Schema for Supabase Integration
-- Developer: Muhammad Umar (03152643791 | shaniumar87@gmail.com)
-- =========================================================

-- MIGRATION FOR EXISTING CUSTOMERS TABLE (Adds all form columns at once)
ALTER TABLE public.customers
    ADD COLUMN IF NOT EXISTS full_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS cnic VARCHAR(30),
    ADD COLUMN IF NOT EXISTS phone VARCHAR(30),
    ADD COLUMN IF NOT EXISTS email VARCHAR(255),
    ADD COLUMN IF NOT EXISTS department VARCHAR(100),
    ADD COLUMN IF NOT EXISTS address TEXT,
    ADD COLUMN IF NOT EXISTS account_number VARCHAR(100),
    ADD COLUMN IF NOT EXISTS amount NUMERIC(15, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS date DATE,
    ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active',
    ADD COLUMN IF NOT EXISTS notes TEXT,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW());

-- 1. CUSTOMERS TABLE
CREATE TABLE IF NOT EXISTS public.customers (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    cnic VARCHAR(30) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT NOT NULL,
    department VARCHAR(100),
    date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    account_number VARCHAR(100),
    amount NUMERIC(15, 2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 2. EMPLOYEES TABLE
CREATE TABLE IF NOT EXISTS public.employees (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    cnic VARCHAR(30) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT NOT NULL,
    department VARCHAR(100),
    date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    role VARCHAR(100),
    salary NUMERIC(15, 2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 3. BANK ACCOUNTS TABLE
CREATE TABLE IF NOT EXISTS public.bank_accounts (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    cnic VARCHAR(30) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT NOT NULL,
    department VARCHAR(100),
    date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    account_number VARCHAR(100) UNIQUE NOT NULL,
    amount NUMERIC(15, 2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 4. TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS public.transactions (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    cnic VARCHAR(30) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT NOT NULL,
    department VARCHAR(100),
    date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    account_number VARCHAR(100),
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 5. OFFICE ASSETS TABLE
CREATE TABLE IF NOT EXISTS public.office_assets (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    cnic VARCHAR(30) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT NOT NULL,
    department VARCHAR(100),
    date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    office_location VARCHAR(255),
    asset_tag VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 6. INVENTORY TABLE
CREATE TABLE IF NOT EXISTS public.inventory (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    cnic VARCHAR(30) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT NOT NULL,
    department VARCHAR(100),
    date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'In Stock',
    item_name VARCHAR(255),
    category VARCHAR(100),
    stock_quantity INT DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 7. FINANCIAL REPORTS TABLE
CREATE TABLE IF NOT EXISTS public.financial_reports (
    id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    cnic VARCHAR(30) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT NOT NULL,
    department VARCHAR(100),
    date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Paid',
    amount NUMERIC(15, 2) DEFAULT 0.00,
    category VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 8. REPORTS TABLE
CREATE TABLE IF NOT EXISTS public.reports (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    total_records INT DEFAULT 0,
    generated_by VARCHAR(100) DEFAULT 'System',
    summary_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- 9. USERS TABLE
CREATE TABLE IF NOT EXISTS public.users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) DEFAULT 'staff',
    avatar TEXT,
    two_factor_enabled BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Seed initial default users
INSERT INTO public.users (id, name, email, role, avatar)
VALUES 
  ('USR-001', 'Muhammad Umar', 'shaniumar87@gmail.com', 'admin', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
  ('USR-002', 'Usman Farooq', 'usman.f@enterprise.com', 'manager', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'),
  ('USR-003', 'Zainab Ahmed', 'zainab.a@enterprise.com', 'staff', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80')
ON CONFLICT (id) DO NOTHING;

` + GENERATED_RLS_POLICIES_SQL;
