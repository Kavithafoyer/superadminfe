'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  Settings,
  Users,
  Monitor,
  Handshake,
  Layers,
  Target,
  IndianRupee,
  CheckCircle2,
  Lightbulb,
  Calendar,
  TrendingUp,
  GraduationCap,
  Code2,
  ShoppingBag,
  Building2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const PRODUCT_ROWS = [
  { id: 1, name: 'Pegatto Education', icon: GraduationCap, iconTone: 'text-purple-600', leads: 4850, qualified: 1310, demos: 362, proposals: 148, customers: 67, rate: '13.8%', dealValue: '₹ 2.10 Cr', trend: '+4.9 pp' },
  { id: 2, name: 'Pegatto IT', icon: Code2, iconTone: 'text-slate-700', leads: 3120, qualified: 832, demos: 216, proposals: 94, customers: 39, rate: '12.6%', dealValue: '₹ 1.20 Cr', trend: '+3.7 pp' },
  { id: 3, name: 'Pegatto Retail', icon: ShoppingBag, iconTone: 'text-amber-600', leads: 2340, qualified: 560, demos: 142, proposals: 56, customers: 24, rate: '10.2%', dealValue: '₹ 0.84 Cr', trend: '+3.1 pp' },
  { id: 4, name: 'Pegatto Real Estate', icon: Building2, iconTone: 'text-slate-700', leads: 1680, qualified: 316, demos: 78, proposals: 32, customers: 15, rate: '8.9%', dealValue: '₹ 0.60 Cr', trend: '+2.4 pp' },
  { id: 5, name: 'Pegatto People', icon: Users, iconTone: 'text-indigo-600', leads: 1490, qualified: 228, demos: 64, proposals: 26, customers: 14, rate: '9.7%', dealValue: '₹ 0.68 Cr', trend: '+2.9 pp' },
];

