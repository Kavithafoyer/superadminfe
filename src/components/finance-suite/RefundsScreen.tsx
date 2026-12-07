'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Hourglass,
  MoreVertical,
  Percent,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Wallet,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DonutChartWithLegend,
  DonutSegment,
  exportCsv,
  KpiTile,
  ReportCard,
} from '@/components/usage-reports/ReportsShell';

const REFUND_STATUS_SEGMENTS: DonutSegment[] = [
  { label: 'Completed', value: 44, displayValue: '44', percentLabel: '78.6%', color: '#22c55e' },
  { label: 'In Process', value: 8, displayValue: '8', percentLabel: '14.3%', color: '#2563eb' },
  { label: 'Pending Approval', value: 8, displayValue: '8', percentLabel: '14.3%', color: '#f59e0b' },
  { label: 'Rejected', value: 4, displayValue: '4', percentLabel: '7.1%', color: '#f472b6' },
];

const REFUND_REASON_SEGMENTS: DonutSegment[] = [
  { label: 'Customer Cancellation', value: 42.9, displayValue: '42.9%', percentLabel: '24', color: '#2563eb' },
  { label: 'Duplicate Payment', value: 21.4, displayValue: '21.4%', percentLabel: '12', color: '#22c55e' },
  { label: 'Product Return', value: 14.3, displayValue: '14.3%', percentLabel: '8', color: '#f59e0b' },
  { label: 'Billing Correction', value: 10.7, displayValue: '10.7%', percentLabel: '6', color: '#f472b6' },
  { label: 'Others', value: 10.7, displayValue: '10.7%', percentLabel: '6', color: '#8b5cf6' },
];

const MONTHLY_REFUNDS = [
  { month: 'Jul', amount: 1.4, count: 6 },
  { month: 'Aug', amount: 1.7, count: 7 },
  { month: 'Sep', amount: 2.3, count: 9 },
  { month: 'Oct', amount: 2.9, count: 9 },
  { month: 'Nov', amount: 2.5, count: 11 },
  { month: 'Dec', amount: 4.1, count: 14 },
];

const REFUNDS_DATA = [
  {
    rank: 1,
    id: 'REF-2026-0056',
    orderId: 'ORD-2026-0840',
    customer: 'ABC Public School',
    city: 'Chennai',
    product: 'Pegatto Education',
    badge: 'bg-violet-50 text-[#6222cc]',
    amount: '₹ 4.00 L',
    reason: 'Customer Cancellation',
    requestedOn: '29 Nov 2026',
    status: 'Completed',
    processedOn: '29 Nov 2026',
  },
  {
    rank: 2,
    id: 'REF-2026-0055',
    orderId: 'ORD-2026-0838',
    customer: 'TechNova Systems',
    city: 'Bengaluru',
    product: 'Pegatto IT',
    badge: 'bg-sky-50 text-sky-700',
    amount: '₹ 2.40 L',
    reason: 'Duplicate Payment',
    requestedOn: '28 Nov 2026',
    status: 'In Process',
    processedOn: '—',
  },
  {
    rank: 3,
    id: 'REF-2026-0054',
    orderId: 'ORD-2026-0835',
    customer: 'Indra Store',
    city: 'Chennai',
    product: 'Pegatto Retail',
    badge: 'bg-emerald-50 text-emerald-700',
    amount: '₹ 1.80 L',
    reason: 'Product Return',
    requestedOn: '27 Nov 2026',
    status: 'Pending Approval',
    processedOn: '—',
  },
  {
    rank: 4,
    id: 'REF-2026-0053',
    orderId: 'ORD-2026-0832',
    customer: 'Sunrise Realty',
    city: 'Hyderabad',
    product: 'Pegatto Real Estate',
    badge: 'bg-amber-50 text-amber-700',
    amount: '₹ 1.20 L',
    reason: 'Billing Correction',
    requestedOn: '26 Nov 2026',
    status: 'Rejected',
    processedOn: '26 Nov 2026',
  },
  {
    rank: 5,
    id: 'REF-2026-0052',
    orderId: 'ORD-2026-0830',
    customer: 'GreenField Group',
    city: 'Chennai',
    product: 'Pegatto People',
    badge: 'bg-pink-50 text-pink-700',
    amount: '₹ 1.00 L',
    reason: 'Others',
    requestedOn: '25 Nov 2026',
    status: 'Completed',
    processedOn: '25 Nov 2026',
  },
];

