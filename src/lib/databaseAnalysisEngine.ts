import { getSupabaseClient } from './supabase';

export interface ColumnAnalysis {
  columnName: string;
  dataType: 'number' | 'string' | 'boolean' | 'date' | 'json' | 'unknown';
  totalRows: number;
  nullCount: number;
  nullPercentage: number;
  uniqueCount: number;
  hasDuplicates: boolean;
  sampleValues: string[];
}

export interface TableAnalysisResult {
  tableName: string;
  rowCount: number;
  columnCount: number;
  columns: ColumnAnalysis[];
  rawRows: Record<string, any>[];
  hasError: boolean;
  errorMessage?: string;
}

export interface NumericMetric {
  tableName: string;
  columnName: string;
  count: number;
  min: number;
  max: number;
  sum: number;
  avg: number;
}

export interface DateMetric {
  tableName: string;
  columnName: string;
  earliestDate: string | null;
  latestDate: string | null;
  recordsByMonth: { month: string; count: number }[];
}

export interface DataQualityIssue {
  type: 'empty_table' | 'high_null' | 'duplicate_keys' | 'missing_primary_key';
  tableName: string;
  columnName?: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
}

export interface DomainAnalysis {
  customers?: {
    total: number;
    statusBreakdown: Record<string, number>;
    totalSpent: number;
    topCustomers: { name: string; amount: number; cnic: string }[];
  };
  transactions?: {
    total: number;
    totalAmount: number;
    avgAmount: number;
    maxAmount: number;
    minAmount: number;
    statusBreakdown: Record<string, number>;
    monthlyTrend: Record<string, number>;
  };
  inventory?: {
    totalItems: number;
    totalStock: number;
    lowStockCount: number;
    categoryBreakdown: Record<string, number>;
    lowStockList: { name: string; stock: number; category: string }[];
  };
  bank?: {
    totalAccounts: number;
    totalBalance: number;
    avgBalance: number;
    statusBreakdown: Record<string, number>;
  };
  employees?: {
    totalEmployees: number;
    avgSalary: number;
    departmentBreakdown: Record<string, number>;
    roleBreakdown: Record<string, number>;
  };
  financials?: {
    totalReports: number;
    totalAmount: number;
    categoryBreakdown: Record<string, number>;
  };
}

export interface AIInsightItem {
  id: string;
  category: 'volume' | 'financial' | 'quality' | 'timeline' | 'inventory' | 'hr';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'success';
}

export interface FullDatabaseAnalysisReport {
  timestamp: string;
  totalTables: number;
  totalRecords: number;
  tableAnalyses: TableAnalysisResult[];
  numericMetrics: NumericMetric[];
  dateMetrics: DateMetric[];
  qualityIssues: DataQualityIssue[];
  qualityScore: number;
  domainAnalysis: DomainAnalysis;
  aiInsights: AIInsightItem[];
}

/**
 * Perform deep, dynamic real-data analysis across all 9 Supabase tables
 */
