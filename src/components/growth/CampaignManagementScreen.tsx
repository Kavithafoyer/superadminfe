'use client';

import { useCreateAndSend } from './useCreateAndSend';
import { SendCampaignEmail } from './SendCampaignEmail';
import { SendCampaignWhatsApp } from './SendCampaignWhatsApp';
import { SendCampaignLinkedIn } from './SendCampaignLinkedIn';
import React, { useState } from 'react';
import {
  ChevronDown,
  Megaphone,
  Target,
  Play,
  CheckCircle2,
  Users,
  Filter,
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Download,
  MessageCircle,
  Mail,
  Linkedin, Youtube,
  Instagram,
  Facebook,
  X,
} from 'lucide-react';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { SalesLeadsPanel, getCampaignEmailHint } from './SalesCampaignTools';
import { CampaignTemplatesPanel, useTemplateGuard } from './CampaignTemplatesPanel';
import { useConfirmDialog } from './ConfirmDialog';
import { ChannelTemplateSelectors } from './ChannelTemplateSelectors';
import { ActionTooltip } from './ActionTooltip';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import { useGetLeadProductDropdownQuery, useGetLeadsLookupsQuery } from '@/service/api/leadsApi';
import {
  CAMPAIGN_PAGE_SIZE, useCampaignPageQuery, useAllCampaignsQuery, useSearchCampaignsQuery,
  useFilterCampaignsQuery, useCampaignKPIQuery, useLazyCampaignDetailQuery,
  useCreateCampaignMutation, useUpdateCampaignMutation, useDeleteCampaignMutation,
  useExportCampaignsMutation, type Campaign, type CampaignPayload,
} from '@/service/api/campaignApi';

const emptyForm = {
  name: '', product: '', productId: null as number | null, objective: '', audience: '',
  channels: [] as string[], templateMappings: {} as Record<string, number>, startDate: '', endDate: '', budget: '', targetLeads: '',
  status: '', description: '',
};

function campaignChannels(value: unknown): string[] {
  return Array.isArray(value)
    ? [...new Set(value.flatMap((channel) => typeof channel === 'string' && channel.trim() ? [channel.trim().toLowerCase()] : []))]
    : [];
}

function productName(campaign: Campaign) {
  return campaign.Product || (typeof campaign.Product_Id === 'object' ? campaign.Product_Id?.Product_Name : '') || '';
}

function errorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error && 'data' in error && error.data && typeof error.data === 'object') {
    return Object.entries(error.data).map(([field, value]) => field === 'Error' || field === 'detail'
      ? String(value) : `${field}: ${String(value)}`).join(', ') || fallback;
  }
  return fallback;
}

const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp', email: 'Email', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', youtube: 'YouTube',
};

function channelLabel(channel: string) {
  return CHANNEL_LABELS[channel] ?? channel.charAt(0).toUpperCase() + channel.slice(1);
}

const CHANNEL_ICON: Record<string, { icon: React.ElementType; tone: string }> = {
  whatsapp: { icon: MessageCircle, tone: 'bg-emerald-100 text-emerald-700' },
  email: { icon: Mail, tone: 'bg-purple-100 text-purple-700' },
  instagram: { icon: Instagram, tone: 'bg-pink-100 text-pink-700' },
  facebook: { icon: Facebook, tone: 'bg-blue-100 text-blue-700' },
  youtube: { icon: Youtube, tone: 'bg-red-100 text-red-700' },
  linkedin: { icon: Linkedin, tone: 'bg-sky-100 text-sky-700' },
};

