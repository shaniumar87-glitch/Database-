export type Role = 'admin' | 'manager' | 'staff' | 'user';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
  department?: string;
  lastLogin: string;
  twoFactorEnabled?: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: Role;
  department: string;
  avatar: string;
  createdAt: string;
  lastLogin: string;
  status: 'active' | 'suspended';
  twoFactorEnabled?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'security';
  read: boolean;
}

export interface DeveloperInfo {
  appName: string;
  name: string;
  phone: string;
  email: string;
  address: string;
}

export const DEVELOPER_DETAILS: DeveloperInfo = {
  appName: 'Muhammad Umar AI Database Analyzer Pro',
  name: 'Muhammad Umar',
  phone: '03152643791',
  email: 'shaniumar87@gmail.com',
  address: 'Azizabad, Karachi, Pakistan'
};

export type IndustryType = 'bank' | 'hospital' | 'school' | 'office' | 'government';

export type RecordStatus = 'Active' | 'Pending' | 'Archived' | 'Flagged' | 'In Stock' | 'Low Stock' | 'Paid' | 'Unpaid';

export type RecordType = 'customer' | 'employee' | 'account' | 'office' | 'inventory' | 'financial' | 'transaction';

export interface DatabaseRecord {
  id: string; // E.g., CUST-1001, EMP-1001, ACC-1001, OFF-1001, INV-1001, FIN-1001, TXN-1001
  fullName: string;
  cnic: string; // E.g., 42101-1234567-8
  phone: string;
  email: string;
  address: string;
  department: string;
  date: string; // YYYY-MM-DD
  status: RecordStatus;
  notes?: string;
  recordType?: RecordType;
  
  // Account / Bank fields
  accountNumber?: string;
  bankName?: string;
  branchCode?: string;
  balance?: number;
  
  // Employee / Financial fields
  salary?: number;
  role?: string;
  
  // Financial fields
  amount?: number;
  financialType?: 'Income' | 'Expense' | 'Revenue' | 'Payroll';
  category?: string;

  // Office / Asset fields
  officeLocation?: string;
  assetTag?: string;
  assignedTo?: string;

  // Inventory fields
  itemName?: string;
  stockQuantity?: number;
  unitPrice?: number;
  reorderLevel?: number;

  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface AuditLog {
  id: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'EXPORT' | 'SETTINGS' | 'SECURITY';
  description: string;
  performedBy: string;
  timestamp: string;
  recordId?: string;
  ipAddress?: string;
}

export interface FilterOptions {
  searchQuery: string;
  department: string;
  status: string;
  startDate: string;
  endDate: string;
  sortBy: 'id' | 'fullName' | 'date' | 'department' | 'amount';
  sortOrder: 'asc' | 'desc';
}

export interface StatMetric {
  title: string;
  value: number | string;
  change: string;
  isPositive: boolean;
  subtitle: string;
}

export interface AIInsightResponse {
  success: boolean;
  insight: string;
  isFallback?: boolean;
  error?: string;
}


