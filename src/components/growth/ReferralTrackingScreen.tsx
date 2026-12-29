'use client';

import React, { useEffect, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Share2,
  Users,
  CheckCircle2,
  Calendar,
  Handshake,
  Gift,
  Award,
  Plus,
  Download,
  Search,
  Eye,
  Pencil,
  Trash2,
  Trophy,
  Crown,
  Building2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ActionTooltip } from './ActionTooltip';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { WritableSelect } from '@/components/ui/WritableSelect';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useGetLeadsLookupsQuery } from '@/service/api/leadsApi';
import {
  REFERRAL_PAGE_SIZE, useReferralPageQuery, useAllReferralsQuery, useSearchReferralsQuery,
  useReferralOptionsQuery, useFilterReferralsQuery, useReferralKPIQuery, useReferralDashboardQuery, useReferralDetailQuery,
  useCreateReferralMutation, useUpdateReferralMutation, useDeleteReferralMutation,
  useExportReferralsMutation, type Referral, type ReferralPayload,
} from '@/service/api/referralTrackingApi';

const SOURCES = ['Partner', 'Customer', 'Employee', 'Other'];
const STATUSES = ['Submitted', 'Contacted', 'Qualified', 'Demo Scheduled', 'Proposal Sent', 'Converted', 'Rejected', 'Expired'];
const CHART_COLORS = ['#7c3aed', '#3b82f6', '#16a34a', '#d97706', '#db2777'];
const rowAction = 'inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-600 focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-50';
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

const emptyForm = {
  company: '', contact: '', contactEmail: '', contactPhone: '', product: '', productId: null as number | null,
  referrer: '', referrerId: null as number | null, source: '', date: '', status: '', dealValue: '', reward: '', payoutDate: '', notes: '',
};

function getProductId(referral: Referral) {
  return typeof referral.Product_Id === 'object' ? referral.Product_Id?.id ?? null : referral.Product_Id;
}

function getProductName(referral: Referral) {
  return referral.Product || (typeof referral.Product_Id === 'object' ? referral.Product_Id?.Product_Name : '') || '';
}

function toForm(record: Referral): typeof emptyForm {
  return {
    company: record.Referred_Company ?? '', contact: record.Referred_Name ?? '',
    contactEmail: record.Referred_Email ?? '', contactPhone: record.Referred_Phone ?? '',
    product: getProductName(record), productId: getProductId(record), referrer: record.Referrer_Name ?? '', referrerId: record.Referrer_Id ?? null,
    source: record.Referrer_Type, status: record.Status, date: record.Referred_Date ?? '',
    dealValue: record.Deal_Value ?? '', reward: record.Reward_Amount ?? '', payoutDate: record.Payout_Date ?? '', notes: record.Notes ?? '',
  };
}

function toPayload(form: typeof emptyForm): ReferralPayload {
  return {
    Referred_Company: form.company.trim() || null, Referred_Name: form.contact.trim() || null,
    Referred_Email: form.contactEmail.trim() || null, Referred_Phone: form.contactPhone.trim() || null,
    Product: form.product || null, Product_Id: form.productId, Referrer_Name: form.referrer.trim() || null,
    Referrer_Id: form.referrerId, Referrer_Type: form.source, Status: form.status, Referred_Date: form.date || null,
    Deal_Value: form.dealValue || null, Reward_Amount: form.reward || null, Payout_Date: form.payoutDate || null, Notes: form.notes.trim() || null,
  };
}

function errorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'status' in error) {
    if (error.status === 'FETCH_ERROR') return 'Could not reach the server. Check your connection and try again.';
    if (error.status === 401) return 'Your session has expired. Sign in again.';
    if (error.status === 403) return 'You do not have permission to perform this action.';
  }
  if (error && typeof error === 'object' && 'data' in error && error.data && typeof error.data === 'object') {
    return Object.entries(error.data).map(([key, value]) => key === 'detail' || key === 'Error'
      ? String(value) : `${key}: ${String(value)}`).join(', ') || fallback;
  }
  return fallback;
}

