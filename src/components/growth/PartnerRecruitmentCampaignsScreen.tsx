'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  ClipboardCheck,
  Handshake,
  Star,
  Plus,
  Layers,
  Settings,
  Search,
  Calendar,
  Eye,
  MoreVertical,
  Globe,
  Linkedin,
  Facebook,
  Youtube,
  Mail,
  MessageCircle,
  Instagram,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type RecStatus = 'Running' | 'Completed' | 'Planned';

interface RecruitmentCampaign {
  id: number;
  name: string;
  region: string;
  channels: Array<'linkedin' | 'facebook' | 'youtube' | 'mail' | 'whatsapp' | 'instagram'>;
  period: string;
  reach: number;
  signups: number;
  qualified: number;
  onboarded: number;
  certified: number;
  conversion: string;
  status: RecStatus;
}

const INITIAL_CAMPAIGNS: RecruitmentCampaign[] = [
  { id: 1, name: 'Global Partner Drive – Q4', region: 'Global', channels: ['linkedin', 'facebook', 'youtube', 'mail'], period: '01 Nov – 31 Dec 2026', reach: 5240, signups: 1248, qualified: 436, onboarded: 206, certified: 38, conversion: '16.5%', status: 'Running' },
  { id: 2, name: 'Education Partners – India', region: 'India', channels: ['linkedin', 'whatsapp', 'mail'], period: '15 Nov – 15 Dec 2026', reach: 2860, signups: 612, qualified: 198, onboarded: 86, certified: 16, conversion: '14.1%', status: 'Running' },
  { id: 3, name: 'IT & Services Partners – APAC', region: 'APAC', channels: ['linkedin', 'mail'], period: '01 Nov – 30 Nov 2026', reach: 1120, signups: 256, qualified: 92, onboarded: 38, certified: 6, conversion: '14.8%', status: 'Completed' },
  { id: 4, name: 'Retail Partners – India (Phase 2)', region: 'India', channels: ['facebook', 'instagram', 'mail'], period: '20 Oct – 20 Nov 2026', reach: 720, signups: 132, qualified: 46, onboarded: 20, certified: 2, conversion: '15.2%', status: 'Completed' },
  { id: 5, name: 'Real Estate Partners – ME', region: 'Middle East', channels: ['linkedin', 'mail'], period: '01 Nov – 15 Dec 2026', reach: 300, signups: 120, qualified: 40, onboarded: 6, certified: 0, conversion: '5.0%', status: 'Planned' },
];

const CH_ICON: Record<string, { icon: React.ElementType; tone: string }> = {
  linkedin: { icon: Linkedin, tone: 'bg-sky-100 text-sky-700' },
  facebook: { icon: Facebook, tone: 'bg-blue-100 text-blue-700' },
  youtube: { icon: Youtube, tone: 'bg-rose-100 text-rose-700' },
  mail: { icon: Mail, tone: 'bg-purple-100 text-purple-700' },
  whatsapp: { icon: MessageCircle, tone: 'bg-emerald-100 text-emerald-700' },
  instagram: { icon: Instagram, tone: 'bg-pink-100 text-pink-700' },
};

