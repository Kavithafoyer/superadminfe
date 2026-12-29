'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart3, Building2, Calendar, Clock, Download, Eye, Filter, Handshake, IndianRupee,
  LayoutGrid, List, Pencil, Plus, Search, Target, Trash2, TrendingUp, Trophy, X, ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ActionTooltip } from './ActionTooltip';
import { Checkbox } from '@/components/ui/checkbox';
import { BulkAssignmentBar, useBulkAssignment } from './BulkAssignment';
import { useBulkAssignGrowthRecordsMutation } from '@/service/api/growthBulkAssignmentApi';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { WritableSelect } from '@/components/ui/WritableSelect';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useGetLeadOwnersDropdownQuery, useGetLeadProductDropdownQuery, useGetLeadsLookupsQuery } from '@/service/api/leadsApi';
import {
  DEAL_PAGE_SIZE, useDealPageQuery, useAllDealsQuery, useSearchDealsQuery, useFilterDealsQuery,
  useDealPipelineQuery, useDealKPIQuery, useDealDetailQuery, useCreateDealMutation,
  useUpdateDealMutation, useDeleteDealMutation, useExportDealsMutation,
  type Deal, type DealFilters, type DealPayload, type DealTab,
} from '@/service/api/salesPipelineApi';
import { useUpdateDemoRequestMutation } from '@/service/api/demoRequestsApi';

const STAGES = ['Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const STAGE_COLORS = ['bg-blue-50', 'bg-violet-50', 'bg-amber-50', 'bg-emerald-50', 'bg-rose-50'];
const TABS: { key: DealTab; label: string }[] = [
  { key: 'all', label: 'All Deals' }, { key: 'my', label: 'My Deals' }, { key: 'open', label: 'Open' },
  { key: 'won', label: 'Won' }, { key: 'lost', label: 'Lost' },
];
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const emptyForm = {
  dealTitle: '', company: '', contactName: '', contactEmail: '', product: '', productId: null as number | null,
  stage: 'Qualified', value: '', prob: '', closeDate: '', owner: '', ownerId: null as number | null, source: '', notes: '',
};

function productName(deal: Deal) {
  return deal.Product_Name || (typeof deal.Product_Id === 'object' ? deal.Product_Id?.Product_Name : '') || '';
}

function toForm(deal: Deal): typeof emptyForm {
  return {
    dealTitle: deal.Deal_Name ?? '', company: deal.Account_Name ?? '', contactName: deal.Contact_Person ?? '',
    contactEmail: deal.Contact_Email ?? '', product: productName(deal),
    productId: typeof deal.Product_Id === 'object' ? deal.Product_Id?.id ?? null : deal.Product_Id,
    stage: deal.Deal_Stage?.trim() || 'Qualified', value: deal.Amount === null ? '' : String(deal.Amount),
    prob: deal.Deal_Probablity?.replace('%', '').trim() ?? '', closeDate: deal.ExpClosing_Date?.slice(0, 10) ?? '',
    owner: deal.Deal_Owner ?? '',
    ownerId: typeof deal.Deal_Owner_Id === 'object' ? deal.Deal_Owner_Id?.id ?? null : deal.Deal_Owner_Id ?? null,
    source: deal.Lead_Source ?? '', notes: deal.Deal_Note ?? '',
  };
}

function toPayload(form: typeof emptyForm): DealPayload {
  return {
    Deal_Name: form.dealTitle.trim() || null, Account_Name: form.company.trim() || null,
    Contact_Person: form.contactName.trim() || null, Contact_Email: form.contactEmail.trim() || null,
    Product_Id: form.productId, Product_Name: form.product || null, Amount: form.value.trim() ? Number(form.value) : null,
    Deal_Stage: form.stage, Deal_Probablity: form.prob || null,
    ExpClosing_Date: form.closeDate ? `${form.closeDate}T00:00:00` : null,
    Deal_Owner: form.owner.trim() || null, Deal_Owner_Id: form.ownerId, Lead_Source: form.source || null, Deal_Note: form.notes.trim() || null,
  };
}

function errorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'data' in error && error.data && typeof error.data === 'object') {
    return Object.entries(error.data).map(([key, value]) => key === 'detail' || key === 'Error'
      ? String(value) : `${key}: ${String(value)}`).join(', ') || fallback;
  }
  return fallback;
}

