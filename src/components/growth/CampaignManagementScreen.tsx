'use client';

import React, { useState, useMemo } from 'react';
import {
  Megaphone,
  Target,
  Play,
  CheckCircle2,
  Users,
  Filter,
  Plus,
  Layers,
  Settings,
  Search,
  Eye,
  MoreVertical,
  Calendar,
  MessageCircle,
  Mail,
  Linkedin,
  Instagram,
  Facebook,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type CampaignStatus = 'Running' | 'Completed' | 'Scheduled';

interface CampaignItem {
  id: number;
  name: string;
  product: string;
  productTone: string;
  channels: Array<'whatsapp' | 'email' | 'instagram' | 'facebook' | 'linkedin'>;
  audience: string;
  startDate: string;
  endDate: string;
  reach: number;
  leads: number;
  conversion: string;
  conversionTone: string;
  status: CampaignStatus;
}

const INITIAL_CAMPAIGNS: CampaignItem[] = [
  { id: 1, name: 'School Admission Drive 2027', product: 'Pegatto Education', productTone: 'bg-purple-100 text-purple-700', channels: ['whatsapp', 'email', 'instagram', 'facebook'], audience: 'Schools & Parents', startDate: '01 Nov 2026', endDate: '30 Nov 2026', reach: 4850, leads: 312, conversion: '6.4%', conversionTone: 'bg-emerald-50 text-emerald-700', status: 'Running' },
  { id: 2, name: 'Retail Digital Outreach', product: 'Pegatto Retail', productTone: 'bg-sky-100 text-sky-700', channels: ['email', 'whatsapp', 'facebook'], audience: 'Retail Store Owners', startDate: '05 Nov 2026', endDate: '20 Nov 2026', reach: 2340, leads: 156, conversion: '6.7%', conversionTone: 'bg-emerald-50 text-emerald-700', status: 'Completed' },
  { id: 3, name: 'IT Services Lead Gen', product: 'Pegatto IT', productTone: 'bg-indigo-100 text-indigo-700', channels: ['linkedin', 'email', 'whatsapp'], audience: 'IT Companies', startDate: '10 Nov 2026', endDate: '10 Dec 2026', reach: 3120, leads: 214, conversion: '6.9%', conversionTone: 'bg-emerald-50 text-emerald-700', status: 'Running' },
  { id: 4, name: 'HRMS Awareness Campaign', product: 'Pegatto People', productTone: 'bg-violet-100 text-violet-700', channels: ['linkedin', 'email'], audience: 'HR Heads & CXOs', startDate: '15 Nov 2026', endDate: '05 Dec 2026', reach: 1680, leads: 104, conversion: '6.2%', conversionTone: 'bg-emerald-50 text-emerald-700', status: 'Scheduled' },
  { id: 5, name: 'Real Estate Lead Boost', product: 'Pegatto Real Estate', productTone: 'bg-amber-100 text-amber-700', channels: ['facebook', 'instagram', 'whatsapp'], audience: 'Builders & Developers', startDate: '01 Nov 2026', endDate: '25 Nov 2026', reach: 2490, leads: 76, conversion: '3.1%', conversionTone: 'bg-amber-50 text-amber-700', status: 'Completed' },
];

const CHANNEL_ICON: Record<string, { icon: React.ElementType; tone: string }> = {
  whatsapp: { icon: MessageCircle, tone: 'bg-emerald-100 text-emerald-700' },
  email: { icon: Mail, tone: 'bg-purple-100 text-purple-700' },
  instagram: { icon: Instagram, tone: 'bg-pink-100 text-pink-700' },
  facebook: { icon: Facebook, tone: 'bg-blue-100 text-blue-700' },
  linkedin: { icon: Linkedin, tone: 'bg-sky-100 text-sky-700' },
};

export function CampaignManagementScreen() {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(INITIAL_CAMPAIGNS);
  const [tab, setTab] = useState<'All' | CampaignStatus>('All');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    product: 'Pegatto Education',
    objective: 'Lead Generation',
    audience: '',
    channels: ['whatsapp', 'email'] as Array<'whatsapp' | 'email' | 'instagram' | 'facebook' | 'linkedin'>,
    startDate: '2026-12-10',
    endDate: '2026-12-31',
    budget: '25000',
    targetLeads: '200',
    status: 'Scheduled' as CampaignStatus,
    description: '',
  });

  const toggleChannel = (ch: 'whatsapp' | 'email' | 'instagram' | 'facebook' | 'linkedin') => {
    setForm((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((item) => item !== ch)
        : [...prev.channels, ch],
    }));
  };

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (tab !== 'All' && c.status !== tab) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (productFilter !== 'All' && c.product !== productFilter) return false;
      if (channelFilter !== 'All' && !c.channels.includes(channelFilter.toLowerCase() as any)) return false;
      const q = search.toLowerCase();
      if (q && !c.name.toLowerCase().includes(q) && !c.product.toLowerCase().includes(q) && !c.audience.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [campaigns, tab, statusFilter, productFilter, channelFilter, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Campaign name is required');
    if (!form.audience.trim()) return toast.error('Target audience is required');
    if (form.channels.length === 0) return toast.error('Select at least one marketing channel');
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      return toast.error('End date must be on or after start date');
    }
    setCampaigns((prev) => [
      {
        id: prev.length + 1,
        name: form.name.trim(),
        product: form.product,
        productTone: 'bg-indigo-100 text-indigo-700',
        channels: form.channels,
        audience: form.audience.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        reach: 0,
        leads: 0,
        conversion: '0.0%',
        conversionTone: 'bg-slate-100 text-slate-600',
        status: form.status,
      },
      ...prev,
    ]);
    setCreateOpen(false);
    setForm({
      name: '',
      product: 'Pegatto Education',
      objective: 'Lead Generation',
      audience: '',
      channels: ['whatsapp', 'email'],
      startDate: '2026-12-10',
      endDate: '2026-12-31',
      budget: '25000',
      targetLeads: '200',
      status: 'Scheduled',
      description: '',
    });
    toast.success('Campaign created');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Campaign Management</h1>
            <p className="text-xs text-slate-500">Plan, create, execute and track multi-channel marketing campaigns to generate and nurture leads.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Create Campaign
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Campaign templates opened')} className="h-9 text-xs gap-1.5 bg-white">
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
          { label: 'Total Campaigns', value: 56 + (campaigns.length - INITIAL_CAMPAIGNS.length), icon: Target, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Running', value: 12, icon: Play, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Completed', value: 38, icon: CheckCircle2, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Total Reach', value: '12,480', icon: Users, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Leads Generated', value: 862, icon: Filter, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
        ].map((k) => (
          <div key={k.label} className={cn('rounded-[20px] border border-white/90 bg-gradient-to-br p-4 flex items-center gap-3.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]', k.bg)}>
            <div className={cn('h-11 w-11 rounded-full bg-white/85 flex items-center justify-center shrink-0 shadow-2xs', k.iconText)}>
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
        {/* Campaign Performance */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Campaign Performance (Last 30 Days)</div>
          <svg viewBox="0 0 340 130" className="w-full h-36">
            <line x1="36" y1="20" x2="310" y2="20" stroke="#f1f5f9" />
            <line x1="36" y1="50" x2="310" y2="50" stroke="#f1f5f9" />
            <line x1="36" y1="80" x2="310" y2="80" stroke="#f1f5f9" />
            <line x1="36" y1="108" x2="310" y2="108" stroke="#e2e8f0" />
            {[
              { x: 60, h: 24, label: 'Nov 1' },
              { x: 115, h: 36, label: 'Nov 8' },
              { x: 170, h: 52, label: 'Nov 15' },
              { x: 225, h: 66, label: 'Nov 22' },
              { x: 280, h: 80, label: 'Nov 29' },
            ].map((b) => (
              <g key={b.label}>
                <rect x={b.x - 14} y={108 - b.h} width="28" height={b.h} rx="4" fill="#a78bfa" />
                <text x={b.x} y="122" textAnchor="middle" fontSize="9" fill="#64748b">{b.label}</text>
              </g>
            ))}
            <path d="M 60 76 L 115 62 L 170 46 L 225 32 L 280 18" fill="none" stroke="#16a34a" strokeWidth="2.2" />
            {[[60, 76], [115, 62], [170, 46], [225, 32], [280, 18]].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#ffffff" stroke="#16a34a" strokeWidth="2" />
            ))}
          </svg>
          <div className="flex items-center justify-center gap-5 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-xs bg-[#a78bfa]" /> Reach</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-emerald-600" /> Leads</span>
          </div>
        </div>

        {/* Leads by Channel */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Leads by Channel</div>
          <div className="flex items-center gap-4 pt-1">
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4.2" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#22c55e" strokeWidth="4.2" strokeDasharray="30 88" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#8b5cf6" strokeWidth="4.2" strokeDasharray="21 88" strokeDashoffset="-30" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#3b82f6" strokeWidth="4.2" strokeDasharray="12 88" strokeDashoffset="-51" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#ec4899" strokeWidth="4.2" strokeDasharray="11 88" strokeDashoffset="-63" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4.2" strokeDasharray="9 88" strokeDashoffset="-74" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-slate-900">862</span>
                <span className="text-[11px] text-slate-500">Leads</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5 text-xs">
              {[
                { label: 'WhatsApp (34%)', color: 'bg-emerald-500' },
                { label: 'Email (24%)', color: 'bg-violet-500' },
                { label: 'LinkedIn (14%)', color: 'bg-blue-500' },
                { label: 'Instagram (12%)', color: 'bg-pink-500' },
                { label: 'Facebook (10%)', color: 'bg-amber-500' },
                { label: 'Others (6%)', color: 'bg-slate-400' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-slate-700 font-medium">
                  <span className={cn('h-2.5 w-2.5 rounded-full shrink-0', item.color)} />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Campaign Conversion Funnel */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Campaign Conversion Funnel</div>
          <div className="space-y-1.5 pt-1">
            {[
              { val: '12,480', label: 'Reach', w: 'w-full', bg: 'bg-[#7c3aed] text-white' },
              { val: '3,246', label: 'Engagements (26%)', w: 'w-[86%]', bg: 'bg-[#3b82f6] text-white' },
              { val: '1,502', label: 'Enquiries (12%)', w: 'w-[72%]', bg: 'bg-[#06b6d4] text-white' },
              { val: '862', label: 'Leads (7%)', w: 'w-[58%]', bg: 'bg-[#34d399] text-slate-900' },
              { val: '114', label: 'Conversions (0.9%)', w: 'w-[44%]', bg: 'bg-[#86efac] text-slate-900' },
            ].map((step) => (
              <div key={step.label} className="flex items-center gap-2">
                <div className={cn('h-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 mx-auto', step.w, step.bg)} style={{ maxWidth: '125px' }}>
                  {step.val}
                </div>
                <span className="text-[11px] font-medium text-slate-700 truncate flex-1">{step.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Campaigns Table Card + Optional Right Side Panel */}
      <div className={cn(createOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', createOpen && 'lg:col-span-7')}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-4 text-xs font-semibold">
            {[
              { id: 'All', label: 'All Campaigns (56)' },
              { id: 'Running', label: 'Running (12)' },
              { id: 'Scheduled', label: 'Scheduled (6)' },
              { id: 'Completed', label: 'Completed (38)' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as any)}
                className={cn(
                  'pb-2 -mb-2.5 border-b-2 transition-colors cursor-pointer',
                  tab === t.id ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Last 30 Days
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Campaign Name, Product or Channel..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Product: All</option>
            {Array.from(new Set(campaigns.map((c) => c.product))).map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Channel: All</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
            <option value="linkedin">LinkedIn</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Status: All</option>
            <option value="Running">Running</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">Campaign Name</th>
                <th className="py-2.5 px-2">Product</th>
                <th className="py-2.5 px-2">Channels</th>
                <th className="py-2.5 px-2">Audience</th>
                <th className="py-2.5 px-2">Start Date</th>
                <th className="py-2.5 px-2">End Date</th>
                <th className="py-2.5 px-2 text-right">Reach</th>
                <th className="py-2.5 px-2 text-right">Leads</th>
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
                  <td className="py-3 px-2">
                    <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', c.productTone)}>{c.product}</span>
                  </td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-1">
                      {c.channels.map((ch) => {
                        const cfg = CHANNEL_ICON[ch];
                        const Icon = cfg.icon;
                        return (
                          <span key={ch} className={cn('h-6 w-6 rounded-full flex items-center justify-center', cfg.tone)}>
                            <Icon className="h-3 w-3" />
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-slate-700">{c.audience}</td>
                  <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{c.startDate}</td>
                  <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{c.endDate}</td>
                  <td className="py-3 px-2 text-right font-semibold text-slate-800">{c.reach.toLocaleString()}</td>
                  <td className="py-3 px-2 text-right font-semibold text-slate-800">{c.leads}</td>
                  <td className="py-3 px-2 text-center">
                    <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-semibold', c.conversionTone)}>{c.conversion}</span>
                  </td>
                  <td className="py-3 px-2">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                        c.status === 'Running' && 'bg-emerald-50 text-emerald-700',
                        c.status === 'Completed' && 'bg-emerald-50 text-emerald-700',
                        c.status === 'Scheduled' && 'bg-indigo-50 text-indigo-700'
                      )}
                    >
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
          <span>Showing 1 – {filtered.length} of 56 campaigns</span>
          <div className="flex items-center gap-1">
            {['‹', '1', '2', '3', '4', '5', '...', '12', '›'].map((p, i) => (
              <span key={i} className={cn('h-7 min-w-7 px-2 rounded-lg flex items-center justify-center font-semibold', p === '1' ? 'bg-[#6222cc] text-white' : 'bg-slate-50 text-slate-600')}>
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      {createOpen && (
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Create Campaign</h2>
              <p className="text-xs text-slate-500">Configure audience, channels, schedule and budget</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#6222cc] text-white">
                {form.status}
              </span>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close create campaign panel"
                className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <form onSubmit={handleCreate} className="p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Campaign Name *</label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. School Admission Drive 2027"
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
                  <option>Pegatto Retail</option>
                  <option>Pegatto IT</option>
                  <option>Pegatto People</option>
                  <option>Pegatto Real Estate</option>
                  <option>Pegatto CRM</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Objective</label>
                <select
                  value={form.objective}
                  onChange={(e) => setForm({ ...form, objective: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>Lead Generation</option>
                  <option>Brand Awareness</option>
                  <option>Product Launch</option>
                  <option>Customer Retention</option>
                  <option>Webinar / Event</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Target Audience *</label>
                <Input
                  required
                  value={form.audience}
                  onChange={(e) => setForm({ ...form, audience: e.target.value })}
                  placeholder="e.g. Schools & Parents, IT Decision Makers"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Start Date *</label>
                <Input
                  required
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">End Date *</label>
                <Input
                  required
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Budget (₹)</label>
                <Input
                  type="number"
                  min={0}
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Leads</label>
                <Input
                  type="number"
                  min={1}
                  value={form.targetLeads}
                  onChange={(e) => setForm({ ...form, targetLeads: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1.5">Channels *</label>
                <div className="flex flex-wrap gap-2">
                  {(['whatsapp', 'email', 'linkedin', 'instagram', 'facebook'] as const).map((ch) => {
                    const active = form.channels.includes(ch);
                    const cfg = CHANNEL_ICON[ch];
                    const Icon = cfg.icon;
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => toggleChannel(ch)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize cursor-pointer transition-all',
                          active
                            ? 'border-[#6222cc] bg-purple-50 text-[#6222cc]'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as CampaignStatus })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Running">Running</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Campaign Notes / Message</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Key offer, landing page URL, CTA details..."
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)} className="border-purple-200 text-[#6222cc]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                <Plus className="h-3.5 w-3.5 mr-1" /> Create Campaign
              </Button>
            </div>
          </form>
        </div>
      )}
      </div>
    </div>
  );
}