export function ConversionAnalyticsScreen() {
  const [dimension, setDimension] = useState<'product' | 'channel' | 'campaign' | 'region' | 'partner'>('product');

  const handleExport = () => {
    const csv = [
      'Product,Leads,Qualified,Demos,Proposals,Customers,Conversion Rate,Deal Value,Trend',
      ...PRODUCT_ROWS.map((r) => `"${r.name}",${r.leads},${r.qualified},${r.demos},${r.proposals},${r.customers},"${r.rate}","${r.dealValue}","${r.trend}"`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'conversion-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported conversion analytics CSV');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Conversion Analytics</h1>
            <p className="text-xs text-slate-500">Analyse conversion across the entire customer journey — from lead to enquiry, demo, proposal and paid customer.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" onClick={handleExport} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Analytics settings opened')} className="h-9 text-xs gap-1.5 bg-white">
            <Settings className="h-3.5 w-3.5" /> Analytics Settings
          </Button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Leads / Enquiries', value: '12,480', icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Demos', value: 862, icon: Monitor, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Proposals', value: 356, icon: Handshake, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Converted Customers', value: 142, icon: Layers, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Overall Conversion Rate', value: '11.4%', icon: Target, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
          { label: 'Converted Deal Value', value: '₹ 5.42 Cr', icon: IndianRupee, bg: 'from-[#eef2ff] to-[#e0e7ff]/60', iconText: 'text-[#6222cc]' },
        ].map((k) => (
          <div key={k.label} className={cn('rounded-[20px] border border-white/90 bg-gradient-to-br p-3.5 flex items-center gap-3 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]', k.bg)}>
            <div className={cn('h-10 w-10 rounded-full bg-white/85 flex items-center justify-center shrink-0', k.iconText)}>
              <k.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-lg font-bold text-slate-900 leading-none truncate">{k.value}</div>
              <div className="text-[11px] font-semibold text-slate-600 mt-1 truncate">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Top 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Lead to Customer Conversion Funnel</div>
          <div className="space-y-1.5 pt-1">
            {[
              { count: '12,480', label: 'Leads / Enquiries', w: '100%', bg: 'bg-[#7c3aed] text-white' },
              { count: '3,246', label: 'Qualified (26.0%)', w: '88%', bg: 'bg-[#3b82f6] text-white' },
              { count: '862', label: 'Demos (6.9%)', w: '76%', bg: 'bg-[#06b6d4] text-white' },
              { count: '356', label: 'Proposals (2.9%)', w: '64%', bg: 'bg-[#34d399] text-slate-900' },
              { count: '142', label: 'Customers (11.4%)', w: '52%', bg: 'bg-[#86efac] text-slate-900' },
            ].map((s) => (
              <div key={s.label} className="mx-auto rounded-md py-1 px-3 flex items-center justify-between text-xs font-bold" style={{ width: s.w }}>
                <span className={cn('w-full rounded-md py-1 px-3 flex items-center justify-between', s.bg)}>
                  <span>{s.count}</span>
                  <span className="text-[11px] font-medium">{s.label}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold text-slate-900">Conversion Rate Trend</div>
            <span className="px-2 py-0.5 rounded-md bg-[#6222cc] text-white text-[11px] font-bold">11.4%</span>
          </div>
          <svg viewBox="0 0 300 120" className="w-full h-32">
            <defs>
              <linearGradient id="convGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d="M 25 82 L 75 74 L 125 66 L 175 56 L 225 44 L 275 30 L 275 102 L 25 102 Z" fill="url(#convGrad)" />
            <path d="M 25 82 L 75 74 L 125 66 L 175 56 L 225 44 L 275 30" fill="none" stroke="#6d28d9" strokeWidth="2.2" />
            {[
              [25, 82, 'Jul', '6.8%'],
              [75, 74, 'Aug', '7.4%'],
              [125, 66, 'Sep', '8.1%'],
              [175, 56, 'Oct', '9.2%'],
              [225, 44, 'Nov', '10.5%'],
              [275, 30, 'Dec', ''],
            ].map(([cx, cy, m, v]) => (
              <g key={String(m)}>
                <circle cx={Number(cx)} cy={Number(cy)} r="3.5" fill="#ffffff" stroke="#6d28d9" strokeWidth="2" />
                {v && <text x={Number(cx)} y={Number(cy) - 8} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#334155">{v}</text>}
                <text x={Number(cx)} y="115" textAnchor="middle" fontSize="9" fill="#64748b">{m}</text>
              </g>
            ))}
          </svg>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2.5">
          <div className="text-sm font-bold text-slate-900">Conversion by Product / Edition</div>
          <div className="space-y-2.5 pt-1 text-xs">
            {[
              { name: 'Education', pct: '13.8%', w: '88%', color: 'bg-[#7c3aed]' },
              { name: 'IT', pct: '12.6%', w: '80%', color: 'bg-[#3b82f6]' },
              { name: 'Retail', pct: '10.2%', w: '66%', color: 'bg-[#06b6d4]' },
              { name: 'Real Estate', pct: '8.9%', w: '56%', color: 'bg-[#34d399]' },
              { name: 'People (HRMS)', pct: '9.7%', w: '62%', color: 'bg-[#84cc16]' },
            ].map((bar) => (
              <div key={bar.name} className="grid grid-cols-12 items-center gap-2">
                <span className="col-span-4 font-semibold text-slate-700 truncate">{bar.name}</span>
                <div className="col-span-6 h-3.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={cn('h-full rounded-full', bar.color)} style={{ width: bar.w }} />
                </div>
                <span className="col-span-2 text-right font-bold text-slate-800">{bar.pct}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Middle 3 Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3">
          <div className="text-sm font-bold text-slate-900">Key Conversion Metrics</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { pct: '26.0%', label: 'Lead -> Qualified' },
              { pct: '26.6%', label: 'Qualified -> Demo' },
              { pct: '41.3%', label: 'Demo -> Proposal' },
              { pct: '39.9%', label: 'Proposal -> Customer' },
            ].map((m) => (
              <div key={m.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                <div className="text-base font-bold text-slate-900">{m.pct}</div>
                <div className="text-[10px] font-medium text-slate-500 mt-1">{m.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Conversion by Channel</div>
          <div className="flex items-center gap-3">
            <div className="relative h-24 w-24 shrink-0">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4.2" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#22c55e" strokeWidth="4.2" strokeDasharray="24 88" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#3b82f6" strokeWidth="4.2" strokeDasharray="20 88" strokeDashoffset="-24" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4.2" strokeDasharray="16 88" strokeDashoffset="-44" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#8b5cf6" strokeWidth="4.2" strokeDasharray="14 88" strokeDashoffset="-60" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-sm font-bold text-slate-900">11.4%</span>
                <span className="text-[9px] text-slate-500">Overall</span>
              </div>
            </div>
            <div className="flex-1 space-y-1 text-[11px]">
              {[
                ['WhatsApp', '14.8%', 'bg-emerald-500'],
                ['Website', '12.9%', 'bg-blue-500'],
                ['Referral', '12.1%', 'bg-amber-500'],
                ['LinkedIn', '10.6%', 'bg-violet-500'],
                ['Email', '8.7%', 'bg-pink-500'],
              ].map(([n, p, c]) => (
                <div key={n} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700"><span className={cn('h-2 w-2 rounded-full', c)} />{n}</span>
                  <span className="font-semibold text-slate-900">{p}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#fffbeb]/70 rounded-2xl border border-amber-100 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Lightbulb className="h-4 w-4 text-amber-500" /> Insights
          </div>
          <ul className="space-y-1.5 text-xs text-slate-700">
            <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" /> Overall conversion rate: <strong>11.4% (+4.6 pp MoM)</strong>.</li>
            <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" /> <strong>Education</strong> has the highest conversion (<strong>13.8%</strong>).</li>
            <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" /> Referral leads convert <strong>27% better</strong> than average.</li>
            <li className="flex items-start gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" /> Demo &rarr; Proposal conversion can be improved (current: <strong>41.3%</strong>).</li>
          </ul>
        </div>
      </div>

      {/* Bottom Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-5 text-xs font-semibold">
            {[
              { id: 'product', label: 'By Product' },
              { id: 'channel', label: 'By Channel' },
              { id: 'campaign', label: 'By Campaign' },
              { id: 'region', label: 'By Region' },
              { id: 'partner', label: 'By Partner' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDimension(t.id as any)}
                className={cn('pb-2 -mb-2.5 border-b-2 cursor-pointer', dimension === t.id ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Last 90 Days
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">Product / Edition</th>
                <th className="py-2.5 px-2 text-right">Leads / Enquiries</th>
                <th className="py-2.5 px-2 text-right">Qualified</th>
                <th className="py-2.5 px-2 text-right">Demos</th>
                <th className="py-2.5 px-2 text-right">Proposals</th>
                <th className="py-2.5 px-2 text-right">Customers</th>
                <th className="py-2.5 px-2 text-center">Conversion Rate</th>
                <th className="py-2.5 px-2 text-right">Deal Value</th>
                <th className="py-2.5 px-2 text-right">Trend (vs. Previous 90 Days)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PRODUCT_ROWS.map((r) => {
                const Icon = r.icon;
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-2 text-slate-500">{r.id}</td>
                    <td className="py-3 px-2 font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-2"><Icon className={cn('h-4 w-4', r.iconTone)} /> {r.name}</span>
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-800">{r.leads.toLocaleString()}</td>
                    <td className="py-3 px-2 text-right text-slate-700">{r.qualified.toLocaleString()}</td>
                    <td className="py-3 px-2 text-right text-slate-700">{r.demos}</td>
                    <td className="py-3 px-2 text-right text-slate-700">{r.proposals}</td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-800">{r.customers}</td>
                    <td className="py-3 px-2 text-center"><span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">{r.rate}</span></td>
                    <td className="py-3 px-2 text-right font-bold text-slate-900">{r.dealValue}</td>
                    <td className="py-3 px-2 text-right text-emerald-600 font-semibold">
                      <span className="inline-flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5" /> {r.trend}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
