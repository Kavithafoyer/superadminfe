'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Copy,
  Download,
  Edit2,
  FileText,
  Percent,
  Plus,
  Receipt,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DonutChartWithLegend,
  DonutSegment,
  KpiTile,
  ReportCard,
} from '@/components/usage-reports/ReportsShell';

const GST_RATE_SEGMENTS: DonutSegment[] = [
  { label: '18%', value: 62.4, displayValue: '₹ 62.40 L', percentLabel: '63.9%', color: '#2563eb' },
  { label: '12%', value: 18.12, displayValue: '₹ 18.12 L', percentLabel: '18.6%', color: '#22c55e' },
  { label: '5%', value: 11.02, displayValue: '₹ 11.02 L', percentLabel: '11.3%', color: '#f59e0b' },
  { label: '0% (Exempt)', value: 6.02, displayValue: '₹ 6.02 L', percentLabel: '6.2%', color: '#8b5cf6' },
];

const MONTHLY_GST = [
  { month: 'Jul', out: 9.5, inp: 1.5, net: 8.0 },
  { month: 'Aug', out: 11.2, inp: 1.8, net: 9.4 },
  { month: 'Sep', out: 13.8, inp: 2.1, net: 11.7 },
  { month: 'Oct', out: 15.6, inp: 2.3, net: 13.3 },
  { month: 'Nov', out: 16.2, inp: 2.2, net: 14.0 },
  { month: 'Dec', out: 18.8, inp: 2.4, net: 16.4 },
];

const TAX_RULES = [
  { rank: 1, name: 'IT Services – 18%', type: 'GST', rate: '18%', hsn: '998313', applicable: 'Pegatto IT, Consulting, Implementation', calc: 'Exclusive', status: 'Active' },
  { rank: 2, name: 'Education Software – 12%', type: 'GST', rate: '12%', hsn: '998319', applicable: 'Pegatto Education', calc: 'Exclusive', status: 'Active' },
  { rank: 3, name: 'Retail Solution – 5%', type: 'GST', rate: '5%', hsn: '998315', applicable: 'Pegatto Retail (SaaS)', calc: 'Exclusive', status: 'Active' },
  { rank: 4, name: 'Real Estate Services – 18%', type: 'GST', rate: '18%', hsn: '998311', applicable: 'Pegatto Real Estate', calc: 'Exclusive', status: 'Active' },
  { rank: 5, name: 'Exempt – 0% (Others)', type: 'Exempt', rate: '0%', hsn: '—', applicable: 'Non-taxable / Exempt Items', calc: '—', status: 'Active' },
];

