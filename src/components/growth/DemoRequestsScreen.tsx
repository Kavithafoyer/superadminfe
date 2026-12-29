'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar,
  Users,
  CalendarCheck,
  PlayCircle,
  Handshake,
  XCircle,
  Plus,
  Download,
  Search,
  Eye,
  Edit3,
  Trash2,
  MoreVertical,
  Building2,
  Globe,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  X,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WritableSelect } from '@/components/ui/WritableSelect';
import { ActionTooltip } from './ActionTooltip';
import { Checkbox } from '@/components/ui/checkbox';
import { BulkAssignmentBar, useBulkAssignment } from './BulkAssignment';
import { useBulkAssignGrowthRecordsMutation } from '@/service/api/growthBulkAssignmentApi';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  useGetDemoRequestsKPIQuery,
  useGetDemoRequestsPaginatedQuery,
  useGetDemoRequestsListWithoutPaginationQuery,
  useSearchDemoRequestsQuery,
  useFilterDemoRequestsQuery,
  useGetDemoRequestByIdQuery,
  useCreateDemoRequestMutation,
  useUpdateDemoRequestMutation,
  useDeleteDemoRequestMutation,
  downloadDemoRequestsExportCsv,
  type DemoRequestRecord,
  type DemoRequestFilterPayload,
} from '@/service/api/demoRequestsApi';
import { useGetLeadOwnersDropdownQuery, useGetLeadProductDropdownQuery, useGetLeadsLookupsQuery } from '@/service/api/leadsApi';

type PanelMode = 'closed' | 'create' | 'view' | 'edit';

const STATUS_OPTIONS = ['New', 'Scheduled', 'Completed', 'Converted', 'Cancelled / No-show'];

const PRODUCT_TONES: Record<string, string> = {
  'Pegatto Education': 'bg-purple-100 text-purple-700',
  'Pegatto IT': 'bg-sky-100 text-sky-700',
  'Pegatto Retail': 'bg-emerald-100 text-emerald-700',
  'Pegatto Real Estate': 'bg-amber-100 text-amber-700',
  'Pegatto People': 'bg-pink-100 text-pink-700',
};

function getProductLabel(d: DemoRequestRecord) {
  if (d.Product) return d.Product;
  if (d.Product_Id && typeof d.Product_Id === 'object' && d.Product_Id.Product_Name) {
    return d.Product_Id.Product_Name;
  }
  return '—';
}

function getSpecialistLabel(d: DemoRequestRecord) {
  if (!d.Assigned_Specialist) return 'Unassigned';
  if (typeof d.Assigned_Specialist === 'object') {
    const full = [d.Assigned_Specialist.first_name, d.Assigned_Specialist.last_name].filter(Boolean).join(' ').trim();
    return full || d.Assigned_Specialist.username || `User #${d.Assigned_Specialist.id}`;
  }
  return `User #${d.Assigned_Specialist}`;
}

const EMPTY_FORM = {
  company: '',
  city: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  product: '',
  productId: undefined as number | undefined,
  source: '',
  demoDate: '',
  demoTime: '',
  demoMode: '',
  assignedSpecialistId: undefined as number | undefined,
  status: '',
  notes: '',
};

