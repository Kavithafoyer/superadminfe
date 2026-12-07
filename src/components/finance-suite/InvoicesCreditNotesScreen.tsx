'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Hourglass,
  MoreVertical,
  Percent,
  Plus,
  RefreshCw,
  Search,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DonutChartWithLegend,
  DonutSegment,
  exportCsv,
  KpiTile,
  ReportCard,
} from '@/components/usage-reports/ReportsShell';

const INVOICE_STATUS_SEGMENTS: DonutSegment[] = [
  { label: 'Paid', value: 728, displayValue: '728', percentLabel: '86.5%', color: '#22c55e' },
  { label: 'Outstanding', value: 114, displayValue: '114', percentLabel: '13.5%', color: '#facc15' },
  { label: 'Overdue', value: 28, displayValue: '28', percentLabel: '3.3%', color: '#8b5cf6' },
];

const CREDIT_NOTE_SEGMENTS: DonutSegment[] = [
  { label: 'Service Adjustment', value: 40, displayValue: '40%', percentLabel: '₹7.2 L', color: '#2563eb' },
  { label: 'Billing Correction', value: 28, displayValue: '28%', percentLabel: '₹5.0 L', color: '#22c55e' },
  { label: 'Cancellation', value: 18, displayValue: '18%', percentLabel: '₹3.2 L', color: '#f59e0b' },
  { label: 'Discount / Price Revision', value: 10, displayValue: '10%', percentLabel: '₹1.8 L', color: '#f472b6' },
  { label: 'Others', value: 4, displayValue: '4%', percentLabel: '₹0.8 L', color: '#8b5cf6' },
];

const INVOICE_TREND = [
  { month: 'Jul', billed: 36, paid: 28, rate: '88%' },
  { month: 'Aug', billed: 44, paid: 35, rate: '89%' },
  { month: 'Sep', billed: 56, paid: 46, rate: '91%' },
  { month: 'Oct', billed: 68, paid: 58, rate: '92%' },
  { month: 'Nov', billed: 80, paid: 70, rate: '93%' },
  { month: 'Dec', billed: 96, paid: 86, rate: '94%' },
];

const INVOICES_DATA = [
  {
    rank: 1,
    no: 'INV-2026-0842',
    customer: 'ABC Public School',
    product: 'Pegatto Education',
    badge: 'bg-violet-50 text-[#6222cc]',
    invoiceDate: '29 Nov 2026',
    dueDate: '13 Dec 2026',
    amount: '₹ 36.00 L',
    paid: '₹ 36.00 L',
    balance: '₹ 0',
    status: 'Paid',
    creditNote: '—',
  },
  {
    rank: 2,
    no: 'INV-2026-0841',
    customer: 'TechNova Systems',
    product: 'Pegatto IT',
    badge: 'bg-sky-50 text-sky-700',
    invoiceDate: '28 Nov 2026',
    dueDate: '12 Dec 2026',
    amount: '₹ 24.00 L',
    paid: '₹ 24.00 L',
    balance: '₹ 0',
    status: 'Paid',
    creditNote: '—',
  },
  {
    rank: 3,
    no: 'INV-2026-0840',
    customer: 'Indra Store',
    product: 'Pegatto Retail',
    badge: 'bg-emerald-50 text-emerald-700',
    invoiceDate: '27 Nov 2026',
    dueDate: '11 Dec 2026',
    amount: '₹ 18.00 L',
    paid: '₹ 10.00 L',
    balance: '₹ 8.00 L',
    status: 'Partially Paid',
    creditNote: 'CN-2026-0031',
  },
  {
    rank: 4,
    no: 'INV-2026-0839',
    customer: 'Sunrise Realty',
    product: 'Pegatto Real Estate',
    badge: 'bg-amber-50 text-amber-700',
    invoiceDate: '26 Nov 2026',
    dueDate: '10 Dec 2026',
    amount: '₹ 12.00 L',
    paid: '₹ 0',
    balance: '₹ 12.00 L',
    status: 'Overdue',
    creditNote: '—',
  },
  {
    rank: 5,
    no: 'INV-2026-0838',
    customer: 'GreenField Group',
    product: 'Pegatto People',
    badge: 'bg-pink-50 text-pink-700',
    invoiceDate: '25 Nov 2026',
    dueDate: '09 Dec 2026',
    amount: '₹ 10.00 L',
    paid: '₹ 10.00 L',
    balance: '₹ 0',
    status: 'Paid',
    creditNote: 'CN-2026-0030',
  },
];

