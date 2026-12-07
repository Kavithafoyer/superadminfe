'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Hourglass,
  Layers,
  MoreVertical,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShoppingCart,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DonutChartWithLegend,
  DonutSegment,
  exportCsv,
  KpiTile,
  ReportCard,
} from '@/components/usage-reports/ReportsShell';

const ORDER_STATUS_SEGMENTS: DonutSegment[] = [
  { label: 'Completed', value: 612, displayValue: '612', percentLabel: '72.7%', color: '#22c55e' },
  { label: 'In Progress', value: 98, displayValue: '98', percentLabel: '11.6%', color: '#2563eb' },
  { label: 'Pending Payment', value: 56, displayValue: '56', percentLabel: '6.7%', color: '#f59e0b' },
  { label: 'Cancelled', value: 76, displayValue: '76', percentLabel: '9.0%', color: '#f472b6' },
];

const REV_PRODUCT_SEGMENTS: DonutSegment[] = [
  { label: 'Education', value: 2.1, displayValue: '₹2.10 Cr', percentLabel: '38.7%', color: '#7c3aed' },
  { label: 'IT', value: 1.2, displayValue: '₹1.20 Cr', percentLabel: '22.1%', color: '#2563eb' },
  { label: 'Retail', value: 0.84, displayValue: '₹0.84 Cr', percentLabel: '15.5%', color: '#22c55e' },
  { label: 'Real Estate', value: 0.6, displayValue: '₹0.60 Cr', percentLabel: '11.1%', color: '#f59e0b' },
  { label: 'People (HRMS)', value: 0.68, displayValue: '₹0.68 Cr', percentLabel: '12.6%', color: '#ec4899' },
];

const COLLECTION_TREND = [
  { month: 'Jul', received: 28, value: 36 },
  { month: 'Aug', received: 40, value: 48 },
  { month: 'Sep', received: 52, value: 62 },
  { month: 'Oct', received: 68, value: 78 },
  { month: 'Nov', received: 84, value: 94 },
  { month: 'Dec', received: 102, value: 112 },
];

const ORDERS_DATA = [
  {
    rank: 1,
    id: 'ORD-2026-0842',
    customer: 'ABC Public School',
    city: 'Chennai',
    product: 'Pegatto Education',
    badgeClass: 'bg-violet-50 text-[#6222cc]',
    value: '₹ 36.00 L',
    paymentStatus: 'Paid',
    orderStatus: 'Completed',
    orderDate: '29 Nov 2026',
    paymentDate: '29 Nov 2026',
  },
  {
    rank: 2,
    id: 'ORD-2026-0841',
    customer: 'TechNova Systems',
    city: 'Bengaluru',
    product: 'Pegatto IT',
    badgeClass: 'bg-sky-50 text-sky-700',
    value: '₹ 24.00 L',
    paymentStatus: 'Paid',
    orderStatus: 'Completed',
    orderDate: '28 Nov 2026',
    paymentDate: '28 Nov 2026',
  },
  {
    rank: 3,
    id: 'ORD-2026-0840',
    customer: 'Indra Store',
    city: 'Chennai',
    product: 'Pegatto Retail',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    value: '₹ 18.00 L',
    paymentStatus: 'Pending',
    orderStatus: 'In Progress',
    orderDate: '27 Nov 2026',
    paymentDate: '—',
  },
  {
    rank: 4,
    id: 'ORD-2026-0839',
    customer: 'Sunrise Realty',
    city: 'Hyderabad',
    product: 'Pegatto Real Estate',
    badgeClass: 'bg-amber-50 text-amber-700',
    value: '₹ 12.00 L',
    paymentStatus: 'Paid',
    orderStatus: 'Completed',
    orderDate: '26 Nov 2026',
    paymentDate: '26 Nov 2026',
  },
  {
    rank: 5,
    id: 'ORD-2026-0838',
    customer: 'GreenField Group',
    city: 'Chennai',
    product: 'Pegatto People',
    badgeClass: 'bg-pink-50 text-pink-700',
    value: '₹ 10.00 L',
    paymentStatus: 'Paid',
    orderStatus: 'Completed',
    orderDate: '25 Nov 2026',
    paymentDate: '25 Nov 2026',
  },
];