export function RefundsScreen() {
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'process' | 'completed' | 'rejected'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return REFUNDS_DATA.filter((r) => {
      if (activeTab === 'pending' && r.status !== 'Pending Approval') return false;
      if (activeTab === 'process' && r.status !== 'In Process') return false;
      if (activeTab === 'completed' && r.status !== 'Completed') return false;
      if (activeTab === 'rejected' && r.status !== 'Rejected') return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        r.id.toLowerCase().includes(q) ||
        r.orderId.toLowerCase().includes(q) ||
        r.customer.toLowerCase().includes(q)
      );
    });
  }, [activeTab, search]);

  const handleExport = () => {
    exportCsv(
      'refunds.csv',
      ['Refund ID', 'Order ID', 'Customer', 'Product', 'Refund Amount', 'Reason', 'Requested On', 'Status', 'Processed On'],
      filtered.map((r) => [r.id, r.orderId, r.customer, r.product, r.amount, r.reason, r.requestedOn, r.status, r.processedOn])
    );
    toast.success('Refunds exported');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
            <RefreshCw className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Refunds</h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Manage customer refunds, approval workflow, and refund status with payment reconciliation.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toast.info('Create Refund')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#521cb0]"
          >
            <Plus className="h-4 w-4" />
            Create Refund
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
            onClick={() => toast.info('Refund Settings')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" />
            Refund Settings
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <KpiTile compact label="Total Refunds" value="56" tone="sky" icon={<Wallet className="h-4 w-4" />} />
        <KpiTile compact label="Refunded Amount" value="₹ 18.40 L" tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />} />
        <KpiTile compact label="Pending Approvals" value="8" tone="amber" icon={<Hourglass className="h-4 w-4" />} />
        <KpiTile compact label="In Process" value="₹ 2.40 L" tone="violet" icon={<RefreshCw className="h-4 w-4" />} />
        <KpiTile compact label="Rejected" value="4" tone="rose" icon={<XCircle className="h-4 w-4" />} />
        <KpiTile compact label="Refund Rate" value="2.9%" tone="sky" icon={<Percent className="h-4 w-4" />} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Refunds by Status (56)" className="xl:col-span-4">
          <DonutChartWithLegend segments={REFUND_STATUS_SEGMENTS} centerPrimary="56" centerSecondary="Refunds" />
        </ReportCard>

        <ReportCard title="Monthly Refund Trend (Amount)" className="xl:col-span-4">
          <div className="h-44 w-full pt-2">
            <svg viewBox="0 0 360 140" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="24" x2="345" y1={18 + i * 28} y2={18 + i * 28} stroke="#f1f5f9" strokeWidth="1" />
              ))}
              {MONTHLY_REFUNDS.map((d, idx) => {
                const x = 36 + idx * 52;
                const h = (d.amount / 5) * 90;
                return (
                  <g key={d.month}>
                    <rect x={x} y={118 - h} width="22" height={h} rx="3" fill="#7c3aed" />
                    <text x={x + 11} y="134" textAnchor="middle" className="fill-slate-500 text-[10px]">
                      {d.month}
                    </text>
                  </g>
                );
              })}
              <polyline
                fill="none"
                stroke="#16a34a"
                strokeWidth="2"
                points={MONTHLY_REFUNDS.map((d, idx) => `${47 + idx * 52},${118 - (d.count / 16) * 90}`).join(' ')}
              />
            </svg>
          </div>
          <div className="mt-1 flex items-center justify-center gap-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />Refunded Amount</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-green-600 bg-white" />Refund Count</span>
          </div>
        </ReportCard>

        <ReportCard title="Refunds by Reason" className="xl:col-span-4">
          <DonutChartWithLegend segments={REFUND_REASON_SEGMENTS} centerPrimary="56" centerSecondary="Refunds" />
        </ReportCard>
      </div>

      {/* Table */}
      <ReportCard title="Refund Requests">
        <div className="mb-3 flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
          {[
            { id: 'all', label: 'All Refunds (56)' },
            { id: 'pending', label: 'Pending Approval (8)' },
            { id: 'process', label: 'In Process (8)' },
            { id: 'completed', label: 'Completed (44)' },
            { id: 'rejected', label: 'Rejected (4)' },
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
              placeholder="Search by Refund ID, Order ID, Customer or Invoice..."
              className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs focus:border-violet-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Refund ID</th>
                <th className="py-2 pr-2">Order ID</th>
                <th className="py-2 pr-2">Customer / Company</th>
                <th className="py-2 pr-2">Product / Edition</th>
                <th className="py-2 pr-2 text-right">Refund Amount</th>
                <th className="py-2 pr-2">Reason</th>
                <th className="py-2 pr-2">Requested On</th>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2 pr-2">Processed On</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-2 text-slate-500">{row.rank}</td>
                  <td className="py-2.5 pr-2 font-semibold text-blue-600">{row.id}</td>
                  <td className="py-2.5 pr-2 font-semibold text-blue-600">{row.orderId}</td>
                  <td className="py-2.5 pr-2">
                    <div className="font-semibold text-slate-900">{row.customer}</div>
                    <div className="text-[11px] text-slate-500">{row.city}</div>
                  </td>
                  <td className="py-2.5 pr-2">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${row.badge}`}>
                      {row.product}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{row.amount}</td>
                  <td className="py-2.5 pr-2 text-slate-700">{row.reason}</td>
                  <td className="py-2.5 pr-2 text-slate-600">{row.requestedOn}</td>
                  <td className="py-2.5 pr-2">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      row.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : row.status === 'In Process'
                        ? 'bg-sky-50 text-sky-700'
                        : row.status === 'Pending Approval'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 text-slate-600">{row.processedOn}</td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1 text-slate-500">
                      <button type="button" onClick={() => toast.info(`Viewing ${row.id}`)} className="rounded p-1 hover:bg-slate-100">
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