export function CampaignManagementScreen() {
  const [recordToDelete, setRecordToDelete] = useState<Campaign>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [status, setStatus] = useState('');
  const { dirtyRef, guardLeave, guardDialog } = useTemplateGuard();
  const confirm = useConfirmDialog();
  const [activeTab, setActiveTab] = useState<'campaigns' | 'leads' | 'templates'>('campaigns');
  const [mode, setMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [selected, setSelected] = useState<Campaign | null>(null);
  const [emailCampaign, setEmailCampaign] = useState<Campaign | null>(null);
  const [whatsappCampaign, setWhatsappCampaign] = useState<Campaign | null>(null);
  const [linkedinCampaign, setLinkedinCampaign] = useState<Campaign | null>(null);
  const mailDirty = React.useRef(false);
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
  const [templateOverlay, setTemplateOverlay] = useState<React.ReactNode | null>(null);
  const [form, setForm] = useState(emptyForm);

  const lookups = useGetLeadsLookupsQuery().data;
  const growthLookups = lookups?.growth;
  const statuses = Array.from(new Set([
    'Planned',
    ...(growthLookups?.campaign_statuses ?? []).filter((s) => s !== 'Draft' && s !== 'Scheduled'),
    'Running',
    'Completed',
  ]));
  const rawDefaultStatus = lookups?.defaults.campaign_statuses;
  const normalizedDefaultStatus = rawDefaultStatus && rawDefaultStatus !== 'Draft' && rawDefaultStatus !== 'Scheduled' ? rawDefaultStatus : '';
  const selectedStatus = form.status || (mode === 'create' && normalizedDefaultStatus) || '';
  const objectives = growthLookups?.campaign_objectives ?? [];
  const audiences = growthLookups?.campaign_audiences ?? [];
  const channels = campaignChannels(growthLookups?.campaign_channels ?? []);
  const products = useGetLeadProductDropdownQuery().data ?? [];
  const all = useAllCampaignsQuery();
  const product = products.find((item) => item.label === productFilter);
  const productId = product ? Number(product.id) : undefined;
  const term = search.trim();
  const filters = {
    Status: status || undefined,
    Product_Id: productId,
    Product: productId ? undefined : productFilter || undefined,
    Channel: channelFilter || undefined,
    search: term || undefined,
  };
  const hasFilters = Boolean(status || productFilter || channelFilter);
  const list = useCampaignPageQuery(page, { skip: Boolean(term) || hasFilters });
  const searchQuery = useSearchCampaignsQuery({ search: term, page }, { skip: !term || hasFilters });
  const filterQuery = useFilterCampaignsQuery({ ...filters, page }, { skip: !hasFilters });
  const kpiQuery = useCampaignKPIQuery(filters);
  const [loadDetail, detailState] = useLazyCampaignDetailQuery();
  const [create, createState] = useCreateCampaignMutation();
  const [update, updateState] = useUpdateCampaignMutation();
  const [remove, removeState] = useDeleteCampaignMutation();
  const [exportCsv, exportState] = useExportCampaignsMutation();

  const activeQuery = hasFilters ? filterQuery : term ? searchQuery : list;
  const count = activeQuery.currentData?.count ?? 0;
  const offset = (page - 1) * CAMPAIGN_PAGE_SIZE;
  const filtered = activeQuery.currentData?.results ?? [];
  const productOptions = Array.from(new Set([
    ...products.map((item) => item.label), ...(all.data ?? []).map(productName),
  ].filter(Boolean))).sort();
  const kpi = kpiQuery.currentData;
  const createOpen = mode !== null;
  const sidePanelOpen = createOpen || Boolean(emailCampaign) || Boolean(whatsappCampaign) || Boolean(linkedinCampaign);
  const delivery = useCreateAndSend(mode === 'create', form.channels, form.templateMappings.Email,
    selectedStatus, form.startDate, form.endDate, form.audience);
  const saving = delivery.sending || createState.isLoading || updateState.isLoading;

  function changeStatus(value: string) {
    setStatus(value);
    setPage(1);
  }

  function toggleChannel(channel: string) {
    setForm((previous) => ({
      ...previous,
      channels: previous.channels.includes(channel)
        ? previous.channels.filter((item) => item !== channel)
        : [...previous.channels, channel],
    }));
  }

  function openCampaign(id: number, nextMode: 'view' | 'edit') {
    guardMail(async () => {
      try {
        const record = await loadDetail(id).unwrap();
        setSelected(record);
        setForm({
          name: record.Campaign_Name, product: productName(record),
          productId: typeof record.Product_Id === 'object' ? record.Product_Id?.id ?? null : record.Product_Id,
          objective: record.Objective, audience: record.Target_Audience, channels: campaignChannels(record.Channels),
          templateMappings: record.template_mappings ?? record.Channel_Templates ?? {},
          startDate: record.Start_Date, endDate: record.End_Date, budget: record.Budget ?? '',
          targetLeads: record.Target_Leads === null ? '' : String(record.Target_Leads),
          status: record.Status, description: record.Campaign_Notes ?? '',
        });
        setTemplateOverlay(null);
        setMode(nextMode);
      } catch (error) {
        toast.error(errorMessage(error, 'Could not load campaign'));
      }
    });
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const sendNow = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'send';
    if (saving || (sendNow && delivery.reason)) return;
    if (!form.name.trim() || !form.audience.trim()) return toast.error('Enter a campaign name and target audience');
    if (!form.channels.length) return toast.error('Select at least one marketing channel');
    if (form.endDate < form.startDate) return toast.error('End date must be on or after start date');

    const payload: CampaignPayload = {
      Campaign_Name: form.name.trim(), Product_Id: form.productId, Product: form.product,
      Objective: form.objective, Target_Audience: form.audience.trim(), Channels: form.channels,
      template_mappings: form.templateMappings,
      Start_Date: form.startDate, End_Date: form.endDate, Budget: form.budget || null,
      Target_Leads: form.targetLeads === '' ? null : Number(form.targetLeads),
      Status: selectedStatus, Campaign_Notes: form.description || null,
    };
    try {
      if (mode === 'edit' && selected) await update({ ...payload, id: selected.id }).unwrap();
      else {
        const created = await create(payload).unwrap();
        if (sendNow) await delivery.deliver(created);
      }
      setMode(null);
      setPage(1);
      if (!sendNow) toast.success(mode === 'edit' ? 'Campaign updated' : 'Campaign created');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not save campaign'));
    }
  }

  async function handleDelete(record: Campaign) {
    try {
      await remove(record.id).unwrap();
      if (selected?.id === record.id) setMode(null);
      if (filtered.length === 1) setPage(Math.max(1, page - 1));
      toast.success('Campaign deleted');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not delete campaign'));
    }
  }

  async function handleExport() {
    try {
      const csv = await exportCsv(filters).unwrap();
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'campaigns_export.csv';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not export campaigns'));
    }
  }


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
          <Button type="button" size="sm" onClick={() => guardLeave(() => guardMail(() => { setActiveTab('campaigns'); setTemplateOverlay(null); setForm(emptyForm); setSelected(null); setMode('create'); }))} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Create Campaign
          </Button>
        </div>
      </div>

      <nav aria-label="Campaign management" className="flex flex-wrap gap-2 border-b border-slate-200 pb-2.5">
        {([
          { id: 'campaigns', label: 'Campaigns' },
          { id: 'leads', label: 'Campaign Leads' },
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
      {activeTab === 'leads' ? <SalesLeadsPanel campaigns={all.data ?? []} /> : activeTab === 'templates' ? <CampaignTemplatesPanel dirtyRef={dirtyRef} module="campaign" /> : <>
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Campaigns', tip: 'Total number of sales campaigns across all statuses', value: kpi?.total_campaigns, icon: Target, bg: 'from-[#eff6ff] to-[#dbeafe]/60 border-blue-100/80', iconText: 'text-blue-600' },
          { label: 'Running', tip: 'Campaigns currently active and within their scheduled dates', value: kpi?.running_campaigns, icon: Play, bg: 'from-[#ecfdf5] to-[#d1fae5]/60 border-emerald-100/80', iconText: 'text-emerald-600' },
          { label: 'Completed', tip: 'Campaigns that have finished their scheduled run', value: kpi?.completed_campaigns, icon: CheckCircle2, bg: 'from-[#fffbeb] to-[#fef3c7]/60 border-amber-100/80', iconText: 'text-amber-600' },
          { label: 'Planned', tip: 'Upcoming campaigns planned for a future start date', value: kpi?.scheduled_campaigns, icon: Users, bg: 'from-[#f5f3ff] to-[#ede9fe]/70 border-purple-100/80', iconText: 'text-purple-600' },
          { label: 'Target Leads', tip: 'Combined target lead goal across all campaigns', value: kpi?.total_target_leads, icon: Filter, bg: 'from-[#fff1f2] to-[#ffe4e6]/60 border-rose-100/80', iconText: 'text-rose-600' },
        ].map((k, idx) => (
          <ActionTooltip key={k.label} label={k.tip}>
            <div tabIndex={0} className={cn('h-full rounded-[20px] border bg-gradient-to-br p-4 flex flex-col justify-between gap-2.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-md min-w-0', k.bg, idx === 4 && 'col-span-2 sm:col-span-1')}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600 leading-snug">{k.label}</span>
                <div className={cn('h-8 w-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs', k.iconText)}>
                  <k.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight tabular-nums tracking-tight break-words">{k.value?.toLocaleString() ?? '—'}</div>
            </div>
          </ActionTooltip>
        ))}
      </div>

      {kpiQuery.isError && <p role="alert" className="text-xs text-red-700">Could not load campaign KPIs.</p>}

      {/* Campaigns Table Card + Optional Right Side Panel */}
      <div className={cn(sidePanelOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3 min-w-0', sidePanelOpen && 'hidden lg:block lg:col-span-7')}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100">
          <div className="flex items-center gap-4 text-xs font-semibold overflow-x-auto max-w-full whitespace-nowrap">
            {['', ...statuses].map((value) => {
              const tabCount = value === ''
                ? kpi?.total_campaigns
                : value === 'Running'
                  ? kpi?.running_campaigns
                  : value === 'Completed'
                    ? kpi?.completed_campaigns
                    : value === 'Planned'
                      ? (kpi?.scheduled_campaigns ?? (all.data ?? []).filter((item) => item.Status === 'Planned' || item.Status === 'Scheduled').length)
                      : (all.data ?? []).filter((item) => item.Status === value).length;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => changeStatus(value)}
                  className={cn(
                    'pb-2.5 border-b-2 transition-colors cursor-pointer shrink-0',
                    status === value ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800'
                  )}
                >
                  {value || 'All Campaigns'}{tabCount !== undefined ? ` (${tabCount})` : ''}
                </button>
              );
            })}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleExport}
            disabled={exportState.isLoading}
            className="h-8 text-xs gap-1.5 mb-2">
            <Download className="h-3.5 w-3.5" /> {exportState.isLoading ? 'Exporting…' : 'Export CSV'}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search campaigns…" className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={productFilter} onChange={(e) => { setProductFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="">Product: All</option>
            {productOptions.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={channelFilter} onChange={(e) => { setChannelFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="">Channel: All</option>
            <option value="whatsapp">WhatsApp</option>
            {[...new Set([...channels, ...campaignChannels((all.data ?? []).flatMap((record) => campaignChannels(record.Channels))), channelFilter].filter(Boolean))].map((channel) => (
              <option key={channel} value={channel} className="capitalize">{channel}</option>
            ))}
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
                <th className="py-2.5 px-2 text-right">Target Leads</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(activeQuery.isError || activeQuery.isFetching || !filtered.length) && (
                <tr><td colSpan={10} className="p-4 text-center text-slate-500" role="status">
                  {activeQuery.isError ? 'Could not load campaigns.' : activeQuery.isFetching ? 'Loading campaigns…' : 'No campaigns found.'}
                </td></tr>
              )}
              {!activeQuery.isError && filtered.map((c, idx) => {
                const emailHint = getCampaignEmailHint(c, campaignChannels(c.Channels));
                return (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-2 text-slate-500">{offset + idx + 1}</td>
                  <td className="py-3 px-2 font-semibold text-slate-900">{c.Campaign_Name}</td>
                  <td className="py-3 px-2">
                    <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', 'bg-indigo-100 text-indigo-700')}>{productName(c) || '—'}</span>
                  </td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-1">
                      {campaignChannels(c.Channels).map((ch) => {
                        const cfg = CHANNEL_ICON[ch];
                        if (!cfg) return <span key={ch}>{ch}</span>;
                        const Icon = cfg.icon;
                        return (
                          <ActionTooltip key={ch} label={`Channel: ${ch}`}>
                            <span className={cn('h-6 w-6 rounded-full flex items-center justify-center', cfg.tone)}>
                              <Icon className="h-3 w-3" />
                            </span>
                          </ActionTooltip>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-slate-700">{c.Target_Audience}</td>
                  <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{c.Start_Date}</td>
                  <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{c.End_Date}</td>
                  <td className="py-3 px-2 text-right font-semibold text-slate-800">{c.Target_Leads ?? '—'}</td>
                  <td className="py-3 px-2">
                    <span
                      className={cn(
                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap',
                        c.Status === 'Scheduled' || c.Status === 'Planned'
                          ? 'bg-indigo-50 text-indigo-700'
                          : c.Status === 'Running'
                            ? 'bg-emerald-50 text-emerald-700'
                            : c.Status === 'Completed'
                              ? 'bg-sky-50 text-sky-700'
                              : c.Status === 'Cancelled'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-slate-700'
                      )}
                    >
                      {c.Status}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <ActionTooltip label={emailHint || 'Send Campaign Email'}>
                        <button
                          type="button"
                          aria-label="Send campaign email"
                          disabled={Boolean(emailHint) || detailState.isFetching || saving}
                          onClick={() => { if (emailCampaign?.id === c.id) return; guardMail(() => { setMode(null); setEmailCampaign(c); }); }}
                          className={cn(
                            'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors',
                            emailHint ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:bg-purple-50 hover:text-[#6222cc] cursor-pointer',
                          )}
                        >
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                        </button>
                      </ActionTooltip>
                      {campaignChannels(c.Channels).includes('whatsapp') && (
                        <ActionTooltip label="Send Campaign WhatsApp">
                          <button
                            type="button"
                            aria-label="Send campaign whatsapp"
                            disabled={detailState.isFetching || saving}
                            onClick={() => { if (whatsappCampaign?.id === c.id) return; guardMail(() => { setMode(null); setWhatsappCampaign(c); }); }}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-emerald-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                          >
                            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        </ActionTooltip>
                      )}
                      {campaignChannels(c.Channels).includes('linkedin') && (
                        <ActionTooltip label="Publish LinkedIn Campaign">
                          <button
                            type="button"
                            aria-label="Send campaign linkedin"
                            disabled={detailState.isFetching || saving}
                            onClick={() => { if (linkedinCampaign?.id === c.id) return; guardMail(() => { setMode(null); setLinkedinCampaign(c); }); }}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sky-700 transition-colors hover:bg-sky-50 hover:text-sky-800 cursor-pointer"
                          >
                            <Linkedin className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        </ActionTooltip>
                      )}
                      <ActionTooltip label="View Campaign">
                        <button type="button" aria-label="View campaign" disabled={detailState.isFetching || saving} onClick={() => openCampaign(c.id, 'view')} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-purple-50 hover:text-[#6222cc] cursor-pointer"><Eye className="h-3.5 w-3.5 shrink-0" /></button>
                      </ActionTooltip>
                      <ActionTooltip label={c.Mail_Sent ? 'Locked: campaign email already sent' : 'Edit Campaign'}>
                        <button
                          type="button"
                          aria-label="Edit campaign"
                          disabled={Boolean(c.Mail_Sent) || detailState.isFetching || saving}
                          onClick={() => openCampaign(c.id, 'edit')}
                          className={cn(
                            'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors',
                            c.Mail_Sent ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:bg-purple-50 hover:text-[#6222cc] cursor-pointer'
                          )}
                        >
                          <Pencil className="h-3.5 w-3.5 shrink-0" />
                        </button>
                      </ActionTooltip>
                      <ActionTooltip label={c.Status === 'Completed' ? 'Locked: completed campaigns cannot be deleted' : 'Delete Campaign'}>
                        <button
                          type="button"
                          aria-label="Delete campaign"
                          disabled={c.Status === 'Completed' || removeState.isLoading || saving || detailState.isFetching}
                          onClick={() => setRecordToDelete(c)}
                          className={cn(
                            'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors',
                            c.Status === 'Completed' ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer'
                          )}
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        </button>
                      </ActionTooltip>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>{filtered.length ? offset + 1 : 0}–{filtered.length ? offset + filtered.length : 0} of {count} campaigns</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 1 || activeQuery.isFetching} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={offset + CAMPAIGN_PAGE_SIZE >= count || activeQuery.isFetching} onClick={() => setPage(page + 1)}>Next</Button>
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
      {createOpen && (
        <div className="lg:col-span-5 min-w-0">
        {templateOverlay}
        <div className={cn('bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden', templateOverlay && 'hidden')}>
          <div className="flex items-center justify-between gap-3 border-b border-purple-100/80 bg-gradient-to-r from-[#f5f0ff] via-[#f9f6ff] to-white px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6222cc] text-white shadow-xs">
                <Target className="h-4 w-4" aria-hidden />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 truncate">{mode === 'view' ? 'Campaign Details' : mode === 'edit' ? 'Edit Campaign' : 'Create Campaign'}</h2>
                <p className="text-xs text-slate-500 truncate">
                  {mode === 'view' ? (selected?.Campaign_ID || 'Read-only campaign overview') : 'Configure audience, channels, schedule and budget'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {selectedStatus && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#6222cc] text-white">
                  {selectedStatus}
                </span>
              )}
              <button
                type="button"
                onClick={() => setMode(null)}
                aria-label="Close campaign panel"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {mode === 'view' ? (
            <div className="p-4 space-y-3 text-xs">
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-900">{form.name}</div>
                {selected?.Campaign_ID && <div className="text-[11px] font-mono text-slate-500">ID: {selected.Campaign_ID}</div>}
              </div>

              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <div>
                  <span className="text-[11px] text-slate-500 block">Product</span>
                  <span className="font-semibold text-slate-800">{form.product || '—'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Objective</span>
                  <span className="font-semibold text-slate-800">{form.objective || '—'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Target Audience</span>
                  <span className="font-semibold text-slate-800">{form.audience || '—'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Target Leads</span>
                  <span className="font-semibold text-slate-800">{form.targetLeads || '—'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Schedule</span>
                  <span className="font-semibold text-slate-800">{form.startDate} – {form.endDate}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Budget</span>
                  <span className="font-semibold text-slate-800">{form.budget ? `₹${form.budget}` : '—'}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-semibold text-slate-700 block">Channels</span>
                <div className="flex flex-wrap gap-1.5">
                  {form.channels.length ? form.channels.map((ch) => (
                    <span key={ch} className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#6222cc]">
                      {channelLabel(ch)}
                    </span>
                  )) : <span className="text-slate-400">No channels selected</span>}
                </div>
              </div>

              <ChannelTemplateSelectors
                module="campaign"
                channels={form.channels}
                mappings={form.templateMappings}
                disabled
                onChange={() => {}}
                onOverlayChange={setTemplateOverlay}
              />

              {form.description && (
                <div className="space-y-1">
                  <span className="font-semibold text-slate-700 block">Campaign Notes / Message</span>
                  <p className="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5 text-slate-700 whitespace-pre-wrap">{form.description}</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={() => setMode(null)} className="border-purple-200 text-[#6222cc]">
                  Close
                </Button>
                {!selected?.Mail_Sent && (
                  <Button type="button" size="sm" onClick={() => setMode('edit')} className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                    Edit Campaign
                  </Button>
                )}
              </div>
            </div>
          ) : (
          <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
            <fieldset disabled={saving} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Campaign Name<span aria-hidden="true" className="text-red-600"> *</span></label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Product</label>
                <select
                  value={form.productId === null ? form.product : String(form.productId)}
                  onChange={(event) => {
                    const value = event.target.value;
                    const match = products.find((item) => String(item.id) === value);
                    setForm({ ...form, product: match?.label ?? value, productId: match ? Number(match.id) : null });
                  }}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="">Select a product</option>
                  {products.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  {form.productId !== null && !products.some((item) => Number(item.id) === form.productId) && (
                    <option value={form.productId}>{form.product || form.productId}</option>
                  )}
                  {form.productId === null && form.product && <option value={form.product}>{form.product}</option>}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Objective<span aria-hidden="true" className="text-red-600"> *</span></label>
                <Input list="campaign-objectives" required value={form.objective} onChange={(event) => setForm({ ...form, objective: event.target.value })} className="h-9 text-xs" />
                <datalist id="campaign-objectives">{objectives.map((objective) => <option key={objective} value={objective} />)}</datalist>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="campaign-audience" className="font-semibold text-slate-700 block mb-1">Target Audience<span aria-hidden="true" className="text-red-600"> *</span></label>
                <select
                  id="campaign-audience"
                  required
                  value={form.audience}
                  onChange={e => setForm({ ...form, audience: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs focus-visible:ring-2 focus-visible:ring-[#6222cc]/30"
                >
                  <option value="" disabled>Select target audience</option>
                  {Array.from(new Set([...audiences, form.audience].filter(Boolean))).map(audience => (
                    <option key={audience} value={audience}>{audience}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Start Date<span aria-hidden="true" className="text-red-600"> *</span></label>
                <Input
                  required
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">End Date<span aria-hidden="true" className="text-red-600"> *</span></label>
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
                  step="0.01"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Leads</label>
                <Input
                  type="number"
                  min={0}
                  value={form.targetLeads}
                  onChange={(e) => setForm({ ...form, targetLeads: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="campaign-channels" className="font-semibold text-slate-700 block mb-1">Channels<span aria-hidden="true" className="text-red-600"> *</span></label>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    id="campaign-channels"
                    type="button"
                    disabled={saving}
                    className="flex min-h-9 w-full items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-left text-xs focus-visible:ring-2 focus-visible:ring-[#6222cc]/30"
                  >
                    <span className="break-words">{form.channels.length ? form.channels.map(channelLabel).join(', ') : 'Select channels'}</span>
                    <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-64 overflow-y-auto bg-white">
                    {Array.from(new Set([...channels, ...form.channels])).map(channel => {
                      const Icon = CHANNEL_ICON[channel]?.icon;
                      return (
                        <DropdownMenuCheckboxItem
                          key={channel}
                          checked={form.channels.includes(channel)}
                          onCheckedChange={() => toggleChannel(channel)}
                          closeOnClick={false}
                          className="cursor-pointer py-2 text-xs data-highlighted:bg-purple-50 data-checked:text-[#6222cc]"
                        >
                          {Icon && <Icon aria-hidden="true" />}
                          {channelLabel(channel)}
                        </DropdownMenuCheckboxItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Status<span aria-hidden="true" className="text-red-600"> *</span></label>
                <select
                  required
                  value={selectedStatus}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="">Select status</option>
                  {Array.from(new Set([...statuses, selected?.Status].filter(Boolean))).map((value) => <option key={value}>{value}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <ChannelTemplateSelectors
                  module="campaign"
                  channels={form.channels}
                  mappings={form.templateMappings}
                  disabled={saving}
                  onChange={(next) => setForm((prev) => ({ ...prev, templateMappings: next }))}
                  onOverlayChange={setTemplateOverlay}
                />
              </div>
              <div className="sm:col-span-2">{delivery.summary}</div>
            </fieldset>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Campaign Notes / Message</label>
              <textarea
                disabled={saving}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}

                className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setMode(null)} className="border-purple-200 text-[#6222cc]">
                Cancel
              </Button>
              <Button type="submit" disabled={saving} size="sm" className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                {saving ? 'Saving…' : mode === 'edit' ? 'Save Changes' : 'Create Campaign'}
              </Button>
              {delivery.button(saving)}
            </div>
          </form>
          )}
        </div>
        </div>
      )}
      </div>
      </>}
      <ConfirmDeleteDialog
        isOpen={Boolean(recordToDelete)}
        onClose={() => setRecordToDelete(undefined)}
        onConfirm={() => { if (recordToDelete) void handleDelete(recordToDelete); }}
        loading={removeState.isLoading}
        title="Delete Campaign"
        description={recordToDelete ? `Are you sure you want to delete campaign "${recordToDelete.Campaign_Name}"? This action cannot be undone.` : undefined}
      />
    </div>
  );
}
