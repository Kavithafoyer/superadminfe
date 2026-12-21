'use client';

import { campaignEmail } from './campaignEmail';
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
import { getTenantName } from '@/service/tenant';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { RecipientImport } from './RecipientImport';
import type { ContactImport } from './readRecipients';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import {
  type CampaignLead, useCampaignLeadsQuery, useUpdateCampaignLeadMutation,
  type RecruitmentCampaign, type RecruitmentPartner, useRecruitmentPartnersQuery, useSendRecruitmentMailMutation, type RecruitmentStatus, useRecruitmentPageQuery, useRecruitmentKPIQuery, useExportRecruitmentMutation,
} from '@/service/api/partnerRecruitmentApi';
import { RecruitmentCampaignDialog, type RecruitmentAction } from './RecruitmentCampaignDialog';
import { CampaignTemplatesPanel } from './CampaignTemplatesPanel';
import { useCampaignTemplatesAllQuery } from '@/service/api/campaignApi';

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
  const [activeTab, setActiveTab] = useState<'campaigns' | 'applications' | 'templates'>('campaigns');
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
  const regions = (data?.by_region ?? []).map((r, i) => ({
    ...r, color: colors[i % colors.length], fraction: r.signups / (kpis?.total_signups || 1),
  }));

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
          <Button type="button" size="sm" onClick={() => { setActiveTab('campaigns'); setEmailCampaign(null); setAction({ mode: 'create' }); }} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Create Campaign
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={download} disabled={exporting.isLoading}>
            <Download className="h-4 w-4" /> Export campaigns CSV
          </Button>
        </div>
      </div>

      <nav aria-label="Partner recruitment" className="flex gap-2 border-b pb-2">
        <Button size="sm" variant={activeTab === 'campaigns' ? 'default' : 'outline'} aria-pressed={activeTab === 'campaigns'} onClick={() => setActiveTab('campaigns')}>Campaigns</Button>
        <Button size="sm" variant={activeTab === 'applications' ? 'default' : 'outline'} aria-pressed={activeTab === 'applications'} onClick={() => setActiveTab('applications')}>Campaign Applications</Button>
        <Button size="sm" variant={activeTab === 'templates' ? 'default' : 'outline'} aria-pressed={activeTab === 'templates'} onClick={() => setActiveTab('templates')}>Templates</Button>
      </nav>
      {activeTab === 'applications' ? <CampaignLeadsPanel /> : activeTab === 'templates' ? <CampaignTemplatesPanel module="partner_recruitment" /> : <>
      {dashboard.isError && <p role="alert">Could not load recruitment analytics. <button onClick={() => dashboard.refetch()}>Retry</button></p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Target Reach', value: kpis?.total_reach?.toLocaleString() ?? '—', icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Partner Sign-ups', value: kpis?.total_signups?.toLocaleString() ?? '—', icon: UserPlus, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Qualified Leads & Applications', value: kpis?.total_qualified?.toLocaleString() ?? '—', icon: ClipboardCheck, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Onboarded Partners', value: kpis?.total_onboarded?.toLocaleString() ?? '—', icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Certified Partners', value: kpis?.total_certified?.toLocaleString() ?? '—', icon: Star, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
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
          <div className="text-sm font-bold text-slate-900">Recruitment Funnel</div>
          <div className="space-y-1.5 pt-1">
            {[
              { count: data?.funnel[0]?.count.toLocaleString() ?? '—', label: data?.funnel[0]?.stage, w: 'w-full', bg: 'bg-[#7c3aed] text-white', dot: 'bg-[#7c3aed]' },
              { count: data?.funnel[1]?.count.toLocaleString() ?? '—', label: data?.funnel[1]?.stage, w: 'w-[86%]', bg: 'bg-[#3b82f6] text-white', dot: 'bg-[#3b82f6]' },
              { count: data?.funnel[2]?.count.toLocaleString() ?? '—', label: data?.funnel[2]?.stage, w: 'w-[72%]', bg: 'bg-[#06b6d4] text-white', dot: 'bg-[#06b6d4]' },
              { count: data?.funnel[3]?.count.toLocaleString() ?? '—', label: data?.funnel[3]?.stage, w: 'w-[58%]', bg: 'bg-[#4ade80] text-slate-900', dot: 'bg-[#4ade80]' },
              { count: data?.funnel[4]?.count.toLocaleString() ?? '—', label: data?.funnel[4]?.stage, w: 'w-[44%]', bg: 'bg-[#a3e635] text-slate-900', dot: 'bg-[#a3e635]' },
            ].map((s, index) => (
              <div key={index} className="flex items-center gap-2">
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
            {bars.map(b => (
              <g key={b.month}>
                <title>{b.month}: {b.signups} sign-ups, {b.cumulative} cumulative</title>
                <rect x={b.x - 16} y={102 - b.h} width="32" height={b.h} rx="4" fill="#a78bfa" />
                <text x={b.x} y="115" textAnchor="middle" fontSize="9" fill="#64748b">{b.month}</text>
              </g>
            ))}
            <polyline points={bars.map(b => [b.x, b.y].join(',')).join(' ')} fill="none" stroke="#16a34a" strokeWidth="2" />
            {bars.map(b => <circle key={b.month} cx={b.x} cy={b.y} r="3" fill="#16a34a" />)}
            {data && !bars.length && <text x="150" y="60" textAnchor="middle" fontSize="11">No sign-ups yet</text>}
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
                {regions.map((r, i) => (
                  <circle key={r.region} cx="18" cy="18" r="14" fill="none" stroke={r.color} strokeWidth="4.2"
                    pathLength="1" strokeDasharray={r.fraction + ' 1'}
                    strokeDashoffset={-regions.slice(0, i).reduce((n, item) => n + item.fraction, 0)} />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-slate-900">{kpis?.total_signups.toLocaleString() ?? '—'}</span>
                <span className="text-[10px] text-slate-500">Sign-ups</span>
              </div>
            </div>
            <div className="flex-1 space-y-1.5 text-xs">
              {regions.map(r => (
                <div key={r.region} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                  <span>{r.region} ({r.pct}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Table Card + Inline Right-Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', (action || emailCampaign) ? 'lg:col-span-8' : 'lg:col-span-12')}>
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 pb-2.5 text-xs font-semibold">
          {(['All', 'Running', 'Planned', 'Completed'] as const).map(t => (
            <button key={t} type="button" onClick={() => { setTab(t); setPage(1); }} className={cn('pb-2 -mb-2.5 border-b-2 cursor-pointer', tab === t ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}>
              {t === 'All' ? 'All Campaigns' : t} ({list.currentData?.status_counts[t] ?? '—'})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Campaign Name, Region or ID..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={regionFilter} onChange={(e) => { setRegionFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Target Region: All</option>
            {Array.from(new Set([...(data?.regions ?? []), regionFilter])).filter(r => r !== 'All').map(r => <option key={r}>{r}</option>)}
          </select>
          <Input type="date" aria-label="Created from" max={end || undefined} value={start} onChange={e => { setStart(e.target.value); setPage(1); }} className="w-36 text-xs" />
          <Input type="date" aria-label="Created through" min={start || undefined} value={end} onChange={e => { setEnd(e.target.value); setPage(1); }} className="w-36 text-xs" />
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
                        return <span key={ch} title={ch} className={cn('h-6 w-6 rounded-md flex items-center justify-center', cfg.tone)}><Icon className="h-3 w-3" /></span>;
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
                          <button
                            type="button"
                            aria-label="Send campaign email"
                            title={mailHint || 'Send Campaign Email'}
                            disabled={!!mailHint}
                            onClick={() => { setAction(null); setEmailCampaign(c); }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 text-[#6222cc] hover:bg-purple-50 disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-300 cursor-pointer transition-colors"
                          >
                            <Mail className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" aria-label="View campaign" title="View Campaign" onClick={() => { setEmailCampaign(null); setAction({ mode: 'view', id: c.id }); }} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 text-slate-600 hover:bg-slate-50 hover:text-[#6222cc] cursor-pointer transition-colors"><Eye className="h-3.5 w-3.5" /></button>
                          <button type="button" aria-label="Edit campaign" title="Edit Campaign" onClick={() => { setEmailCampaign(null); setAction({ mode: 'edit', id: c.id }); }} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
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
        <div className="lg:col-span-4">
          <CampaignEmailDialog key={emailCampaign.id} campaign={emailCampaign} close={() => setEmailCampaign(null)} />
        </div>
      )}
      {action && (
        <div className="lg:col-span-4">
          <RecruitmentCampaignDialog action={action} close={reset => {
            setAction(null);
            if (reset) setPage(1);
          }} />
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
  if (campaign.Status !== 'Running') requirements.push('Set status to Running');
  if (campaign.Tracking_Mode !== 'Live') requirements.push('Registration requires live tracking');
  return requirements.join('. ');
}

function CampaignEmailDialog({ campaign, close }: { campaign: RecruitmentCampaign; close: () => void }) {
  const [send, { data, isLoading, error }] = useSendRecruitmentMailMutation();
  const directory = useRecruitmentPartnersQuery(campaign.Recruitment_Campaign_ID);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<RecruitmentPartner[]>([]);
  const term = search.trim().toLowerCase();
  const matches = (directory.currentData ?? []).filter(p => (p.name + ' ' + p.email).toLowerCase().includes(term));
  const selectedIds = new Set(selected.map(p => p.id));
  const available = matches.filter(p => p.email);
  const allSelected = available.length > 0 && available.every(p => selectedIds.has(p.id));

  function togglePartners(rows: RecruitmentPartner[], checked: boolean) {
    const ids = new Set(rows.map(p => p.id));
    setSelected(previous => checked
      ? [...previous.filter(p => !ids.has(p.id)), ...rows]
      : previous.filter(p => !ids.has(p.id)));
  }
  const [subject, setSubject] = useState(campaign.Campaign_Name);
  const [message, setMessage] = useState('You are invited to ' + campaign.Campaign_Name + '. Please register your details using the link below.');
  const [edited, setEdited] = useState(false);
  const [preview, setPreview] = useState(false);
  const mappedTemplateId = campaign.template_mappings?.Email ?? campaign.Channel_Templates?.Email;
  const emailTemplates = useCampaignTemplatesAllQuery({ module: 'partner_recruitment', channel: 'Email', status: 'Active' }, { skip: !mappedTemplateId });
  useEffect(() => {
    if (edited || !mappedTemplateId || !emailTemplates.currentData) return;
    const tpl = emailTemplates.currentData.find(t => t.id === mappedTemplateId);
    if (!tpl) return;
    if (tpl.Subject) setSubject(tpl.Subject);
    if (tpl.Body_Template) setMessage(tpl.Body_Template);
  }, [edited, mappedTemplateId, emailTemplates.currentData]);
  const [batch, setBatch] = useState<ContactImport | null>(null);
  const [imported, setImported] = useState(new Set<string>());
  const [reading, setReading] = useState(false);
  const recipients = Array.from(new Set([...selected.map(p => p.email.toLowerCase()), ...imported]));
  const invalid = recipients.filter(email => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email));
  const link = '/campaign-register?' + new URLSearchParams({
    recruitment: campaign.Recruitment_Campaign_ID, tenant: getTenantName() || 'pegatto_superadmin',
  });

  const draft = campaignEmail(emailTemplates.currentData?.find(t => t.id === mappedTemplateId), subject, message,
    [...(batch?.contacts || []), ...selected], recipients, window.location.origin + link, campaign);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (reading || isLoading || data || invalid.length > 0 || !recipients.length || !subject.trim() || !message.trim()) return;
    if (!preview) {
      setPreview(true);
      return;
    }
    send({
      Recruitment_Campaign_ID: campaign.Recruitment_Campaign_ID,
      ...draft.payload, manual_emails: [...imported],
      partners: selected.map(({ id, email }) => ({ id, email })), subject: subject.trim(),
      message: message.trim(), register_base_url: window.location.origin,
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-purple-200 shadow-2xs overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900">
            {data ? 'Email Results' : preview ? 'Preview Campaign Email' : 'Send Campaign Email'}
          </h2>
          <p className="text-[11px] text-slate-500 truncate">
            {campaign.Campaign_Name} · {campaign.Recruitment_Campaign_ID}
          </p>
        </div>
        <button
          type="button"
          disabled={isLoading}
          onClick={close}
          aria-label="Close email panel"
          className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 max-h-[75vh] overflow-y-auto">
        {data ? (
          <div role="status" className="space-y-3 text-xs">
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-emerald-800 font-semibold">
              Sent {data.sent_count} · Failed {data.failed_count}
            </div>
            {data.failed.map(item => <p key={item.email} className="break-words text-red-700">{item.email} — {item.error}</p>)}
            <div className="pt-2 flex justify-end">
              <Button size="sm" onClick={close} className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white">Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3 text-xs">
            {preview ? (
              <>
                <p className="max-h-32 overflow-y-auto break-words text-slate-700"><span className="font-semibold">To ({recipients.length}):</span> {recipients.join(', ')}</p>
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 break-words">
                  <strong className="block text-sm text-slate-900">{draft.subject}</strong>
                  <p className="whitespace-pre-wrap text-slate-700">{draft.message}</p>
                  <a href={draft.url} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg bg-[#6222cc] px-4 py-2 text-xs font-semibold text-white">{draft.label}</a>
                  {draft.files.map((m, i) => <p key={i}>Attachment: {m.name}</p>)}
                  {draft.media.map((m, i) => <a key={i} className="block underline" href={m.url} target="_blank" rel="noopener noreferrer">{m.name}</a>)}
                  <p className="text-[11px] text-slate-500 break-all">Registration link: {window.location.origin + link}</p>
                </div>
                <p className="text-[11px] text-slate-500">Invitations will be sent immediately.</p>
              </>
            ) : (
              <>
                <fieldset className="space-y-2">
                  <legend className="font-semibold text-slate-700">Select Partners</legend>
                  <Input type="search" aria-label="Search partners" placeholder="Search by partner name or email"
                    value={search} onChange={e => setSearch(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}
                    className="h-9 text-xs bg-white" />
                  {directory.isError ? (
                    <p role="alert" className="text-red-600">Could not load partners. <button type="button" className="underline" onClick={() => directory.refetch()}>Retry</button></p>
                  ) : directory.isFetching ? <p role="status" className="text-slate-500">Loading partners…</p> : (
                    <>
                      <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                        <input type="checkbox" disabled={!available.length} checked={allSelected}
                          onChange={e => togglePartners(available, e.target.checked)} />
                        Select all {term ? 'matching ' : ''}partners with email ({available.length})
                      </label>
                      <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                        {!matches.length && <p className="p-3 text-slate-500">{term ? 'No matching partners.' : 'No partners in this organization.'}</p>}
                        {matches.map(p => (
                          <label key={p.id} className="flex items-center gap-2.5 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                            <input type="checkbox" disabled={!p.email} checked={selectedIds.has(p.id)}
                              onChange={e => togglePartners([p], e.target.checked)} />
                            <span className="min-w-0 break-words font-medium text-slate-800">{p.name}
                              <span className="block text-[11px] font-normal text-slate-500">{p.email || 'No primary email'}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span aria-live="polite">Selected partners ({selected.length})</span>
                    <button type="button" disabled={!selected.length} className="underline text-[#6222cc] disabled:text-slate-400 cursor-pointer" onClick={() => setSelected([])}>Clear selection</button>
                  </div>
                </fieldset>
                <RecipientImport batch={batch} selected={imported} busy={reading} setBusy={setReading}
                  onChange={(file, emails) => { setBatch(file); setImported(emails); }} />
                {invalid.length > 0 ? (
                  <p role="alert" className="break-words text-red-700">Check these addresses: {invalid.join(', ')}</p>
                ) : (
                  <p aria-live="polite" className="text-[11px] font-semibold text-[#6222cc]">Unique email recipients ({recipients.length})</p>
                )}
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">Subject *</label>
                  <Input required value={subject} onChange={e => { setEdited(true); setSubject(e.target.value); }} className="h-9 text-xs bg-white" />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">Message *</label>
                  <Textarea required rows={4} value={message} onChange={e => { setEdited(true); setMessage(e.target.value); }} className="text-xs bg-white" />
                  <p className="text-[11px] text-slate-500">A Register Now button and registration link will be included.</p>
                </div>
              </>
            )}
            {error && <p role="alert" className="text-red-700">{errorMessage(error, 'Send status unknown. Check before retrying.')}</p>}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <Button type="button" size="sm" variant="outline" disabled={isLoading} onClick={() => preview ? setPreview(false) : close()} className="h-8 text-xs">{preview ? 'Edit' : 'Cancel'}</Button>
              <Button type="submit" size="sm" disabled={reading || isLoading || invalid.length > 0 || !recipients.length || !subject.trim() || !message.trim()} className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white">
                {isLoading ? 'Sending…' : preview ? 'Send Now' : 'Preview'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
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
  return (
    <section className="space-y-4 rounded-2xl border bg-white p-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <Input type="search" aria-label="Search campaign applications" className="max-w-sm" placeholder="Name, email, company or campaign" maxLength={250}
          value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        <select className="rounded-md border p-2" aria-label="Lead status" value={stage} onChange={e => { setStage(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {[...stages, 'APPROVED'].map(item => <option key={item}>{item}</option>)}
        </select>
        <Button size="sm" variant="outline" onClick={() => query.refetch()}>Refresh</Button>
      </div>
      {query.isError ? <p role="alert">Could not load leads. Check your access or refresh.</p>
        : !query.currentData ? <p role="status">Loading leads?</p>
        : !rows.length ? <p>No applications found.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr>{['Registered', 'Partner', 'Contact', 'Campaign', 'Owner', 'Status', 'Action'].map(label =>
                <th key={label} className="p-3 text-slate-600">{label}</th>)}</tr></thead>
              <tbody>{rows.map(row => (
                <tr key={row.id} className="border-t">
                  <td className="p-3">{new Date(row.created).toLocaleDateString()}</td>
                  <td className="p-3"><strong>{row.name}</strong><br />{row.company}<br />{row.city}</td>
                  <td className="p-3">{row.email}<br />{row.phone}</td>
                  <td className="p-3">{row.campaign}</td>
                  <td className="p-3">{row.owner || 'Unassigned'}</td>
                  <td className="p-3">{row.status}</td>
                  <td className="p-3"><Button variant="outline" size="sm" onClick={() => setReview(row)}>Review</Button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      <div className="flex items-center justify-end gap-3">
        {count} applications ? Page {page}
        <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
        <Button size="sm" variant="outline" disabled={page * 10 >= count} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
      {review && <LeadReview lead={review} close={() => { setReview(null); if (rows.length === 1 && page > 1) setPage(1); }} />}
    </section>
  );
}

function LeadReview({ lead, close }: { lead: CampaignLead; close: () => void }) {
  const [stage, setStage] = useState(lead.status);
  const [notes, setNotes] = useState(lead.remarks);
  const [assign, setAssign] = useState(false);
  const [update, { isLoading }] = useUpdateCampaignLeadMutation();
  async function save(status: string) {
    try {
      await update({ id: lead.id, Status: status, Remarks: notes, assign_to_me: assign }).unwrap();
      toast.success('Partner application updated');
      close();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not update this lead'));
    }
  }
  return (
    <Dialog open onOpenChange={open => { if (!open && !isLoading) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{lead.name} ? {lead.company}</DialogTitle>
          <DialogDescription>{lead.campaign} ? {lead.email} ? {lead.phone}</DialogDescription>
        </DialogHeader>
        <p>Partner application #{lead.application_id}</p>
        {!stages.includes(lead.status) ? <p>Status: {lead.status}</p> : (
          <>
            <label>Status
              <select className="block w-full rounded-md border p-2" value={stage} onChange={e => setStage(e.target.value)}>
                {stages.map(item => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label><input type="checkbox" checked={assign} onChange={e => setAssign(e.target.checked)} /> Set me as reviewer</label>
          </>
        )}
        <label>Reviewer notes<Textarea readOnly={!stages.includes(lead.status)} maxLength={3000} value={notes} onChange={e => setNotes(e.target.value)} /></label>
        <DialogFooter>
          <Button disabled={isLoading} variant="outline" onClick={close}>Close</Button>
          {stages.includes(lead.status) && <Button disabled={isLoading} onClick={() => save(stage)}>Save</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
