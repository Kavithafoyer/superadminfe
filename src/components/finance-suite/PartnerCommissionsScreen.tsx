'use client';

import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Coins,
  Download,
  Handshake,
  Percent,
  Settings,
  ShoppingCart,
  Trophy,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DonutChartWithLegend,
  DonutSegment,
  exportCsv,
  KpiTile,
  ReportCard,
} from '@/components/usage-reports/ReportsShell';

const COMMISSION_TREND = [
  { month: 'Jun', total: '₹ 18 L', impl: 14.4, sale: 3.6 },
  { month: 'Jul', total: '₹ 20 L', impl: 16.0, sale: 4.0 },
  { month: 'Aug', total: '₹ 22 L', impl: 17.6, sale: 4.4 },
  { month: 'Sep', total: '₹ 25 L', impl: 20.0, sale: 5.0 },
  { month: 'Oct', total: '₹ 28 L', impl: 22.4, sale: 5.6 },
  { month: 'Nov', total: '₹ 32.5 L', impl: 26.0, sale: 6.5 },
];

const PRODUCT_COMMISSIONS: DonutSegment[] = [
  { label: 'Pegatto Education', value: 13.0, displayValue: '₹ 13.00 L', percentLabel: '40%', color: '#7c3aed' },
  { label: 'Pegatto IT', value: 8.45, displayValue: '₹ 8.45 L', percentLabel: '26%', color: '#2563eb' },
  { label: 'Pegatto Retail', value: 6.5, displayValue: '₹ 6.50 L', percentLabel: '20%', color: '#22c55e' },
  { label: 'Pegatto Real Estate', value: 4.55, displayValue: '₹ 4.55 L', percentLabel: '14%', color: '#f59e0b' },
];

const TOP_PARTNERS = [
  { rank: 1, name: 'ABC Solutions', sales: '₹ 32.00 L', commission: '₹ 8.00 L', share: '24.6%' },
  { rank: 2, name: 'TechNova Systems', sales: '₹ 28.50 L', commission: '₹ 7.13 L', share: '22.0%' },
  { rank: 3, name: 'Indra Infotech', sales: '₹ 24.00 L', commission: '₹ 6.00 L', share: '18.5%' },
  { rank: 4, name: 'GreenField Group', sales: '₹ 20.00 L', commission: '₹ 5.00 L', share: '15.4%' },
  { rank: 5, name: 'Sunrise Realty', sales: '₹ 16.50 L', commission: '₹ 4.13 L', share: '12.7%' },
];

const RECENT_COMMISSIONS = [
  { date: '30-Nov-2026', partner: 'ABC Solutions', orderNo: 'SO-2026-1045', salesValue: '₹ 4,80,000', commission: '₹ 1,20,000', status: 'Paid' },
  { date: '29-Nov-2026', partner: 'TechNova Systems', orderNo: 'SO-2026-1044', salesValue: '₹ 3,50,000', commission: '₹ 87,500', status: 'Paid' },
  { date: '28-Nov-2026', partner: 'Indra Infotech', orderNo: 'SO-2026-1043', salesValue: '₹ 2,75,000', commission: '₹ 68,750', status: 'Pending' },
  { date: '27-Nov-2026', partner: 'GreenField Group', orderNo: 'SO-2026-1042', salesValue: '₹ 2,20,000', commission: '₹ 55,000', status: 'Paid' },
  { date: '26-Nov-2026', partner: 'Sunrise Realty', orderNo: 'SO-2026-1041', salesValue: '₹ 1,80,000', commission: '₹ 36,000', status: 'Paid' },
];