export function ReferralTrackingScreen() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [status, setStatus] = useState('');
  const [payoutStatus, setPayoutStatus] = useState<'' | 'paid' | 'unpaid'>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [panel, setPanel] = useState<{ mode: 'create' } | { mode: 'view' | 'edit'; id: number }>();
  const [draft, setDraft] = useState<typeof emptyForm>();
  const [saveError, setSaveError] = useState('');
  const [newOther, setNewOther] = useState(false);
  const [referralToDelete, setReferralToDelete] = useState<Referral>();

  useEffect(() => {
    const nextSearch = searchInput.trim();
    if (nextSearch === search) return;
    const timer = window.setTimeout(() => {
      setSearch(nextSearch);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, search]);

  const lookups = useGetLeadsLookupsQuery().data;
  const growthLookups = lookups?.growth;
  const sourceChoices = growthLookups?.referrer_types ?? SOURCES;
  const statusChoices = growthLookups?.referral_statuses ?? STATUSES;
  const productQuery = useReferralOptionsQuery('Product', { refetchOnMountOrArgChange: true });
  const products = productQuery.currentData ?? [];
  const { data: allReferrals = [] } = useAllReferralsQuery();
  const productOptions = products.map(({ id, label }) => ({ key: `id:${id}`, label }));
  const legacyProducts = [...new Set(allReferrals.filter((record) => getProductId(record) === null)
    .map(getProductName).filter(Boolean))];
  const lookupSources = [...new Set([...sourceChoices, ...allReferrals.map((record) => record.Referrer_Type).filter(Boolean)])];
  const statusOptions = [...new Set([...statusChoices, ...allReferrals.map((record) => record.Status).filter(Boolean)])];
  const productId = productFilter.startsWith('id:') ? Number(productFilter.slice(3)) : undefined;
  const productName = productFilter.startsWith('name:') ? productFilter.slice(5) : undefined;
  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);
  const hasDateRange = Boolean(fromDate && toDate && !invalidDateRange);
  const scope = {
    search: search || undefined,
    payout_status: payoutStatus || undefined, Product_Id: productId, Product: productName, Referrer_Type: sourceFilter || undefined,
    fromdate: hasDateRange ? fromDate : undefined, todate: hasDateRange ? toDate : undefined,
  };
  const filters = { ...scope, Status: status || undefined };
  const hasFilters = Boolean(productFilter || sourceFilter || status || payoutStatus || hasDateRange);
  const paginated = useReferralPageQuery(page, { skip: Boolean(search) || hasFilters });
  const searched = useSearchReferralsQuery({ search, page }, { skip: !search || hasFilters });
  const filtered = useFilterReferralsQuery({ ...filters, search: search || undefined, page }, { skip: !hasFilters });
  const list = hasFilters ? filtered : search ? searched : paginated;
  const rows = list.currentData?.results ?? [];
  const count = list.currentData?.count ?? 0;
  const offset = (page - 1) * REFERRAL_PAGE_SIZE;
  const kpi = useReferralKPIQuery(scope);
  const dashboard = useReferralDashboardQuery(scope);
  const summary = kpi.currentData;
  const analytics = dashboard.currentData;
  const selectedId = panel && 'id' in panel ? panel.id : undefined;
  const detail = useReferralDetailQuery(selectedId ?? 0, { skip: selectedId === undefined });
  const record = detail.currentData;
  const form = draft ?? (record ? toForm(record) : emptyForm);
  const source = form.source;
  const fromMaster = source === 'Partner' || source === 'Customer' || source === 'Employee';
  const referrers = useReferralOptionsQuery(panel && panel.mode !== 'view' && fromMaster ? source : skipToken, {
    refetchOnMountOrArgChange: true,
  });
  const names = (referrers.currentData ?? []).map(({ id, label }) => ({
    id, label, display: label + ' (#' + id + ')',
  }));
  const unchangedLegacyName = panel?.mode === 'edit' && !record?.Referrer_Id &&
    record?.Referrer_Type === form.source && record.Referrer_Name === form.referrer;
  const otherNames = [...new Set(allReferrals
    .filter(row => row.Referrer_Type === 'Other' && row.Referrer_Name?.trim())
    .map(row => row.Referrer_Name!.trim()))].sort();
  const savedName = record?.Referrer_Type === form.source ? record.Referrer_Name : null;
  if (form.source === 'Other' && savedName && !otherNames.includes(savedName)) otherNames.push(savedName);
  const referrerValue = form.source === 'Other'
    ? newOther ? 'new' : form.referrer ? 'name:' + form.referrer : ''
    : form.referrerId ?? (form.referrer ? 'legacy' : '');
  const canRecordPayout = form.status === 'Converted' && Number(form.reward) > 0;
  const invalidPayout = Boolean(form.payoutDate) && !canRecordPayout;
  const requiredMark = panel && panel.mode !== 'view'
    ? <span aria-hidden="true" className="text-red-600"> *</span>
    : null;
  const [create, createState] = useCreateReferralMutation();
  const [update, updateState] = useUpdateReferralMutation();
  const [remove, removeState] = useDeleteReferralMutation();
  const [exportCsv, exportState] = useExportReferralsMutation();
  const saving = createState.isLoading || updateState.isLoading;

  function closePanel() {
    setPanel(undefined);
    setDraft(undefined);
  }

  function openPanel(next: NonNullable<typeof panel>) {
    setNewOther(false);
    setSaveError('');
    setDraft(next.mode === 'create' ? emptyForm : undefined);
    setPanel(next);
  }

  function changeStatus(value: string) {
    setStatus(value);
    setPage(1);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!panel || panel.mode === 'view' || saving || invalidPayout) return;
    setSaveError('');
    if (fromMaster && !form.referrerId && !unchangedLegacyName) {
      setSaveError('Choose a referrer from the matching suggestions.');
      return;
    }
    const payload = toPayload(form);
    try {
      if (panel.mode === 'create') {
        await create(payload).unwrap();
        setPage(1);
      } else if (record) {
        const original = toPayload(toForm(record));
        const changes = Object.fromEntries(Object.entries(payload).filter(([field, value]) =>
          value !== original[field as keyof ReferralPayload]));
        if (payload.Referrer_Type !== original.Referrer_Type) {
          changes.Referrer_Id = payload.Referrer_Id;
          changes.Referrer_Name = payload.Referrer_Name;
        }
        if (Object.keys(changes).length) await update({ ...changes, id: record.id }).unwrap();
      }
      toast.success(panel.mode === 'edit' ? 'Referral updated' : 'Referral added');
      closePanel();
    } catch (error) {
      setSaveError(errorMessage(error, 'Could not save referral. Check the details and try again.'));
    }
  }

  async function handleConfirmDelete() {
    const row = referralToDelete;
    if (!row || removeState.isLoading) return;
    try {
      await remove(row.id).unwrap();
      if (selectedId === row.id) closePanel();
      if (rows.length === 1 && page > 1) setPage(page - 1);
      toast.success('Referral deleted');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not delete referral'));
    }
  }

  async function handleExport() {
    try {
      const csv = await exportCsv({ ...filters, search: search || undefined }).unwrap();
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'referral_tracking_export.csv';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not export referrals'));
    }
  }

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
          <Button type="button" size="sm" disabled={saving} onClick={() => openPanel({ mode: 'create' })} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Add Referral
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleExport} disabled={exportState.isLoading || invalidDateRange || searchInput.trim() !== search} className="h-9 text-xs gap-1.5 bg-white">
            <Download className="h-3.5 w-3.5" /> {exportState.isLoading ? 'Exporting…' : 'Export CSV'}
          </Button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Referrals', tip: 'Total referrals tracked across all sources', value: summary?.cards.find((card) => card.key === 'total_referrals')?.value, icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60 border-blue-100/80', iconText: 'text-blue-600' },
          { label: 'Qualified', tip: 'Referrals that passed initial qualification', value: summary?.cards.find((card) => card.key === 'qualified_referrals')?.value, icon: CheckCircle2, bg: 'from-[#ecfdf5] to-[#d1fae5]/60 border-emerald-100/80', iconText: 'text-emerald-600' },
          { label: 'Demos Scheduled', tip: 'Referred leads with a scheduled product demo', value: summary?.cards.find((card) => card.key === 'demo_scheduled_referrals')?.value, icon: Calendar, bg: 'from-[#fffbeb] to-[#fef3c7]/60 border-amber-100/80', iconText: 'text-amber-600' },
          { label: 'Converted (Won)', tip: 'Referrals that resulted in a closed-won deal', value: summary?.cards.find((card) => card.key === 'converted_referrals')?.value, icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70 border-purple-100/80', iconText: 'text-purple-600' },
          { label: 'Referral Revenue', tip: 'Total deal revenue generated by converted referrals', value: summary?.cards.find((card) => card.key === 'referral_revenue')?.value, icon: Gift, bg: 'from-[#fff1f2] to-[#ffe4e6]/60 border-rose-100/80', iconText: 'text-rose-600' },
          { label: 'Recorded Payouts', tip: 'Total referral rewards with a recorded payout date (paid or scheduled)', value: summary?.cards.find((card) => card.key === 'rewards_paid')?.value, icon: Award, bg: 'from-[#eef2ff] to-[#e0e7ff]/60 border-indigo-100/80', iconText: 'text-[#6222cc]' },
        ].map((k) => (
          <ActionTooltip key={k.label} label={k.tip}>
            <div tabIndex={0} className={cn('h-full rounded-[20px] border bg-gradient-to-br p-4 flex flex-col justify-between gap-2.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-md min-w-0', k.bg)}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600 leading-snug">{k.label}</span>
                <div className={cn('h-8 w-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs', k.iconText)}>
                  <k.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight tabular-nums tracking-tight break-words">{k.value === undefined ? '—' : k.icon === Gift || k.icon === Award ? currency.format(k.value) : k.value.toLocaleString('en-IN')}</div>
            </div>
          </ActionTooltip>
        ))}
      </div>

      {/* Middle 3 Cards: Funnel + Source Donut + Top Referrers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Referral Funnel</div>
          {(analytics?.referral_funnel ?? []).map((stage, index) => (
            <ActionTooltip key={stage.key} label={`${stage.label}: ${stage.count} referrals`}>
              <div tabIndex={0} className="space-y-1 rounded-md hover:bg-slate-50 p-1">
                <div className="flex justify-between text-xs text-slate-700"><span>{stage.label}</span><span>{stage.count}</span></div>
                <div className="h-1.5 rounded bg-slate-100">
                  <div className="h-full rounded" style={{
                    backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                    width: `${analytics?.total_referrals ? (stage.count / analytics.total_referrals) * 100 : 0}%`,
                  }} />
                </div>
              </div>
            </ActionTooltip>
          ))}
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Referrals by Source</div>
          {analytics?.referrals_by_source.breakdown.map((source, index) => (
            <ActionTooltip key={source.source} label={`${source.source}: ${source.count} referrals (${source.percentage}%)`}>
              <div tabIndex={0} className="flex items-center gap-2 text-xs text-slate-700 rounded-md hover:bg-slate-50 px-1 py-0.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                <span className="flex-1">{source.source}</span>
                <span>{source.count} ({source.percentage}%)</span>
              </div>
            </ActionTooltip>
          ))}
          {analytics?.referrals_by_source.breakdown.length === 0 && <p className="text-xs text-slate-500">No referrals in this scope.</p>}
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-[#6222cc]" /> {hasDateRange ? 'Top Referrers (Selected Dates)' : 'Top Referrers (This Quarter)'}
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
              {analytics?.top_referrers.length === 0 && <tr><td colSpan={5} className="py-2 text-slate-500">No referrers in this period.</td></tr>}
              {analytics?.top_referrers.map((tr) => (
                <tr key={tr.rank}>
                  <td className="py-1.5">{tr.rank <= 3 ? <Crown className="h-3.5 w-3.5 text-amber-500" /> : tr.rank}</td>
                  <td className="py-1.5 font-semibold text-slate-800">{tr.referrer_name}{tr.referrer_type && ` (${tr.referrer_type})`}</td>
                  <td className="py-1.5 text-center font-semibold">{tr.referrals}</td>
                  <td className="py-1.5 text-center">{tr.conversions}</td>
                  <td className="py-1.5 text-right font-semibold text-slate-900">{currency.format(tr.rewards)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(kpi.isError || dashboard.isError) && <p role="alert" className="text-xs text-red-700">Could not load {kpi.isError && dashboard.isError ? 'referral KPIs or analytics' : kpi.isError ? 'referral KPIs' : 'referral analytics'}.</p>}

      {/* Table Card + Optional Right Side Panel */}
      <div className={cn(panel ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', panel && 'hidden lg:block lg:col-span-7')}>
        <div className="flex items-center gap-4 border-b border-slate-100 text-xs font-semibold overflow-x-auto max-w-full whitespace-nowrap">
          {[
            { value: '', label: 'All Referrals', count: summary?.total_referrals },
            { value: 'Qualified', label: 'Qualified', count: summary?.qualified_referrals },
            { value: 'Demo Scheduled', label: 'Demo', count: summary?.demo_scheduled_referrals },
            { value: 'Proposal Sent', label: 'Proposal', count: summary?.proposal_sent_referrals },
            { value: 'Converted', label: 'Converted', count: summary?.converted_referrals },
          ].map((tab) => (
            <button key={tab.value} type="button" aria-pressed={status === tab.value} onClick={() => changeStatus(tab.value)}
              className={cn('pb-2.5 border-b-2 cursor-pointer shrink-0', status === tab.value ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500')}>
              {tab.label}{tab.count === undefined ? '' : ` (${tab.count})`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input aria-label="Search referrals" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search by Referrer, Company, Contact or Referral ID..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select aria-label="Product filter" value={productFilter} onChange={(e) => { setProductFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="">Product: All</option>
            {productOptions.map((product) => <option key={product.key} value={product.key}>{product.label}</option>)}
            {legacyProducts.map((name) => <option key={name} value={`name:${name}`}>{name} (product name)</option>)}
          </select>
          <select aria-label="Referral source filter" value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="">Referral Source: All</option>
            {lookupSources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Status filter" value={status} onChange={(e) => changeStatus(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="">Status: All</option>
            {[...new Set([...statusOptions, 'Demo Scheduled', 'Proposal Sent'])].map((value) => <option key={value}>{value}</option>)}
          </select>
          <select aria-label="Payout status" value={payoutStatus}
            onChange={(event) => { setPayoutStatus(event.target.value as typeof payoutStatus); setPage(1); }}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs">
            <option value="">All payouts</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
          <label className="flex items-center gap-1 text-xs">From <Input type="date" className="h-9 w-auto text-xs" value={fromDate} max={toDate || undefined}
            onChange={(e) => { setFromDate(e.target.value); setPage(1); }} /></label>
          <label className="flex items-center gap-1 text-xs">To <Input type="date" className="h-9 w-auto text-xs" value={toDate} min={fromDate || undefined}
            onChange={(e) => { setToDate(e.target.value); setPage(1); }} /></label>
          {(fromDate || toDate) && <Button variant="ghost" size="sm" onClick={() => { setFromDate(''); setToDate(''); setPage(1); }}>Clear dates</Button>}
          {invalidDateRange && <p role="alert" className="text-xs text-red-700">End date must be on or after the start date.</p>}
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
                <th className="min-w-33 py-2.5 px-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(list.isError || list.isFetching || !rows.length) && (
                <tr><td colSpan={12} className="p-4 text-center text-slate-500" role="status">
                  {list.isError ? 'Could not load referrals.' : list.isFetching ? 'Loading referrals…' : 'No referrals found.'}
                </td></tr>
              )}
              {!list.isError && rows.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-2 text-slate-500">{offset + idx + 1}</td>
                    <td className="py-3 px-2 font-semibold text-[#521cb0] whitespace-nowrap">{r.Referral_ID ?? '—'}</td>
                    <td className="py-3 px-2 font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-2"><Building2 className="h-4 w-4 text-slate-600" /> {r.Referred_Company ?? '—'}</span>
                    </td>
                    <td className="py-3 px-2 text-slate-700">{r.Referred_Name ?? '—'}</td>
                    <td className="py-3 px-2"><span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', 'bg-indigo-100 text-indigo-700')}>{getProductName(r) || '—'}</span></td>
                    <td className="py-3 px-2 font-medium text-slate-800">{r.Referrer_Name ?? '—'}</td>
                    <td className="py-3 px-2"><span className={cn('px-2 py-0.5 rounded-md text-[10px] font-semibold', 'bg-purple-100 text-purple-700')}>{r.Referrer_Type ?? '—'}</span></td>
                    <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{r.Referred_Date ?? '—'}</td>
                    <td className="py-3 px-2">
                      <span className={cn(
                        'px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                        r.Status === 'Converted' && 'bg-emerald-50 text-emerald-700',
                        r.Status === 'Demo Scheduled' && 'bg-sky-50 text-sky-700',
                        r.Status === 'Proposal Sent' && 'bg-amber-50 text-amber-700',
                        r.Status === 'Qualified' && 'bg-emerald-50 text-emerald-700',
                      )}>
                        {r.Status ?? '—'}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-900 whitespace-nowrap">{r.Deal_Value === null ? '—' : currency.format(Number(r.Deal_Value))}</td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-800 whitespace-nowrap">{r.Reward_Amount == null ? '—' : currency.format(Number(r.Reward_Amount))}
                      {r.Payout_Date && (() => {
                        const isFuture = r.Payout_Date.slice(0, 10) > new Date().toLocaleDateString('sv-SE');
                        return (
                          <div className={cn('text-[10px]', isFuture ? 'text-amber-700' : 'text-emerald-700')}>
                            {isFuture ? `Scheduled ${r.Payout_Date}` : `Paid ${r.Payout_Date}`}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <div className="inline-flex w-max items-center gap-1">
                        <ActionTooltip label="View Referral">
                          <button type="button" aria-label={`View ${r.Referral_ID}`} disabled={saving} onClick={() => openPanel({ mode: 'view', id: r.id })} className={cn(rowAction, 'hover:bg-violet-50 hover:text-[#6222cc]')}><Eye className="size-[18px]" /></button>
                        </ActionTooltip>
                        <ActionTooltip label="Edit Referral">
                          <button type="button" aria-label={`Edit ${r.Referral_ID}`} disabled={saving} onClick={() => openPanel({ mode: 'edit', id: r.id })} className={cn(rowAction, 'hover:bg-violet-50 hover:text-[#6222cc]')}><Pencil className="size-[18px]" /></button>
                        </ActionTooltip>
                        <ActionTooltip label="Delete Referral">
                          <button type="button" aria-label={`Delete ${r.Referral_ID}`} disabled={removeState.isLoading || saving} onClick={() => setReferralToDelete(r)} className={cn(rowAction, 'hover:bg-red-50 hover:text-red-700')}><Trash2 className="size-[18px]" /></button>
                        </ActionTooltip>
                      </div>
                    </td>
                  </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>{rows.length ? offset + 1 : 0}–{rows.length ? offset + rows.length : 0} of {count} referrals</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 1 || list.isFetching} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={offset + REFERRAL_PAGE_SIZE >= count || list.isFetching} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </div>

      {panel && (
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-purple-100/80 bg-gradient-to-r from-[#f5f0ff] via-[#f9f6ff] to-white px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6222cc] text-white shadow-xs">
                <Share2 className="h-4 w-4" aria-hidden />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 truncate">{panel.mode === 'create' ? 'Add Referral' : panel.mode === 'edit' ? 'Edit Referral' : 'Referral Details'}</h2>
                <p className="text-xs text-slate-500 truncate">{record ? record.Referral_ID : 'Enter referrer, customer, and payout details'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {form.status && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#6222cc] text-white">
                {form.status}
              </span>}
              <button
                type="button"
                onClick={closePanel} disabled={saving}
                aria-label="Close referral panel"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {panel.mode !== 'create' && !record ? (
            <p role="status" className="p-5 text-xs text-slate-500">{detail.isError ? 'Could not load referral.' : 'Loading referral…'}</p>
          ) : <form onSubmit={handleSave} onChange={() => setSaveError('')} className="p-5 space-y-4 text-xs">
            <fieldset disabled={panel.mode === 'view' || saving} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <legend className="mb-2 font-semibold text-violet-800">Referrer information</legend>
              <div>
                <label htmlFor="referral-referral-source" className="font-semibold text-slate-700 block mb-1">Referral Source{requiredMark}</label>
                <WritableSelect
                  id="referral-referral-source"
                  required
                  allowCustom={false}
                  value={form.source}
                  onChange={(value) => {
                    setNewOther(false);
                    setDraft({ ...form, source: value, referrer: '', referrerId: null });
                  }}
                  placeholder="Search source..."
                  options={[...new Set([...sourceChoices, form.source].filter(Boolean))]}
                  inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="referral-referrer-name" className="font-semibold text-slate-700 block mb-1">Referrer Name{requiredMark}</label>
                <WritableSelect
                  id="referral-referrer-name"
                  required
                  pattern=".*\S.*"
                  disabled={!form.source}
                  allowCustom={!fromMaster}
                  value={fromMaster ? (form.referrerId != null ? String(form.referrerId) : form.referrer) : form.referrer}
                  options={fromMaster
                    ? names.map((item) => ({ value: String(item.id), label: item.display }))
                    : otherNames.map((name) => ({ value: name, label: name }))}
                  onChange={(value) => {
                    if (!fromMaster) {
                      setDraft({ ...form, referrer: value, referrerId: null });
                      return;
                    }
                    const match = names.find(
                      (item) =>
                        String(item.id) === value ||
                        item.label.toLowerCase() === value.trim().toLowerCase() ||
                        item.display.toLowerCase() === value.trim().toLowerCase()
                    );
                    setDraft({ ...form, referrer: match?.label ?? value, referrerId: match?.id ?? null });
                  }}
                  placeholder={form.source ? 'Search or select referrer name...' : 'Select a source first'}
                  inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                />
                {fromMaster && panel.mode !== 'view' && <>
                  {referrers.isError ? <p role="alert">Could not load referrers. <button type="button" className="underline" onClick={() => referrers.refetch()}>Retry</button></p>
                    : referrers.isFetching ? <p role="status">Loading referrers…</p>
                    : null}
                </>}
              </div>
              <div>
                <label htmlFor="referral-referral-date" className="font-semibold text-slate-700 block mb-1">Referral Date{requiredMark}</label>
                <Input id="referral-referral-date" required
                  type="date"
                  value={form.date}
                  onChange={(e) => setDraft({ ...form, date: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <h3 className="sm:col-span-2 font-semibold text-violet-800">Referred customer</h3>
              <div>
                <label htmlFor="referral-referred-company" className="font-semibold text-slate-700 block mb-1">Referred Company{requiredMark}</label>
                <Input id="referral-referred-company" required pattern=".*\S.*"
                  value={form.company}
                  onChange={(e) => setDraft({ ...form, company: e.target.value })}
                  placeholder="e.g. ABC Public School"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="referral-contact-person" className="font-semibold text-slate-700 block mb-1">Contact Person{requiredMark}</label>
                <Input id="referral-contact-person" required pattern=".*\S.*"
                  value={form.contact}
                  onChange={(e) => setDraft({ ...form, contact: e.target.value })}
                  placeholder="e.g. Ms. Priya Sharma"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="referral-contact-email" className="font-semibold text-slate-700 block mb-1">Contact Email{requiredMark}</label>
                <Input id="referral-contact-email"
                  type="email"
                  required
                  value={form.contactEmail}
                  onChange={(e) => setDraft({ ...form, contactEmail: e.target.value })}
                  placeholder="priya@abcschool.in"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="referral-contact-phone" className="font-semibold text-slate-700 block mb-1">Contact Phone{requiredMark}</label>
                <Input id="referral-contact-phone"
                  type="tel"
                  required
                  pattern=".*\S.*"
                  value={form.contactPhone}
                  onChange={(e) => setDraft({ ...form, contactPhone: e.target.value })}
                  placeholder="+91 98400 12345"
                  className="h-9 text-xs"
                />
              </div>
              <h3 className="sm:col-span-2 font-semibold text-violet-800">Business information</h3>
              <div>
                <label htmlFor="referral-product-edition" className="font-semibold text-slate-700 block mb-1">Product / Edition{requiredMark}</label>
                <WritableSelect
                  id="referral-product-edition"
                  required
                  allowCustom={false}
                  value={form.productId != null ? String(form.productId) : ''}
                  onChange={(value) => {
                    const product = products.find((item) => String(item.id) === value);
                    setDraft({ ...form, product: product?.label ?? value, productId: product ? Number(product.id) : null });
                  }}
                  placeholder={form.productId === null && form.product
                    ? panel.mode === 'view' ? form.product : `Search product (previously ${form.product})`
                    : 'Search product...'}
                  options={[
                    ...products.map((product) => ({ value: String(product.id), label: product.label })),
                    ...(form.productId !== null && !products.some((item) => Number(item.id) === form.productId)
                      ? [{ value: String(form.productId), label: form.product || String(form.productId) }]
                      : []),
                  ]}
                  inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                />
                {productQuery.isError && <p role="alert">Could not load products. <button type="button" className="underline" onClick={() => productQuery.refetch()}>Retry</button></p>}
              </div>
              <div>
                <label htmlFor="referral-stage-status" className="font-semibold text-slate-700 block mb-1">Stage / Status{requiredMark}</label>
                <WritableSelect
                  id="referral-stage-status"
                  required
                  allowCustom={false}
                  value={form.status}
                  onChange={(value) => setDraft({ ...form, status: value })}
                  placeholder="Search status..."
                  options={[...new Set([...statusChoices, form.status].filter(Boolean))]}
                  inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="referral-expected-deal-value" className="font-semibold text-slate-700 block mb-1">Expected Deal Value</label>
                <Input id="referral-expected-deal-value"
                  type="number" min="0" step="0.01"
                  value={form.dealValue}
                  onChange={(e) => setDraft({ ...form, dealValue: e.target.value })}
                  placeholder="Amount in INR"
                  className="h-9 text-xs"
                />
              </div>
              <h3 className="sm:col-span-2 font-semibold text-violet-800">Reward information</h3>
              <div className="sm:col-span-2">
                <label htmlFor="referral-reward-payout-on-conversion" className="font-semibold text-slate-700 block mb-1">Reward / Payout (on Conversion){requiredMark}</label>
                <Input id="referral-reward-payout-on-conversion"
                  type="number" required min={form.payoutDate ? '0.01' : '0'} step="0.01"
                  value={form.reward}
                  onChange={(e) => setDraft({ ...form, reward: e.target.value })}
                  placeholder="Amount in INR"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label htmlFor="referral-payout-date" className="font-semibold text-slate-700 block mb-1">Payout Date</label>
                <Input id="referral-payout-date" type="date" value={form.payoutDate}
                  disabled={!canRecordPayout && !form.payoutDate}
                  aria-invalid={invalidPayout}
                  aria-describedby={panel.mode !== 'view' && !canRecordPayout ? 'referral-payout-help' : undefined}
                  onChange={(event) => setDraft({ ...form, payoutDate: event.target.value })} className="h-9 text-xs" />
                {panel.mode !== 'view' && !canRecordPayout && (
                  <p id="referral-payout-help" className={cn('mt-1', invalidPayout ? 'text-red-700' : 'text-slate-600')}>
                    {invalidPayout ? 'Clear the payout date or select Converted and enter a reward above ₹0.' :
                      'To record a payout, select Converted and enter a reward above ₹0.'}
                  </p>
                )}
              </div>
            </fieldset>

            <div>
              <label htmlFor="referral-referral-notes" className="font-semibold text-slate-700 block mb-1">Referral Notes</label>
              <textarea id="referral-referral-notes"
                disabled={panel.mode === 'view' || saving}
                value={form.notes}
                onChange={(e) => setDraft({ ...form, notes: e.target.value })}
                placeholder="Context about the referral, introduction notes, payout terms..."
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20"
              />
            </div>

            {saveError && <p role="alert" className="break-words text-red-700">{saveError}</p>}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={closePanel} disabled={saving} className="h-10 px-5 text-sm border-purple-200 text-[#6222cc]">
                {panel.mode === 'view' ? 'Close' : 'Cancel'}
              </Button>
              {panel.mode !== 'view' && <Button type="submit" disabled={saving || removeState.isLoading || invalidPayout} className="h-10 px-5 text-sm bg-[#6222cc] hover:bg-[#521cb0] text-white">
                {saving ? 'Saving…' : panel.mode === 'edit' ? 'Save Changes' : 'Add Referral'}
              </Button>}
            </div>
          </form>}
        </div>
      )}
      </div>
      <ConfirmDeleteDialog
        isOpen={Boolean(referralToDelete)}
        onClose={() => setReferralToDelete(undefined)}
        onConfirm={handleConfirmDelete}
        loading={removeState.isLoading}
        title="Delete Referral"
        description={referralToDelete ? `Are you sure you want to delete referral "${referralToDelete.Referral_ID}"? This action cannot be undone.` : undefined}
      />
    </div>
  );
}