export function TaxGstConfigurationScreen() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [search, setSearch] = useState('');

  const filteredRules = TAX_RULES.filter((r) =>
    !search.trim()
      ? true
      : r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.hsn.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Tax &amp; GST Configuration
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Configure GST, tax rules, HSN/SAC, tax types and mapping for products, services and invoices.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toast.info('Add Tax Rule')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#521cb0]"
          >
            <Plus className="h-4 w-4" />
            Add Tax Rule
          </button>
          <button
            type="button"
            onClick={() => toast.success('Tax configuration exported')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Import / Export
          </button>
          <button
            type="button"
            onClick={() => toast.info('Tax Settings')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" />
            Tax Settings
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-5 border-b border-slate-200 text-xs font-semibold">
        {['Overview', 'GST Settings', 'Tax Types', 'HSN / SAC Master', 'Product Tax Mapping', 'GST Returns', 'Configuration Logs'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`border-b-2 pb-2.5 transition ${
              activeTab === tab ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiTile label="Taxable Value (This FY)" value="₹ 5.42 Cr" tone="sky" icon={<FileText className="h-5 w-5" />} />
        <KpiTile label="GST Collected (Output GST)" value="₹ 97.56 L" tone="emerald" icon={<Coins className="h-5 w-5" />} />
        <KpiTile label="GST Paid (Input GST)" value="₹ 12.34 L" tone="amber" icon={<Coins className="h-5 w-5" />} />
        <KpiTile label="Net GST Liability (Payable)" value="₹ 85.22 L" tone="violet" icon={<Percent className="h-5 w-5" />} />
        <KpiTile label="Default GST Rate" value="18%" tone="rose" icon={<Receipt className="h-5 w-5" />} />
      </div>

      {/* Charts + Compliance */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Tax Collection by Rate (Output GST)" className="xl:col-span-4">
          <DonutChartWithLegend segments={GST_RATE_SEGMENTS} centerPrimary="₹ 97.56 L" centerSecondary="Total GST" />
        </ReportCard>

        <ReportCard title="Monthly GST Summary" className="xl:col-span-4">
          <div className="h-44 w-full pt-2">
            <svg viewBox="0 0 360 140" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="24" x2="345" y1={18 + i * 28} y2={18 + i * 28} stroke="#f1f5f9" strokeWidth="1" />
              ))}
              {MONTHLY_GST.map((d, idx) => {
                const x = 32 + idx * 52;
                const h1 = (d.out / 20) * 90;
                const h2 = (d.inp / 20) * 90;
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
                points={MONTHLY_GST.map((d, idx) => `${45 + idx * 52},${118 - (d.net / 20) * 90}`).join(' ')}
              />
            </svg>
          </div>
          <div className="mt-1 flex items-center justify-center gap-3 text-[11px] text-slate-600">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />Output GST</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-green-500" />Input GST</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2 border-violet-700 bg-white" />Net GST Liability</span>
          </div>
        </ReportCard>

        <ReportCard title="GST Compliance Status" className="xl:col-span-4">
          <div className="mb-3 flex items-center gap-2.5 rounded-xl bg-emerald-50/80 p-3 ring-1 ring-emerald-200/60">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-xs font-bold text-slate-900">Compliant</p>
              <p className="text-[11px] text-slate-600">GST configuration is valid.</p>
            </div>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-700">
            {[
              'GSTIN configured',
              'Tax rates defined (0%, 5%, 12%, 18%, 28%)',
              'HSN/SAC mapped for products & services',
              'Invoice tax settings enabled',
              'Ready for GST returns (GSTR-1, GSTR-3B)',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </ReportCard>
      </div>

      {/* Company & Default Config */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ReportCard
          title="GST & Company Details"
          rightSlot={
            <button type="button" onClick={() => toast.info('Edit Company GST')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Edit2 className="h-3 w-3" /> Edit
            </button>
          }
        >
          <div className="divide-y divide-slate-100 text-xs">
            <div className="flex justify-between py-2"><span className="text-slate-500">Legal Entity</span><span className="font-semibold text-slate-900">Foyer Technology Pvt. Ltd.</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-500">GSTIN</span><span className="font-semibold text-slate-900">33AAACF1234K1Z5 <span className="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700">✓ Verified</span></span></div>
            <div className="flex justify-between py-2"><span className="text-slate-500">Registration Type</span><span className="font-semibold text-slate-900">Regular</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-500">State</span><span className="font-semibold text-slate-900">Tamil Nadu (33)</span></div>
          </div>
        </ReportCard>

        <ReportCard
          title="Default Tax Configuration"
          rightSlot={
            <button type="button" onClick={() => toast.info('Edit Default Tax')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Edit2 className="h-3 w-3" /> Edit
            </button>
          }
        >
          <div className="divide-y divide-slate-100 text-xs">
            <div className="flex justify-between py-2"><span className="text-slate-500">Default GST Rate</span><span className="font-semibold text-slate-900">18%</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-500">Default HSN (Products)</span><span className="font-semibold text-slate-900">998319 (Software &amp; IT Services)</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-500">Default SAC (Services)</span><span className="font-semibold text-slate-900">998313 (IT Consulting / Implementation)</span></div>
            <div className="flex justify-between py-2"><span className="text-slate-500">Tax Calculation</span><span className="font-semibold text-slate-900">Exclusive (Add GST on Subtotal)</span></div>
          </div>
        </ReportCard>
      </div>

      {/* Rules Table */}
      <ReportCard
        title={`Tax Rules (${filteredRules.length})`}
        rightSlot={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Rule Name, Rate or HSN/SAC..."
                className="h-8 w-56 rounded-lg border border-slate-200 pl-8 pr-2.5 text-xs focus:border-violet-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => toast.info('Add Rule')}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6222cc] px-3 text-xs font-semibold text-white hover:bg-[#521cb0]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Rule
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Tax Rule Name</th>
                <th className="py-2 pr-2">Type</th>
                <th className="py-2 pr-2">Rate</th>
                <th className="py-2 pr-2">HSN / SAC</th>
                <th className="py-2 pr-2">Applicable For</th>
                <th className="py-2 pr-2">Calculation</th>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRules.map((r) => (
                <tr key={r.rank} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-2 text-slate-500">{r.rank}</td>
                  <td className="py-2.5 pr-2 font-semibold text-slate-900">{r.name}</td>
                  <td className="py-2.5 pr-2">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      r.type === 'GST' ? 'bg-amber-50 text-amber-700' : 'bg-violet-50 text-[#6222cc]'
                    }`}>
                      {r.type}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 font-semibold text-slate-800">{r.rate}</td>
                  <td className="py-2.5 pr-2 text-slate-600">{r.hsn}</td>
                  <td className="py-2.5 pr-2 text-slate-700">{r.applicable}</td>
                  <td className="py-2.5 pr-2 text-slate-600">{r.calc}</td>
                  <td className="py-2.5 pr-2">
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      ✓ {r.status}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1 text-slate-500">
                      <button type="button" className="rounded p-1 hover:bg-slate-100"><Edit2 className="h-3.5 w-3.5" /></button>
                      <button type="button" className="rounded p-1 hover:bg-slate-100"><Copy className="h-3.5 w-3.5" /></button>
                      <button type="button" className="rounded p-1 text-rose-500 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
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