export function PartnerRecruitmentCampaignsScreen() {
  const [campaigns, setCampaigns] = useState<RecruitmentCampaign[]>(INITIAL_CAMPAIGNS);
  const [tab, setTab] = useState<'All' | 'Running' | 'Planned' | 'Completed'>('All');
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', region: 'India', period: '01 Dec – 31 Dec 2026' });

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (tab !== 'All' && c.status !== tab) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (regionFilter !== 'All' && c.region !== regionFilter) return false;
      const q = search.toLowerCase();
      if (q && !c.name.toLowerCase().includes(q) && !c.region.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [campaigns, tab, statusFilter, regionFilter, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Campaign name is required');
    setCampaigns((prev) => [
      {
        id: prev.length + 1,
        name: form.name.trim(),
        region: form.region,
        channels: ['linkedin', 'mail'],
        period: form.period,
        reach: 0,
        signups: 0,
        qualified: 0,
        onboarded: 0,
        certified: 0,
        conversion: '0.0%',
        status: 'Planned',
      },
      ...prev,
    ]);
    setCreateOpen(false);
    setForm({ name: '', region: 'India', period: '01 Dec – 31 Dec 2026' });
    toast.success('Recruitment campaign created');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Partner Recruitment Campaigns</h1>
            <p className="text-xs text-slate-500">Plan, run and track global campaigns to recruit, onboard and grow Pegatto implementation partners.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Create Campaign
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Recruitment templates opened')} className="h-9 text-xs gap-1.5 bg-white">
            <Layers className="h-3.5 w-3.5" /> Templates
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Campaign settings opened')} className="h-9 text-xs gap-1.5 bg-white">
            <Settings className="h-3.5 w-3.5" /> Campaign Settings
          </Button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Reach', value: '10,240', icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Partner Sign-ups', value: '2,368', icon: UserPlus, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Qualified Applications', value: 812, icon: ClipboardCheck, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Onboarded Partners', value: 356, icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Certified Partners', value: 62, icon: Star, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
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

      {/* 3 Analytics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Recruitment Funnel (This Campaign Cycle)</div>
          <div className="space-y-1.5 pt-1">
            {[
              { count: '10,240', label: 'Reached (10,240)', w: 'w-full', bg: 'bg-[#7c3aed] text-white', dot: 'bg-[#7c3aed]' },
              { count: '2,368', label: 'Sign-ups (2,368)', w: 'w-[86%]', bg: 'bg-[#3b82f6] text-white', dot: 'bg-[#3b82f6]' },
              { count: '812', label: 'Qualified (812)', w: 'w-[72%]', bg: 'bg-[#06b6d4] text-white', dot: 'bg-[#06b6d4]' },
              { count: '356', label: 'Onboarded (356)', w: 'w-[58%]', bg: 'bg-[#4ade80] text-slate-900', dot: 'bg-[#4ade80]' },
              { count: '62', label: 'Certified (62)', w: 'w-[44%]', bg: 'bg-[#a3e635] text-slate-900', dot: 'bg-[#a3e635]' },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <div className={cn('h-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 mx-auto', s.w, s.bg)} style={{ maxWidth: '130px' }}>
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
          <div className="text-sm font-bold text-slate-900">Sign-ups Trend</div>
          <svg viewBox="0 0 300 120" className="w-full h-32">
            {[
              { x: 55, h: 16, m: 'Aug' },
              { x: 115, h: 32, m: 'Oct' },
              { x: 175, h: 52, m: 'Nov' },
              { x: 235, h: 80, m: 'Dec' },
            ].map((b) => (
              <g key={b.m}>
                <rect x={b.x - 16} y={102 - b.h} width="32" height={b.h} rx="4" fill="#a78bfa" />
                <text x={b.x} y="115" textAnchor="middle" fontSize="9" fill="#64748b">{b.m}</text>
              </g>
            ))}
            <path d="M 55 76 L 115 58 L 175 36 L 235 16" fill="none" stroke="#16a34a" strokeWidth="2.2" />
            {[[55, 76], [115, 58], [175, 36], [235, 16]].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#ffffff" stroke="#16a34a" strokeWidth="2" />
            ))}
          </svg>
          <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-xs bg-[#a78bfa]" /> Sign-ups</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-emerald-600" /> Cumulative Sign-ups</span>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Sign-ups by Region</div>
          <div className="flex items-center gap-4 pt-1">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4.2" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#3b82f6" strokeWidth="4.2" strokeDasharray="40 88" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#22c55e" strokeWidth="4.2" strokeDasharray="16 88" strokeDashoffset="-40" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4.2" strokeDasharray="11 88" strokeDashoffset="-56" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#8b5cf6" strokeWidth="4.2" strokeDasharray="12 88" strokeDashoffset="-67" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-slate-900">2,368</span>
                <span className="text-[10px] text-slate-500">Sign-ups</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5 text-xs">
              {[
                ['India (46%)', 'bg-[#3b82f6]'],
                ['APAC (18%)', 'bg-[#22c55e]'],
                ['Middle East (12%)', 'bg-[#f59e0b]'],
                ['Europe (14%)', 'bg-[#8b5cf6]'],
                ['Others (10%)', 'bg-pink-400'],
              ].map(([label, dot]) => (
                <div key={label} className="flex items-center gap-2 text-slate-700 font-medium">
                  <span className={cn('h-2.5 w-2.5 rounded-full', dot)} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 pb-2.5 text-xs font-semibold">
          {[
            { id: 'All', label: 'All Campaigns (12)' },
            { id: 'Running', label: 'Active (4)' },
            { id: 'Planned', label: 'Planned (2)' },
            { id: 'Completed', label: 'Completed (6)' },
          ].map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id as any)} className={cn('pb-2 -mb-2.5 border-b-2 cursor-pointer', tab === t.id ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Campaign Name, Region or Channel..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Target Region: All</option>
            <option value="Global">Global</option>
            <option value="India">India</option>
            <option value="APAC">APAC</option>
            <option value="Middle East">Middle East</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Status: All</option>
            <option value="Running">Running</option>
            <option value="Completed">Completed</option>
            <option value="Planned">Planned</option>
          </select>
          <Button type="button" variant="outline" size="sm" className="h-9 text-xs gap-1.5"><Calendar className="h-3.5 w-3.5" /> Last 90 Days</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">Campaign Name</th>
                <th className="py-2.5 px-2">Target Region</th>
                <th className="py-2.5 px-2">Channels</th>
                <th className="py-2.5 px-2">Period</th>
                <th className="py-2.5 px-2 text-right">Reach</th>
                <th className="py-2.5 px-2 text-right">Sign-ups</th>
                <th className="py-2.5 px-2 text-right">Qualified</th>
                <th className="py-2.5 px-2 text-right">Onboarded</th>
                <th className="py-2.5 px-2 text-right">Certified</th>
                <th className="py-2.5 px-2 text-center">Conversion</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c, idx) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-2 text-slate-500">{idx + 1}</td>
                  <td className="py-3 px-2 font-semibold text-slate-900">{c.name}</td>
                  <td className="py-3 px-2"><span className="inline-flex items-center gap-1.5 text-slate-700"><Globe className="h-3.5 w-3.5 text-[#6222cc]" /> {c.region}</span></td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-1">
                      {c.channels.map((ch) => {
                        const cfg = CH_ICON[ch];
                        const Icon = cfg.icon;
                        return <span key={ch} className={cn('h-6 w-6 rounded-md flex items-center justify-center', cfg.tone)}><Icon className="h-3 w-3" /></span>;
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{c.period}</td>
                  <td className="py-3 px-2 text-right font-semibold text-slate-800">{c.reach.toLocaleString()}</td>
                  <td className="py-3 px-2 text-right font-semibold text-slate-800">{c.signups.toLocaleString()}</td>
                  <td className="py-3 px-2 text-right text-slate-700">{c.qualified}</td>
                  <td className="py-3 px-2 text-right text-slate-700">{c.onboarded}</td>
                  <td className="py-3 px-2 text-right text-slate-700">{c.certified}</td>
                  <td className="py-3 px-2 text-center"><span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">{c.conversion}</span></td>
                  <td className="py-3 px-2">
                    <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-semibold', c.status === 'Planned' ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700')}>
                      {c.status}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => toast.info(`Viewing ${c.name}`)} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"><Eye className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => toast.info(`Options for ${c.name}`)} className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"><MoreVertical className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>Showing 1 – {filtered.length} of 12 campaigns</span>
          <div className="flex items-center gap-1">
            {['‹', '1', '2', '3', '›'].map((p, i) => (
              <span key={i} className={cn('h-7 min-w-7 px-2 rounded-lg flex items-center justify-center font-semibold', p === '1' ? 'bg-[#6222cc] text-white' : 'bg-slate-50 text-slate-600')}>
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Create Recruitment Campaign</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div><label className="font-semibold text-slate-700 block mb-1">Campaign Name *</label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. APAC Partner Drive" className="h-9 text-xs" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="font-semibold text-slate-700 block mb-1">Region</label><Input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="h-9 text-xs" /></div>
              <div><label className="font-semibold text-slate-700 block mb-1">Period</label><Input value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="h-9 text-xs" /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] text-white">Create Campaign</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
