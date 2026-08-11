import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { DatabaseRecord } from '../types';

export const exportToExcel = (records: DatabaseRecord[], filename = 'Smart_Database_Records.xlsx') => {
  const exportData = records.map((r, index) => ({
    'S.No': index + 1,
    'ID': r.id,
    'Full Name': r.fullName,
    'CNIC': r.cnic,
    'Phone': r.phone,
    'Email': r.email,
    'Address': r.address,
    'Department': r.department,
    'Entry Date': r.date,
    'Status': r.status,
    'Notes': r.notes || '-'
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  
  // Set column widths
  const colWidths = [
    { wch: 6 },  // S.No
    { wch: 12 }, // ID
    { wch: 22 }, // Name
    { wch: 18 }, // CNIC
    { wch: 16 }, // Phone
    { wch: 24 }, // Email
    { wch: 30 }, // Address
    { wch: 18 }, // Dept
    { wch: 12 }, // Date
    { wch: 10 }, // Status
    { wch: 25 }  // Notes
  ];
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Database Records');

  XLSX.writeFile(workbook, filename);
};

export const exportToCSV = (records: DatabaseRecord[], filename = 'Smart_Database_Records.csv') => {
  const headers = ['ID', 'Full Name', 'CNIC', 'Phone', 'Email', 'Address', 'Department', 'Date', 'Status'];
  const rows = records.map(r => [
    `"${r.id}"`,
    `"${r.fullName}"`,
    `"${r.cnic}"`,
    `"${r.phone}"`,
    `"${r.email}"`,
    `"${r.address.replace(/"/g, '""')}"`,
    `"${r.department}"`,
    `"${r.date}"`,
    `"${r.status}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToPDF = (records: DatabaseRecord[], title = 'Database Analysis System Report', filename = 'Muhammad_Umar_AI_Database_Report.pdf') => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  // Header Styling (Blue & White theme)
  doc.setFillColor(30, 58, 138); // Deep Blue (#1e3a8a)
  doc.rect(0, 0, 297, 24, 'F');

  // Title Text
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('MUHAMMAD UMAR AI DATABASE ANALYZER', 14, 11);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${title} | Developer: Muhammad Umar (Karachi, Pakistan)`, 14, 18);

  // Export metadata
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  doc.text(`Generated: ${today} | Total Records: ${records.length}`, 180, 18);

  // Table Data Preparation
  const tableData = records.map((r, i) => [
    (i + 1).toString(),
    r.id,
    r.fullName,
    r.cnic,
    r.phone,
    r.email,
    r.department,
    r.date,
    r.status
  ]);

  autoTable(doc, {
    startY: 28,
    head: [['#', 'ID', 'Full Name', 'CNIC', 'Phone', 'Email', 'Department', 'Date', 'Status']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [37, 99, 235], // Blue 600 (#2563eb)
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59] // Slate 800
    },
    alternateRowStyles: {
      fillColor: [241, 245, 249] // Slate 100
    },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 22 },
      2: { cellWidth: 38 },
      3: { cellWidth: 32 },
      4: { cellWidth: 30 },
      5: { cellWidth: 42 },
      6: { cellWidth: 32 },
      7: { cellWidth: 22 },
      8: { cellWidth: 20 }
    },
    margin: { top: 28, left: 14, right: 14 }
  });

  // Footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Page ${i} of ${pageCount} — Confidential & Proprietary Document`, 14, 202);
  }

  doc.save(filename);
};

export const parseCSVToRecords = (csvText: string, defaultRecordType = 'customer'): DatabaseRecord[] => {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length <= 1) return [];

  // Parse headers
  const rawHeaders = lines[0].split(',').map(h => h.replace(/^["']|["']$/g, '').trim().toLowerCase());
  
  const parsedRecords: DatabaseRecord[] = [];
  const todayStr = new Date().toISOString().split('T')[0];

  for (let i = 1; i < lines.length; i++) {
    // Basic CSV regex split taking quotes into account
    const matches = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
    const values = matches.map(val => val.replace(/^["']|["']$/g, '').trim());

    if (values.length < 2) continue;

    const rowObj: Record<string, string> = {};
    rawHeaders.forEach((h, idx) => {
      rowObj[h] = values[idx] || '';
    });

    const fullName = rowObj['full name'] || rowObj['fullname'] || rowObj['name'] || `Imported Record ${i}`;
    const cnic = rowObj['cnic'] || '42101-0000000-0';
    const phone = rowObj['phone'] || rowObj['phone number'] || '+92 300 0000000';
    const email = rowObj['email'] || 'imported@example.com';
    const address = rowObj['address'] || 'Karachi, Pakistan';
    const department = rowObj['department'] || 'General';
    const date = rowObj['date'] || rowObj['entry date'] || todayStr;
    const status = (rowObj['status'] || 'Active') as any;

    const prefix = defaultRecordType === 'customer' ? 'CUST' 
                 : defaultRecordType === 'employee' ? 'EMP' 
                 : defaultRecordType === 'account' ? 'ACC' 
                 : defaultRecordType === 'transaction' ? 'TXN' 
                 : defaultRecordType === 'office' ? 'OFF' 
                 : defaultRecordType === 'inventory' ? 'INV' 
                 : 'REC';

    const id = rowObj['id'] || `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;

    parsedRecords.push({
      id,
      fullName,
      cnic,
      phone,
      email,
      address,
      department,
      date,
      status: ['Active', 'Pending', 'Flagged', 'Archived', 'In Stock', 'Low Stock', 'Paid'].includes(status) ? status : 'Active',
      recordType: defaultRecordType as any,
      notes: rowObj['notes'] || 'Imported via CSV file',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'CSV Importer'
    });
  }

  return parsedRecords;
};