export function PartnerCommissionsScreen() {
  const [period] = useState('01 Nov 2026 – 30 Nov 2026');

  const handleExport = () => {
    exportCsv(
      'partner-commissions.csv',
      ['Date', 'Partner', 'Order No.', 'Sales Value', 'Commission', 'Status'],
      RECENT_COMMISSIONS.map((c) => [c.date, c.partner, c.orderNo, c.salesValue, c.commission, c.status])
    );
    toast.success('Partner Commissions exported');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
            <Handshake className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Partner Commissions
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Track and manage partner commissions for implementations and product sales.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm">
            {period}
          </span>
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
            onClick={() => toast.info('Commission Settings')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" />
            Settings
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile label="Total Partners" value="1,240" delta="12%" tone="violet" icon={<Users className="h-5 w-5" />} />
        <KpiTile label="Active Partners" value="892" delta="8%" tone="emerald" icon={<Handshake className="h-5 w-5" />} />
        <KpiTile label="Total Sales Orders" value="₹ 1.25 Cr" delta="18%" tone="sky" icon={<ShoppingCart className="h-5 w-5" />} />
        <KpiTile label="Total Commission" value="₹ 32.50 L" delta="17%" tone="amber" icon={<Coins className="h-5 w-5" />} />
        <KpiTile label="Avg Commission Rate" value="26.0%" tone="rose" icon={<Percent className="h-5 w-5" />} />
      </div>

      {/* Row 1 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard
          title="Commission Trend"
          className="xl:col-span-7"
          rightSlot={
            <div className="flex items-center gap-4 text-[11px] text-slate-600">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />Implementation (80%)</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />Product Sale (20%)</span>
            </div>
          }
        >
          <div className="h-48 w-full pt-4">
            <svg viewBox="0 0 460 155" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="28" x2="445" y1={20 + i * 32} y2={20 + i * 32} stroke="#f1f5f9" strokeWidth="1" />
              ))}
              {COMMISSION_TREND.map((d, idx) => {
                const x = 52 + idx * 68;
                const implH = (d.impl / 38) * 105;
                const saleH = (d.sale / 38) * 105;
                const yImpl = 132 - implH;
                const ySale = yImpl - saleH;
                return (
                  <g key={d.month}>
                    <rect x={x} y={yImpl} width="32" height={implH} rx="3" fill="#7c3aed" />
                    <rect x={x} y={ySale} width="32" height={saleH} rx="3" fill="#2563eb" />
                    <text x={x + 16} y={ySale - 6} textAnchor="middle" className="fill-slate-800 text-[10px] font-bold">
                      {d.total}
                    </text>
                    <text x={x + 16} y="148" textAnchor="middle" className="fill-slate-500 text-[10px]">
                      {d.month}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </ReportCard>

        <ReportCard title="Commission by Product" className="xl:col-span-5">
          <DonutChartWithLegend segments={PRODUCT_COMMISSIONS} centerPrimary="₹ 32.50 L" centerSecondary="Total" />
        </ReportCard>
      </div>

      {/* Row 2: Top Partners + Recent Commissions */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard
          title="Top Partners"
          className="xl:col-span-5"
          rightSlot={<Trophy className="h-4 w-4 text-[#6222cc]" />}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Partner Name</th>
                  <th className="py-2 pr-2 text-right">Total Sales</th>
                  <th className="py-2 pr-2 text-right">Commission</th>
                  <th className="py-2 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TOP_PARTNERS.map((p) => (
                  <tr key={p.rank} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2 text-slate-500">{p.rank}</td>
                    <td className="py-2.5 pr-2 font-semibold text-slate-900">{p.name}</td>
                    <td className="py-2.5 pr-2 text-right font-semibold text-slate-800">{p.sales}</td>
                    <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{p.commission}</td>
                    <td className="py-2.5 text-right text-slate-600">{p.share}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ReportCard>

        <ReportCard title="Recent Commissions" className="xl:col-span-7">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 pr-2">Partner</th>
                  <th className="py-2 pr-2">Order No.</th>
                  <th className="py-2 pr-2 text-right">Sales Value</th>
                  <th className="py-2 pr-2 text-right">Commission</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RECENT_COMMISSIONS.map((c) => (
                  <tr key={c.orderNo} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2 text-slate-600">{c.date}</td>
                    <td className="py-2.5 pr-2 font-semibold text-slate-900">{c.partner}</td>
                    <td className="py-2.5 pr-2 font-medium text-slate-700">{c.orderNo}</td>
                    <td className="py-2.5 pr-2 text-right font-semibold text-slate-800">{c.salesValue}</td>
                    <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{c.commission}</td>
                    <td className="py-2.5 text-right">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        c.status === 'Paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ReportCard>
      </div>

      {/* Row 3: Summary + Notifications */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Commission Summary" className="xl:col-span-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div className="space-y-2">
              <div className="flex justify-between"><span className="text-slate-600">Implementation Commission (80%)</span><span className="font-bold text-slate-900">₹ 26.00 L</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Product Sale Commission (20%)</span><span className="font-bold text-slate-900">₹ 6.50 L</span></div>
              <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900"><span>Total Commission</span><span>₹ 32.50 L</span></div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between"><span className="text-slate-600">Paid Amount</span><span className="font-bold text-slate-900">₹ 28.00 L</span></div>
              <div className="flex justify-between"><span className="text-amber-600">Pending Amount</span><span className="font-bold text-amber-600">₹ 4.50 L</span></div>
              <div className="flex justify-between"><span className="text-emerald-600">Refunded Amount</span><span className="font-bold text-emerald-600">₹ 0.00 L</span></div>
            </div>
          </div>
        </ReportCard>

        <ReportCard
          title="Notifications"
          className="xl:col-span-6"
          rightSlot={<span className="text-xs font-semibold text-[#6222cc]">View All →</span>}
        >
          <div className="space-y-2.5 text-xs">
            {[
              { icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />, text: 'Commission of ₹ 1,20,000 paid to ABC Solutions on 30-Nov-2026.', time: '2 hrs ago' },
              { icon: <Bell className="h-4 w-4 text-sky-600" />, text: 'Commission of ₹ 68,750 pending for Indra Infotech (Order SO-2026-1043).', time: '1 day ago' },
              { icon: <Bell className="h-4 w-4 text-sky-600" />, text: 'New partner GreenField Group registered.', time: '2 days ago' },
            ].map((n) => (
              <div key={n.text} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-700">
                  {n.icon}
                  <span>{n.text}</span>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">{n.time}</span>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>
    </div>
  );
}
