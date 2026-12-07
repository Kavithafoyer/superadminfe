'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  CheckCircle2,
  Calendar,
  Handshake,
  XCircle,
  Plus,
  Download,
  Settings,
  Search,
  Eye,
  MoreVertical,
  Zap,
  FileText,
  UserPlus,
  CalendarPlus,
  GraduationCap,
  Monitor,
  ShoppingBag,
  Building2,
  Globe,
  Share2,
  Megaphone,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type LeadStatus = 'Qualified' | 'Demo Scheduled' | 'Proposal' | 'In Progress' | 'Lost';

interface LeadItem {
  id: number;
  leadId: string;
  company: string;
  email: string;
  orgIcon: React.ElementType;
  industry: string;
  product: string;
  productTone: string;
  source: string;
  sourceIcon: React.ElementType;
  ownerInitials: string;
  ownerName: string;
  status: LeadStatus;
  followUp: string;
  score: number;
}

const INITIAL_LEADS: LeadItem[] = [
  { id: 1, leadId: 'LE-2026-0845', company: 'ABC Public School', email: 'principal@abcschool.in', orgIcon: GraduationCap, industry: 'Education', product: 'Pegatto Education', productTone: 'bg-purple-100 text-purple-700', source: 'Website', sourceIcon: Globe, ownerInitials: 'SK', ownerName: 'S. Karthik', status: 'Qualified', followUp: '03 Dec 2026', score: 92 },
  { id: 2, leadId: 'LE-2026-0844', company: 'TechNova Systems', email: 'info@technova.com', orgIcon: Monitor, industry: 'IT / Software', product: 'Pegatto IT', productTone: 'bg-sky-100 text-sky-700', source: 'Referral', sourceIcon: Users, ownerInitials: 'RV', ownerName: 'R. Vivek', status: 'Demo Scheduled', followUp: '04 Dec 2026', score: 78 },
  { id: 3, leadId: 'LE-2026-0843', company: 'Indra Store', email: 'sales@indrastore.com', orgIcon: ShoppingBag, industry: 'Retail', product: 'Pegatto Retail', productTone: 'bg-emerald-100 text-emerald-700', source: 'Partner', sourceIcon: Handshake, ownerInitials: 'AP', ownerName: 'A. Priya', status: 'Proposal', followUp: '05 Dec 2026', score: 74 },
  { id: 4, leadId: 'LE-2026-0842', company: 'Sunrise Realty', email: 'info@sunriserealty.in', orgIcon: Building2, industry: 'Real Estate', product: 'Pegatto Real Estate', productTone: 'bg-amber-100 text-amber-700', source: 'Campaign', sourceIcon: Megaphone, ownerInitials: 'MK', ownerName: 'M. Kumar', status: 'In Progress', followUp: '08 Dec 2026', score: 61 },
  { id: 5, leadId: 'LE-2026-0841', company: 'GreenField Group', email: 'hr@greenfield.co.in', orgIcon: Users, industry: 'HR / People', product: 'Pegatto People', productTone: 'bg-pink-100 text-pink-700', source: 'Social Media', sourceIcon: Share2, ownerInitials: 'DS', ownerName: 'D. Sneha', status: 'Qualified', followUp: '04 Dec 2026', score: 88 },
];