export function InvoicesCreditNotesScreen() {
  const [activeTab, setActiveTab] = useState<'all' | 'credit' | 'outstanding' | 'overdue'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return INVOICES_DATA.filter((row) => {
      if (activeTab === 'credit' && row.creditNote === '—') return false;
      if (activeTab === 'outstanding' && row.balance === '₹ 0') return false;
      if (activeTab === 'overdue' && row.status !== 'Overdue') return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        row.no.toLowerCase().includes(q) ||
        row.customer.toLowerCase().includes(q) ||
        row.product.toLowerCase().includes(q)
      );
    });
  }, [activeTab, search]);

  const handleExport = () => {
    exportCsv(
      'invoices-credit-notes.csv',
      ['Invoice No.', 'Customer', 'Product', 'Invoice Date', 'Due Date', 'Amount', 'Paid', 'Balance', 'Status', 'Credit Note'],
      filtered.map((r) => [r.no, r.customer, r.product, r.invoiceDate, r.dueDate, r.amount, r.paid, r.balance, r.status, r.creditNote])
    );
    toast.success('Invoices & Credit Notes exported');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Invoices &amp; Credit Notes
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Create, manage and track invoices, credit notes, and outstanding payments.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toast.info('Create Invoice')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#521cb0]"
          >
            <Plus className="h-4 w-4" />
            Create Invoice
          </button>
          <button
            type="button"
            onClick={() => toast.info('Create Credit Note')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            Create Credit Note
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            type="button"
            onClick={() => toast.info('Invoice Settings')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" />
            Invoice Settings
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile label="Billed Amount (842 Invoices)" value="₹ 5.42 Cr" tone="sky" icon={<FileText className="h-5 w-5" />} />
        <KpiTile label="Paid Amount (728 Invoices)" value="₹ 4.86 Cr" tone="emerald" icon={<CheckCircle2 className="h-5 w-5" />} />
        <KpiTile label="Outstanding (114 Invoices)" value="₹ 56 L" tone="amber" icon={<Hourglass className="h-5 w-5" />} />
        <KpiTile label="Credit Notes (32 Notes)" value="₹ 18 L" tone="violet" icon={<RefreshCw className="h-5 w-5" />} />
        <KpiTile label="Credit Note Rate" value="2.9%" tone="rose" icon={<Percent className="h-5 w-5" />} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Invoice Trend (Billed vs Paid)" className="xl:col-span-4">
          <div className="h-44 w-full pt-2">
            <svg viewBox="0 0 360 140" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="24" x2="345" y1={18 + i * 28} y2={18 + i * 28} stroke="#f1f5f9" strokeWidth="1" />
              ))}
              {INVOICE_TREND.map((d, idx) => {
                const x = 32 + idx * 52;
                const h1 = (d.billed / 110) * 90;
                const h2 = (d.paid / 110) * 90;
                return (
                  <g key={d.month}>
                    <rect x={x} y={118 - h1} width="12" height={h1} rx="2" fill="#7c3aed" />
                    <rect x={x + 14} y={118 - h2} width="12" height={h2} rx="2" fill="#22c55e" />
                    <text x={x + 13} y="134" textAnchor="middle" className="fill-slate-500 text-[10px]">
                      {d.month}
                    </text>
                  </g>
                );
              })}
              <polyline
                fill="none"
                stroke="#6d28d9"
                strokeWidth="2"
                points={INVOICE_TREND.map((_, idx) => `${45 + idx * 52},${34 - idx * 3}`).join(' ')}
              />
            </svg>
          </div>
          <div className="mt-1 flex items-center justify-center gap-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />Billed Amount</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-green-500" />Paid Amount</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-violet-700 bg-white" />Collection Rate</span>
          </div>
        </ReportCard>

        <ReportCard title="Invoice Status (842)" className="xl:col-span-4">
          <DonutChartWithLegend segments={INVOICE_STATUS_SEGMENTS} centerPrimary="842" centerSecondary="Invoices" />
        </ReportCard>

        <ReportCard title="Credit Notes by Reason (₹ 18 L)" className="xl:col-span-4">
          <DonutChartWithLegend segments={CREDIT_NOTE_SEGMENTS} centerPrimary="₹ 18 L" centerSecondary="Credit Notes" />
        </ReportCard>
      </div>

      {/* Table */}
      <ReportCard
        title="Invoices & Credit Notes"
        rightSlot={
          <button
            type="button"
            onClick={() => toast.info('Aging Report opened')}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Aging Report
          </button>
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
          {[
            { id: 'all', label: 'All Invoices (842)' },
            { id: 'credit', label: 'Credit Notes (32)' },
            { id: 'outstanding', label: 'Outstanding (114)' },
            { id: 'overdue', label: 'Overdue (28)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`border-b-2 pb-2.5 transition ${
                activeTab === tab.id ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mb-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Invoice No., Customer, Order, or Product..."
              className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs focus:border-violet-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Invoice No.</th>
                <th className="py-2 pr-2">Customer / Company</th>
                <th className="py-2 pr-2">Product / Edition</th>
                <th className="py-2 pr-2">Invoice Date</th>
                <th className="py-2 pr-2">Due Date</th>
                <th className="py-2 pr-2 text-right">Invoice Amount</th>
                <th className="py-2 pr-2 text-right">Paid Amount</th>
                <th className="py-2 pr-2 text-right">Balance</th>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2 pr-2">Credit Note</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={row.no} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-2 text-slate-500">{row.rank}</td>
                  <td className="py-2.5 pr-2 font-semibold text-blue-600">{row.no}</td>
                  <td className="py-2.5 pr-2 font-semibold text-slate-900">{row.customer}</td>
                  <td className="py-2.5 pr-2">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${row.badge}`}>
                      {row.product}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 text-slate-600">{row.invoiceDate}</td>
                  <td className="py-2.5 pr-2 text-slate-600">{row.dueDate}</td>
                  <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{row.amount}</td>
                  <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{row.paid}</td>
                  <td className="py-2.5 pr-2 text-right font-semibold text-slate-700">{row.balance}</td>
                  <td className="py-2.5 pr-2">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      row.status === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : row.status === 'Partially Paid'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 font-medium text-blue-600">{row.creditNote}</td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1 text-slate-500">
                      <button type="button" onClick={() => toast.info(`Viewing ${row.no}`)} className="rounded p-1 hover:bg-slate-100">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button type="button" className="rounded p-1 hover:bg-slate-100">
                        <MoreVertical className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ReportCard>
    </div>
  );
}