export function SalesPipelineScreen() {
  const [tab, setTab] = useState<DealTab>('all');
  const [viewMode, setViewMode] = useState<'pipeline' | 'list' | 'forecast'>('pipeline');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [panel, setPanel] = useState<{ mode: 'create' } | { mode: 'view' | 'edit'; id: number }>();
  const [draft, setDraft] = useState<typeof emptyForm>();
  const [dealToDelete, setDealToDelete] = useState<Deal>();
  const [cameFromLead, setCameFromLead] = useState(false);
  const [cameFromDemo, setCameFromDemo] = useState(false);
  const [sourceDemoId, setSourceDemoId] = useState<number | null>(null);

  useEffect(() => {
    const nextSearch = searchInput.trim();
    if (nextSearch === search) return;
    const timer = window.setTimeout(() => { setSearch(nextSearch); setPage(1); }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, search]);

  const products = useGetLeadProductDropdownQuery().data ?? [];
  const owners = useGetLeadOwnersDropdownQuery().data ?? [];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') !== 'create') return;
    const isFromDemo = params.get('from') === 'demo' || Boolean(params.get('demoId'));
    const demoIdParam = params.get('demoId');
    setCameFromDemo(isFromDemo);
    setSourceDemoId(demoIdParam && !Number.isNaN(Number(demoIdParam)) ? Number(demoIdParam) : null);
    setCameFromLead(!isFromDemo && Boolean(params.get('leadId')));
    const prodIdParam = params.get('productId');
    const ownerIdParam = params.get('specialistId') || params.get('ownerId');
    setPanel({ mode: 'create' });
    setDraft({
      ...emptyForm,
      dealTitle: params.get('dealTitle') || '',
      company: params.get('company') || '',
      contactName: params.get('contactName') || '',
      contactEmail: params.get('contactEmail') || '',
      product: params.get('product') || '',
      productId: prodIdParam && !Number.isNaN(Number(prodIdParam)) ? Number(prodIdParam) : null,
      stage: params.get('stage') || emptyForm.stage,
      owner: params.get('owner') || '',
      ownerId: ownerIdParam && !Number.isNaN(Number(ownerIdParam)) ? Number(ownerIdParam) : null,
      source: params.get('source') || '',
      notes: params.get('notes') || '',
    });
  }, []);

  useEffect(() => {
    if (panel?.mode !== 'create' || !draft || !products.length) return;
    if (draft.productId && !draft.product) {
      const byId = products.find((p) => p.id === draft.productId);
      if (byId) setDraft({ ...draft, product: byId.label });
    } else if (draft.product) {
      const byLabel = products.find((p) => p.label.toLowerCase() === draft.product.trim().toLowerCase());
      if (byLabel && (byLabel.label !== draft.product || byLabel.id !== draft.productId)) {
        const nextId = typeof byLabel.id === 'number' ? byLabel.id : draft.productId;
        setDraft({ ...draft, product: byLabel.label, productId: nextId });
      }
    }
  }, [panel?.mode, draft, products]);

  useEffect(() => {
    if (panel?.mode !== 'create' || !draft || !owners.length) return;
    if (draft.ownerId && !draft.owner) {
      const byId = owners.find((o) => o.id === draft.ownerId);
      if (byId) setDraft({ ...draft, owner: byId.label });
    } else if (draft.owner && !draft.ownerId) {
      const byLabel = owners.find((o) => o.label.toLowerCase() === draft.owner.trim().toLowerCase());
      if (byLabel && typeof byLabel.id === 'number') {
        setDraft({ ...draft, owner: byLabel.label, ownerId: byLabel.id });
      }
    }
  }, [panel?.mode, draft, owners]);
  const lookups = useGetLeadsLookupsQuery().data;
  const lookupSources = lookups?.growth?.lead_sources ?? lookups?.sources ?? [];
  const pipelineStages = lookups?.growth?.pipeline_stages ?? STAGES;
  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);
  const hasDateRange = Boolean(fromDate && toDate && !invalidDateRange);
  const filters: DealFilters = {
    tab: tab === 'all' ? undefined : tab,
    search: search || undefined,
    Product_Id: productFilter.startsWith('id:') ? Number(productFilter.slice(3)) : undefined,
    Product_Name: productFilter.startsWith('name:') ? productFilter.slice(5) : undefined,
    Deal_Stage: stageFilter || undefined,
    fromdate: hasDateRange ? fromDate : undefined,
    todate: hasDateRange ? toDate : undefined,
  };
  const hasFilters = Boolean(filters.tab || productFilter || stageFilter || hasDateRange);
  const isList = viewMode === 'list';
  const unpaginated = isList && showAll && !hasFilters && !search;
  const paged = useDealPageQuery(page, { skip: !isList || unpaginated || hasFilters || Boolean(search) });
  const all = useAllDealsQuery(undefined, { skip: !unpaginated });
  const searched = useSearchDealsQuery({ search, page }, { skip: !isList || hasFilters || !search });
  const filtered = useFilterDealsQuery({ ...filters, page }, { skip: !isList || !hasFilters });
  const list = hasFilters ? filtered : search ? searched : paged;
  const rows = unpaginated ? all.currentData ?? [] : list.currentData?.results ?? [];
  const count = unpaginated ? rows.length : list.currentData?.count ?? 0;
  const offset = (page - 1) * DEAL_PAGE_SIZE;
  const listState = unpaginated ? all : list;
  const board = useDealPipelineQuery(viewMode === 'pipeline' ? filters : {});
  const kpi = useDealKPIQuery(filters);
  const stages = board.currentData?.stages ?? [];
  const [bulkAssign, { isLoading: assigning }] = useBulkAssignGrowthRecordsMutation();
  const bulkLoading = isList ? listState.isFetching || listState.isError : board.isFetching || board.isError;
  const bulkSelection = useBulkAssignment((isList ? rows : viewMode === "pipeline" ? stages.flatMap((stage) => stage.deals) : []).map((record) => record.id),
    JSON.stringify([viewMode, page, unpaginated, filters]), bulkLoading || assigning);
  const stageOptions = [...new Set([...pipelineStages, ...(board.data?.stages.map((stage) => stage.stage) ?? []), ...(stageFilter ? [stageFilter] : [])])];
  const legacyProducts = [...new Set([
    ...stages.flatMap((stage) => stage.deals.filter((deal) => !deal.Product_Id).map(productName)),
    ...rows.filter((deal) => !deal.Product_Id).map(productName),
    filters.Product_Name,
  ].filter((name): name is string => Boolean(name)))];
  const metrics = kpi.currentData;
  const selectedId = panel && 'id' in panel ? panel.id : undefined;
  const detail = useDealDetailQuery(selectedId ?? 0, { skip: selectedId === undefined });
  const record = detail.currentData;
  const form = draft ?? (record ? toForm(record) : emptyForm);
  const panelTitle = panel?.mode === 'view' ? 'Deal Details' : panel?.mode === 'edit' ? 'Edit Deal' : 'Create New Deal';
  const [createDeal, creating] = useCreateDealMutation();
  const [updateDeal, updating] = useUpdateDealMutation();
  const [deleteDeal, deleting] = useDeleteDealMutation();
  const [exportDeals, exporting] = useExportDealsMutation();
  const [updateDemoRequest] = useUpdateDemoRequestMutation();
  const saving = creating.isLoading || updating.isLoading;

  function openPanel(next?: NonNullable<typeof panel>) {
    const defaultOwners = owners.filter((owner) => owner.label === lookups?.defaults?.deal_owners);
    const defaultOwner = defaultOwners.length === 1 ? defaultOwners[0] : undefined;
    setDraft(next?.mode === 'create' ? {
      ...emptyForm,
      owner: defaultOwner?.label ?? emptyForm.owner,
      ownerId: typeof defaultOwner?.id === 'number' ? defaultOwner.id : null,
      source: lookups?.defaults?.lead_sources ?? emptyForm.source,
      stage: lookups?.defaults?.pipeline_stages ?? emptyForm.stage,
    } : undefined);
    setPanel(next);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!panel || panel.mode === 'view' || saving) return;
    if (panel.mode === 'create' && (!form.company.trim() || !form.value.trim())) {
      return toast.error('Company and deal value are required');
    }
    const payload = toPayload(form);
    if (payload.Amount !== null && (!Number.isSafeInteger(payload.Amount) || payload.Amount < 0 || payload.Amount > 2147483647)) {
      return toast.error('Enter a whole deal amount between 0 and 2,147,483,647');
    }
    const probability = Number(form.prob);
    if (!Number.isFinite(probability) || probability < 0 || probability > 100) {
      return toast.error('Win probability must be between 0 and 100');
    }
    try {
      if (panel.mode === 'create') {
        await createDeal(payload).unwrap();
        if (sourceDemoId) {
          await updateDemoRequest({ id: sourceDemoId, Status: 'Converted' }).unwrap().catch(() => {});
          setSourceDemoId(null);
        }
        setPage(1);
      } else if (record) {
        const original = toPayload(toForm(record));
        const changes: Partial<DealPayload> = Object.fromEntries(
          Object.entries(payload).filter(([key, value]) => value !== original[key as keyof DealPayload]),
        );
        if (Object.keys(changes).length) await updateDeal({ ...changes, id: record.id }).unwrap();
      }
      toast.success(panel.mode === 'edit' ? 'Deal updated' : 'Deal added to pipeline');
      openPanel();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not save deal'));
    }
  }

  async function handleConfirmDelete() {
    const deal = dealToDelete;
    if (!deal || deleting.isLoading) return;
    try {
      await deleteDeal(deal.id).unwrap();
      if (selectedId === deal.id) openPanel();
      if (isList && rows.length === 1 && page > 1) setPage(page - 1);
      toast.success('Deal deleted');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not delete deal'));
    }
  }

  async function handleExport() {
    try {
      const csv = await exportDeals(filters).unwrap();
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'sales_pipeline_deals_export.csv';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not export deals'));
    }
  }

  function dealActions(deal: Deal) {
    const label = deal.Deal_Id || deal.Account_Name || String(deal.id);
    return (
      <div className="inline-flex items-center gap-1">
        <ActionTooltip label="View Deal">
          <button type="button" aria-label={`View ${label}`} disabled={saving} onClick={() => openPanel({ mode: 'view', id: deal.id })} className="p-1 text-slate-500 hover:text-[#6222cc]"><Eye className="h-3.5 w-3.5" /></button>
        </ActionTooltip>
        <ActionTooltip label="Edit Deal">
          <button type="button" aria-label={`Edit ${label}`} disabled={saving} onClick={() => openPanel({ mode: 'edit', id: deal.id })} className="p-1 text-slate-500 hover:text-[#6222cc]"><Pencil className="h-3.5 w-3.5" /></button>
        </ActionTooltip>
        <ActionTooltip label="Delete Deal">
          <button type="button" aria-label={`Delete ${label}`} disabled={saving || deleting.isLoading} onClick={() => setDealToDelete(deal)} className="p-1 text-slate-500 hover:text-red-700"><Trash2 className="h-3.5 w-3.5" /></button>
        </ActionTooltip>
      </div>
    );
  }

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
          {cameFromDemo && (
            <Button type="button" variant="outline" size="sm" onClick={() => window.location.assign('/growth/demo-requests')} className="h-9 text-xs gap-1.5 bg-white border-purple-200 text-[#6222cc] hover:bg-purple-50">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Demo Requests
            </Button>
          )}
          {cameFromLead && (
            <Button type="button" variant="outline" size="sm" onClick={() => window.location.assign('/growth/lead-enquiry-management')} className="h-9 text-xs gap-1.5 bg-white border-purple-200 text-[#6222cc] hover:bg-purple-50">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Leads
            </Button>
          )}
          <Button type="button" size="sm" disabled={saving} onClick={() => openPanel({ mode: 'create' })} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New Deal
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleExport}
            disabled={exporting.isLoading || invalidDateRange || searchInput.trim() !== search}
            className="h-9 text-xs gap-1.5 bg-white">
            <Download className="h-3.5 w-3.5" /> {exporting.isLoading ? 'Exporting…' : 'Export CSV'}
          </Button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Pipeline Value', tip: 'Sum of deal values across all open pipeline stages', value: metrics && currency.format(metrics.total_pipeline_value), icon: Handshake, bg: 'from-[#eff6ff] to-[#dbeafe]/60 border-blue-100/80', iconText: 'text-blue-600' },
          { label: 'Active Deals', tip: 'Number of deals currently open in the pipeline', value: metrics?.active_deals, icon: Target, bg: 'from-[#ecfdf5] to-[#d1fae5]/60 border-emerald-100/80', iconText: 'text-emerald-600' },
          { label: 'Weighted Value', tip: 'Expected revenue weighted by each deal win probability', value: metrics && currency.format(metrics.weighted_value), icon: BarChart3, bg: 'from-[#fffbeb] to-[#fef3c7]/60 border-amber-100/80', iconText: 'text-amber-600' },
          { label: 'Expected Closure (This Quarter)', tip: 'Total value of deals expected to close this quarter', value: metrics && currency.format(metrics.expected_closure_this_qtr), icon: Calendar, bg: 'from-[#f5f3ff] to-[#ede9fe]/70 border-purple-100/80', iconText: 'text-purple-600' },
          { label: 'Deals Won (YTD)', tip: 'Deals closed-won year to date', value: metrics?.deals_won_ytd, icon: Trophy, bg: 'from-[#fff1f2] to-[#ffe4e6]/60 border-rose-100/80', iconText: 'text-rose-600' },
        ].map((k, idx) => (
          <ActionTooltip key={k.label} label={k.tip}>
            <div tabIndex={0} className={cn('h-full rounded-[20px] border bg-gradient-to-br p-4 flex flex-col justify-between gap-2.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-md min-w-0', k.bg, idx === 4 && 'col-span-2 sm:col-span-1')}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600 leading-snug">{k.label}</span>
                <div className={cn('h-8 w-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs', k.iconText)}>
                  <k.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight tabular-nums tracking-tight break-words">{k.value ?? '—'}</div>
            </div>
          </ActionTooltip>
        ))}
      </div>

      {kpi.isError && <p role="alert" className="text-xs text-red-700">Could not load pipeline metrics.</p>}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <h2 className="text-sm font-bold text-slate-900">Sales Pipeline Funnel</h2>
          {metrics?.sales_pipeline_funnel.stages.map((stage) => (
            <ActionTooltip key={stage.key} label={`${stage.label}: ${stage.count} deals (${stage.percentage}%)`}>
              <div tabIndex={0} className="space-y-1 rounded-md hover:bg-slate-50 p-1">
                <div className="flex justify-between gap-2 text-xs text-slate-700"><span>{stage.label}</span><span>{stage.count} ({stage.percentage}%)</span></div>
                <div className="h-1.5 rounded bg-slate-100"><div className="h-full rounded bg-violet-500" style={{ width: `${Math.min(100, stage.percentage)}%` }} /></div>
              </div>
            </ActionTooltip>
          ))}
        </section>
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <h2 className="text-sm font-bold text-slate-900">Pipeline by Product</h2>
          {metrics?.pipeline_by_product.breakdown.map((product) => (
            <ActionTooltip key={product.product} label={`${product.product}: ${currency.format(product.value)} (${product.percentage}%)`}>
              <div tabIndex={0} className="flex justify-between gap-2 text-xs text-slate-700 rounded-md hover:bg-slate-50 px-1 py-0.5">
                <span>{product.product}</span><span>{currency.format(product.value)} ({product.percentage}%)</span>
              </div>
            </ActionTooltip>
          ))}
          {metrics?.pipeline_by_product.breakdown.length === 0 && <p className="text-xs text-slate-500">No deals match the current filters.</p>}
        </section>
        <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <h2 className="text-sm font-bold text-slate-900">Key Insights</h2>
          <ul className="space-y-2 text-xs text-slate-700">
            <ActionTooltip label="Percentage of closed deals that were won"><li tabIndex={0} className="flex items-center gap-2 rounded-md hover:bg-slate-50 px-1 py-0.5"><TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> Win Rate <strong>{metrics ? `${metrics.key_insights.win_rate}%` : '—'}</strong></li></ActionTooltip>
            <ActionTooltip label="Average days from deal creation to close"><li tabIndex={0} className="flex items-center gap-2 rounded-md hover:bg-slate-50 px-1 py-0.5"><Clock className="h-3.5 w-3.5 text-[#6222cc]" /> Avg. Sales Cycle <strong>{metrics ? `${metrics.key_insights.avg_sales_cycle_days} days` : '—'}</strong></li></ActionTooltip>
            <ActionTooltip label="Average monetary value per deal"><li tabIndex={0} className="flex items-center gap-2 rounded-md hover:bg-slate-50 px-1 py-0.5"><IndianRupee className="h-3.5 w-3.5 text-indigo-600" /> Avg. Deal Size <strong>{metrics ? currency.format(metrics.key_insights.avg_deal_size) : '—'}</strong></li></ActionTooltip>
          </ul>
        </section>
      </div>

      {/* Bottom Kanban / List Card */}
      <div className={cn(panel ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', panel && 'hidden lg:block lg:col-span-7')}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100">
          <div className="flex items-center gap-4 text-xs font-semibold overflow-x-auto max-w-full whitespace-nowrap">
            {TABS.map(({ key, label }) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => { setTab(key); setPage(1); }}
                className={cn('pb-2.5 border-b-2 cursor-pointer shrink-0', tab === key ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}>
                {label}{board.currentData?.tab_counts[key] === undefined ? '' : ` (${board.currentData.tab_counts[key]})`}
              </button>
            ))}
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
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input aria-label="Search deals" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search deals…" className="h-9 pl-8 text-xs" />
          </div>
          <select aria-label="Product filter" value={productFilter} onChange={(e) => { setProductFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border bg-white px-2 text-xs">
            <option value="">Product: All</option>
            {products.map(({ id, label }) => <option key={id} value={`id:${id}`}>{label}</option>)}
            {legacyProducts.map((name) => <option key={name} value={`name:${name}`}>{name} (product name)</option>)}
          </select>
          <select aria-label="Stage filter" value={stageFilter} onChange={(e) => { setStageFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border bg-white px-2 text-xs">
            <option value="">Stage: All</option>
            {stageOptions.map((stage) => <option key={stage}>{stage}</option>)}
          </select>
          <label className="flex items-center gap-1 text-xs">Closing from <Input type="date" className="h-9 w-auto text-xs" value={fromDate} max={toDate || undefined}
            onChange={(e) => { setFromDate(e.target.value); setPage(1); }} /></label>
          <label className="flex items-center gap-1 text-xs">Closing to <Input type="date" className="h-9 w-auto text-xs" value={toDate} min={fromDate || undefined}
            onChange={(e) => { setToDate(e.target.value); setPage(1); }} /></label>
          {(fromDate || toDate) && <Button variant="ghost" size="sm" onClick={() => { setFromDate(''); setToDate(''); setPage(1); }}>Clear dates</Button>}
          {invalidDateRange && <p role="alert" className="text-xs text-red-700">End date must be on or after the start date.</p>}
        </div>

        {viewMode !== 'forecast' && <BulkAssignmentBar resource="deals" assigneeLabel="Deal owner" selection={bulkSelection} assign={bulkAssign} pending={assigning} disabled={bulkLoading} showSelectAll={viewMode === 'pipeline'} />}

        {viewMode === 'pipeline' && (
          <>
            {(board.isError || board.isFetching) && <p role="status" className="text-xs text-slate-500">{board.isError ? 'Could not load the pipeline.' : 'Loading deals…'}</p>}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-5">
              {stages.map((stage, index) => (
                <section key={stage.stage} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <div className={cn('border-b p-3', STAGE_COLORS[index % STAGE_COLORS.length])}>
                    <h3 className="text-xs font-bold">{stage.stage} ({stage.count})</h3>
                    <p className="text-sm font-bold">{currency.format(stage.total_amount)}</p>
                  </div>
                  <div className="space-y-2 p-2">
                    {stage.deals.map((deal) => (
                      <article key={deal.id} className="space-y-1.5 rounded-xl border bg-white p-2.5 text-xs">
                        <Checkbox {...bulkSelection.row(deal.id, deal.Deal_Id || deal.Account_Name || String(deal.id))} />
                        <div className="flex items-center gap-2 font-bold"><Building2 className="h-4 w-4 shrink-0 text-slate-500" />{deal.Account_Name || deal.Deal_Name || deal.Deal_Id}</div>
                        {productName(deal) && <p className="text-slate-600">{productName(deal)}</p>}
                        <p className="font-semibold">{deal.Amount === null ? '—' : currency.format(deal.Amount)}{deal.Deal_Probablity && ` · ${deal.Deal_Probablity.replace('%', '')}%`}</p>
                        {dealActions(deal)}
                      </article>
                    ))}
                    {!stage.deals.length && <p className="px-1 text-xs text-slate-500">No deals</p>}
                  </div>
                </section>
              ))}
            </div>
          </>
        )}

        {isList && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead><tr className="border-b text-slate-600">
                  <th scope="col" className="px-2"><Checkbox {...bulkSelection.all} /></th>
                  {['Company', 'Product', 'Stage', 'Owner', 'Deal Value', 'Probability', 'Actions'].map((label) => <th key={label} className="px-2 py-2.5">{label}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {(listState.isError || listState.isFetching || !rows.length) && (
                    <tr><td colSpan={8} role="status" className="p-4 text-center text-slate-500">
                      {listState.isError ? 'Could not load deals.' : listState.isFetching ? 'Loading deals…' : 'No deals found.'}
                    </td></tr>
                  )}
                  {rows.map((deal) => (
                    <tr key={deal.id} className="hover:bg-slate-50">
                      <td className="px-2" onClick={(event) => event.stopPropagation()}><Checkbox {...bulkSelection.row(deal.id, deal.Deal_Id || deal.Account_Name || String(deal.id))} /></td>
                      <td className="px-2 py-2.5 font-semibold">{deal.Account_Name || deal.Deal_Name || deal.Deal_Id}</td>
                      <td className="px-2 py-2.5">{productName(deal) || '—'}</td>
                      <td className="px-2 py-2.5">{deal.Deal_Stage || '—'}</td>
                      <td className="px-2 py-2.5">{deal.Deal_Owner || '—'}</td>
                      <td className="px-2 py-2.5">{deal.Amount === null ? '—' : currency.format(deal.Amount)}</td>
                      <td className="px-2 py-2.5">{deal.Deal_Probablity ? `${deal.Deal_Probablity.replace('%', '')}%` : '—'}</td>
                      <td className="px-2 py-2.5">{dealActions(deal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs text-slate-500">
              <span>{rows.length ? (unpaginated ? 1 : offset + 1) : 0}–{rows.length ? (unpaginated ? rows.length : offset + rows.length) : 0} of {count} deals</span>
              <div className="flex items-center gap-2">
                {!hasFilters && !search && <Button type="button" variant="ghost" size="sm" onClick={() => { setShowAll(!showAll); setPage(1); }}>{showAll ? 'Use pagination' : 'Show all deals'}</Button>}
                {!unpaginated && <>
                  <Button type="button" variant="outline" size="sm" disabled={page === 1 || list.isFetching} onClick={() => setPage(page - 1)}>Previous</Button>
                  <Button type="button" variant="outline" size="sm" disabled={offset + DEAL_PAGE_SIZE >= count || list.isFetching} onClick={() => setPage(page + 1)}>Next</Button>
                </>}
              </div>
            </div>
          </>
        )}

        {viewMode === 'forecast' && (
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="mb-3 text-sm font-bold">Revenue Forecast</h2>
            {!metrics && <p role="status" className="text-xs text-slate-500">{kpi.isError ? 'Could not load forecast.' : 'Loading forecast…'}</p>}
            {metrics && <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div><dt>Expected Closure This Quarter</dt><dd className="font-bold">{currency.format(metrics.expected_closure_this_qtr)}</dd></div>
              <div><dt>Weighted Pipeline Value</dt><dd className="font-bold">{currency.format(metrics.weighted_value)}</dd></div>
              <div><dt>Next Quarter Forecast</dt><dd className="font-bold">{currency.format(metrics.key_insights.forecast_next_qtr)}</dd></div>
            </dl>}
          </section>
        )}
      </div>

      {panel && (
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-purple-100/80 bg-gradient-to-r from-[#f5f0ff] via-[#f9f6ff] to-white px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6222cc] text-white shadow-xs">
                <Handshake className="h-4 w-4" aria-hidden />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 truncate">{panelTitle}</h2>
                <p className="text-xs text-slate-500 truncate">{record?.Deal_Id || 'Configure deal details, value, and stage'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#6222cc] text-white">
                {form.stage}
              </span>
              <button
                type="button"
                disabled={saving} onClick={() => openPanel()}
                aria-label="Close deal panel"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {panel.mode !== 'create' && !record ? (
            <p role="status" className="p-5 text-xs text-slate-500">{detail.isError ? 'Could not load deal.' : 'Loading deal…'}</p>
          ) : <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
            <fieldset disabled={saving || panel.mode === 'view'} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label htmlFor="deal-deal-opportunity-title" className="font-semibold text-slate-700 block mb-1">Deal / Opportunity Title</label>
                <Input id="deal-deal-opportunity-title"
                  value={form.dealTitle}
                  onChange={(e) => setDraft({ ...form, dealTitle: e.target.value })}
                  placeholder="e.g. Annual Campus Suite License"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="deal-company-account" className="font-semibold text-slate-700 block mb-1">Company / Account<span aria-hidden="true" className="text-red-600"> *</span></label>
                <Input id="deal-company-account"
                  required={panel.mode === 'create'}
                  value={form.company}
                  onChange={(e) => setDraft({ ...form, company: e.target.value })}
                  placeholder="e.g. ABC Public School"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="deal-contact-person" className="font-semibold text-slate-700 block mb-1">Contact Person</label>
                <Input id="deal-contact-person"
                  value={form.contactName}
                  onChange={(e) => setDraft({ ...form, contactName: e.target.value })}
                  placeholder="e.g. Ms. Priya Sharma"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="deal-contact-email" className="font-semibold text-slate-700 block mb-1">Contact Email</label>
                <Input id="deal-contact-email"
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setDraft({ ...form, contactEmail: e.target.value })}
                  placeholder="priya@abcschool.in"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="deal-product" className="font-semibold text-slate-700 block mb-1">Product</label>
                <WritableSelect
                  id="deal-product"
                  allowCustom={false}
                  value={form.productId === null ? form.product : String(form.productId)}
                  onChange={(value) => {
                    const product = products.find((item) => String(item.id) === value);
                    setDraft({ ...form, product: product?.label ?? value, productId: product ? Number(product.id) : null });
                  }}
                  placeholder="Search product..."
                  options={[
                    ...products.map(({ id, label }) => ({ value: String(id), label })),
                    ...(form.productId !== null && !products.some((item) => Number(item.id) === form.productId)
                      ? [{ value: String(form.productId), label: form.product || String(form.productId) }]
                      : []),
                    ...(form.productId === null && form.product ? [{ value: form.product, label: form.product }] : []),
                  ]}
                  inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="deal-pipeline-stage" className="font-semibold text-slate-700 block mb-1">Pipeline Stage<span aria-hidden="true" className="text-red-600"> *</span></label>
                <WritableSelect
                  id="deal-pipeline-stage"
                  required
                  allowCustom={false}
                  value={form.stage}
                  onChange={(value) => setDraft({ ...form, stage: value })}
                  placeholder="Search stage..."
                  options={[...new Set([...stageOptions, form.stage].filter(Boolean))]}
                  inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="deal-deal-value" className="font-semibold text-slate-700 block mb-1">Deal Value<span aria-hidden="true" className="text-red-600"> *</span></label>
                <Input id="deal-deal-value"
                  required={panel.mode === 'create'}
                  type="number" min={0} step={1} max={2147483647}
                  value={form.value}
                  onChange={(e) => setDraft({ ...form, value: e.target.value })}
                  placeholder="Amount in INR"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="deal-win-probability" className="font-semibold text-slate-700 block mb-1">Win Probability (%)</label>
                <Input id="deal-win-probability"
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={form.prob}
                  onChange={(e) => setDraft({ ...form, prob: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="deal-expected-close-date" className="font-semibold text-slate-700 block mb-1">Expected Close Date</label>
                <Input id="deal-expected-close-date"
                  type="date"
                  value={form.closeDate}
                  onChange={(e) => setDraft({ ...form, closeDate: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="deal-deal-owner" className="font-semibold text-slate-700 block mb-1">Deal Owner</label>
                <WritableSelect
                  id="deal-deal-owner"
                  allowCustom={false}
                  value={form.ownerId != null ? String(form.ownerId) : (form.owner ? 'legacy' : '')}
                  onChange={(value) => {
                    const owner = owners.find((user) => String(user.id) === value);
                    setDraft({ ...form, owner: owner?.label ?? '', ownerId: typeof owner?.id === 'number' ? owner.id : null });
                  }}
                  placeholder="Search owner..."
                  options={[
                    ...owners
                      .filter((owner) => !lookups?.growth?.deal_owners || lookups.growth.deal_owners.includes(owner.label) || owner.id === form.ownerId)
                      .map((owner) => ({
                        value: String(owner.id),
                        label: `${owner.label}${owners.filter((other) => other.label === owner.label).length > 1 ? ` (#${owner.id})` : ''}`,
                      })),
                    ...(form.owner && !form.ownerId ? [{ value: 'legacy', label: `${form.owner} (legacy owner)` }] : []),
                    ...(form.ownerId && !owners.some((owner) => owner.id === form.ownerId)
                      ? [{ value: String(form.ownerId), label: form.owner || `User #${form.ownerId}` }]
                      : []),
                  ]}
                  inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="deal-lead-source" className="font-semibold text-slate-700 block mb-1">Lead Source</label>
                <WritableSelect
                  id="deal-lead-source"
                  allowCustom={false}
                  value={form.source}
                  onChange={(value) => setDraft({ ...form, source: value })}
                  placeholder="Search source..."
                  options={Array.from(new Set([...lookupSources, form.source].filter(Boolean)))}
                  inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                />
              </div>
            </fieldset>

            <div>
              <label htmlFor="deal-deal-notes-next-steps" className="font-semibold text-slate-700 block mb-1">Deal Notes / Next Steps</label>
              <textarea id="deal-deal-notes-next-steps"
                disabled={saving || panel.mode === 'view'}
                value={form.notes}
                onChange={(e) => setDraft({ ...form, notes: e.target.value })}
                placeholder="Key decision criteria, next meeting, pricing terms..."
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => openPanel()} className="border-purple-200 text-[#6222cc]">
                {panel.mode === 'view' ? 'Close' : 'Cancel'}
              </Button>
              {panel.mode !== 'view' && <Button type="submit" disabled={saving || deleting.isLoading} size="sm" className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                {saving ? 'Saving…' : panel.mode === 'edit' ? 'Save Changes' : 'Create Deal'}
              </Button>}
            </div>
          </form>}
        </div>
      )}
      </div>
      <ConfirmDeleteDialog
        isOpen={Boolean(dealToDelete)}
        onClose={() => setDealToDelete(undefined)}
        onConfirm={handleConfirmDelete}
        loading={deleting.isLoading}
        title="Delete Deal"
        description={dealToDelete ? `Are you sure you want to delete deal "${dealToDelete.Deal_Id || dealToDelete.Deal_Name || dealToDelete.id}"? This action cannot be undone.` : undefined}
      />
    </div>
  );
}