export function DemoRequestsScreen() {
  const [tab, setTab] = useState('All');
  const [recordToDelete, setRecordToDelete] = useState<DemoRequestRecord>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [specialistFilter, setSpecialistFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [panelMode, setPanelMode] = useState<PanelMode>('closed');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [isExporting, setIsExporting] = useState(false);
  const [cameFromLead, setCameFromLead] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') !== 'create') return;
    setCameFromLead(Boolean(params.get('leadId')));
    const prodIdParam = params.get('productId');
    const specIdParam = params.get('specialistId');
    setSelectedId(null);
    setForm({
      ...EMPTY_FORM,
      company: params.get('company') || '',
      contactName: params.get('contactName') || '',
      contactEmail: params.get('contactEmail') || '',
      contactPhone: params.get('contactPhone') || '',
      product: params.get('product') || '',
      productId: prodIdParam && !Number.isNaN(Number(prodIdParam)) ? Number(prodIdParam) : undefined,
      source: params.get('source') || '',
      assignedSpecialistId: specIdParam && !Number.isNaN(Number(specIdParam)) ? Number(specIdParam) : undefined,
      status: 'Scheduled',
      notes: params.get('notes') || '',
    });
    setPanelMode('create');
  }, []);

  // Dropdown lookup queries
  const productDropdownQuery = useGetLeadProductDropdownQuery();
  const leadsLookupsQuery = useGetLeadsLookupsQuery();
  const growthLookups = leadsLookupsQuery.data?.growth;
  const specialistsQuery = useGetLeadOwnersDropdownQuery();
  const statusOptions = growthLookups?.demo_statuses ?? STATUS_OPTIONS;
  const demoModes = growthLookups?.demo_modes ?? ['Online Video Call', 'On-Site Visit', 'Recorded Walkthrough'];
  const demoSlots = growthLookups?.demo_slots ?? ['10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'];

  const allDemosForOptionsQuery = useGetDemoRequestsListWithoutPaginationQuery();

  const dropdownFilterParams: DemoRequestFilterPayload | undefined = useMemo(() => {
    const payload: DemoRequestFilterPayload = {};
    if (productFilter !== 'All') {
      const matched = (productDropdownQuery.data ?? []).find((p) => p.label === productFilter);
      if (matched?.id) payload.Product_Id = matched.id;
      else payload.Product = productFilter;
    }
    if (sourceFilter !== 'All') payload.Request_Source = sourceFilter;
    if (specialistFilter) payload.Assigned_Specialist = Number(specialistFilter);
    if (statusFilter !== 'All') payload.Status = statusFilter;
    if (fromDate && toDate) {
      payload.fromdate = fromDate;
      payload.todate = toDate;
    }
    return Object.keys(payload).length > 0 ? payload : undefined;
  }, [productFilter, productDropdownQuery.data, sourceFilter, specialistFilter, statusFilter, fromDate, toDate]);

  const filterPayload: DemoRequestFilterPayload = useMemo(() => {
    const payload: DemoRequestFilterPayload = { page, ...(dropdownFilterParams || {}) };
    if (tab !== 'All') payload.Status = tab;
    if (search.trim()) payload.search = search.trim();
    return payload;
  }, [page, dropdownFilterParams, tab, search]);

  const hasSearch = search.trim().length > 0;
  const hasDropdownFilter = Boolean(dropdownFilterParams);
  const useFilterApi = hasDropdownFilter || tab !== 'All';
  const useSearchApi = hasSearch && !useFilterApi;

  // DemoRequest backend queries
  const summaryParams = hasSearch ? { ...dropdownFilterParams, search: search.trim() } : dropdownFilterParams;
  const kpiQuery = useGetDemoRequestsKPIQuery(summaryParams);
  const paginatedQuery = useGetDemoRequestsPaginatedQuery({ page }, { skip: hasSearch || useFilterApi });
  const searchQuery = useSearchDemoRequestsQuery({ search: search.trim(), page }, { skip: !useSearchApi });
  const filterQuery = useFilterDemoRequestsQuery(filterPayload, { skip: !useFilterApi });
  const detailQuery = useGetDemoRequestByIdQuery(selectedId!, { skip: !selectedId || panelMode !== 'view' });

  // Mutations
  const [createDemoRequest, { isLoading: isCreating }] = useCreateDemoRequestMutation();
  const [updateDemoRequest, { isLoading: isUpdating }] = useUpdateDemoRequestMutation();
  const [deleteDemoRequest, { isLoading: isDeleting }] = useDeleteDemoRequestMutation();

  const activeListQuery = useSearchApi ? searchQuery : useFilterApi ? filterQuery : paginatedQuery;
  const demos: DemoRequestRecord[] = activeListQuery.currentData?.results ?? [];
  const totalCount = activeListQuery.currentData?.count ?? demos.length;
  const [bulkAssign, { isLoading: assigning }] = useBulkAssignGrowthRecordsMutation();
  const bulkLoading = activeListQuery.isFetching || activeListQuery.isError;
  const bulkSelection = useBulkAssignment(demos.map((record) => record.id),
    JSON.stringify([page, tab, filterPayload]), bulkLoading || assigning);
  const optionDemos = allDemosForOptionsQuery.data ?? demos;

  const productOptions = useMemo(() => {
    const seen = new Map<string, number | undefined>();
    for (const p of productDropdownQuery.data ?? []) {
      seen.set(p.label, typeof p.id === 'number' ? p.id : undefined);
    }
    for (const d of optionDemos) {
      const label = getProductLabel(d);
      if (label && label !== '—' && !seen.has(label)) {
        seen.set(label, typeof d.Product_Id === 'number' ? d.Product_Id : d.Product_Id?.id);
      }
    }
    return Array.from(seen.entries()).map(([label, id]) => ({ label, id }));
  }, [productDropdownQuery.data, optionDemos]);

  useEffect(() => {
    if (panelMode !== 'create' || !productOptions.length) return;
    if (form.productId && !form.product) {
      const byId = productOptions.find((p) => p.id === form.productId);
      if (byId) setForm((prev) => ({ ...prev, product: byId.label }));
    } else if (form.product) {
      const byLabel = productOptions.find((p) => p.label.toLowerCase() === form.product.trim().toLowerCase());
      if (byLabel && (byLabel.label !== form.product || byLabel.id !== form.productId)) {
        setForm((prev) => ({ ...prev, product: byLabel.label, productId: byLabel.id ?? prev.productId }));
      }
    }
  }, [panelMode, productOptions, form.productId, form.product]);

  const sourceOptions = useMemo(() => {
    const fromLookups = growthLookups?.request_sources ?? [];
    const fromDemos = optionDemos.map((d) => d.Request_Source).filter(Boolean);
    return Array.from(new Set([...fromLookups, ...fromDemos]));
  }, [growthLookups?.request_sources, optionDemos]);

  const specialistOptions = useMemo(() => {
    return (specialistsQuery.data ?? []).flatMap(({ id, label }) =>
      typeof id === 'number' ? [{ id, name: label }] : []);
  }, [specialistsQuery.data]);

  const selectedDemo = useMemo(
    () => detailQuery.currentData || demos.find((d) => d.id === selectedId) || null,
    [detailQuery.data, demos, selectedId]
  );

  const kpi = kpiQuery.currentData;
  const cancelledCount = kpi?.cancelled_requests ?? 0;
  const hasNextPage = Boolean(activeListQuery.currentData?.next) || (demos.length > 0 && page * 10 < totalCount);

  const openCreatePanel = () => {
    setForm(EMPTY_FORM);
    setPanelMode('create');
  };

  const openViewPanel = (demo: DemoRequestRecord) => {
    setSelectedId(demo.id);
    setPanelMode('view');
  };

  const openEditPanel = (demo: DemoRequestRecord) => {
    setSelectedId(demo.id);
    const prodLabel = getProductLabel(demo);
    const prodId = typeof demo.Product_Id === 'number' ? demo.Product_Id : demo.Product_Id?.id;
    const specId = typeof demo.Assigned_Specialist === 'number' ? demo.Assigned_Specialist : demo.Assigned_Specialist?.id;
    setForm({
      company: demo.Company_Name || '',
      city: demo.City || '',
      contactName: demo.Contact_Name || '',
      contactEmail: demo.Contact_Email || '',
      contactPhone: demo.Phone_Number || '',
      product: prodLabel === '—' ? '' : prodLabel,
      productId: prodId,
      source: demo.Request_Source || '',
      demoDate: demo.Preferred_Demo_Date ? String(demo.Preferred_Demo_Date).split('T')[0] : '',
      demoTime: demo.Preferred_Time_Slot || '',
      demoMode: demo.Demo_Mode || '',
      assignedSpecialistId: specId,
      status: demo.Status || '',
      notes: demo.Demo_Notes || '',
    });
    setPanelMode('edit');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.contactName.trim()) {
      return toast.error('Company and contact name are required');
    }
    if (!form.contactEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
      return toast.error('Please enter a valid contact email address');
    }
    if (!form.contactPhone.trim() || form.contactPhone.replace(/\D/g, '').length < 10) {
      return toast.error('Please enter a valid phone number (at least 10 digits)');
    }
    if (!form.demoDate) {
      return toast.error('Preferred demo date is required');
    }

    try {
      const matchedProd = productOptions.find((p) => p.label === form.product);
      const payload = {
        Company_Name: form.company.trim(),
        City: form.city.trim() || null,
        Contact_Name: form.contactName.trim(),
        Contact_Email: form.contactEmail.trim(),
        Phone_Number: form.contactPhone.trim(),
        Product: form.product || null,
        Product_Id: form.productId ?? matchedProd?.id ?? null,
        Request_Source: form.source,
        Demo_Mode: form.demoMode,
        Preferred_Demo_Date: form.demoDate,
        Preferred_Time_Slot: form.demoTime,
        Assigned_Specialist: form.assignedSpecialistId ?? null,
        Status: form.status,
        Demo_Notes: form.notes.trim() || null,
      };

      if (panelMode === 'edit' && selectedId) {
        await updateDemoRequest({ id: selectedId, ...payload }).unwrap();
        toast.success('Demo request updated via DemoRequestCRUD API');
      } else {
        await createDemoRequest(payload).unwrap();
        toast.success('Demo request created via DemoRequestCRUD API');
      }
      setPanelMode('closed');
      setForm(EMPTY_FORM);
    } catch (err: any) {
      toast.error(err?.data ? JSON.stringify(err.data) : 'Failed to save demo request');
    }
  };

  const handleQuickStatus = async (demo: DemoRequestRecord, nextStatus: string) => {
    try {
      await updateDemoRequest({ id: demo.id, Status: nextStatus }).unwrap();
      toast.success(`${demo.Demo_Request_ID || demo.Company_Name} marked as "${nextStatus}"`);
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleConvertToDeal = (demo: DemoRequestRecord) => {
    const prodId = typeof demo.Product_Id === 'number' ? demo.Product_Id : demo.Product_Id?.id;
    const rawProd = getProductLabel(demo);
    const prodName = rawProd && rawProd !== '—' ? rawProd : '';
    const specialistId = typeof demo.Assigned_Specialist === 'object' ? demo.Assigned_Specialist?.id : demo.Assigned_Specialist;
    const specialistName = getSpecialistLabel(demo);
    const params = new URLSearchParams({ action: 'create', from: 'demo', demoId: String(demo.id) });
    params.set('dealTitle', demo.Company_Name ? `${demo.Company_Name} Deal` : `${demo.Contact_Name || 'Demo'} Deal`);
    params.set('stage', 'Qualified');
    if (demo.Company_Name) params.set('company', demo.Company_Name);
    if (demo.Contact_Name) params.set('contactName', demo.Contact_Name);
    if (demo.Email) params.set('contactEmail', demo.Email);
    if (prodName) params.set('product', prodName);
    if (prodId) params.set('productId', String(prodId));
    if (demo.Request_Source) params.set('source', demo.Request_Source);
    if (specialistId) params.set('specialistId', String(specialistId));
    if (specialistName && specialistName !== 'Unassigned') params.set('owner', specialistName);
    if (demo.Notes) params.set('notes', demo.Notes);
    window.location.assign(`/growth/sales-pipeline?${params.toString()}`);
  };

  const handleDelete = async (demo: DemoRequestRecord) => {
    try {
      await deleteDemoRequest(demo.id).unwrap();
      toast.success(`Deleted ${demo.Demo_Request_ID || demo.Company_Name}`);
      if (selectedId === demo.id) setPanelMode('closed');
      if (demos.length === 1 && page > 1) setPage(page - 1);
    } catch {
      toast.error('Failed to delete demo request');
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await downloadDemoRequestsExportCsv({
        ...filterPayload,
        search: search.trim() || undefined,
      });
      toast.success('Exported demo requests CSV from DemoRequestExport API');
    } catch {
      toast.error('Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefreshAll = () => {
    kpiQuery.refetch();
    activeListQuery.refetch();
    toast.success('Refreshed demo requests');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Demo Requests</h1>
            <p className="text-xs text-slate-500">Capture, schedule, conduct and track product demos for prospects and customers.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {cameFromLead && (
            <Button type="button" variant="outline" size="sm" onClick={() => window.location.assign('/growth/lead-enquiry-management')} className="h-9 text-xs gap-1.5 bg-white border-purple-200 text-[#6222cc] hover:bg-purple-50">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Leads
            </Button>
          )}
          <Button type="button" size="sm" onClick={openCreatePanel} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New Demo Request
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleExport} disabled={isExporting} className="h-9 text-xs gap-1.5 bg-white">
            <Download className="h-3.5 w-3.5" /> {isExporting ? 'Exporting...' : 'Export'}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleRefreshAll} className="h-9 text-xs gap-1.5 bg-white">
            <RefreshCw className={cn('h-3.5 w-3.5', activeListQuery.isFetching && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {/* 5 Live KPI Cards from DemoRequestKPIAPI */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Demo Requests', tip: 'Total demo requests matching current filters', value: kpi?.total_requests ?? totalCount, icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60 border-blue-100/80', iconText: 'text-blue-600' },
          { label: 'Scheduled', tip: 'Demo sessions with a confirmed date and time slot', value: kpi?.scheduled_requests ?? 0, icon: CalendarCheck, bg: 'from-[#ecfdf5] to-[#d1fae5]/60 border-emerald-100/80', iconText: 'text-emerald-600' },
          { label: 'Completed', tip: 'Product demos that have already been delivered', value: kpi?.completed_requests ?? 0, icon: PlayCircle, bg: 'from-[#fffbeb] to-[#fef3c7]/60 border-amber-100/80', iconText: 'text-amber-600' },
          { label: 'Converted (Won)', tip: 'Demo requests that converted into a won deal', value: kpi?.converted_requests ?? 0, icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70 border-purple-100/80', iconText: 'text-purple-600' },
          { label: 'New Requests', tip: 'Newly submitted demo requests awaiting scheduling', value: kpi?.new_requests ?? 0, icon: FileText, bg: 'from-[#fff1f2] to-[#ffe4e6]/60 border-rose-100/80', iconText: 'text-rose-600' },
        ].map((k, idx) => (
          <ActionTooltip key={k.label} label={k.tip}>
            <div tabIndex={0} className={cn('h-full rounded-[20px] border bg-gradient-to-br p-4 flex flex-col justify-between gap-2.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-md min-w-0', k.bg, idx === 4 && 'col-span-2 sm:col-span-1')}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600 leading-snug">{k.label}</span>
                <div className={cn('h-8 w-8 rounded-xl bg-white/90 flex items-center justify-center shrink-0 shadow-2xs', k.iconText)}>
                  <k.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight tabular-nums tracking-tight">
                {kpiQuery.isLoading ? '—' : Number(k.value).toLocaleString()}
              </div>
            </div>
          </ActionTooltip>
        ))}
      </div>

      {/* Table Card + Optional Right Side Panel */}
      <div className={cn(panelMode !== 'closed' ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
        <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', panelMode !== 'closed' && 'hidden lg:block lg:col-span-7')}>
          <div className="flex items-center gap-4 border-b border-slate-100 text-xs font-semibold overflow-x-auto max-w-full whitespace-nowrap">
            {[
              { id: 'All', label: `All Requests (${kpi?.total_requests ?? totalCount})` },
              { id: 'New', label: `New (${kpi?.new_requests ?? 0})` },
              { id: 'Scheduled', label: `Scheduled (${kpi?.scheduled_requests ?? 0})` },
              { id: 'Completed', label: `Completed (${kpi?.completed_requests ?? 0})` },
              { id: 'Converted', label: `Converted (${kpi?.converted_requests ?? 0})` },
              { id: 'Cancelled', label: `Cancelled / No-show (${cancelledCount})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setTab(t.id); setStatusFilter('All'); setPage(1); }}
                className={cn('pb-2.5 border-b-2 cursor-pointer shrink-0', tab === t.id ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800')}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[220px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by Company, Contact, Email or Request ID..."
                className="pl-8 h-9 text-xs bg-slate-50/70"
              />
            </div>
            <select value={productFilter} onChange={(e) => { setProductFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
              <option value="All">Product: All</option>
              {productOptions.map((p) => <option key={p.label} value={p.label}>{p.label}</option>)}
            </select>
            <select value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
              <option value="All">Source: All</option>
              {sourceOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select aria-label="Specialist filter" value={specialistFilter}
              onChange={(e) => { setSpecialistFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs">
              <option value="">All specialists</option>
              {specialistOptions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setTab('All'); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
              <option value="All">Status: All</option>
              {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} title="From date" className="h-9 w-36 text-xs bg-white" />
            <Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} title="To date" className="h-9 w-36 text-xs bg-white" />
            {(hasDropdownFilter || hasSearch || tab !== 'All') && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setProductFilter('All');
                  setSourceFilter('All');
                  setSpecialistFilter('');
                  setStatusFilter('All');
                  setFromDate('');
                  setToDate('');
                  setTab('All');
                  setPage(1);
                }}
                className="h-9 text-xs"
              >
                Reset
              </Button>
            )}
          </div>

          <BulkAssignmentBar resource="demo-requests" assigneeLabel="Demo specialist" selection={bulkSelection} assign={bulkAssign} pending={assigning} disabled={bulkLoading} />

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th scope="col" className="px-2"><Checkbox {...bulkSelection.all} /></th>
                  <th className="py-2.5 px-2">#</th>
                  <th className="py-2.5 px-2">Request ID</th>
                  <th className="py-2.5 px-2">Prospect / Company</th>
                  <th className="py-2.5 px-2">Contact</th>
                  <th className="py-2.5 px-2">Product Interested</th>
                  <th className="py-2.5 px-2">Source</th>
                  <th className="py-2.5 px-2">Mode</th>
                  <th className="py-2.5 px-2">Demo Date &amp; Time</th>
                  <th className="py-2.5 px-2">Specialist</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeListQuery.isLoading ? (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-slate-500">Loading demo requests...</td>
                  </tr>
                ) : demos.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-slate-500">
                      {activeListQuery.isError ? 'Unable to load demo requests.' : 'No demo requests found.'}
                    </td>
                  </tr>
                ) : (
                  demos.map((d, idx) => {
                    const product = getProductLabel(d);
                    return (
                      <tr
                        key={d.id}
                        onClick={() => openViewPanel(d)}
                        className={cn('hover:bg-slate-50/70 cursor-pointer', selectedId === d.id && panelMode !== 'closed' && 'bg-purple-50/60')}
                      >
                        <td className="px-2" onClick={(event) => event.stopPropagation()}><Checkbox {...bulkSelection.row(d.id, d.Demo_Request_ID || d.Company_Name)} /></td>
                        <td className="py-3 px-2 text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-2 font-semibold text-[#521cb0] whitespace-nowrap">{d.Demo_Request_ID || `DR-${d.id}`}</td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <span className="h-7 w-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                              <Building2 className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="font-semibold text-slate-900">{d.Company_Name}</div>
                              <div className="text-[11px] text-slate-500">{d.City || '—'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <div className="font-semibold text-slate-900">{d.Contact_Name}</div>
                          <div className="text-[11px] text-slate-500">{d.Contact_Email}</div>
                          <div className="text-[11px] text-slate-500">{d.Phone_Number}</div>
                        </td>
                        <td className="py-3 px-2">
                          <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', PRODUCT_TONES[product] || 'bg-indigo-100 text-indigo-700')}>
                            {product}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                            <Globe className="h-3.5 w-3.5 text-[#6222cc]" /> {d.Request_Source}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{d.Demo_Mode}</td>
                        <td className="py-3 px-2 text-slate-700 whitespace-nowrap">
                          <div>{d.Preferred_Demo_Date}</div>
                          <div className="text-[11px] text-slate-500">{d.Preferred_Time_Slot}</div>
                        </td>
                        <td className="py-3 px-2">{getSpecialistLabel(d)}</td>
                        <td className="py-3 px-2">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap',
                              (d.Status === 'Completed' || d.Status === 'Converted') && 'bg-emerald-50 text-emerald-700',
                              d.Status === 'Scheduled' && 'bg-amber-50 text-amber-700',
                              d.Status === 'New' && 'bg-sky-50 text-sky-700',
                              d.Status.toLowerCase().includes('cancel') && 'bg-rose-50 text-rose-700'
                            )}
                          >
                            {(d.Status === 'Completed' || d.Status === 'Converted') && <CheckCircle2 className="h-3 w-3" />}
                            {d.Status === 'Scheduled' && <Clock className="h-3 w-3" />}
                            {d.Status === 'New' && <FileText className="h-3 w-3" />}
                            {d.Status.toLowerCase().includes('cancel') && <XCircle className="h-3 w-3" />}
                            {d.Status}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <ActionTooltip label="View Demo Request">
                              <button type="button" onClick={() => openViewPanel(d)} aria-label="View Demo Request" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-purple-50 hover:text-[#6222cc] cursor-pointer"><Eye className="h-3.5 w-3.5 shrink-0" /></button>
                            </ActionTooltip>
                            <ActionTooltip label="Edit Demo Request">
                              <button type="button" onClick={() => openEditPanel(d)} aria-label="Edit Demo Request" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-purple-50 hover:text-[#6222cc] cursor-pointer"><Edit3 className="h-3.5 w-3.5 shrink-0" /></button>
                            </ActionTooltip>
                            <DropdownMenu>
                              <ActionTooltip label="Quick Actions">
                                <DropdownMenuTrigger
                                  render={
                                    <button type="button" aria-label="Quick Actions" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-purple-50 hover:text-[#6222cc] cursor-pointer" />
                                  }
                                >
                                  <MoreVertical className="h-3.5 w-3.5 shrink-0" />
                                </DropdownMenuTrigger>
                              </ActionTooltip>
                              <DropdownMenuContent align="end" className="w-44 text-xs">
                                <DropdownMenuItem onClick={() => handleQuickStatus(d, 'Scheduled')} disabled={isUpdating} className="cursor-pointer gap-2">
                                  <CalendarCheck className="h-3.5 w-3.5 text-amber-600" /> Mark Scheduled
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleQuickStatus(d, 'Completed')} disabled={isUpdating} className="cursor-pointer gap-2">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Mark Completed
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleConvertToDeal(d)} className="cursor-pointer gap-2">
                                  <Handshake className="h-3.5 w-3.5 text-purple-600" /> Convert to Deal
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleQuickStatus(d, 'Cancelled / No-show')} disabled={isUpdating} className="cursor-pointer gap-2">
                                  <XCircle className="h-3.5 w-3.5 text-rose-600" /> Cancel / No-show
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => setRecordToDelete(d)} disabled={isDeleting} className="cursor-pointer gap-2 text-rose-600 focus:text-rose-600">
                                  <Trash2 className="h-3.5 w-3.5" /> Delete Request
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span>Showing {demos.length} of {totalCount} demo requests (Page {page})</span>
            <div className="flex items-center gap-1.5">
              <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="h-7 text-xs px-2.5">
                Prev
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={!hasNextPage} onClick={() => setPage((p) => p + 1)} className="h-7 text-xs px-2.5">
                Next
              </Button>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE PANEL */}
        {panelMode !== 'closed' && (
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-purple-100/80 bg-gradient-to-r from-[#f5f0ff] via-[#f9f6ff] to-white px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6222cc] text-white shadow-xs">
                  <CalendarCheck className="h-4 w-4" aria-hidden />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900 truncate">
                    {panelMode === 'create' && 'New Demo Request'}
                    {panelMode === 'edit' && 'Edit Demo Request'}
                    {panelMode === 'view' && (selectedDemo?.Company_Name || 'Demo Request Details')}
                  </h2>
                  <p className="text-xs text-slate-500 truncate">
                    {panelMode === 'create' && 'Schedule a new product demo for a prospect'}
                    {panelMode === 'edit' && `Updating ${selectedDemo?.Demo_Request_ID || `#${selectedId}`}`}
                    {panelMode === 'view' && `${selectedDemo?.Demo_Request_ID || ''} • Demo Schedule & Actions`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPanelMode('closed')}
                aria-label="Close demo request panel"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(panelMode === 'create' || panelMode === 'edit') && (
              <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Company / Organization<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <Input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">City / Location</label>
                    <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Contact Name<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <Input required value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Contact Email<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <Input required type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Phone / Mobile<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <Input required type="tel" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Product Interested</label>
                    <WritableSelect
                      aria-label="Product Interested"
                      value={form.product}
                      allowCustom={false}
                      onChange={(value) => {
                        const matched = productOptions.find((p) => p.label === value);
                        setForm({ ...form, product: value, productId: matched?.id });
                      }}
                      placeholder={productDropdownQuery.isLoading ? 'Loading products...' : 'Search product...'}
                      options={Array.from(new Set([...productOptions.map((p) => p.label), form.product].filter(Boolean)))}
                      inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Request Source<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <WritableSelect
                      aria-label="Request Source"
                      required
                      allowCustom={false}
                      value={form.source}
                      onChange={(value) => setForm({ ...form, source: value })}
                      placeholder="Search source..."
                      options={Array.from(new Set([...sourceOptions, form.source].filter(Boolean)))}
                      inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Demo Mode<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <select required value={form.demoMode} onChange={(e) => setForm({ ...form, demoMode: e.target.value })} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                      <option value="">Select demo mode</option>
                      {[...new Set([...demoModes, form.demoMode].filter(Boolean))].map((value) => <option key={value} value={value}>{value}</option>)}
</select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Preferred Demo Date<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <Input required type="date" value={form.demoDate} onChange={(e) => setForm({ ...form, demoDate: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Preferred Time Slot<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <select required value={form.demoTime} onChange={(e) => setForm({ ...form, demoTime: e.target.value })} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                      <option value="">Select time slot</option>
                      {[...new Set([...demoSlots, form.demoTime].filter(Boolean))].map((value) => <option key={value} value={value}>{value}</option>)}
</select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Assigned Specialist</label>
                    <WritableSelect
                      aria-label="Assigned Specialist"
                      allowCustom={false}
                      value={form.assignedSpecialistId != null ? String(form.assignedSpecialistId) : ''}
                      onChange={(value) => setForm({ ...form, assignedSpecialistId: value ? Number(value) : undefined })}
                      placeholder="Search specialist..."
                      options={specialistOptions.map((sp) => ({ value: String(sp.id), label: sp.name }))}
                      inputClassName="h-9 text-xs bg-white border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Status<span aria-hidden="true" className="text-red-600"> *</span></label>
                    <select required value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                      <option value="">Select status</option>
                      {statusOptions.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Demo Agenda / Notes</label>
                  <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20" />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button type="button" variant="outline" size="sm" onClick={() => setPanelMode('closed')} className="border-purple-200 text-[#6222cc]">
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={isCreating || isUpdating} className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                    {isCreating || isUpdating ? 'Saving...' : panelMode === 'edit' ? 'Update Request' : 'Create Request'}
                  </Button>
                </div>
              </form>
            )}

            {panelMode === 'view' && selectedDemo && (
              <div className="p-4 space-y-3 text-xs">
                <div className="space-y-2">
                  {[
                    ['Request ID', selectedDemo.Demo_Request_ID || `DR-${selectedDemo.id}`],
                    ['Company', selectedDemo.Company_Name],
                    ['City', selectedDemo.City || '—'],
                    ['Contact', selectedDemo.Contact_Name],
                    ['Email', selectedDemo.Contact_Email],
                    ['Phone', selectedDemo.Phone_Number],
                    ['Product', getProductLabel(selectedDemo)],
                    ['Source', selectedDemo.Request_Source],
                    ['Demo Mode', selectedDemo.Demo_Mode],
                    ['Date & Time', `${selectedDemo.Preferred_Demo_Date} • ${selectedDemo.Preferred_Time_Slot}`],
                    ['Specialist', getSpecialistLabel(selectedDemo)],
                    ['Status', selectedDemo.Status],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                      <span className="text-slate-500">{k}</span>
                      <span className="font-semibold text-slate-900 text-right">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button size="sm" variant="outline" onClick={() => openEditPanel(selectedDemo)} className="text-xs border-purple-200 text-[#6222cc]">Edit</Button>
                  <Button size="sm" variant="outline" disabled={isUpdating} onClick={() => handleQuickStatus(selectedDemo, 'Completed')} className="text-xs">Mark Completed</Button>
                  <Button size="sm" onClick={() => handleConvertToDeal(selectedDemo)} className="text-xs bg-[#6222cc] text-white">Convert to Deal</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmDeleteDialog
        isOpen={Boolean(recordToDelete)}
        onClose={() => setRecordToDelete(undefined)}
        onConfirm={() => { if (recordToDelete) void handleDelete(recordToDelete); }}
        loading={isDeleting}
        title="Delete Demo Request"
        description={recordToDelete ? `Are you sure you want to delete demo request "${recordToDelete.Demo_Request_ID || recordToDelete.Company_Name}"? This action cannot be undone.` : undefined}
      />
    </div>
  );
}