export const runFullDatabaseAnalysis = async (): Promise<FullDatabaseAnalysisReport> => {
  const supabase = getSupabaseClient();
  const timestamp = new Date().toLocaleString();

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

  const tableAnalyses: TableAnalysisResult[] = [];
  const numericMetrics: NumericMetric[] = [];
  const dateMetrics: DateMetric[] = [];
  const qualityIssues: DataQualityIssue[] = [];

  let totalRecords = 0;

  if (!supabase) {
    return {
      timestamp,
      totalTables: 0,
      totalRecords: 0,
      tableAnalyses: [],
      numericMetrics: [],
      dateMetrics: [],
      qualityIssues: [{
        type: 'empty_table',
        tableName: 'database',
        severity: 'high',
        message: 'Supabase credentials not configured in settings.'
      }],
      qualityScore: 0,
      domainAnalysis: {},
      aiInsights: [{
        id: '1',
        category: 'quality',
        title: 'Supabase Offline',
        description: 'Please connect your Supabase credentials in settings to view live metrics.',
        severity: 'warning'
      }]
    };
  }

  // 1. Fetch rows for every table dynamically
  for (const tableName of targetTables) {
    try {
      const { data: rows, error } = await supabase.from(tableName).select('*').limit(1000);

      if (error) {
        console.warn(`Error querying table ${tableName}:`, error.message);
        tableAnalyses.push({
          tableName,
          rowCount: 0,
          columnCount: 0,
          columns: [],
          rawRows: [],
          hasError: true,
          errorMessage: error.message
        });
        continue;
      }

      const rowList = (rows && Array.isArray(rows)) ? rows : [];
      const rowCount = rowList.length;
      totalRecords += rowCount;

      if (rowCount === 0) {
        qualityIssues.push({
          type: 'empty_table',
          tableName,
          severity: 'low',
          message: `Table '${tableName}' is currently empty with 0 rows.`
        });
      }

      // Infer columns from rows or fallbacks
      const columnKeys = new Set<string>();
      rowList.forEach(r => Object.keys(r).forEach(k => columnKeys.add(k)));

      const columns: ColumnAnalysis[] = [];

      columnKeys.forEach(colName => {
        let nullCount = 0;
        const nonNullValues: any[] = [];
        const uniqueSet = new Set<any>();

        let isNumeric = true;
        let isDateType = false;
        let isBoolType = false;

        rowList.forEach(row => {
          const val = row[colName];
          if (val === null || val === undefined || val === '') {
            nullCount++;
          } else {
            nonNullValues.push(val);
            uniqueSet.add(String(val).toLowerCase().trim());

            if (typeof val !== 'number' && isNaN(Number(val))) {
              isNumeric = false;
            }

            if (typeof val === 'boolean') {
              isBoolType = true;
            }

            // Check date string pattern
            if (typeof val === 'string' && (val.includes('-') || val.includes('/')) && !isNaN(Date.parse(val)) && val.length >= 8) {
              isDateType = true;
            }
          }
        });

        const nullPercentage = rowCount > 0 ? Math.round((nullCount / rowCount) * 100) : 0;
        
        let dataType: ColumnAnalysis['dataType'] = 'string';
        if (isBoolType) dataType = 'boolean';
        else if (isNumeric && nonNullValues.length > 0) dataType = 'number';
        else if (isDateType && nonNullValues.length > 0) dataType = 'date';
        else if (typeof nonNullValues[0] === 'object') dataType = 'json';

        if (nullPercentage >= 50 && rowCount > 0) {
          qualityIssues.push({
            type: 'high_null',
            tableName,
            columnName: colName,
            severity: nullPercentage > 80 ? 'high' : 'medium',
            message: `Column '${colName}' in '${tableName}' has ${nullPercentage}% NULL/missing values.`
          });
        }

        const sampleValues = nonNullValues.slice(0, 3).map(v => String(v));

        columns.push({
          columnName: colName,
          dataType,
          totalRows: rowCount,
          nullCount,
          nullPercentage,
          uniqueCount: uniqueSet.size,
          hasDuplicates: uniqueSet.size < nonNullValues.length,
          sampleValues
        });

        // Numeric calculations if numeric column
        if (dataType === 'number' && nonNullValues.length > 0) {
          const numValues = nonNullValues.map(v => Number(v)).filter(n => !isNaN(n));
          if (numValues.length > 0) {
            const sum = numValues.reduce((acc, curr) => acc + curr, 0);
            const min = Math.min(...numValues);
            const max = Math.max(...numValues);
            const avg = sum / numValues.length;

            numericMetrics.push({
              tableName,
              columnName: colName,
              count: numValues.length,
              min,
              max,
              sum,
              avg
            });
          }
        }

        // Date calculations if date column
        if (dataType === 'date' && nonNullValues.length > 0) {
          const dateTimestamps = nonNullValues
            .map(v => new Date(v).getTime())
            .filter(t => !isNaN(t));

          if (dateTimestamps.length > 0) {
            const earliestTS = Math.min(...dateTimestamps);
            const latestTS = Math.max(...dateTimestamps);

            const monthMap: Record<string, number> = {};
            nonNullValues.forEach(v => {
              const d = new Date(v);
              if (!isNaN(d.getTime())) {
                const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                monthMap[monthKey] = (monthMap[monthKey] || 0) + 1;
              }
            });

            const recordsByMonth = Object.entries(monthMap)
              .map(([month, count]) => ({ month, count }))
              .sort((a, b) => a.month.localeCompare(b.month));

            dateMetrics.push({
              tableName,
              columnName: colName,
              earliestDate: new Date(earliestTS).toISOString().split('T')[0],
              latestDate: new Date(latestTS).toISOString().split('T')[0],
              recordsByMonth
            });
          }
        }
      });

      tableAnalyses.push({
        tableName,
        rowCount,
        columnCount: columns.length,
        columns,
        rawRows: rowList,
        hasError: false
      });

    } catch (err: any) {
      console.error(`Exception during analysis of table ${tableName}:`, err);
      tableAnalyses.push({
        tableName,
        rowCount: 0,
        columnCount: 0,
        columns: [],
        rawRows: [],
        hasError: true,
        errorMessage: err?.message || 'Failed to inspect table'
      });
    }
  }

  // 2. Domain Analyses based on actual row data
  const domainAnalysis: DomainAnalysis = {};

  // Customers
  const customerTable = tableAnalyses.find(t => t.tableName === 'customers');
  if (customerTable && customerTable.rawRows.length > 0) {
    const rows = customerTable.rawRows;
    const statusBreakdown: Record<string, number> = {};
    let totalSpent = 0;
    const topCustomers: { name: string; amount: number; cnic: string }[] = [];

    rows.forEach(r => {
      const status = r.status || 'Active';
      statusBreakdown[status] = (statusBreakdown[status] || 0) + 1;

      const amt = Number(r.amount || r.balance || 0);
      if (!isNaN(amt)) {
        totalSpent += amt;
      }

      topCustomers.push({
        name: r.full_name || r.name || 'Unnamed',
        amount: amt,
        cnic: r.cnic || 'N/A'
      });
    });

    topCustomers.sort((a, b) => b.amount - a.amount);

    domainAnalysis.customers = {
      total: rows.length,
      statusBreakdown,
      totalSpent,
      topCustomers: topCustomers.slice(0, 5)
    };
  }

  // Transactions
  const txTable = tableAnalyses.find(t => t.tableName === 'transactions');
  if (txTable && txTable.rawRows.length > 0) {
    const rows = txTable.rawRows;
    const amounts = rows.map(r => Number(r.amount || 0)).filter(n => !isNaN(n));
    const sumAmount = amounts.reduce((a, b) => a + b, 0);
    const avgAmount = amounts.length > 0 ? sumAmount / amounts.length : 0;
    const maxAmount = amounts.length > 0 ? Math.max(...amounts) : 0;
    const minAmount = amounts.length > 0 ? Math.min(...amounts) : 0;

    const statusBreakdown: Record<string, number> = {};
    const monthlyTrend: Record<string, number> = {};

    rows.forEach(r => {
      const status = r.status || 'Completed';
      statusBreakdown[status] = (statusBreakdown[status] || 0) + 1;

      if (r.date) {
        const d = new Date(r.date);
        if (!isNaN(d.getTime())) {
          const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          monthlyTrend[mKey] = (monthlyTrend[mKey] || 0) + Number(r.amount || 1);
        }
      }
    });

    domainAnalysis.transactions = {
      total: rows.length,
      totalAmount: sumAmount,
      avgAmount,
      maxAmount,
      minAmount,
      statusBreakdown,
      monthlyTrend
    };
  }

  // Inventory
  const invTable = tableAnalyses.find(t => t.tableName === 'inventory');
  if (invTable && invTable.rawRows.length > 0) {
    const rows = invTable.rawRows;
    let totalStock = 0;
    let lowStockCount = 0;
    const categoryBreakdown: Record<string, number> = {};
    const lowStockList: { name: string; stock: number; category: string }[] = [];

    rows.forEach(r => {
      const qty = Number(r.stock_quantity || r.stock || 0);
      if (!isNaN(qty)) {
        totalStock += qty;
        if (qty <= 5) {
          lowStockCount++;
          lowStockList.push({
            name: r.item_name || r.full_name || 'Item',
            stock: qty,
            category: r.category || 'General'
          });
        }
      }

      const cat = r.category || 'General';
      categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + 1;
    });

    domainAnalysis.inventory = {
      totalItems: rows.length,
      totalStock,
      lowStockCount,
      categoryBreakdown,
      lowStockList
    };
  }

  // Bank
  const bankTable = tableAnalyses.find(t => t.tableName === 'bank_accounts');
  if (bankTable && bankTable.rawRows.length > 0) {
    const rows = bankTable.rawRows;
    const balances = rows.map(r => Number(r.amount || r.balance || 0)).filter(n => !isNaN(n));
    const totalBalance = balances.reduce((a, b) => a + b, 0);
    const avgBalance = balances.length > 0 ? totalBalance / balances.length : 0;

    const statusBreakdown: Record<string, number> = {};
    rows.forEach(r => {
      const st = r.status || 'Active';
      statusBreakdown[st] = (statusBreakdown[st] || 0) + 1;
    });

    domainAnalysis.bank = {
      totalAccounts: rows.length,
      totalBalance,
      avgBalance,
      statusBreakdown
    };
  }

  // Employees
  const empTable = tableAnalyses.find(t => t.tableName === 'employees');
  if (empTable && empTable.rawRows.length > 0) {
    const rows = empTable.rawRows;
    const salaries = rows.map(r => Number(r.salary || 0)).filter(n => !isNaN(n));
    const totalSalary = salaries.reduce((a, b) => a + b, 0);
    const avgSalary = salaries.length > 0 ? totalSalary / salaries.length : 0;

    const departmentBreakdown: Record<string, number> = {};
    const roleBreakdown: Record<string, number> = {};

    rows.forEach(r => {
      const dept = r.department || 'General';
      departmentBreakdown[dept] = (departmentBreakdown[dept] || 0) + 1;

      const role = r.role || 'Staff';
      roleBreakdown[role] = (roleBreakdown[role] || 0) + 1;
    });

    domainAnalysis.employees = {
      totalEmployees: rows.length,
      avgSalary,
      departmentBreakdown,
      roleBreakdown
    };
  }

  // Financials
  const finTable = tableAnalyses.find(t => t.tableName === 'financial_reports');
  if (finTable && finTable.rawRows.length > 0) {
    const rows = finTable.rawRows;
    const amounts = rows.map(r => Number(r.amount || 0)).filter(n => !isNaN(n));
    const totalAmount = amounts.reduce((a, b) => a + b, 0);

    const categoryBreakdown: Record<string, number> = {};
    rows.forEach(r => {
      const cat = r.category || 'General';
      categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + 1;
    });

    domainAnalysis.financials = {
      totalReports: rows.length,
      totalAmount,
      categoryBreakdown
    };
  }

  // 3. AI Insights Generation based on real metrics
  const aiInsights: AIInsightItem[] = [];

  // Largest table insight
  const sortedTablesByRows = [...tableAnalyses].sort((a, b) => b.rowCount - a.rowCount);
  if (sortedTablesByRows.length > 0 && sortedTablesByRows[0].rowCount > 0) {
    const topT = sortedTablesByRows[0];
    const pct = Math.round((topT.rowCount / Math.max(totalRecords, 1)) * 100);
    aiInsights.push({
      id: 'insight-1',
      category: 'volume',
      title: `Table Volume Distribution (${topT.tableName})`,
      description: `Table '${topT.tableName}' holds the largest volume in Supabase with ${topT.rowCount} rows (${pct}% of total ${totalRecords} database rows).`,
      severity: 'info'
    });
  }

  // Financial sums insight
  const totalTxAmount = domainAnalysis.transactions?.totalAmount || 0;
  const totalBankBalance = domainAnalysis.bank?.totalBalance || 0;
  if (totalTxAmount > 0 || totalBankBalance > 0) {
    aiInsights.push({
      id: 'insight-2',
      category: 'financial',
      title: 'Monetary Aggregates Analysis',
      description: `Detected total recorded bank balances of PKR ${totalBankBalance.toLocaleString()} and active transaction ledger volume totaling PKR ${totalTxAmount.toLocaleString()}.`,
      severity: 'success'
    });
  }

  // Quality Issues insight
  const emptyTables = tableAnalyses.filter(t => t.rowCount === 0);
  if (emptyTables.length > 0) {
    aiInsights.push({
      id: 'insight-3',
      category: 'quality',
      title: 'Empty Schema Tables Detected',
      description: `${emptyTables.length} table(s) currently contain 0 records: ${emptyTables.map(t => `'${t.tableName}'`).join(', ')}. Populate these tables to enable fuller domain analytics.`,
      severity: 'warning'
    });
  }

  // Inventory Stock Warning
  if (domainAnalysis.inventory && domainAnalysis.inventory.lowStockCount > 0) {
    aiInsights.push({
      id: 'insight-4',
      category: 'inventory',
      title: 'Low Stock Quantity Alerts',
      description: `Found ${domainAnalysis.inventory.lowStockCount} inventory items with stock level ≤ 5 units (e.g. ${domainAnalysis.inventory.lowStockList.map(i => i.name).slice(0, 3).join(', ')}).`,
      severity: 'warning'
    });
  }

  // Employee HR Insights
  if (domainAnalysis.employees && domainAnalysis.employees.totalEmployees > 0) {
    aiInsights.push({
      id: 'insight-5',
      category: 'hr',
      title: 'HR Directory & Salary Metric',
      description: `Active workforce total is ${domainAnalysis.employees.totalEmployees} employees with an calculated average salary of PKR ${Math.round(domainAnalysis.employees.avgSalary).toLocaleString()}.`,
      severity: 'info'
    });
  }

  // Calculate Quality Score (100 - penalties)
  let qualityPenalty = (emptyTables.length * 5) + (qualityIssues.filter(i => i.type === 'high_null').length * 4);
  const qualityScore = Math.max(20, Math.min(100, 100 - qualityPenalty));

  return {
    timestamp,
    totalTables: tableAnalyses.length,
    totalRecords,
    tableAnalyses,
    numericMetrics,
    dateMetrics,
    qualityIssues,
    qualityScore,
    domainAnalysis,
    aiInsights
  };
};

