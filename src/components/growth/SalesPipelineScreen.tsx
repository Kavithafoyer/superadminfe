'use client';

import React, { useState, useMemo } from 'react';
import {
  Filter,
  Handshake,
  Target,
  BarChart3,
  Calendar,
  Trophy,
  Plus,
  Download,
  Settings,
  TrendingUp,
  Clock,
  IndianRupee,
  Search,
  LayoutGrid,
  List,
  GraduationCap,
  Monitor,
  ShoppingBag,
  Building2,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type StageKey = 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';

interface DealCard {
  id: string;
  company: string;
  product: string;
  productTone: string;
  value: string;
  prob?: string;
  stage: StageKey;
  owner: string;
  icon: React.ElementType;
}

const INITIAL_DEALS: DealCard[] = [
  { id: 'd1', company: 'ABC Public School', product: 'Pegatto Education', productTone: 'bg-purple-100 text-purple-700', value: '₹ 38.00 L', prob: '60%', stage: 'Qualified', owner: 'S. Karthik', icon: GraduationCap },
  { id: 'd2', company: 'TechNova Systems', product: 'Pegatto IT', productTone: 'bg-sky-100 text-sky-700', value: '₹ 28.00 L', prob: '65%', stage: 'Qualified', owner: 'R. Vivek', icon: Monitor },
  { id: 'd3', company: 'Indra Store', product: 'Pegatto Retail', productTone: 'bg-emerald-100 text-emerald-700', value: '₹ 22.00 L', prob: '50%', stage: 'Proposal', owner: 'A. Priya', icon: ShoppingBag },
  { id: 'd4', company: 'Sunrise Realty', product: 'Pegatto Real Estate', productTone: 'bg-amber-100 text-amber-700', value: '₹ 18.00 L', prob: '55%', stage: 'Proposal', owner: 'M. Kumar', icon: Building2 },
  { id: 'd5', company: 'GreenField Group', product: 'Pegatto People', productTone: 'bg-pink-100 text-pink-700', value: '₹ 25.00 L', prob: '70%', stage: 'Negotiation', owner: 'D. Sneha', icon: Users },
  { id: 'd6', company: 'Urban Spaces', product: 'Pegatto Real Estate', productTone: 'bg-amber-100 text-amber-700', value: '₹ 20.00 L', prob: '65%', stage: 'Negotiation', owner: 'M. Kumar', icon: Building2 },
  { id: 'd7', company: 'City International School', product: 'Pegatto Education', productTone: 'bg-purple-100 text-purple-700', value: '₹ 36.00 L', prob: '100%', stage: 'Won', owner: 'S. Karthik', icon: GraduationCap },
  { id: 'd8', company: 'Value Retail Mart', product: 'Pegatto Retail', productTone: 'bg-emerald-100 text-emerald-700', value: '₹ 26.00 L', prob: '100%', stage: 'Won', owner: 'A. Priya', icon: ShoppingBag },
  { id: 'd9', company: 'Prime IT Solutions', product: 'Pegatto IT', productTone: 'bg-sky-100 text-sky-700', value: '₹ 40.00 L', stage: 'Lost', owner: 'R. Vivek', icon: Monitor },
  { id: 'd10', company: 'Metro Infra', product: 'Pegatto Real Estate', productTone: 'bg-amber-100 text-amber-700', value: '₹ 26.00 L', stage: 'Lost', owner: 'M. Kumar', icon: Building2 },
];

const STAGES: Array<{ key: StageKey; label: string; count: number; total: string; more: string; headerBg: string }> = [
  { key: 'Qualified', label: 'Qualified (68)', count: 68, total: '₹ 1.76 Cr', more: '+ 94 more...', headerBg: 'bg-sky-50 border-sky-100' },
  { key: 'Proposal', label: 'Proposal (68)', count: 68, total: '₹ 1.42 Cr', more: '+ 66 more...', headerBg: 'bg-emerald-50 border-emerald-100' },
  { key: 'Negotiation', label: 'Negotiation (41)', count: 41, total: '₹ 0.96 Cr', more: '+ 39 more...', headerBg: 'bg-amber-50 border-amber-100' },
  { key: 'Won', label: 'Won (12)', count: 12, total: '₹ 0.62 Cr', more: '+ 10 more...', headerBg: 'bg-green-50 border-green-100' },
  { key: 'Lost', label: 'Lost (8)', count: 8, total: '₹ 0.66 Cr', more: '+ 6 more...', headerBg: 'bg-rose-50 border-rose-100' },
];

export function SalesPipelineScreen() {
  const [deals, setDeals] = useState<DealCard[]>(INITIAL_DEALS);
  const [tab, setTab] = useState('All Deals');
  const [viewMode, setViewMode] = useState<'pipeline' | 'list' | 'forecast'>('pipeline');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [newOpen, setNewOpen] = useState(false);
  const [form, setForm] = useState({
    dealTitle: '',
    company: '',
    contactName: '',
    contactEmail: '',
    product: 'Pegatto Education',
    stage: 'Qualified' as StageKey,
    value: '₹ 24.00 L',
    prob: '60',
    closeDate: '2026-12-20',
    owner: 'S. Karthik',
    source: 'Website',
    notes: '',
  });

  const filtered = useMemo(() => {
    return deals.filter((d) => {
      if (productFilter !== 'All' && d.product !== productFilter) return false;
      if (stageFilter !== 'All' && d.stage !== stageFilter) return false;
      const q = search.toLowerCase();
      if (q && !d.company.toLowerCase().includes(q) && !d.product.toLowerCase().includes(q) && !d.owner.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [deals, productFilter, stageFilter, search]);

  const handleNewDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim()) return toast.error('Company name is required');
    if (!form.value.trim()) return toast.error('Deal value is required');
    if (form.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
      return toast.error('Please enter a valid contact email address');
    }
    const probNum = Number(String(form.prob).replace('%', '').trim());
    if (Number.isNaN(probNum) || probNum < 0 || probNum > 100) {
      return toast.error('Win probability must be between 0 and 100');
    }
    setDeals((prev) => [
      {
        id: `d-${Date.now()}`,
        company: form.company.trim(),
        product: form.product,
        productTone: 'bg-indigo-100 text-indigo-700',
        value: form.value.trim(),
        prob: `${probNum}%`,
        stage: form.stage,
        owner: form.owner,
        icon: Building2,
      },
      ...prev,
    ]);
    setNewOpen(false);
    setForm({
      dealTitle: '',
      company: '',
      contactName: '',
      contactEmail: '',
      product: 'Pegatto Education',
      stage: 'Qualified',
      value: '₹ 24.00 L',
      prob: '60',
      closeDate: '2026-12-20',
      owner: 'S. Karthik',
      source: 'Website',
      notes: '',
    });
    toast.success('Deal added to pipeline');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Filter className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Sales Pipeline</h1>
            <p className="text-xs text-slate-500">Track deals from enquiry to closure, manage value, probability and forecast revenue.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setNewOpen(true)} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New Deal
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Import deals ready')} className="h-9 text-xs gap-1.5 bg-white">
            <Download className="h-3.5 w-3.5" /> Import Deals
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Pipeline settings opened')} className="h-9 text-xs gap-1.5 bg-white">
            <Settings className="h-3.5 w-3.5" /> Pipeline Settings
          </Button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Pipeline Value', value: '₹ 5.42 Cr', icon: Handshake, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Active Deals', value: 68, icon: Target, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Weighted Value', value: '₹ 1.84 Cr', icon: BarChart3, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Expected Closure (This Quarter)', value: '₹ 98 L', icon: Calendar, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Deals Won (YTD)', value: 12, icon: Trophy, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
        ].map((k) => (
          <div key={k.label} className={cn('rounded-[20px] border border-white/90 bg-gradient-to-br p-4 flex items-center gap-3.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]', k.bg)}>
            <div className={cn('h-11 w-11 rounded-full bg-white/85 flex items-center justify-center shrink-0', k.iconText)}>
              <k.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-lg font-bold text-slate-900 leading-none truncate">{k.value}</div>
              <div className="text-[11px] font-semibold text-slate-600 mt-1 truncate">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Middle 3 Cards: Funnel + Donut + Key Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Sales Pipeline (Deal Value: ₹ 5.42 Cr)</div>
          <div className="space-y-1.5 pt-1">
            {[
              { count: '142', stage: 'Leads / Enquiries', label: '142 (100%)', w: 'w-full', bg: 'bg-[#7c3aed] text-white', dot: 'bg-[#7c3aed]' },
              { count: '96', stage: 'Qualified', label: '96 (68%)', w: 'w-[86%]', bg: 'bg-[#3b82f6] text-white', dot: 'bg-[#3b82f6]' },
              { count: '68', stage: 'Proposal', label: '68 (48%)', w: 'w-[72%]', bg: 'bg-[#06b6d4] text-white', dot: 'bg-[#06b6d4]' },
              { count: '41', stage: 'Negotiation', label: '41 (29%)', w: 'w-[58%]', bg: 'bg-[#4ade80] text-slate-900', dot: 'bg-[#4ade80]' },
              { count: '12', stage: 'Won', label: '12 (8%)', w: 'w-[44%]', bg: 'bg-[#a3e635] text-slate-900', dot: 'bg-[#a3e635]' },
            ].map((s) => (
              <div key={s.stage} className="grid grid-cols-12 items-center gap-2 text-xs">
                <div className="col-span-6 flex justify-center">
                  <div className={cn('h-6 rounded-md px-2 flex items-center justify-center text-[10px] font-bold', s.w, s.bg)}>
                    {s.count} {s.stage}
                  </div>
                </div>
                <div className="col-span-3 flex items-center gap-1.5 text-slate-700 font-medium truncate">
                  <span className={cn('h-2 w-2 rounded-full shrink-0', s.dot)} />
                  <span className="truncate">{s.stage}</span>
                </div>
                <div className="col-span-3 text-right font-semibold text-slate-800">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Pipeline by Product (Value)</div>
          <div className="flex items-center gap-4 pt-1">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4.2" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#7c3aed" strokeWidth="4.2" strokeDasharray="34 88" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#3b82f6" strokeWidth="4.2" strokeDasharray="19 88" strokeDashoffset="-34" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#22c55e" strokeWidth="4.2" strokeDasharray="14 88" strokeDashoffset="-53" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4.2" strokeDasharray="10 88" strokeDashoffset="-67" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-sm font-bold text-slate-900">₹ 5.42 Cr</span>
                <span className="text-[10px] text-slate-500">Total</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5 text-xs">
              {[
                ['Education – ₹ 2.10 Cr (39%)', 'bg-[#7c3aed]'],
                ['IT – ₹ 1.20 Cr (22%)', 'bg-[#3b82f6]'],
                ['Retail – ₹ 0.84 Cr (16%)', 'bg-[#22c55e]'],
                ['Real Estate – ₹ 0.60 Cr (11%)', 'bg-[#f59e0b]'],
                ['People (HRMS) – ₹ 0.68 Cr (12%)', 'bg-pink-400'],
              ].map(([label, dot]) => (
                <div key={label} className="flex items-center gap-2 text-slate-700 font-medium">
                  <span className={cn('h-2.5 w-2.5 rounded-full shrink-0', dot)} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2.5">
          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-[#6222cc]" /> Key Insights
          </div>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-center gap-2"><TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> Win Rate: <strong>17.6%</strong></li>
            <li className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-[#6222cc]" /> Avg. Sales Cycle: <strong>32 days</strong></li>
            <li className="flex items-center gap-2"><IndianRupee className="h-3.5 w-3.5 text-indigo-600" /> Avg. Deal Size: <strong>₹ 45.2 L</strong></li>
            <li className="flex items-center gap-2"><Target className="h-3.5 w-3.5 text-purple-600" /> Forecast (Next Qtr): <strong>₹ 2.28 Cr</strong></li>
          </ul>
        </div>
      </div>

      {/* Bottom Kanban / List Card */}
      <div className={cn(newOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', newOpen && 'lg:col-span-7')}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-5 text-xs font-semibold">
            {['All Deals (68)', 'My Deals (24)', 'Open (56)', 'Won (12)', 'Lost (8)'].map((t) => {
              const key = t.split(' (')[0];
              return (
                <button key={t} type="button" onClick={() => setTab(key)} className={cn('pb-2 -mb-2.5 border-b-2 cursor-pointer', tab === key ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}>
                  {t}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <Button type="button" variant={viewMode === 'pipeline' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('pipeline')} className={cn('h-8 text-xs gap-1', viewMode === 'pipeline' && 'bg-indigo-50 text-[#6222cc] border border-indigo-200 hover:bg-indigo-100')}>
              <LayoutGrid className="h-3.5 w-3.5" /> Pipeline View
            </Button>
            <Button type="button" variant={viewMode === 'list' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('list')} className={cn('h-8 text-xs gap-1', viewMode === 'list' && 'bg-indigo-50 text-[#6222cc] border border-indigo-200 hover:bg-indigo-100')}>
              <List className="h-3.5 w-3.5" /> List View
            </Button>
            <Button type="button" variant={viewMode === 'forecast' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('forecast')} className={cn('h-8 text-xs gap-1', viewMode === 'forecast' && 'bg-indigo-50 text-[#6222cc] border border-indigo-200 hover:bg-indigo-100')}>
              <TrendingUp className="h-3.5 w-3.5" /> Forecast
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Deal Name, Company or Contact..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Product: All</option>
            {Array.from(new Set(deals.map((d) => d.product))).map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Stage: All</option>
            {STAGES.map((s) => <option key={s.key} value={s.key}>{s.key}</option>)}
          </select>
          <Button type="button" variant="outline" size="sm" className="h-9 text-xs gap-1.5"><Calendar className="h-3.5 w-3.5" /> Expected Closure</Button>
        </div>

        {viewMode === 'pipeline' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {STAGES.map((st) => {
              const stageDeals = filtered.filter((d) => d.stage === st.key);
              return (
                <div key={st.key} className="rounded-xl border border-slate-200/80 bg-slate-50/50 overflow-hidden flex flex-col">
                  <div className={cn('p-3 border-b', st.headerBg)}>
                    <div className="text-xs font-bold text-slate-900">{st.label}</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{st.total}</div>
                  </div>
                  <div className="p-2 space-y-2 flex-1">
                    {stageDeals.map((d) => {
                      const Icon = d.icon;
                      return (
                        <div key={d.id} className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
                          <div className="flex items-start gap-2">
                            <span className="h-7 w-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0"><Icon className="h-4 w-4" /></span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">{d.company}</div>
                              <span className={cn('inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-semibold', d.productTone)}>{d.product}</span>
                            </div>
                          </div>
                          <div className="text-xs font-bold text-slate-800">
                            {d.value} {d.prob && <span className="text-slate-400 font-medium">| {d.prob}</span>}
                          </div>
                        </div>
                      );
                    })}
                    <div className="text-[11px] font-semibold text-[#6222cc] px-1 pt-1">{st.more}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2">Company</th>
                  <th className="py-2.5 px-2">Product</th>
                  <th className="py-2.5 px-2">Stage</th>
                  <th className="py-2.5 px-2">Owner</th>
                  <th className="py-2.5 px-2 text-right">Deal Value</th>
                  <th className="py-2.5 px-2 text-center">Probability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-2 font-semibold text-slate-900">{d.company}</td>
                    <td className="py-2.5 px-2"><span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', d.productTone)}>{d.product}</span></td>
                    <td className="py-2.5 px-2 font-medium text-slate-700">{d.stage}</td>
                    <td className="py-2.5 px-2 text-slate-700">{d.owner}</td>
                    <td className="py-2.5 px-2 text-right font-bold text-slate-900">{d.value}</td>
                    <td className="py-2.5 px-2 text-center">{d.prob || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {newOpen && (
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Create New Deal</h2>
              <p className="text-xs text-slate-500">Enter deal details, stage, value and forecast probability</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#6222cc] text-white">
                {form.stage}
              </span>
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                aria-label="Close create deal panel"
                className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <form onSubmit={handleNewDeal} className="p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Deal / Opportunity Title</label>
                <Input
                  value={form.dealTitle}
                  onChange={(e) => setForm({ ...form, dealTitle: e.target.value })}
                  placeholder="e.g. Annual Campus Suite License"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Company / Account *</label>
                <Input
                  required
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. ABC Public School"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contact Person</label>
                <Input
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  placeholder="e.g. Ms. Priya Sharma"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contact Email</label>
                <Input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  placeholder="priya@abcschool.in"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Product *</label>
                <select
                  value={form.product}
                  onChange={(e) => setForm({ ...form, product: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>Pegatto Education</option>
                  <option>Pegatto IT</option>
                  <option>Pegatto Retail</option>
                  <option>Pegatto Real Estate</option>
                  <option>Pegatto People</option>
                  <option>Pegatto CRM</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Pipeline Stage *</label>
                <select
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value as StageKey })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  {STAGES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.key}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Deal Value *</label>
                <Input
                  required
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  placeholder="₹ 24.00 L"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Win Probability (%)</label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.prob}
                  onChange={(e) => setForm({ ...form, prob: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Expected Close Date</label>
                <Input
                  type="date"
                  value={form.closeDate}
                  onChange={(e) => setForm({ ...form, closeDate: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Deal Owner *</label>
                <select
                  value={form.owner}
                  onChange={(e) => setForm({ ...form, owner: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>S. Karthik</option>
                  <option>R. Vivek</option>
                  <option>A. Priya</option>
                  <option>M. Kumar</option>
                  <option>D. Sneha</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Lead Source</label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>Website</option>
                  <option>Referral</option>
                  <option>Partner</option>
                  <option>Campaign</option>
                  <option>Outbound</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Deal Notes / Next Steps</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Key decision criteria, next meeting, pricing terms..."
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)} className="border-purple-200 text-[#6222cc]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                <Plus className="h-3.5 w-3.5 mr-1" /> Create Deal
              </Button>
            </div>
          </form>
        </div>
      )}
      </div>
    </div>
  );
}