export function OrdersPaymentsScreen() {
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'subs' | 'invoices' | 'refunds'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return ORDERS_DATA.filter((o) => {
      if (activeTab === 'pending' && o.paymentStatus !== 'Pending') return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        o.product.toLowerCase().includes(q)
      );
    });
  }, [activeTab, search]);

  const handleExport = () => {
    exportCsv(
      'orders-payments.csv',
      ['Order ID', 'Customer', 'City', 'Product', 'Order Value', 'Payment Status', 'Order Status', 'Order Date'],
      filtered.map((r) => [r.id, r.customer, r.city, r.product, r.value, r.paymentStatus, r.orderStatus, r.orderDate])
    );
    toast.success('Orders & Payments exported');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
            <ShoppingCart className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Orders &amp; Payments
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Manage customer orders, subscriptions, invoices and payments across products and add-ons.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toast.info('Create Order modal ready')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#521cb0]"
          >
            <Plus className="h-4 w-4" />
            Create Order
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
            onClick={() => toast.info('Payment Settings')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" />
            Payment Settings
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile label="Total Orders" value="842" tone="sky" icon={<ShoppingCart className="h-5 w-5" />} />
        <KpiTile label="Total Order Value" value="₹ 5.42 Cr" tone="emerald" icon={<CheckCircle2 className="h-5 w-5" />} />
        <KpiTile label="Payments Received" value="₹ 4.86 Cr" tone="amber" icon={<Layers className="h-5 w-5" />} />
        <KpiTile label="Pending Payments" value="₹ 56 L" tone="violet" icon={<Hourglass className="h-5 w-5" />} />
        <KpiTile label="Active Subscriptions" value="1,240" tone="rose" icon={<RefreshCw className="h-5 w-5" />} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Order Status (842)" className="xl:col-span-4">
          <DonutChartWithLegend segments={ORDER_STATUS_SEGMENTS} centerPrimary="842" centerSecondary="Orders" />
        </ReportCard>

        <ReportCard title="Payment Collection Trend" className="xl:col-span-4">
          <div className="h-44 w-full pt-2">
            <svg viewBox="0 0 360 140" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="24" x2="345" y1={18 + i * 28} y2={18 + i * 28} stroke="#f1f5f9" strokeWidth="1" />
              ))}
              {COLLECTION_TREND.map((d, idx) => {
                const x = 36 + idx * 52;
                const h = (d.received / 120) * 95;
                const y = 118 - h;
                return (
                  <g key={d.month}>
                    <rect x={x} y={y} width="22" height={h} rx="3" fill="#7c3aed" />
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
                points={COLLECTION_TREND.map((d, idx) => `${47 + idx * 52},${118 - (d.value / 120) * 95}`).join(' ')}
              />
              {COLLECTION_TREND.map((d, idx) => (
                <circle
                  key={d.month}
                  cx={47 + idx * 52}
                  cy={118 - (d.value / 120) * 95}
                  r="3"
                  fill="#fff"
                  stroke="#16a34a"
                  strokeWidth="1.8"
                />
              ))}
            </svg>
          </div>
          <div className="mt-1 flex items-center justify-center gap-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />Payments Received</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-green-600 bg-white" />Order Value</span>
          </div>
        </ReportCard>

        <ReportCard title="Revenue by Product (Order Value)" className="xl:col-span-4">
          <DonutChartWithLegend segments={REV_PRODUCT_SEGMENTS} centerPrimary="₹ 5.42 Cr" centerSecondary="Total" />
        </ReportCard>
      </div>

      {/* Tabs + Table */}
      <ReportCard title="Orders Directory">
        <div className="mb-3 flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
          {[
            { id: 'all', label: 'All Orders (842)' },
            { id: 'pending', label: 'Pending Payments (56)' },
            { id: 'subs', label: 'Subscriptions (1,240)' },
            { id: 'invoices', label: 'Invoices (842)' },
            { id: 'refunds', label: 'Refunds (12)' },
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

        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order ID, Customer, Product or Invoice..."
              className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs focus:border-violet-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Order ID</th>
                <th className="py-2 pr-2">Customer / Company</th>
                <th className="py-2 pr-2">Product / Edition</th>
                <th className="py-2 pr-2 text-right">Order Value</th>
                <th className="py-2 pr-2">Payment Status</th>
                <th className="py-2 pr-2">Order Status</th>
                <th className="py-2 pr-2">Order Date</th>
                <th className="py-2 pr-2">Payment Date</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-2 text-slate-500">{row.rank}</td>
                  <td className="py-2.5 pr-2 font-semibold text-blue-600">{row.id}</td>
                  <td className="py-2.5 pr-2">
                    <div className="font-semibold text-slate-900">{row.customer}</div>
                    <div className="text-[11px] text-slate-500">{row.city}</div>
                  </td>
                  <td className="py-2.5 pr-2">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${row.badgeClass}`}>
                      {row.product}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 text-right font-bold text-slate-900">{row.value}</td>
                  <td className="py-2.5 pr-2">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      row.paymentStatus === 'Paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {row.paymentStatus}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      row.orderStatus === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'
                    }`}>
                      {row.orderStatus}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 text-slate-600">{row.orderDate}</td>
                  <td className="py-2.5 pr-2 text-slate-600">{row.paymentDate}</td>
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
