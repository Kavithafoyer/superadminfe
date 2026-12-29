'use client';

import { useGetLeadsLookupsQuery } from '@/service/api/leadsApi';
import { sendingWindow } from './campaignEmail';
import { SendCampaignEmail } from './SendCampaignEmail';
import { SendCampaignWhatsApp } from './SendCampaignWhatsApp';
import { SendCampaignLinkedIn } from './SendCampaignLinkedIn';
import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  ClipboardCheck,
  Handshake,
  Star,
  Plus,
  Download,
  Search,
  Eye,
  Pencil,
  Globe,
  Linkedin,
  Facebook,
  Youtube,
  Mail,
  MessageCircle,
  Instagram,
  X,
} from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import {
  type CampaignLead, useCampaignLeadsQuery, useUpdateCampaignLeadMutation,
  type RecruitmentCampaign, type RecruitmentStatus, useRecruitmentPageQuery, useRecruitmentKPIQuery, useExportRecruitmentMutation,
} from '@/service/api/partnerRecruitmentApi';
import { RecruitmentCampaignDialog, type RecruitmentAction } from './RecruitmentCampaignDialog';
import { CampaignTemplatesPanel, useTemplateGuard } from './CampaignTemplatesPanel';
import { useConfirmDialog } from './ConfirmDialog';
import { ActionTooltip } from './ActionTooltip';

const CH_ICON: Record<string, { icon: React.ElementType; tone: string }> = {
  linkedin: { icon: Linkedin, tone: 'bg-sky-100 text-sky-700' },
  facebook: { icon: Facebook, tone: 'bg-blue-100 text-blue-700' },
  youtube: { icon: Youtube, tone: 'bg-rose-100 text-rose-700' },
  mail: { icon: Mail, tone: 'bg-purple-100 text-purple-700' },
  whatsapp: { icon: MessageCircle, tone: 'bg-emerald-100 text-emerald-700' },
  instagram: { icon: Instagram, tone: 'bg-pink-100 text-pink-700' },
};

