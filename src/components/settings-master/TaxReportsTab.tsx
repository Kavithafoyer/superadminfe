'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  Coins,
  Download,
  FileText,
  Layers,
  Percent,
  RefreshCw,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  fetchTaxReportInvoices,
  type TaxInvoiceRow,
} from '@/service/api/taxMastersApi';
import { SettingsPanel } from './SettingsControls';
import { MasterKpiCard } from './SettingsMasterShared';
import { metricsGrid } from './RuleControls';
import { tableStyle } from './MasterRecords';
import { TRANSACTION_TYPES, type TaxMasterRef } from './taxMastersTypes';

interface TaxReportsTabProps {
  taxMasters: TaxMasterRef[];
}

const PAGE_SIZE = 8;

const formatCurrency = (val: number) =>
  `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function TaxReportsTab({ taxMasters }: TaxReportsTabProps) {
  const [invoices, setInvoices] = useState<TaxInvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [taxTypeFilter, setTaxTypeFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const loadData = () => {
    setLoading(true);
    fetchTaxReportInvoices()
      .then((rows) => setInvoices(rows))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchTaxReportInvoices()
      .then((rows) => {
        if (active) setInvoices(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const countries = useMemo(
    () => Array.from(new Set(invoices.map((i) => i.country).filter(Boolean))),
    [invoices]
  );
  const customers = useMemo(
    () => Array.from(new Set(invoices.map((i) => i.customerName).filter(Boolean))),
    [invoices]
  );
  const taxTypes = useMemo(
    () => Array.from(new Set(taxMasters.map((t) => t.type).filter(Boolean))),
    [taxMasters]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (dateFrom && inv.invoiceDate && inv.invoiceDate < dateFrom) return false;
      if (dateTo && inv.invoiceDate && inv.invoiceDate > dateTo) return false;
      if (countryFilter && inv.country !== countryFilter) return false;
      if (taxTypeFilter && !inv.taxName.toLowerCase().includes(taxTypeFilter.toLowerCase())) {
        return false;
      }
      if (customerFilter && inv.customerName !== customerFilter) return false;
      if (txTypeFilter && inv.transactionType.toLowerCase() !== txTypeFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter && inv.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (
        q &&
        !inv.invoiceNumber.toLowerCase().includes(q) &&
        !inv.customerName.toLowerCase().includes(q) &&
        !inv.taxName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    invoices,
    dateFrom,
    dateTo,
    countryFilter,
    taxTypeFilter,
    customerFilter,
    txTypeFilter,
    statusFilter,
    search,
  ]);

  const summary = useMemo(() => {
    return filtered.reduce(
      (acc, r) => ({
        taxable: acc.taxable + r.taxableAmount,
        tax: acc.tax + r.taxAmount,
        cgst: acc.cgst + r.cgstAmount,
        sgst: acc.sgst + r.sgstAmount,
        igst: acc.igst + r.igstAmount,
      }),
      { taxable: 0, tax: 0, cgst: 0, sgst: 0, igst: 0 }
    );
  }, [filtered]);

  const byTax = useMemo(() => {
    const map = new Map<
      string,
      { taxName: string; taxRate: number; taxable: number; tax: number }
    >();
    filtered.forEach((inv) => {
      const key = `${inv.taxName}-${inv.taxRate}`;
      const existing = map.get(key) ?? {
        taxName: inv.taxName,
        taxRate: inv.taxRate,
        taxable: 0,
        tax: 0,
      };
      existing.taxable += inv.taxableAmount;
      existing.tax += inv.taxAmount;
      map.set(key, existing);
    });
    return Array.from(map.values());
  }, [filtered]);

  const byTransactionType = useMemo(() => {
    return TRANSACTION_TYPES.map((tt) => {
      const matching = filtered.filter(
        (inv) =>
          inv.transactionType.toLowerCase() === tt.toLowerCase() ||
          (tt === 'Additional Storage' && inv.transactionType.toLowerCase().includes('storage'))
      );
      return {
        type: tt,
        count: matching.length,
        taxable: matching.reduce((n, r) => n + r.taxableAmount, 0),
        tax: matching.reduce((n, r) => n + r.taxAmount, 0),
      };
    });
  }, [filtered]);

  const byCustomer = useMemo(() => {
    const map = new Map<
      string,
      { customerName: string; count: number; taxable: number; tax: number }
    >();
    filtered.forEach((inv) => {
      const existing = map.get(inv.customerName) ?? {
        customerName: inv.customerName,
        count: 0,
        taxable: 0,
        tax: 0,
      };
      existing.count += 1;
      existing.taxable += inv.taxableAmount;
      existing.tax += inv.taxAmount;
      map.set(inv.customerName, existing);
    });
    return Array.from(map.values());
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.info('No tax transaction rows to export.');
      return;
    }
    const headers = [
      'Invoice Number',
      'Customer',
      'Transaction Type',
      'Tax Name',
      'Tax Rate (%)',
      'Taxable Amount',
      'Tax Amount',
      'Invoice Date',
    ];
    const rows = filtered.map((r) => [
      r.invoiceNumber,
      `"${r.customerName.replace(/"/g, '""')}"`,
      r.transactionType,
      `"${r.taxName.replace(/"/g, '""')}"`,
      r.taxRate,
      r.taxableAmount.toFixed(2),
      r.taxAmount.toFixed(2),
      r.invoiceDate,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tax-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Tax report exported to CSV.');
  };

  return (
    <div className="space-y-5">
      {/* Top Filters */}
      <SettingsPanel
        title="Report Filters"
        icon={ChartColumn}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw className={`size-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleExportCsv}
              className="bg-[#6222cc] text-white hover:bg-[#521bb0]"
            >
              <Download className="size-3.5 mr-1" />
              Export CSV
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div>
            <span className="text-[11px] font-medium text-slate-500">Date From</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div>
            <span className="text-[11px] font-medium text-slate-500">Date To</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div>
            <span className="text-[11px] font-medium text-slate-500">Country</span>
            <select
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 w-full rounded-md border bg-background px-2"
            >
              <option value="">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="text-[11px] font-medium text-slate-500">Tax Type</span>
            <select
              value={taxTypeFilter}
              onChange={(e) => {
                setTaxTypeFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 w-full rounded-md border bg-background px-2"
            >
              <option value="">All Tax Types</option>
              {taxTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="text-[11px] font-medium text-slate-500">Customer</span>
            <select
              value={customerFilter}
              onChange={(e) => {
                setCustomerFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 w-full rounded-md border bg-background px-2"
            >
              <option value="">All Customers</option>
              {customers.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="text-[11px] font-medium text-slate-500">Transaction Type</span>
            <select
              value={txTypeFilter}
              onChange={(e) => {
                setTxTypeFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 w-full rounded-md border bg-background px-2"
            >
              <option value="">All Transactions</option>
              {TRANSACTION_TYPES.map((tt) => (
                <option key={tt} value={tt}>
                  {tt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="text-[11px] font-medium text-slate-500">Status</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 w-full rounded-md border bg-background px-2"
            >
              <option value="">All Status</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div>
            <span className="text-[11px] font-medium text-slate-500">Search</span>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 size-3.5 text-[#6222cc]" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Invoice, customer or tax…"
                className="pl-8"
              />
            </div>
          </div>
        </div>
      </SettingsPanel>

      {/* 5 Summary KPI Cards */}
      <div className={metricsGrid}>
        <MasterKpiCard
          icon={Coins}
          value={formatCurrency(summary.taxable)}
          label="Total Taxable Amount"
          tone="purple"
        />
        <MasterKpiCard
          icon={Percent}
          value={formatCurrency(summary.tax)}
          label="Total Tax Collected"
          tone="green"
        />
        <MasterKpiCard
          icon={Layers}
          value={formatCurrency(summary.cgst)}
          label="CGST Collected"
          tone="amber"
        />
        <MasterKpiCard
          icon={Layers}
          value={formatCurrency(summary.sgst)}
          label="SGST Collected"
          tone="sky"
        />
        <MasterKpiCard
          icon={Layers}
          value={formatCurrency(summary.igst)}
          label="IGST Collected"
          tone="rose"
        />
      </div>

      {/* Section 1 & 2: Tax Collection Summary + Tax by Transaction Type */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SettingsPanel title="Tax Collection Summary" icon={Percent}>
          <div className="overflow-x-auto">
            <table className={tableStyle}>
              <thead>
                <tr>
                  <th>Tax Name</th>
                  <th>Taxable Amount</th>
                  <th>Tax Rate</th>
                  <th>Tax Amount</th>
                </tr>
              </thead>
              <tbody>
                {byTax.map((row) => (
                  <tr key={`${row.taxName}-${row.taxRate}`}>
                    <td className="font-semibold">{row.taxName}</td>
                    <td>{formatCurrency(row.taxable)}</td>
                    <td>{row.taxRate}%</td>
                    <td className="font-semibold">{formatCurrency(row.tax)}</td>
                  </tr>
                ))}
                {byTax.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-muted-foreground">
                      {loading ? 'Loading invoice tax data…' : 'No tax collection data available.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </SettingsPanel>

        <SettingsPanel title="Tax by Transaction Type" icon={Layers}>
          <div className="overflow-x-auto">
            <table className={tableStyle}>
              <thead>
                <tr>
                  <th>Transaction Type</th>
                  <th>Invoices</th>
                  <th>Taxable Amount</th>
                  <th>Tax Amount</th>
                </tr>
              </thead>
              <tbody>
                {byTransactionType.map((row) => (
                  <tr key={row.type}>
                    <td className="font-semibold">{row.type}</td>
                    <td>{row.count}</td>
                    <td>{formatCurrency(row.taxable)}</td>
                    <td className="font-semibold">{formatCurrency(row.tax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SettingsPanel>
      </div>

      {/* Section 3: Tax by Customer */}
      <SettingsPanel title="Tax by Customer" icon={Building2}>
        <div className="overflow-x-auto">
          <table className={tableStyle}>
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Invoice Count</th>
                <th>Taxable Amount</th>
                <th>Tax Amount</th>
              </tr>
            </thead>
            <tbody>
              {byCustomer.map((row) => (
                <tr key={row.customerName}>
                  <td className="font-semibold">{row.customerName}</td>
                  <td>{row.count}</td>
                  <td>{formatCurrency(row.taxable)}</td>
                  <td className="font-semibold">{formatCurrency(row.tax)}</td>
                </tr>
              ))}
              {byCustomer.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-muted-foreground">
                    {loading ? 'Loading customer tax summary…' : 'No customer invoice data available.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </SettingsPanel>

      {/* Section 4: Tax Transaction Details */}
      <SettingsPanel title={`Tax Transaction Details (${filtered.length})`} icon={FileText}>
        <div className="overflow-x-auto">
          <table className={tableStyle}>
            <thead>
              <tr>
                <th>Invoice Number</th>
                <th>Customer</th>
                <th>Transaction Type</th>
                <th>Tax Name</th>
                <th>Tax Rate</th>
                <th>Taxable Amount</th>
                <th>Tax Amount</th>
                <th>Invoice Date</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id}>
                  <td className="font-semibold">{row.invoiceNumber}</td>
                  <td>{row.customerName}</td>
                  <td>{row.transactionType}</td>
                  <td>{row.taxName}</td>
                  <td>{row.taxRate}%</td>
                  <td>{formatCurrency(row.taxableAmount)}</td>
                  <td className="font-semibold">{formatCurrency(row.taxAmount)}</td>
                  <td className="whitespace-nowrap">{row.invoiceDate || '—'}</td>
                </tr>
              ))}
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    {loading
                      ? 'Loading invoice tax transactions…'
                      : 'No tax transactions found for the selected filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
          <span>
            Showing {filtered.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}–
            {(safePage - 1) * PAGE_SIZE + visibleRows.length} of {filtered.length} transactions
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <span>
              {safePage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </SettingsPanel>
    </div>
  );
}