export function LeadEnquiryManagementScreen() {
  const [leads, setLeads] = useState<LeadItem[]>(INITIAL_LEADS);
  const [activeTab, setActiveTab] = useState('All Leads');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [captureOpen, setCaptureOpen] = useState(false);
  const [form, setForm] = useState({ company: '', email: '', industry: 'Education', product: 'Pegatto Education', source: 'Website', ownerName: 'S. Karthik' });

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (productFilter !== 'All' && l.product !== productFilter) return false;
      if (industryFilter !== 'All' && l.industry !== industryFilter) return false;
      if (sourceFilter !== 'All' && l.source !== sourceFilter) return false;
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      const q = search.toLowerCase();
      if (q && !l.company.toLowerCase().includes(q) && !l.email.toLowerCase().includes(q) && !l.leadId.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [leads, productFilter, industryFilter, sourceFilter, statusFilter, search]);

  const handleCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim()) return toast.error('Company / Lead name is required');
    const nextNum = 846 + (leads.length - INITIAL_LEADS.length);
    setLeads((prev) => [
      {
        id: prev.length + 1,
        leadId: `LE-2026-0${nextNum}`,
        company: form.company.trim(),
        email: form.email.trim() || 'contact@company.com',
        orgIcon: Building2,
        industry: form.industry,
        product: form.product,
        productTone: 'bg-indigo-100 text-indigo-700',
        source: form.source,
        sourceIcon: Globe,
        ownerInitials: form.ownerName.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase(),
        ownerName: form.ownerName,
        status: 'Qualified',
        followUp: '09 Dec 2026',
        score: 85,
      },
      ...prev,
    ]);
    setCaptureOpen(false);
    setForm({ company: '', email: '', industry: 'Education', product: 'Pegatto Education', source: 'Website', ownerName: 'S. Karthik' });
    toast.success('Lead captured');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Lead &amp; Enquiry Management</h1>
            <p className="text-xs text-slate-500">Capture, track, qualify and convert leads and enquiries across all products and industries.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setCaptureOpen(true)} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Capture Lead
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('CSV import ready')} className="h-9 text-xs gap-1.5 bg-white">
            <Download className="h-3.5 w-3.5" /> Import Leads
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Lead settings opened')} className="h-9 text-xs gap-1.5 bg-white">
            <Settings className="h-3.5 w-3.5" /> Lead Settings
          </Button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Leads / Enquiries', value: (1248 + (leads.length - INITIAL_LEADS.length)).toLocaleString(), icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Qualified Leads', value: 862, icon: CheckCircle2, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Active Pipeline', value: 248, icon: Calendar, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Converted (Won)', value: 114, icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Lost / Closed', value: 24, icon: XCircle, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
        ].map((k) => (
          <div key={k.label} className={cn('rounded-[20px] border border-white/90 bg-gradient-to-br p-4 flex items-center gap-3.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]', k.bg)}>
            <div className={cn('h-11 w-11 rounded-full bg-white/85 flex items-center justify-center shrink-0', k.iconText)}>
              <k.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[22px] font-bold text-slate-900 leading-none">{k.value}</div>
              <div className="text-[11px] font-semibold text-slate-600 mt-1">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Middle 3 Cards: Funnel + Donut + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Lead Funnel (This Quarter)</div>
          <div className="space-y-1.5 pt-1">
            {[
              { count: '1,248', label: 'Captured (1,248)', w: 'w-full', bg: 'bg-[#7c3aed] text-white', dot: 'bg-[#7c3aed]' },
              { count: '862', label: 'Qualified (862)', w: 'w-[82%]', bg: 'bg-[#3b82f6] text-white', dot: 'bg-[#3b82f6]' },
              { count: '248', label: 'Proposal / Demo (248)', w: 'w-[66%]', bg: 'bg-[#06b6d4] text-white', dot: 'bg-[#06b6d4]' },
              { count: '114', label: 'Converted (114)', w: 'w-[50%]', bg: 'bg-[#4ade80] text-slate-900', dot: 'bg-[#4ade80]' },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <div className={cn('h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 mx-auto', s.w, s.bg)} style={{ maxWidth: '140px' }}>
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
          <div className="text-sm font-bold text-slate-900">Leads by Source</div>
          <div className="flex items-center gap-4 pt-1">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4.2" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#7c3aed" strokeWidth="4.2" strokeDasharray="25 88" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#3b82f6" strokeWidth="4.2" strokeDasharray="16 88" strokeDashoffset="-25" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#22c55e" strokeWidth="4.2" strokeDasharray="14 88" strokeDashoffset="-41" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4.2" strokeDasharray="12 88" strokeDashoffset="-55" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#ec4899" strokeWidth="4.2" strokeDasharray="11 88" strokeDashoffset="-67" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-slate-900">1,248</span>
                <span className="text-[10px] text-slate-500">Leads</span>
              </div>
            </div>
            <div className="flex-1 space-y-1 text-xs">
              {[
                ['Website (28%)', 'bg-[#7c3aed]'],
                ['Referral (18%)', 'bg-[#3b82f6]'],
                ['Partner (16%)', 'bg-[#22c55e]'],
                ['Campaign (14%)', 'bg-[#f59e0b]'],
                ['Social Media (12%)', 'bg-[#ec4899]'],
                ['Others (12%)', 'bg-slate-300'],
              ].map(([label, dot]) => (
                <div key={label} className="flex items-center gap-2 text-slate-700 font-medium">
                  <span className={cn('h-2.5 w-2.5 rounded-full', dot)} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2.5">
          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-[#6222cc]" /> Quick Actions
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => setCaptureOpen(true)} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-indigo-50/60 flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <FileText className="h-4 w-4 text-purple-600" /> Add Enquiry
            </button>
            <button type="button" onClick={() => toast.info('Assign lead modal ready')} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-indigo-50/60 flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <UserPlus className="h-4 w-4 text-blue-600" /> Assign Lead
            </button>
            <button type="button" onClick={() => toast.info('Schedule demo modal ready')} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-indigo-50/60 flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <CalendarPlus className="h-4 w-4 text-indigo-600" /> Schedule Demo
            </button>
            <button type="button" onClick={() => toast.info('Convert to deal ready')} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-emerald-50/60 flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Convert to Deal
            </button>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 pb-2.5 text-xs font-semibold">
          {['All Leads (1,248)', 'My Leads (156)', 'Unassigned (78)', 'Follow-ups (196)', 'Overdue (42)', 'Converted (114)', 'Lost (24)'].map((t) => {
            const key = t.split(' (')[0];
            return (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTab(key)}
                className={cn('pb-2 -mb-2.5 border-b-2 cursor-pointer', activeTab === key ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800')}
              >
                {t}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Lead Name, Company, Email or Phone..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Product: All</option>
            {Array.from(new Set(leads.map((l) => l.product))).map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Industry: All</option>
            {Array.from(new Set(leads.map((l) => l.industry))).map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Lead Source: All</option>
            {Array.from(new Set(leads.map((l) => l.source))).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Status: All</option>
            <option value="Qualified">Qualified</option>
            <option value="Demo Scheduled">Demo Scheduled</option>
            <option value="Proposal">Proposal</option>
            <option value="In Progress">In Progress</option>
          </select>
          <Button type="button" variant="outline" size="sm" className="h-9 text-xs gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Date Range
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                <th className="py-2.5 px-2 w-8"><input type="checkbox" className="accent-[#6222cc] rounded" /></th>
                <th className="py-2.5 px-2">Enquiry / Lead ID</th>
                <th className="py-2.5 px-2">Lead / Company</th>
                <th className="py-2.5 px-2">Industry</th>
                <th className="py-2.5 px-2">Product Interest</th>
                <th className="py-2.5 px-2">Lead Source</th>
                <th className="py-2.5 px-2">Owner</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2">Next Follow-up</th>
                <th className="py-2.5 px-2 text-center">Score</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((l) => {
                const OrgIcon = l.orgIcon;
                const SrcIcon = l.sourceIcon;
                return (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-2"><input type="checkbox" className="accent-[#6222cc] rounded" /></td>
                    <td className="py-3 px-2 font-semibold text-[#521cb0] whitespace-nowrap">{l.leadId}</td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <span className="h-7 w-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0"><OrgIcon className="h-4 w-4" /></span>
                        <div>
                          <div className="font-semibold text-slate-900">{l.company}</div>
                          <div className="text-[11px] text-slate-500">{l.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-slate-700">{l.industry}</td>
                    <td className="py-3 px-2"><span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', l.productTone)}>{l.product}</span></td>
                    <td className="py-3 px-2"><span className="inline-flex items-center gap-1.5 text-slate-700"><SrcIcon className="h-3.5 w-3.5 text-[#6222cc]" /> {l.source}</span></td>
                    <td className="py-3 px-2">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span className="h-6 w-6 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[10px] flex items-center justify-center">{l.ownerInitials}</span>
                        <span className="text-slate-700 font-medium">{l.ownerName}</span>
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap',
                        l.status === 'Qualified' && 'bg-emerald-50 text-emerald-700',
                        l.status === 'Demo Scheduled' && 'bg-sky-50 text-sky-700',
                        l.status === 'Proposal' && 'bg-amber-50 text-amber-700',
                        l.status === 'In Progress' && 'bg-indigo-50 text-indigo-700',
                      )}>
                        {l.status === 'In Progress' && <Clock className="h-3 w-3" />}
                        {l.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{l.followUp}</td>
                    <td className="py-3 px-2 text-center">
                      <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-bold', l.score >= 70 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>{l.score}</span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => toast.info(`Viewing ${l.leadId}`)} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"><Eye className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => toast.info(`Actions for ${l.leadId}`)} className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"><MoreVertical className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>Showing 1 – {filtered.length} of 1,248 leads</span>
          <div className="flex items-center gap-1">
            {['‹', '1', '2', '3', '4', '5', '...', '250', '›'].map((p, i) => (
              <span key={i} className={cn('h-7 min-w-7 px-2 rounded-lg flex items-center justify-center font-semibold', p === '1' ? 'bg-[#6222cc] text-white' : 'bg-slate-50 text-slate-600')}>
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      <Dialog open={captureOpen} onOpenChange={setCaptureOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Capture Lead / Enquiry</DialogTitle></DialogHeader>
          <form onSubmit={handleCapture} className="space-y-3 text-xs">
            <div><label className="font-semibold text-slate-700 block mb-1">Lead / Company *</label><Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="e.g. ABC Public School" className="h-9 text-xs" /></div>
            <div><label className="font-semibold text-slate-700 block mb-1">Email</label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="principal@abcschool.in" className="h-9 text-xs" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="font-semibold text-slate-700 block mb-1">Industry</label><Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="h-9 text-xs" /></div>
              <div><label className="font-semibold text-slate-700 block mb-1">Product Interest</label><Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} className="h-9 text-xs" /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setCaptureOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] text-white">Capture Lead</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
