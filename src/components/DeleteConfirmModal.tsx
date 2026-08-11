import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { DatabaseRecord } from '../types';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  record: DatabaseRecord | null;
  onClose: () => void;
  onConfirm: (recordId: string) => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  record,
  onClose,
  onConfirm
}) => {
  if (!isOpen || !record) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-scale-up">
        
        <div className="p-6 text-center space-y-4">
          <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto ring-8 ring-rose-50">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-900">Delete Record Confirmation</h3>
            <p className="text-xs text-slate-500 mt-1">
              Are you sure you want to permanently delete this profile record from the analyzer database?
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400 font-bold">Record ID:</span>
              <span className="font-mono font-bold text-blue-600">{record.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-bold">Full Name:</span>
              <span className="font-semibold text-slate-900">{record.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-bold">CNIC:</span>
              <span className="font-mono text-slate-700">{record.cnic}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-bold">Department:</span>
              <span className="text-slate-700">{record.department}</span>
            </div>
          </div>

          <p className="text-[11px] text-rose-600 font-semibold bg-rose-50 p-2.5 rounded-xl border border-rose-200/60">
            ⚠️ This action cannot be undone. An audit log entry will be created.
          </p>

          <div className="pt-2 flex items-center gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                onConfirm(record.id);
                onClose();
              }}
              className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-600/20 flex items-center justify-center gap-1.5 transition-all"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Permanently</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