/**
 * Export analysis result to CSV format string
 */
export const exportAnalysisToCSV = (report: FullDatabaseAnalysisReport): string => {
  const lines: string[] = [];
  lines.push(`MUHAMMAD UMAR AI DATABASE ANALYZER REPORT`);
  lines.push(`Generated At,${report.timestamp}`);
  lines.push(`Total Tables,${report.totalTables}`);
  lines.push(`Total Records,${report.totalRecords}`);
  lines.push(`Data Quality Score,${report.qualityScore}/100`);
  lines.push(``);

  lines.push(`TABLE OVERVIEW & COLUMN COUNTS`);
  lines.push(`Table Name,Row Count,Column Count,Status`);
  report.tableAnalyses.forEach(t => {
    lines.push(`"${t.tableName}",${t.rowCount},${t.columnCount},"${t.rowCount > 0 ? 'Active' : 'Empty'}"`);
  });
  lines.push(``);

  lines.push(`NUMERIC COLUMN METRICS`);
  lines.push(`Table,Column,Count,Sum,Average,Min,Max`);
  report.numericMetrics.forEach(n => {
    lines.push(`"${n.tableName}","${n.columnName}",${n.count},${n.sum},${n.avg.toFixed(2)},${n.min},${n.max}`);
  });
  lines.push(``);

  lines.push(`AI INSIGHTS & DATA OBSERVATIONS`);
  lines.push(`Category,Title,Description`);
  report.aiInsights.forEach(i => {
    lines.push(`"${i.category}","${i.title}","${i.description.replace(/"/g, '""')}"`);
  });

  return lines.join('\n');
};
