import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight, 
  FileSpreadsheet, 
  FileText, 
  X, 
  CheckSquare, 
  Square,
  Building2,
  Calendar,
  ShieldAlert,
  UserCheck,
  RefreshCw
} from 'lucide-react';
import { DatabaseRecord, FilterOptions, UserProfile, IndustryType, RecordType } from '../types';
import { INDUSTRY_DEPARTMENTS } from '../data/initialData';

interface RecordsTableProps {
  records: DatabaseRecord[];
  user: UserProfile;
  industry: IndustryType;
  globalSearchQuery: string;
  onOpenAddModal: (type?: RecordType) => void;
  onOpenEditModal: (record: DatabaseRecord) => void;
  onOpenDeleteModal: (record: DatabaseRecord) => void;
  onExportPDF: (customRecords?: DatabaseRecord[]) => void;
  onExportExcel: (customRecords?: DatabaseRecord[]) => void;
  onBulkDelete?: (recordIds: string[]) => void;
  onRefreshSupabase?: () => void;
  filterRecordType?: RecordType;
  titleOverride?: string;
  defaultAddType?: RecordType;
}

export const RecordsTable: React.FC<RecordsTableProps> = ({
  records,
  user,
  industry,
  globalSearchQuery,
  onOpenAddModal,
  onOpenEditModal,
  onOpenDeleteModal,
  onExportPDF,
  onExportExcel,
  onBulkDelete,
  onRefreshSupabase,
  filterRecordType,
  titleOverride,
  defaultAddType
}) => {
  // State for filters
  const [search, setSearch] = useState(globalSearchQuery);
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [sortBy, setSortBy] = useState<'id' | 'fullName' | 'date' | 'department'>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection state for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Selected Record for Detail View Drawer
  const [detailRecord, setDetailRecord] = useState<DatabaseRecord | null>(null);

  // Sync with globalSearchQuery if changed
  React.useEffect(() => {
    setSearch(globalSearchQuery);
  }, [globalSearchQuery]);

  // Available departments for current sector
  const availableDepts = INDUSTRY_DEPARTMENTS[industry] || [];

  // Filter & Sort Logic
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // Record type module filter
      if (filterRecordType && r.recordType && r.recordType !== filterRecordType) {
        return false;
      }

      // Search
      const query = search.toLowerCase().trim();
      const matchesQuery = !query || 
        r.id.toLowerCase().includes(query) ||
        r.fullName.toLowerCase().includes(query) ||
        r.cnic.includes(query) ||
        r.phone.includes(query) ||
        r.email.toLowerCase().includes(query) ||
        r.address.toLowerCase().includes(query) ||
        r.department.toLowerCase().includes(query) ||
        (r.accountNumber && r.accountNumber.toLowerCase().includes(query));

      // Dept filter
      const matchesDept = selectedDept === 'ALL' || r.department === selectedDept;

      // Status filter
      const matchesStatus = selectedStatus === 'ALL' || r.status === selectedStatus;

      // Date Range filter
      const matchesStart = !startDate || r.date >= startDate;
      const matchesEnd = !endDate || r.date <= endDate;

      return matchesQuery && matchesDept && matchesStatus && matchesStart && matchesEnd;
    }).sort((a, b) => {
      let comp = 0;
      if (sortBy === 'id') comp = a.id.localeCompare(b.id);
      else if (sortBy === 'fullName') comp = a.fullName.localeCompare(b.fullName);
      else if (sortBy === 'date') comp = a.date.localeCompare(b.date);
      else if (sortBy === 'department') comp = a.department.localeCompare(b.department);

      return sortOrder === 'asc' ? comp : -comp;
    });
  }, [records, search, selectedDept, selectedStatus, startDate, endDate, sortBy, sortOrder, filterRecordType]);

  // Paginated subset
  const totalPages = Math.ceil(filteredRecords.length / pageSize) || 1;
  const currentRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // Reset pagination if filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedDept, selectedStatus, startDate, endDate, pageSize]);

  // Sort Toggle
  const handleSort = (field: 'id' | 'fullName' | 'date' | 'department') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  // Checkbox handlers
  const handleSelectAll = () => {
    if (selectedIds.length === currentRecords.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(currentRecords.map(r => r.id));
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectedRecordsList = useMemo(() => {
    return records.filter(r => selectedIds.includes(r.id));
  }, [records, selectedIds]);

  return (
    <div className="space-y-4">
      
      {/* Top Header Controls Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        
        {/* Row 1: Search + Department + Status Filter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          
          {/* Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search Full Name, CNIC, Phone, Email, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Department Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            >
              <option value="ALL">All Departments ({availableDepts.length})</option>
              {availableDepts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="md:col-span-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Flagged">Flagged</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          {/* Add Record Button */}
          <div className="md:col-span-2 flex justify-end">
            <button
              onClick={() => onOpenAddModal(defaultAddType)}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md shadow-blue-600/20 flex items-center justify-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>{defaultAddType ? `Add ${defaultAddType.toUpperCase()}` : 'Add Record'}</span>
            </button>
          </div>

        </div>

        {/* Row 2: Date Filters & Action Tools */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="py-1 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="py-1 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
              />
            </div>
            {(startDate || endDate || selectedDept !== 'ALL' || selectedStatus !== 'ALL' || search) && (
              <button
                onClick={() => {
                  setSearch('');
                  setSelectedDept('ALL');
                  setSelectedStatus('ALL');
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-xs text-blue-600 font-semibold hover:underline"
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onRefreshSupabase && (
              <button
                onClick={onRefreshSupabase}
                className="py-1 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg border border-emerald-200 flex items-center gap-1.5 transition-all text-xs"
                title="Reload live customer records from Supabase PostgreSQL database"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh DB</span>
              </button>
            )}
            <span className="text-slate-500">
              Found <strong className="text-slate-900">{filteredRecords.length}</strong> matching records
            </span>

            <button
              onClick={() => onExportExcel(filteredRecords)}
              className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 font-semibold rounded-lg border border-slate-200 transition-colors flex items-center gap-1"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel</span>
            </button>

            <button
              onClick={() => onExportPDF(filteredRecords)}
              className="px-2.5 py-1 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 font-semibold rounded-lg border border-slate-200 transition-colors flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5 text-rose-600" />
              <span>PDF</span>
            </button>

            {/* CSV Import */}
            <label className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg border border-blue-200 transition-colors flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5 text-blue-600" />
              <span>Import CSV</span>
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && (window as any).__onCSVUpload) {
                    (window as any).__onCSVUpload(file, filterRecordType);
                    e.target.value = '';
                  }
                }}
              />
            </label>
          </div>

        </div>

      </div>

      {/* Bulk Action Banner */}
      {selectedIds.length > 0 && (
        <div className="bg-blue-900 text-white p-3 px-5 rounded-2xl flex items-center justify-between shadow-lg animate-fade-in text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping"></span>
            <span>{selectedIds.length} records selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onExportExcel(selectedRecordsList)}
              className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg border border-white/20 text-white"
            >
              Export Selected (Excel)
            </button>
            <button
              onClick={() => onExportPDF(selectedRecordsList)}
              className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg border border-white/20 text-white"
            >
              Export Selected (PDF)
            </button>
            {user.role === 'admin' && onBulkDelete && (
              <button
                onClick={() => {
                  onBulkDelete(selectedIds);
                  setSelectedIds([]);
                }}
                className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-xs"
              >
                Delete Selected
              </button>
            )}
            <button
              onClick={() => setSelectedIds([])}
              className="p-1 hover:bg-white/10 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Table View */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/90 text-slate-700 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4 w-10">
                  <button onClick={handleSelectAll} className="text-slate-400 hover:text-slate-600">
                    {selectedIds.length > 0 && selectedIds.length === currentRecords.length ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>

                <th className="py-3.5 px-4 cursor-pointer hover:text-blue-600" onClick={() => handleSort('id')}>
                  <div className="flex items-center gap-1">
                    <span>ID</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                <th className="py-3.5 px-4 cursor-pointer hover:text-blue-600" onClick={() => handleSort('fullName')}>
                  <div className="flex items-center gap-1">
                    <span>Full Name</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                <th className="py-3.5 px-4">CNIC</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Email</th>

                <th className="py-3.5 px-4 cursor-pointer hover:text-blue-600" onClick={() => handleSort('department')}>
                  <div className="flex items-center gap-1">
                    <span>Department</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                <th className="py-3.5 px-4 cursor-pointer hover:text-blue-600" onClick={() => handleSort('date')}>
                  <div className="flex items-center gap-1">
                    <span>Date</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {currentRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <p className="font-semibold text-slate-600 text-sm">No records found</p>
                      <p className="text-xs text-slate-400">Try adjusting your search query, department, or date range filters.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentRecords.map((r) => {
                  const isSelected = selectedIds.includes(r.id);
                  return (
                    <tr
                      key={r.id}
                      className={`hover:bg-blue-50/40 transition-colors ${
                        isSelected ? 'bg-blue-50/70' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <button onClick={() => handleSelectRow(r.id)} className="text-slate-400 hover:text-slate-600">
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-4 font-bold text-blue-600">{r.id}</td>

                      <td className="py-3 px-4 font-semibold text-slate-900">{r.fullName}</td>

                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">{r.cnic}</td>

                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{r.phone}</td>

                      <td className="py-3 px-4 text-slate-600 truncate max-w-[150px]" title={r.email}>
                        {r.email}
                      </td>

                      <td className="py-3 px-4 font-medium text-slate-700">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg border border-slate-200">
                          {r.department}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{r.date}</td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : r.status === 'Pending'
                              ? 'bg-amber-100 text-amber-800'
                              : r.status === 'Flagged'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {/* View Details */}
                          <button
                            onClick={() => setDetailRecord(r)}
                            className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-blue-600 rounded-lg transition-colors"
                            title="View Record Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit (Admin or User) */}
                          <button
                            onClick={() => onOpenEditModal(r)}
                            className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-emerald-600 rounded-lg transition-colors"
                            title={user.role === 'admin' ? "Edit Record" : "Modify Record"}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Delete (Admin only) */}
                          {user.role === 'admin' && (
                            <button
                              onClick={() => onOpenDeleteModal(r)}
                              className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                              title="Delete Record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination Controls */}
        <div className="p-4 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-slate-900">{filteredRecords.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}</strong> to{' '}
              <strong className="text-slate-900">{Math.min(currentPage * pageSize, filteredRecords.length)}</strong> of{' '}
              <strong className="text-slate-900">{filteredRecords.length}</strong> records
            </span>

            <div className="flex items-center gap-1.5 ml-2">
              <span className="text-slate-500">Page size:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="py-1 px-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 font-semibold text-slate-800">
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* Record Details Modal / Drawer */}
      {detailRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-scale-up">
            
            <div className="p-6 bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center justify-between">
              <div>
                <span className="text-xs text-blue-300 font-mono font-bold uppercase">{detailRecord.id}</span>
                <h3 className="text-lg font-bold text-white">{detailRecord.fullName}</h3>
              </div>
              <button
                onClick={() => setDetailRecord(null)}
                className="p-1 hover:bg-white/10 rounded-xl text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">CNIC Number</span>
                  <span className="font-mono font-bold text-slate-800 text-sm">{detailRecord.cnic}</span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Phone Number</span>
                  <span className="font-bold text-slate-800 text-sm">{detailRecord.phone}</span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Email Address</span>
                  <span className="font-medium text-slate-800 truncate block">{detailRecord.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Department</span>
                  <span className="font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-[11px] inline-block mt-0.5">
                    {detailRecord.department}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 uppercase text-[10px] font-bold block mb-1">Residential Address</span>
                <p className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-800 font-medium">
                  {detailRecord.address}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Entry Date</span>
                  <span className="font-semibold text-slate-700">{detailRecord.date}</span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Record Status</span>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      detailRecord.status === 'Active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : detailRecord.status === 'Pending'
                        ? 'bg-amber-100 text-amber-800'
                        : detailRecord.status === 'Flagged'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {detailRecord.status}
                  </span>
                </div>
              </div>

              {detailRecord.notes && (
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block mb-1">Notes / Audit Remarks</span>
                  <p className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/60 text-slate-800 italic">
                    "{detailRecord.notes}"
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <span>Created: {detailRecord.createdAt.slice(0, 10)}</span>
                <span>By: {detailRecord.createdBy}</span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => {
                  const rec = detailRecord;
                  setDetailRecord(null);
                  onOpenEditModal(rec);
                }}
                className="py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl"
              >
                Edit Record
              </button>
              <button
                onClick={() => setDetailRecord(null)}
                className="py-2 px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
