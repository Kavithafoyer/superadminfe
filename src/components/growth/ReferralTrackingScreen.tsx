'use client';

import React, { useState, useMemo } from 'react';
import {
  Share2,
  Users,
  CheckCircle2,
  Calendar,
  Handshake,
  Gift,
  Award,
  Plus,
  Settings,
  Download,
  Search,
  Eye,
  MoreVertical,
  Trophy,
  Crown,
  GraduationCap,
  Monitor,
  ShoppingBag,
  Building2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type RefStatus = 'Converted' | 'Demo' | 'Proposal' | 'Qualified';

interface ReferralItem {
  id: number;
  referralId: string;
  company: string;
  orgIcon: React.ElementType;
  contact: string;
  product: string;
  productTone: string;
  referrer: string;
  source: string;
  sourceTone: string;
  date: string;
  status: RefStatus;
  dealValue: string;
  reward: string;
}

const INITIAL_REFERRALS: ReferralItem[] = [
  { id: 1, referralId: 'REF-2026-0286', company: 'ABC Public School', orgIcon: GraduationCap, contact: 'Ms. Priya Sharma', product: 'Pegatto Education', productTone: 'bg-purple-100 text-purple-700', referrer: 'K. Suresh', source: 'Partner', sourceTone: 'bg-purple-100 text-purple-700', date: '29 Nov 2026', status: 'Converted', dealValue: '₹ 36.00 L', reward: '₹ 14,400' },
  { id: 2, referralId: 'REF-2026-0285', company: 'TechNova Systems', orgIcon: Monitor, contact: 'Mr. Rahul Verma', product: 'Pegatto IT', productTone: 'bg-sky-100 text-sky-700', referrer: 'ABC Solutions', source: 'Customer', sourceTone: 'bg-sky-100 text-sky-700', date: '28 Nov 2026', status: 'Demo', dealValue: '₹ 24.00 L', reward: '—' },
  { id: 3, referralId: 'REF-2026-0284', company: 'Indra Store', orgIcon: ShoppingBag, contact: 'Mr. S. Karthik', product: 'Pegatto Retail', productTone: 'bg-emerald-100 text-emerald-700', referrer: 'R. Prakash', source: 'BNI', sourceTone: 'bg-amber-100 text-amber-700', date: '27 Nov 2026', status: 'Proposal', dealValue: '₹ 18.00 L', reward: '—' },
  { id: 4, referralId: 'REF-2026-0283', company: 'Sunrise Realty', orgIcon: Building2, contact: 'Ms. Neha Mehta', product: 'Pegatto Real Estate', productTone: 'bg-amber-100 text-amber-700', referrer: 'GreenTech Pvt. Ltd.', source: 'Customer', sourceTone: 'bg-sky-100 text-sky-700', date: '26 Nov 2026', status: 'Qualified', dealValue: '₹ 12.00 L', reward: '—' },
  { id: 5, referralId: 'REF-2026-0282', company: 'PeopleWorks HR', orgIcon: Users, contact: 'Mr. Vivek Anand', product: 'Pegatto People', productTone: 'bg-pink-100 text-pink-700', referrer: 'V. Meena', source: 'Employee', sourceTone: 'bg-indigo-100 text-indigo-700', date: '25 Nov 2026', status: 'Converted', dealValue: '₹ 10.00 L', reward: '₹ 4,000' },
];

const TOP_REFERRERS = [
  { rank: 1, name: 'K. Suresh (Partner)', referrals: 24, conversions: 8, rewards: '₹ 32,000' },
  { rank: 2, name: 'ABC Solutions (Customer)', referrals: 18, conversions: 6, rewards: '₹ 24,000' },
  { rank: 3, name: 'R. Prakash (BNI)', referrals: 12, conversions: 5, rewards: '₹ 20,000' },
  { rank: 4, name: 'GreenTech Pvt. Ltd.', referrals: 10, conversions: 4, rewards: '₹ 16,000' },
  { rank: 5, name: 'V. Meena (Employee)', referrals: 9, conversions: 3, rewards: '₹ 12,000' },
];

export function ReferralTrackingScreen() {
  const [referrals, setReferrals] = useState<ReferralItem[]>(INITIAL_REFERRALS);
  const [tab, setTab] = useState<'All' | RefStatus>('All');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    company: '',
    contact: '',
    contactEmail: '',
    contactPhone: '',
    product: 'Pegatto Education',
    referrer: '',
    source: 'Partner',
    date: '2026-12-09',
    status: 'Qualified' as RefStatus,
    dealValue: '₹ 15.00 L',
    reward: '₹ 6,000',
    notes: '',
  });

  const filtered = useMemo(() => {
    return referrals.filter((r) => {
      if (tab !== 'All' && r.status !== tab) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (productFilter !== 'All' && r.product !== productFilter) return false;
      if (sourceFilter !== 'All' && r.source !== sourceFilter) return false;
      const q = search.toLowerCase();
      if (q && !r.referralId.toLowerCase().includes(q) && !r.company.toLowerCase().includes(q) && !r.referrer.toLowerCase().includes(q) && !r.contact.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [referrals, tab, statusFilter, productFilter, sourceFilter, search]);

  const handleExport = () => {
    const csv = [
      'Referral ID,Company,Contact,Product,Referrer,Source,Date,Status,Deal Value,Reward',
      ...filtered.map((r) => `"${r.referralId}","${r.company}","${r.contact}","${r.product}","${r.referrer}","${r.source}","${r.date}","${r.status}","${r.dealValue}","${r.reward}"`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'referral-tracking.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported referrals CSV');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.contact.trim() || !form.referrer.trim()) {
      return toast.error('Referred company, contact person, and referrer are required');
    }
    if (form.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
      return toast.error('Please enter a valid contact email address');
    }
    if (form.contactPhone.trim() && form.contactPhone.replace(/\D/g, '').length < 10) {
      return toast.error('Please enter a valid phone number (at least 10 digits)');
    }
    const nextNum = 287 + (referrals.length - INITIAL_REFERRALS.length);
    setReferrals((prev) => [
      {
        id: prev.length + 1,
        referralId: `REF-2026-0${nextNum}`,
        company: form.company.trim(),
        orgIcon: Building2,
        contact: form.contact.trim(),
        product: form.product,
        productTone: 'bg-indigo-100 text-indigo-700',
        referrer: form.referrer.trim(),
        source: form.source,
        sourceTone: 'bg-purple-100 text-purple-700',
        date: form.date || '09 Dec 2026',
        status: form.status,
        dealValue: form.dealValue.trim() || '₹ 15.00 L',
        reward: form.status === 'Converted' ? (form.reward.trim() || '₹ 6,000') : '—',
      },
      ...prev,
    ]);
    setAddOpen(false);
    setForm({
      company: '',
      contact: '',
      contactEmail: '',
      contactPhone: '',
      product: 'Pegatto Education',
      referrer: '',
      source: 'Partner',
      date: '2026-12-09',
      status: 'Qualified',
      dealValue: '₹ 15.00 L',
      reward: '₹ 6,000',
      notes: '',
    });
    toast.success('Referral added');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Referral Tracking</h1>
            <p className="text-xs text-slate-500">Track, manage and reward referrals from customers, partners and community members.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setAddOpen(true)} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Add Referral
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Referral settings opened')} className="h-9 text-xs gap-1.5 bg-white">
            <Settings className="h-3.5 w-3.5" /> Referral Settings
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleExport} className="h-9 text-xs gap-1.5 bg-white">
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Referrals', value: 286 + (referrals.length - INITIAL_REFERRALS.length), icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Qualified', value: 174, icon: CheckCircle2, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Demos Scheduled', value: 68, icon: Calendar, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Converted (Won)', value: 38, icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Referral Revenue', value: '₹ 7.60 L', icon: Gift, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
          { label: 'Rewards Paid', value: '₹ 1.52 L', icon: Award, bg: 'from-[#eef2ff] to-[#e0e7ff]/60', iconText: 'text-[#6222cc]' },
        ].map((k) => (
          <div key={k.label} className={cn('rounded-[20px] border border-white/90 bg-gradient-to-br p-3.5 flex items-center gap-3 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]', k.bg)}>
            <div className={cn('h-10 w-10 rounded-full bg-white/85 flex items-center justify-center shrink-0', k.iconText)}>
              <k.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-lg font-bold text-slate-900 leading-none">{k.value}</div>
              <div className="text-[11px] font-semibold text-slate-600 mt-1 truncate">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Middle 3 Cards: Funnel + Source Donut + Top Referrers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Referral Funnel</div>
          <div className="space-y-1.5 pt-1">
            {[
              { count: '286', label: 'Total Referrals (286)', w: 'w-full', bg: 'bg-[#7c3aed] text-white', dot: 'bg-[#7c3aed]' },
              { count: '174', label: 'Qualified (174)', w: 'w-[84%]', bg: 'bg-[#3b82f6] text-white', dot: 'bg-[#3b82f6]' },
              { count: '68', label: 'Demo Scheduled (68)', w: 'w-[70%]', bg: 'bg-[#06b6d4] text-white', dot: 'bg-[#06b6d4]' },
              { count: '44', label: 'Proposal Sent (44)', w: 'w-[56%]', bg: 'bg-[#4ade80] text-slate-900', dot: 'bg-[#4ade80]' },
              { count: '38', label: 'Converted (38)', w: 'w-[44%]', bg: 'bg-[#a3e635] text-slate-900', dot: 'bg-[#a3e635]' },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <div className={cn('h-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 mx-auto', s.w, s.bg)} style={{ maxWidth: '120px' }}>
                  {s.count}
                </div>
                <span className="flex items-center gap-1.5 text-xs text-slate-700 font-medium flex-1 truncate">
                  <span className={cn('h-2 w-2 rounded-full shrink-0', s.dot)} />
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Referrals by Source</div>
          <div className="flex items-center gap-4 pt-1">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4.2" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#7c3aed" strokeWidth="4.2" strokeDasharray="35 88" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#3b82f6" strokeWidth="4.2" strokeDasharray="24 88" strokeDashoffset="-35" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#22c55e" strokeWidth="4.2" strokeDasharray="12 88" strokeDashoffset="-59" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4.2" strokeDasharray="9 88" strokeDashoffset="-71" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-slate-900">286</span>
                <span className="text-[10px] text-slate-500">Referrals</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5 text-xs">
              {[
                ['Customers (40%)', 'bg-[#7c3aed]'],
                ['Partners (28%)', 'bg-[#3b82f6]'],
                ['BNI / Network (14%)', 'bg-[#22c55e]'],
                ['Employees (10%)', 'bg-[#f59e0b]'],
                ['Others (8%)', 'bg-pink-400'],
              ].map(([label, dot]) => (
                <div key={label} className="flex items-center gap-2 text-slate-700 font-medium">
                  <span className={cn('h-2.5 w-2.5 rounded-full', dot)} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-[#6222cc]" /> Top Referrers (This Quarter)
          </div>
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500 font-semibold">
                <th className="py-1.5">#</th>
                <th className="py-1.5">Referrer</th>
                <th className="py-1.5 text-center">Referrals</th>
                <th className="py-1.5 text-center">Conv.</th>
                <th className="py-1.5 text-right">Rewards</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {TOP_REFERRERS.map((tr) => (
                <tr key={tr.rank}>
                  <td className="py-1.5">{tr.rank <= 3 ? <Crown className="h-3.5 w-3.5 text-amber-500" /> : tr.rank}</td>
                  <td className="py-1.5 font-semibold text-slate-800">{tr.name}</td>
                  <td className="py-1.5 text-center font-semibold">{tr.referrals}</td>
                  <td className="py-1.5 text-center">{tr.conversions}</td>
                  <td className="py-1.5 text-right font-semibold text-slate-900">{tr.rewards}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Table Card + Optional Right Side Panel */}
      <div className={cn(addOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', addOpen && 'lg:col-span-7')}>
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 pb-2.5 text-xs font-semibold">
          {[
            { id: 'All', label: 'All Referrals (286)' },
            { id: 'Qualified', label: 'Qualified (174)' },
            { id: 'Demo', label: 'Demo (68)' },
            { id: 'Proposal', label: 'Proposal (44)' },
            { id: 'Converted', label: 'Converted (38)' },
          ].map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id as any)} className={cn('pb-2 -mb-2.5 border-b-2 cursor-pointer', tab === t.id ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Referrer, Company, Contact or Referral ID..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Product: All</option>
            {Array.from(new Set(referrals.map((r) => r.product))).map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Referral Source: All</option>
            {Array.from(new Set(referrals.map((r) => r.source))).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Status: All</option>
            <option value="Converted">Converted</option>
            <option value="Demo">Demo</option>
            <option value="Proposal">Proposal</option>
            <option value="Qualified">Qualified</option>
          </select>
          <Button type="button" variant="outline" size="sm" className="h-9 text-xs gap-1.5"><Calendar className="h-3.5 w-3.5" /> Date Range</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">Referral ID</th>
                <th className="py-2.5 px-2">Referred Company</th>
                <th className="py-2.5 px-2">Contact Person</th>
                <th className="py-2.5 px-2">Product / Edition</th>
                <th className="py-2.5 px-2">Referrer</th>
                <th className="py-2.5 px-2">Source</th>
                <th className="py-2.5 px-2">Referral Date</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Deal Value</th>
                <th className="py-2.5 px-2 text-right">Reward</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r, idx) => {
                const OrgIcon = r.orgIcon;
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-2 text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-2 font-semibold text-[#521cb0] whitespace-nowrap">{r.referralId}</td>
                    <td className="py-3 px-2 font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-2"><OrgIcon className="h-4 w-4 text-slate-600" /> {r.company}</span>
                    </td>
                    <td className="py-3 px-2 text-slate-700">{r.contact}</td>
                    <td className="py-3 px-2"><span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', r.productTone)}>{r.product}</span></td>
                    <td className="py-3 px-2 font-medium text-slate-800">{r.referrer}</td>
                    <td className="py-3 px-2"><span className={cn('px-2 py-0.5 rounded-md text-[10px] font-semibold', r.sourceTone)}>{r.source}</span></td>
                    <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{r.date}</td>
                    <td className="py-3 px-2">
                      <span className={cn(
                        'px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                        r.status === 'Converted' && 'bg-emerald-50 text-emerald-700',
                        r.status === 'Demo' && 'bg-sky-50 text-sky-700',
                        r.status === 'Proposal' && 'bg-amber-50 text-amber-700',
                        r.status === 'Qualified' && 'bg-emerald-50 text-emerald-700',
                      )}>
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-900 whitespace-nowrap">{r.dealValue}</td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-800 whitespace-nowrap">{r.reward}</td>
                    <td className="py-3 px-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => toast.info(`Viewing ${r.referralId}`)} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"><Eye className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => toast.info(`Actions for ${r.referralId}`)} className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"><MoreVertical className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>Showing 1 – {filtered.length} of 286 referrals</span>
          <div className="flex items-center gap-1">
            {['‹', '1', '2', '3', '4', '5', '...', '58', '›'].map((p, i) => (
              <span key={i} className={cn('h-7 min-w-7 px-2 rounded-lg flex items-center justify-center font-semibold', p === '1' ? 'bg-[#6222cc] text-white' : 'bg-slate-50 text-slate-600')}>
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      {addOpen && (
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Add Referral</h2>
              <p className="text-xs text-slate-500">Register a new partner, customer or employee referral</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#6222cc] text-white">
                {form.status}
              </span>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close add referral panel"
                className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <form onSubmit={handleAdd} className="p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Referred Company *</label>
                <Input
                  required
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. ABC Public School"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contact Person *</label>
                <Input
                  required
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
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
                <label className="font-semibold text-slate-700 block mb-1">Contact Phone</label>
                <Input
                  type="tel"
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  placeholder="+91 98400 12345"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Referrer Name *</label>
                <Input
                  required
                  value={form.referrer}
                  onChange={(e) => setForm({ ...form, referrer: e.target.value })}
                  placeholder="e.g. K. Suresh"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Referral Source</label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>Partner</option>
                  <option>Customer</option>
                  <option>BNI</option>
                  <option>Employee</option>
                  <option>Campaign</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Product / Edition</label>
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
                <label className="font-semibold text-slate-700 block mb-1">Referral Date</label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Stage / Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as RefStatus })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="Qualified">Qualified</option>
                  <option value="Demo">Demo</option>
                  <option value="Proposal">Proposal</option>
                  <option value="Converted">Converted</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Expected Deal Value</label>
                <Input
                  value={form.dealValue}
                  onChange={(e) => setForm({ ...form, dealValue: e.target.value })}
                  placeholder="₹ 15.00 L"
                  className="h-9 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Reward / Payout (on Conversion)</label>
                <Input
                  value={form.reward}
                  onChange={(e) => setForm({ ...form, reward: e.target.value })}
                  placeholder="₹ 6,000"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Referral Notes</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Context about the referral, introduction notes, payout terms..."
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)} className="border-purple-200 text-[#6222cc]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Referral
              </Button>
            </div>
          </form>
        </div>
      )}
      </div>
    </div>
  );
}
