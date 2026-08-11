import React, { useState, useEffect } from 'react';
import { X, Check, Database, AlertCircle } from 'lucide-react';
import { DatabaseRecord, RecordStatus, IndustryType, RecordType } from '../types';
import { INDUSTRY_DEPARTMENTS } from '../data/initialData';

interface RecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: DatabaseRecord) => void;
  editingRecord?: DatabaseRecord | null;
  industry: IndustryType;
  existingCount: number;
  defaultRecordType?: RecordType;
}

export const RecordModal: React.FC<RecordModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingRecord,
  industry,
  existingCount,
  defaultRecordType = 'customer'
}) => {
  const departments = INDUSTRY_DEPARTMENTS[industry] || [];

  // Form State
  const [id, setId] = useState('');
  const [recordType, setRecordType] = useState<RecordType>(defaultRecordType);
  const [fullName, setFullName] = useState('');
  const [cnic, setCnic] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [department, setDepartment] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<RecordStatus>('Active');
  const [notes, setNotes] = useState('');

  // Additional Entity Fields
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [role, setRole] = useState('');
  const [salary, setSalary] = useState<number | ''>('');
  const [officeLocation, setOfficeLocation] = useState('');
  const [assetTag, setAssetTag] = useState('');
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('');
  const [stockQuantity, setStockQuantity] = useState<number | ''>('');

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (editingRecord) {
      setId(editingRecord.id);
      setRecordType(editingRecord.recordType || defaultRecordType);
      setFullName(editingRecord.fullName);
      setCnic(editingRecord.cnic);
      setPhone(editingRecord.phone);
      setEmail(editingRecord.email);
      setAddress(editingRecord.address);
      setDepartment(editingRecord.department);
      setDate(editingRecord.date);
      setStatus(editingRecord.status);
      setNotes(editingRecord.notes || '');
      setAccountNumber(editingRecord.accountNumber || '');
      setAmount(editingRecord.amount !== undefined ? editingRecord.amount : '');
      setRole(editingRecord.role || '');
      setSalary(editingRecord.salary !== undefined ? editingRecord.salary : '');
      setOfficeLocation(editingRecord.officeLocation || '');
      setAssetTag(editingRecord.assetTag || '');
      setItemName(editingRecord.itemName || '');
      setCategory(editingRecord.category || '');
      setStockQuantity(editingRecord.stockQuantity !== undefined ? editingRecord.stockQuantity : '');
    } else {
      setRecordType(defaultRecordType);
      // Auto generate prefix based on record type
      const prefixMap: Record<RecordType, string> = {
        customer: 'CUST',
        employee: 'EMP',
        account: 'ACC',
        transaction: 'TXN',
        office: 'OFF',
        inventory: 'INV',
        financial: 'FIN'
      };
      const prefix = prefixMap[defaultRecordType] || 'REC';
      const nextId = `${prefix}-${(1001 + existingCount).toString()}`;
      const todayStr = new Date().toISOString().split('T')[0];
      setId(nextId);
      setFullName('');
      setCnic('');
      setPhone('');
      setEmail('');
      setAddress('');
      setDepartment(departments[0] || 'General');
      setDate(todayStr);
      setStatus('Active');
      setNotes('');
      setAccountNumber('');
      setAmount('');
      setRole('');
      setSalary('');
      setOfficeLocation('');
      setAssetTag('');
      setItemName('');
      setCategory('');
      setStockQuantity('');
    }
    setErrors({});
  }, [editingRecord, isOpen, existingCount, industry, recordType, defaultRecordType]);

  if (!isOpen) return null;

  // Auto CNIC Formatter: 13 digits -> XXXXX-XXXXXXX-X
  const handleCnicChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '');
    let formatted = cleaned;
    if (cleaned.length > 5 && cleaned.length <= 12) {
      formatted = `${cleaned.slice(0, 5)}-${cleaned.slice(5)}`;
    } else if (cleaned.length > 12) {
      formatted = `${cleaned.slice(0, 5)}-${cleaned.slice(5, 12)}-${cleaned.slice(12, 13)}`;
    }
    setCnic(formatted);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'Full Name is required';
    if (!cnic.trim()) errs.cnic = 'CNIC is required';
    else if (cnic.replace(/\D/g, '').length !== 13) {
      errs.cnic = 'CNIC must contain exactly 13 digits (e.g. 42101-1234567-8)';
    }

    if (!phone.trim()) errs.phone = 'Phone number is required';
    if (!email.trim()) errs.email = 'Email address is required';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Invalid email address';

    if (!address.trim()) errs.address = 'Address is required';
    if (!date) errs.date = 'Date is required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const now = new Date().toISOString();
    const newRecord: DatabaseRecord = {
      id: id || `REC-${Date.now().toString().slice(-4)}`,
      recordType: recordType,
      fullName: fullName.trim(),
      cnic: cnic.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      department: department || departments[0] || 'General',
      date: date || new Date().toISOString().split('T')[0],
      status: status,
      notes: notes.trim(),
      accountNumber: accountNumber.trim() || undefined,
      amount: amount !== '' ? Number(amount) : undefined,
      role: role.trim() || undefined,
      salary: salary !== '' ? Number(salary) : undefined,
      officeLocation: officeLocation.trim() || undefined,
      assetTag: assetTag.trim() || undefined,
      itemName: itemName.trim() || undefined,
      category: category.trim() || undefined,
      stockQuantity: stockQuantity !== '' ? Number(stockQuantity) : undefined,
      createdAt: editingRecord ? editingRecord.createdAt : now,
      updatedAt: now,
      createdBy: editingRecord ? editingRecord.createdBy : 'System Operator'
    };

    onSave(newRecord);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white max-w-2xl w-full rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-scale-up">
        
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-2xl border border-white/20">
              <Database className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <h3 className="text-lg font-bold">
                {editingRecord ? `Edit ${recordType.toUpperCase()} Record` : `Add New ${recordType.toUpperCase()}`}
              </h3>
              <p className="text-xs text-blue-200">
                Muhammad Umar AI Database Analyzer • Enterprise Form
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-xl text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          
          {/* Module Record Type Selector */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">
              Module Category / Record Type
            </label>
            <select
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as RecordType)}
              disabled={!!editingRecord}
              className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              <option value="customer">Customer Management</option>
              <option value="employee">Employee Management</option>
              <option value="account">Bank Accounts</option>
              <option value="transaction">Transactions</option>
              <option value="office">Office Management & Assets</option>
              <option value="inventory">Inventory & Stock</option>
              <option value="financial">Financial Reports & Ledger</option>
            </select>
          </div>

          {/* Row 1: ID & Full Name */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-4">
              <label className="block text-slate-700 font-bold mb-1">
                Database ID
              </label>
              <input
                type="text"
                value={id}
                onChange={(e) => setId(e.target.value)}
                className="w-full py-2.5 px-3 bg-slate-100 border border-slate-200 rounded-xl font-mono font-bold text-blue-700 focus:outline-none"
                readOnly={!!editingRecord}
              />
            </div>

            <div className="sm:col-span-8">
              <label className="block text-slate-700 font-bold mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Muhammad Ali Raza"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`w-full py-2.5 px-3 bg-slate-50 border rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 ${
                  errors.fullName ? 'border-rose-500 bg-rose-50/30' : 'border-slate-200 focus:border-blue-600'
                }`}
              />
              {errors.fullName && <p className="text-rose-500 text-[10px] mt-1">{errors.fullName}</p>}
            </div>
          </div>

          {/* Row 2: CNIC & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                CNIC Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="42101-1234567-8"
                value={cnic}
                onChange={(e) => handleCnicChange(e.target.value)}
                maxLength={15}
                className={`w-full py-2.5 px-3 bg-slate-50 border rounded-xl font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 ${
                  errors.cnic ? 'border-rose-500 bg-rose-50/30' : 'border-slate-200 focus:border-blue-600'
                }`}
              />
              <span className="text-[10px] text-slate-400">Format: 13 digits (Auto-hyphenated)</span>
              {errors.cnic && <p className="text-rose-500 text-[10px] mt-1">{errors.cnic}</p>}
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="+92 300 1234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`w-full py-2.5 px-3 bg-slate-50 border rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 ${
                  errors.phone ? 'border-rose-500 bg-rose-50/30' : 'border-slate-200 focus:border-blue-600'
                }`}
              />
              {errors.phone && <p className="text-rose-500 text-[10px] mt-1">{errors.phone}</p>}
            </div>
          </div>

          {/* Row 3: Email & Department */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full py-2.5 px-3 bg-slate-50 border rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 ${
                  errors.email ? 'border-rose-500 bg-rose-50/30' : 'border-slate-200 focus:border-blue-600'
                }`}
              />
              {errors.email && <p className="text-rose-500 text-[10px] mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Department / Branch
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Dynamic Module Specific Fields */}
          {(recordType === 'account' || recordType === 'transaction' || recordType === 'customer') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
              <div>
                <label className="block text-blue-900 font-bold mb-1">
                  Bank Account / IBAN
                </label>
                <input
                  type="text"
                  placeholder="PK92-MEZN-0001002341"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-blue-900 font-bold mb-1">
                  {recordType === 'transaction' ? 'Transaction Amount (PKR)' : 'Account Balance (PKR)'}
                </label>
                <input
                  type="number"
                  placeholder="e.g. 150000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          {recordType === 'employee' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
              <div>
                <label className="block text-blue-900 font-bold mb-1">
                  Job Designation / Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Senior IT Manager"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-blue-900 font-bold mb-1">
                  Monthly Salary (PKR)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 250000"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value ? Number(e.target.value) : '')}
                  className="w-full py-2.5 px-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Row 4: Address */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">
              Physical / Official Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Block 4, Gulshan-e-Iqbal, Karachi"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={`w-full py-2.5 px-3 bg-slate-50 border rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 ${
                errors.address ? 'border-rose-500 bg-rose-50/30' : 'border-slate-200 focus:border-blue-600'
              }`}
            />
            {errors.address && <p className="text-rose-500 text-[10px] mt-1">{errors.address}</p>}
          </div>

          {/* Row 5: Date & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Entry / Registration Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
              {errors.date && <p className="text-rose-500 text-[10px] mt-1">{errors.date}</p>}
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Record Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RecordStatus)}
                className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Flagged">Flagged</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          {/* Row 6: Notes */}
          <div>
            <label className="block text-slate-700 font-bold mb-1">
              Audit Notes / Description
            </label>
            <textarea
              rows={2}
              placeholder="Add optional notes regarding verification, compliance or account status..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="py-2.5 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-600/20 flex items-center gap-1.5 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>{editingRecord ? 'Update Record' : 'Save Record'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