export function PartnerRecruitmentCampaignsScreen() {
  const [emailCampaign, setEmailCampaign] = useState<RecruitmentCampaign | null>(null);
  const [whatsappCampaign, setWhatsappCampaign] = useState<RecruitmentCampaign | null>(null);
  const [linkedinCampaign, setLinkedinCampaign] = useState<RecruitmentCampaign | null>(null);
  const mailDirty = React.useRef(false);
  const confirm = useConfirmDialog();
  function guardMail(action: () => void) {
    if (!mailDirty.current) {
      setEmailCampaign(null);
      setWhatsappCampaign(null);
      setLinkedinCampaign(null);
      return action();
    }
    confirm.ask({
      title: 'Discard email draft?',
      description: 'Discard this email draft and recipient selection?',
      confirmLabel: 'Discard',
      onConfirm: () => {
        setEmailCampaign(null);
        setWhatsappCampaign(null);
        setLinkedinCampaign(null);
        action();
      },
    });
  }
  const { dirtyRef, guardLeave, guardDialog } = useTemplateGuard();
  const [activeTab, setActiveTab] = useState<'campaigns' | 'applications' | 'templates'>('campaigns');
  const statuses = useGetLeadsLookupsQuery().data?.growth?.recruitment_statuses ?? [];
  const [tab, setTab] = useState<RecruitmentStatus | 'All'>('All');
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState('All');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<RecruitmentAction | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => { setTerm(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const filters = { search: term, status: tab, region: regionFilter, start_date: start || undefined, end_date: end || undefined };
  const list = useRecruitmentPageQuery({ ...filters, page }, { refetchOnMountOrArgChange: true });
  const dashboard = useRecruitmentKPIQuery(filters, { refetchOnMountOrArgChange: true });
  const [exportCsv, exporting] = useExportRecruitmentMutation();
  const data = dashboard.currentData;
  const kpis = data?.kpis;
  const filtered = list.currentData?.results ?? [];
  const count = list.currentData?.count ?? 0;
  const months = data?.trend.slice(-6) ?? [];
  const max = Math.max(1, ...months.map(m => m.cumulative));
  const bars = months.map((m, i) => ({
    ...m, x: (i + 0.5) * 300 / months.length, h: m.signups * 90 / max, y: 102 - m.cumulative * 90 / max,
  }));
  const colors = ['#3b82f6', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];
  const mergedRegions = new Map<string, { region: string; signups: number }>();
  for (const r of data?.by_region ?? []) {
    const raw = (r.region || '').trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    const prev = mergedRegions.get(key);
    const preferMixed = raw !== raw.toUpperCase() && raw !== raw.toLowerCase();
    if (!prev) {
      mergedRegions.set(key, { region: raw, signups: r.signups });
    } else {
      mergedRegions.set(key, {
        region: preferMixed && prev.region === prev.region.toUpperCase() ? raw : prev.region,
        signups: prev.signups + r.signups,
      });
    }
  }
  const totalRegionSignups = kpis?.total_signups || Array.from(mergedRegions.values()).reduce((s, r) => s + r.signups, 0) || 1;
  const regions = Array.from(mergedRegions.values()).map((r, i) => ({
    ...r,
    pct: Math.round((r.signups / totalRegionSignups) * 100),
    color: colors[i % colors.length],
    fraction: r.signups / totalRegionSignups,
  }));
  const regionOptions = Array.from(
    (data?.regions ?? []).reduce((map, r) => {
      const raw = (r || '').trim();
      if (!raw || raw === 'All') return map;
      const key = raw.toLowerCase();
      const prev = map.get(key);
      if (!prev || (raw !== raw.toUpperCase() && prev === prev.toUpperCase())) map.set(key, raw);
      return map;
    }, new Map<string, string>()).values()
  );
  const [hoveredBar, setHoveredBar] = useState<(typeof bars)[number] | null>(null);
  const [hoveredRegion, setHoveredRegion] = useState<(typeof regions)[number] | null>(null);

  const download = async () => {
    try {
      const csv = await exportCsv(filters).unwrap();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      link.download = 'partner_recruitment_campaigns.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      toast.error('Could not export campaigns');
    }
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
          <Button type="button" size="sm" onClick={() => guardLeave(() => guardMail(() => { setActiveTab('campaigns'); setAction({ mode: 'create' }); }))} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Create Campaign
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={download} disabled={exporting.isLoading} className="h-9 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50 bg-white gap-1.5">
            <Download className="h-3.5 w-3.5" /> Export campaigns CSV
          </Button>
        </div>
      </div>

      <nav aria-label="Partner recruitment" className="flex flex-wrap gap-2 border-b border-slate-200 pb-2.5">
        {([
          { id: 'campaigns', label: 'Campaigns' },
          { id: 'applications', label: 'Campaign Applications' },
          { id: 'templates', label: 'Templates' },
        ] as const).map((t) => (
          <Button
            key={t.id}
            size="sm"
            variant={activeTab === t.id ? 'default' : 'outline'}
            aria-pressed={activeTab === t.id}
            onClick={() => { if (activeTab !== t.id) guardLeave(() => guardMail(() => setActiveTab(t.id))); }}
            className={cn(
              'h-8 text-xs',
              activeTab === t.id
                ? 'bg-[#6222cc] hover:bg-[#521cb0] text-white'
                : 'border-purple-200 text-[#6222cc] hover:bg-purple-50 bg-white'
            )}
          >
            {t.label}
          </Button>
        ))}
      </nav>
      {guardDialog}{confirm.dialog}
      {activeTab === 'applications' ? <CampaignLeadsPanel /> : activeTab === 'templates' ? <CampaignTemplatesPanel dirtyRef={dirtyRef} module="partner_recruitment" /> : <>
      {dashboard.isError && <p role="alert">Could not load recruitment analytics. <button onClick={() => dashboard.refetch()}>Retry</button></p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Target Reach', tip: 'Total target partner reach across recruitment campaigns', value: kpis?.total_reach?.toLocaleString() ?? '—', icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60 border-blue-100/80', iconText: 'text-blue-600' },
          { label: 'Registered Partners', tip: 'Prospective partners who completed registration', value: kpis?.total_signups?.toLocaleString() ?? '—', icon: UserPlus, bg: 'from-[#ecfdf5] to-[#d1fae5]/60 border-emerald-100/80', iconText: 'text-emerald-600' },
          { label: 'Qualified Leads & Applications', tip: 'Partner applications that passed initial qualification', value: kpis?.total_qualified?.toLocaleString() ?? '—', icon: ClipboardCheck, bg: 'from-[#fffbeb] to-[#fef3c7]/60 border-amber-100/80', iconText: 'text-amber-600' },
          { label: 'Onboarded Partners', tip: 'Partners successfully onboarded from recruitment campaigns', value: kpis?.total_onboarded?.toLocaleString() ?? '—', icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70 border-purple-100/80', iconText: 'text-purple-600' },
          { label: 'Certified Partners', tip: 'Onboarded partners who completed certification', value: kpis?.total_certified?.toLocaleString() ?? '—', icon: Star, bg: 'from-[#fff1f2] to-[#ffe4e6]/60 border-rose-100/80', iconText: 'text-rose-600' },
        ].map((k, idx) => (
          <ActionTooltip key={k.label} label={k.tip}>
            <div tabIndex={0} className={cn('h-full rounded-[20px] border bg-gradient-to-br p-4 flex flex-col justify-between gap-2.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-md min-w-0', k.bg, idx === 4 && 'col-span-2 sm:col-span-1')}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600 leading-snug">{k.label}</span>
                <div className={cn('h-8 w-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs', k.iconText)}>
                  <k.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight tabular-nums tracking-tight break-words">{k.value}</div>
            </div>
          </ActionTooltip>
        ))}
      </div>

      {/* 3 Analytics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Recruitment Funnel</div>
          <div className="space-y-1.5 pt-1">
            {[
              { count: data?.funnel[0]?.count.toLocaleString() ?? '—', label: data?.funnel[0]?.stage, w: 'w-full', bg: 'bg-[#7c3aed] text-white', dot: 'bg-[#7c3aed]' },
              { count: data?.funnel[1]?.count.toLocaleString() ?? '—', label: data?.funnel[1]?.stage?.toLowerCase() === 'sign-ups' ? 'Registered' : data?.funnel[1]?.stage, w: 'w-[86%]', bg: 'bg-[#3b82f6] text-white', dot: 'bg-[#3b82f6]' },
              { count: data?.funnel[2]?.count.toLocaleString() ?? '—', label: data?.funnel[2]?.stage, w: 'w-[72%]', bg: 'bg-[#06b6d4] text-white', dot: 'bg-[#06b6d4]' },
              { count: data?.funnel[3]?.count.toLocaleString() ?? '—', label: data?.funnel[3]?.stage, w: 'w-[58%]', bg: 'bg-[#4ade80] text-slate-900', dot: 'bg-[#4ade80]' },
              { count: data?.funnel[4]?.count.toLocaleString() ?? '—', label: data?.funnel[4]?.stage, w: 'w-[44%]', bg: 'bg-[#a3e635] text-slate-900', dot: 'bg-[#a3e635]' },
            ].map((s, index) => (
              <ActionTooltip key={index} label={`${s.label || 'Stage'}: ${s.count}`}>
                <div tabIndex={0} className="flex items-center gap-2 rounded-md hover:bg-slate-50 px-1 py-0.5">
                  <div className={cn('h-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 mx-auto', s.w, s.bg)} style={{ maxWidth: '130px' }}>
                    {s.count}
                  </div>
                  <span className="flex items-center gap-1.5 text-xs text-slate-700 font-medium flex-1 truncate">
                    <span className={cn('h-2 w-2 rounded-full shrink-0', s.dot)} />
                    {s.label}
                  </span>
                </div>
              </ActionTooltip>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Registrations Trend</div>
          <div className="relative">
            {hoveredBar && (
              <div
                role="tooltip"
                className="pointer-events-none absolute -top-1 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-md"
                style={{ left: `${(hoveredBar.x / 300) * 100}%` }}
              >
                {hoveredBar.month}: {hoveredBar.signups.toLocaleString()} registered · {hoveredBar.cumulative.toLocaleString()} cumulative
              </div>
            )}
            <svg viewBox="0 0 300 120" className="w-full h-32">
              {bars.map(b => (
                <g
                  key={b.month}
                  tabIndex={0}
                  onMouseEnter={() => setHoveredBar(b)}
                  onMouseLeave={() => setHoveredBar(prev => (prev?.month === b.month ? null : prev))}
                  onFocus={() => setHoveredBar(b)}
                  onBlur={() => setHoveredBar(prev => (prev?.month === b.month ? null : prev))}
                  className="cursor-pointer outline-none"
                >
                  <title>{b.month}: {b.signups} registered, {b.cumulative} cumulative</title>
                  <rect x={b.x - 24} y={0} width="48" height="120" fill="transparent" />
                  <rect x={b.x - 16} y={102 - b.h} width="32" height={b.h} rx="4" fill={hoveredBar?.month === b.month ? '#7c3aed' : '#a78bfa'} />
                  <text x={b.x} y="115" textAnchor="middle" fontSize="9" fill="#64748b">{b.month}</text>
                </g>
              ))}
              <polyline points={bars.map(b => [b.x, b.y].join(',')).join(' ')} fill="none" stroke="#16a34a" strokeWidth="2" className="pointer-events-none" />
              {bars.map(b => <circle key={b.month} cx={b.x} cy={b.y} r={hoveredBar?.month === b.month ? '4.5' : '3'} fill="#16a34a" className="pointer-events-none" />)}
              {data && !bars.length && <text x="150" y="60" textAnchor="middle" fontSize="11">No registrations yet</text>}
            </svg>
          </div>
          <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-xs bg-[#a78bfa]" /> Registered</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-emerald-600" /> Cumulative Registered</span>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Registered by Region</div>
          <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
            <div className="relative h-28 w-28 shrink-0">
              {hoveredRegion && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-md"
                >
                  {hoveredRegion.region}: {hoveredRegion.signups.toLocaleString()} ({hoveredRegion.pct}%)
                </div>
              )}
              <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4.2" />
                {regions.map((r, i) => (
                  <circle key={r.region} cx="18" cy="18" r="14" fill="none" stroke={r.color}
                    strokeWidth={hoveredRegion?.region === r.region ? '5.2' : '4.2'}
                    pathLength="1" strokeDasharray={r.fraction + ' 1'}
                    strokeDashoffset={-regions.slice(0, i).reduce((n, item) => n + item.fraction, 0)}
                    onMouseEnter={() => setHoveredRegion(r)}
                    onMouseLeave={() => setHoveredRegion(prev => (prev?.region === r.region ? null : prev))}
                    className="cursor-pointer transition-all" />
                ))}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-slate-900">{kpis?.total_signups?.toLocaleString() ?? '—'}</span>
                <span className="text-[10px] text-slate-500">Registered</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5 text-xs">
              {regions.map(r => (
                <ActionTooltip key={r.region} label={`${r.region}: ${r.signups.toLocaleString()} registered (${r.pct}%)`}>
                  <div tabIndex={0} className="flex items-center gap-2 text-xs rounded-md hover:bg-slate-50 px-1 py-0.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                    <span>{r.region} ({r.pct}%)</span>
                  </div>
                </ActionTooltip>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Table Card + Inline Right-Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3 min-w-0', (action || emailCampaign || whatsappCampaign || linkedinCampaign) ? 'hidden lg:block lg:col-span-7' : 'lg:col-span-12')}>
        <div className="flex items-center gap-4 border-b border-slate-100 text-xs font-semibold overflow-x-auto max-w-full whitespace-nowrap">
          {Array.from(new Set(['All', ...statuses])).map(t => (
            <button key={t} type="button" onClick={() => { setTab(t); setPage(1); }} className={cn('pb-2.5 border-b-2 cursor-pointer shrink-0', tab === t ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}>
              {t === 'All' ? 'All Campaigns' : t} ({list.currentData ? (list.currentData.status_counts[t] ?? 0) : '—'})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Campaign Name, Region or ID..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={regionFilter} onChange={(e) => { setRegionFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Target Region: All</option>
            {Array.from(new Set([...regionOptions, ...(regionFilter !== 'All' ? [regionFilter] : [])])).map(r => <option key={r}>{r}</option>)}
          </select>
          <Input type="date" aria-label="Created from" max={end || undefined} value={start} onChange={e => { setStart(e.target.value); setPage(1); }} className="w-full sm:w-36 text-xs" />
          <Input type="date" aria-label="Created through" min={start || undefined} value={end} onChange={e => { setEnd(e.target.value); setPage(1); }} className="w-full sm:w-36 text-xs" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">Campaign Name</th>
                <th className="py-2.5 px-2">Target Region</th>
                <th className="py-2.5 px-2">Channels</th>
                <th className="py-2.5 px-2">Campaign Period</th>
                <th className="py-2.5 px-2 text-right">Reach</th>
                <th className="py-2.5 px-2 text-right">Registered</th>
                <th className="py-2.5 px-2 text-right">Qualified</th>
                <th className="py-2.5 px-2 text-right">Onboarded</th>
                <th className="py-2.5 px-2 text-right">Certified</th>
                <th className="py-2.5 px-2 text-center">Conversion</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(list.isError || !filtered.length) && (
                <tr><td colSpan={13} className="p-6 text-center">
                  {list.isError ? <span role="alert">Could not load campaigns. <button onClick={() => list.refetch()}>Retry</button></span>
                    : list.isFetching ? 'Loading campaigns…' : 'No campaigns found.'}
                </td></tr>
              )}
              {!list.isError && filtered.map((c, idx) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-2 text-slate-500">{(page - 1) * 10 + idx + 1}</td>
                  <td className="py-3 px-2 font-semibold text-slate-900">
                    {c.Campaign_Name}
                  </td>
                  <td className="py-3 px-2"><span className="inline-flex items-center gap-1.5 text-slate-700"><Globe className="h-3.5 w-3.5 text-[#6222cc]" /> {c.Target_Region}</span></td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-1">
                      {c.Channels.map((ch) => {
                        const cfg = CH_ICON[ch.toLowerCase()] ?? { icon: Globe, tone: 'bg-slate-100' };
                        const Icon = cfg.icon;
                        return <ActionTooltip key={ch} label={`Channel: ${ch}`}><span className={cn('h-6 w-6 rounded-md flex items-center justify-center', cfg.tone)}><Icon className="h-3 w-3" /></span></ActionTooltip>;
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{c.Period_Label || [c.Start_Date, c.End_Date].filter(Boolean).join(' – ') || '—'}</td>
                  <td className="py-3 px-2 text-right font-semibold text-slate-800">{c.Reach.toLocaleString()}</td>
                  <td className="py-3 px-2 text-right font-semibold text-slate-800">{c.Signups.toLocaleString()}</td>
                  <td className="py-3 px-2 text-right text-slate-700">{c.Qualified}</td>
                  <td className="py-3 px-2 text-right text-slate-700">{c.Onboarded}</td>
                  <td className="py-3 px-2 text-right text-slate-700">{c.Certified}</td>
                  <td className="py-3 px-2 text-center"><span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">{c.Conversion.toFixed(1)}%</span></td>
                  <td className="py-3 px-2">
                    <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-semibold', c.Status === 'Planned' ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700')}>
                      {c.Status}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right">
                    {(() => {
                      const mailHint = getEmailHint(c);
                      return (
                        <div className="inline-flex items-center gap-1">
                          <ActionTooltip label={mailHint || 'Send Campaign Email'}>
                            <button
                              type="button"
                              aria-label="Send campaign email"
                              disabled={!!mailHint}
                              onClick={() => { if (emailCampaign?.id === c.id) return; guardMail(() => { setAction(null); setEmailCampaign(c); }); }}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 text-[#6222cc] hover:bg-purple-50 disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-300 cursor-pointer transition-colors"
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </button>
                          </ActionTooltip>
                          {(c.Channels || []).some(ch => String(ch).trim().toLowerCase() === 'whatsapp') && (
                            <ActionTooltip label="Send Campaign WhatsApp">
                              <button
                                type="button"
                                aria-label="Send campaign whatsapp"
                                onClick={() => { if (whatsappCampaign?.id === c.id) return; guardMail(() => { setAction(null); setWhatsappCampaign(c); }); }}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 text-emerald-600 hover:bg-emerald-50 cursor-pointer transition-colors"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </button>
                            </ActionTooltip>
                          )}
                          {(c.Channels || []).some(ch => String(ch).trim().toLowerCase() === 'linkedin') && (
                            <ActionTooltip label="Publish LinkedIn Campaign">
                              <button
                                type="button"
                                aria-label="Send campaign linkedin"
                                onClick={() => { if (linkedinCampaign?.id === c.id) return; guardMail(() => { setAction(null); setLinkedinCampaign(c); }); }}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 text-sky-700 hover:bg-sky-50 cursor-pointer transition-colors"
                              >
                                <Linkedin className="h-3.5 w-3.5" />
                              </button>
                            </ActionTooltip>
                          )}
                          <ActionTooltip label="View Campaign">
                            <button type="button" aria-label="View campaign" onClick={() => guardMail(() => setAction({ mode: 'view', id: c.id }))} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 text-slate-600 hover:bg-slate-50 hover:text-[#6222cc] cursor-pointer transition-colors"><Eye className="h-3.5 w-3.5" /></button>
                          </ActionTooltip>
                          <ActionTooltip label={c.Mail_Sent ? 'Locked: campaign email already sent' : 'Edit Campaign'}>
                            <button
                              type="button"
                              aria-label="Edit campaign"
                              disabled={Boolean(c.Mail_Sent)}
                              onClick={() => guardMail(() => setAction({ mode: 'edit', id: c.id }))}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-300 cursor-pointer transition-colors"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </ActionTooltip>
                        </div>
                      );
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>Showing {count ? (page - 1) * 10 + 1 : 0} – {count ? (page - 1) * 10 + filtered.length : 0} of {count} campaigns</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page === 1 || list.isFetching} onClick={() => setPage(page - 1)}>Previous</Button>
            {page}
            <Button size="sm" variant="outline" disabled={page * 10 >= count || list.isFetching} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </div>

      {emailCampaign && (
        <aside aria-label="Send Campaign Email" className="min-w-0 lg:col-span-5">
          <SendCampaignEmail key={emailCampaign.id} campaign={emailCampaign} dirtyRef={mailDirty} close={() => setEmailCampaign(null)} />
        </aside>
      )}
      {whatsappCampaign && (
        <aside aria-label="Send Campaign WhatsApp" className="min-w-0 lg:col-span-5">
          <SendCampaignWhatsApp key={whatsappCampaign.id} campaign={whatsappCampaign} close={() => setWhatsappCampaign(null)} />
        </aside>
      )}
      {linkedinCampaign && (
        <aside aria-label="Publish LinkedIn Campaign" className="min-w-0 lg:col-span-5">
          <SendCampaignLinkedIn key={linkedinCampaign.id} campaign={linkedinCampaign} close={() => setLinkedinCampaign(null)} />
        </aside>
      )}
      {action && (
        <div className="lg:col-span-5 min-w-0">
          <RecruitmentCampaignDialog
            key={`${action.mode}-${'id' in action ? action.id : 'new'}`}
            regions={regionOptions}
            action={action}
            close={reset => {
              setAction(null);
              if (reset) setPage(1);
            }}
          />
        </div>
      )}
      </div>
      </>}
    </div>
  );
}

function errorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error && 'data' in error && error.data && typeof error.data === 'object') {
    return Object.entries(error.data).map(([field, value]) => field === 'Error' || field === 'detail'
      ? String(value) : `${field}: ${String(value)}`).join(', ') || fallback;
  }
  return fallback;
}

function getEmailHint(campaign: RecruitmentCampaign): string {
  const requirements: string[] = [];
  if (!campaign.Channels.some(ch => ['mail', 'email'].includes(ch.trim().toLowerCase()))) requirements.push('Enable Mail');
  const reason = sendingWindow(campaign);
  if (reason) requirements.push(reason);
  if (campaign.Tracking_Mode !== 'Live') requirements.push('Registration requires live tracking');
  return requirements.join('. ');
}

const stages = ['SUBMITTED', 'CONTACTED', 'INTERESTED', 'QUALIFIED', 'REJECTED'];

function CampaignLeadsPanel() {
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('');
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<CampaignLead | null>(null);
  const query = useCampaignLeadsQuery({ page, stage, search }, { refetchOnMountOrArgChange: true });
  const rows = query.currentData?.results ?? [];
  const count = query.currentData?.count ?? 0;

  const statusTone = (status: string) => {
    const s = status.toUpperCase();
    if (s === 'QUALIFIED' || s === 'APPROVED') return 'bg-emerald-50 text-emerald-700';
    if (s === 'REJECTED') return 'bg-rose-50 text-rose-700';
    if (s === 'CONTACTED' || s === 'INTERESTED') return 'bg-indigo-50 text-indigo-700';
    return 'bg-purple-50 text-[#6222cc]';
  };

  return (
    <div className={cn(review ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <section className={cn('space-y-3 rounded-2xl border border-slate-200/80 bg-white shadow-2xs p-4 text-xs', review && 'hidden lg:block lg:col-span-7')}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="search"
              aria-label="Search campaign applications"
              className="pl-8 h-9 text-xs bg-slate-50/70"
              placeholder="Search by name, email, company or campaign…"
              maxLength={250}
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]"
            aria-label="Lead status"
            value={stage}
            onChange={e => { setStage(e.target.value); setPage(1); }}
          >
            <option value="">All Statuses</option>
            {[...stages, 'APPROVED'].map(item => <option key={item} value={item}>{item}</option>)}
          </select>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => query.refetch()}
            className="h-9 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50 bg-white"
          >
            Refresh
          </Button>
        </div>

        {query.isError ? (
          <p role="alert" className="p-4 text-center text-rose-600">Could not load applications. Check your access or refresh.</p>
        ) : !query.currentData ? (
          <p role="status" className="p-4 text-center text-slate-500">Loading applications…</p>
        ) : !rows.length ? (
          <p className="p-4 text-center text-slate-500">No applications found.</p>
        ) : (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-2">Registered</th>
                  <th className="py-2.5 px-2">Partner</th>
                  <th className="py-2.5 px-2">Contact</th>
                  <th className="py-2.5 px-2">Campaign</th>
                  <th className="py-2.5 px-2">Owner</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(row => (
                  <tr key={row.id} className={cn('hover:bg-slate-50/70', review?.id === row.id && 'bg-purple-50/40')}>
                    <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{new Date(row.created).toLocaleDateString()}</td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900">{row.name}</div>
                      <div className="text-[11px] text-slate-500">{row.company}{row.city ? ` · ${row.city}` : ''}</div>
                    </td>
                    <td className="py-3 px-2 text-slate-700">
                      <div>{row.email}</div>
                      <div className="text-[11px] text-slate-500">{row.phone}</div>
                    </td>
                    <td className="py-3 px-2 font-medium text-slate-800">{row.campaign}</td>
                    <td className="py-3 px-2 text-slate-600">{row.owner || 'Unassigned'}</td>
                    <td className="py-3 px-2">
                      <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap', statusTone(row.status))}>
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setReview(row)}
                        className="h-7 text-[11px] border-purple-200 text-[#6222cc] hover:bg-purple-50 bg-white"
                      >
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>{count} applications · Page {page}</span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="h-8 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50"
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page * 10 >= count}
              onClick={() => setPage(page + 1)}
              className="h-8 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50"
            >
              Next
            </Button>
          </div>
        </div>
      </section>

      {review && (
        <div className="lg:col-span-5">
          <LeadReview
            key={review.id}
            lead={review}
            close={() => { setReview(null); if (rows.length === 1 && page > 1) setPage(1); }}
          />
        </div>
      )}
    </div>
  );
}

function LeadReview({ lead, close }: { lead: CampaignLead; close: () => void }) {
  const [stage, setStage] = useState(lead.status);
  const [notes, setNotes] = useState(lead.remarks);
  const [assign, setAssign] = useState(false);
  const [update, { isLoading }] = useUpdateCampaignLeadMutation();
  const canEdit = stages.includes(lead.status);

  async function save(status: string) {
    try {
      await update({ id: lead.id, Status: status, Remarks: notes, assign_to_me: assign }).unwrap();
      toast.success('Partner application updated');
      close();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not update this application'));
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-purple-200 shadow-2xs overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 truncate">Review Application</h2>
          <p className="text-[11px] text-slate-500 truncate">
            {lead.name} · {lead.company}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#6222cc] text-white">
            {lead.status}
          </span>
          <button
            type="button"
            disabled={isLoading}
            onClick={close}
            aria-label="Close review panel"
            className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <div>
            <span className="text-[11px] text-slate-500 block">Application ID</span>
            <span className="font-semibold text-slate-800">#{lead.application_id ?? lead.id}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Campaign</span>
            <span className="font-semibold text-slate-800">{lead.campaign}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Email</span>
            <span className="font-semibold text-slate-800 break-all">{lead.email}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Phone</span>
            <span className="font-semibold text-slate-800">{lead.phone}</span>
          </div>
        </div>

        {canEdit ? (
          <>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700 block">Status</span>
              <select
                className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]"
                value={stage}
                onChange={e => setStage(e.target.value)}
              >
                {stages.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
              <input type="checkbox" checked={assign} onChange={e => setAssign(e.target.checked)} />
              Set me as reviewer
            </label>
          </>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-slate-700">
            Current Status: <span className="font-semibold text-slate-900">{lead.status}</span>
          </div>
        )}

        <label className="block space-y-1">
          <span className="font-semibold text-slate-700 block">Reviewer Notes</span>
          <Textarea
            readOnly={!canEdit}
            maxLength={3000}
            rows={4}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Add review notes…"
            className="text-xs bg-white"
          />
        </label>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
          <Button
            type="button"
            disabled={isLoading}
            variant="outline"
            size="sm"
            onClick={close}
            className="h-8 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50"
          >
            Close
          </Button>
          {canEdit && (
            <Button
              type="button"
              disabled={isLoading}
              size="sm"
              onClick={() => save(stage)}
              className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white"
            >
              {isLoading ? 'Saving…' : 'Save Changes'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
