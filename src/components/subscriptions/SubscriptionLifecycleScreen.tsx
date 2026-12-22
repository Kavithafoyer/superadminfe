'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  useFilterSubscriptionLifecycleQuery,
  useGetSubscriptionLifecycleKPIQuery,
  useGetSubscriptionLifecycleDetailQuery,
  downloadSubscriptionLifecycleExportCsv,
  useGetProductMasterLookupsQuery,
  useFilterPlansQuery,
  useActivateSubscriptionMutation,
  useChangeSubscriptionPlanMutation,
  useCancelSubscriptionMutation,
  useSuspendSubscriptionMutation,
  useReactivateSubscriptionMutation,
  useUpdateSubscriptionAutoRenewalMutation,
  useGetSubscriptionUsageOverviewQuery,
} from '@/service/api/superAdminService';
import {
  Users,
  CheckCircle2,
  Hourglass,
  Clock,
  TrendingUp,
  Plus,
  Search,
  Download,
  SlidersHorizontal,
  ChevronDown,
  Eye,
  MoreVertical,
  Calendar,
  Building2,
  RefreshCw,
  PauseCircle,
  XCircle,
  ArrowUpRight,
  Check,
  Loader2,
  PlayCircle,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SubscriptionCreateSidePanel } from './SubscriptionCreateSidePanel';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface SubscriptionLifecycleItem {
  id: string;
  subscriptionNo: string;
  tenantCustomer: string;
  tenantCode: string;
  product: string;
  planEdition: string;
  cycle: 'Annual' | 'Monthly';
  startDate: string;
  currentPeriodEnd: string;
  status:
    | 'Active'
    | 'Trial'
    | 'Expiring'
    | 'Renewal Due'
    | 'Grace Period'
    | 'Pending Payment'
    | 'Expired'
    | 'Cancelled'
    | 'Suspended';
  usersLicensed: string;
  priceFormatted: string;
  nextRenewal: string;
  paymentStatus: string;
  autoRenewal: boolean;
  cancellationReason?: string;
  suspensionReason?: string;
}

export function SubscriptionLifecycleScreen() {
  const router = useRouter();

  // Active top tab
  const [activeTab, setActiveTab] = useState<
    'all' | 'active' | 'trial' | 'expiring' | 'renewal_due' | 'cancelled' | 'suspended'
  >('all');

  // Subscriptions State (API-driven only)
  const [subscriptions, setSubscriptions] = useState<SubscriptionLifecycleItem[]>([]);
  const [selectedSubId, setSelectedSubId] = useState<string>('');

  // Filters State
  const [filterProduct, setFilterProduct] = useState('All Products');
  const [filterPlan, setFilterPlan] = useState('All Plans');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [filterCycle, setFilterCycle] = useState('All Cycles');
  const [periodDate, setPeriodDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState<string>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [openActionMenu, setOpenActionMenu] = useState<{
    sub: any;
    top: number;
    left: number;
  } | null>(null);

  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openActionMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setOpenActionMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openActionMenu]);

  // Right details tab (Overview & Usage commented out per request)
  const [detailsTab, setDetailsTab] = useState<'overview' | 'lifecycle' | 'usage' | 'invoices' | 'history'>('lifecycle');
  const [showCreatePlanSide, setShowCreatePlanSide] = useState(true);
  const [editingSubId, setEditingSubId] = useState<string | number | null>(null);

  // Lifecycle Action Modal State
  const [actionModal, setActionModal] = useState<null | 'change_plan' | 'suspend' | 'reactivate' | 'cancel'>(null);
  const [actionReason, setActionReason] = useState('');
  const [selectedNewPlanId, setSelectedNewPlanId] = useState('');

  const hasPlanFilter = filterPlan !== 'All Plans';
  const hasSearch = Boolean(searchQuery.trim());

  const { data: productLookups = [] } = useGetProductMasterLookupsQuery();
  const { data: planLookupsRaw } = useFilterPlansQuery({});
  const planOptions = useMemo(() => {
    const raw = Array.isArray(planLookupsRaw)
      ? planLookupsRaw
      : (planLookupsRaw as any)?.results || (planLookupsRaw as any)?.data || [];
    return Array.isArray(raw) ? raw : [];
  }, [planLookupsRaw]);

  const effectiveStatusFilter =
    activeTab !== 'all'
      ? activeTab
      : filterStatus !== 'All Status'
        ? filterStatus
        : undefined;

  const lifecycleFilterParams = useMemo(
    () => ({
      Product: filterProduct !== 'All Products' ? filterProduct : undefined,
      Plan: filterPlan !== 'All Plans' ? filterPlan : undefined,
      Status: effectiveStatusFilter,
      Billing_Cycle: filterCycle !== 'All Cycles' ? filterCycle : undefined,
      period_date: periodDate || undefined,
      search: searchQuery.trim() || undefined,
      sort_by: sortBy,
      sort_dir: sortDir,
      page: currentPage,
      page_size: rowsPerPage,
    }),
    [filterProduct, filterPlan, effectiveStatusFilter, filterCycle, periodDate, searchQuery, sortBy, sortDir, currentPage, rowsPerPage]
  );

  const handleSortColumn = (field: string) => {
    setSortDir((prevDir) => (sortBy === field ? (prevDir === 'asc' ? 'desc' : 'asc') : 'asc'));
    setSortBy(field);
    setCurrentPage(1);
  };

  const {
    data: lifecycleRes,
    isLoading: isListLoading,
    isFetching: isListFetching,
    refetch: refetchList,
  } = useFilterSubscriptionLifecycleQuery(lifecycleFilterParams, {
    refetchOnMountOrArgChange: true,
  });

  const { data: lifecycleKpi, refetch: refetchLifecycleKpi } = useGetSubscriptionLifecycleKPIQuery(
    {
      Product: filterProduct !== 'All Products' ? filterProduct : undefined,
      Plan: filterPlan !== 'All Plans' ? filterPlan : undefined,
      Billing_Cycle: filterCycle !== 'All Cycles' ? filterCycle : undefined,
      period_date: periodDate || undefined,
      search: searchQuery.trim() || undefined,
    },
    { refetchOnMountOrArgChange: true }
  );

  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    product: true,
    planEdition: true,
    cycle: true,
    startDate: true,
    currentPeriodEnd: true,
    status: true,
  });
  const isSubsBusy = isListLoading || isListFetching;
  const isInitialKpiLoading = isListLoading && !lifecycleKpi && subscriptions.length === 0;

  const [activateSubscription, { isLoading: isActivating }] = useActivateSubscriptionMutation();
  const [changeSubscriptionPlan, { isLoading: isChangingPlan }] = useChangeSubscriptionPlanMutation();
  const [cancelSubscription, { isLoading: isCancelling }] = useCancelSubscriptionMutation();
  const [suspendSubscription, { isLoading: isSuspending }] = useSuspendSubscriptionMutation();
  const [reactivateSubscription, { isLoading: isReactivating }] = useReactivateSubscriptionMutation();
  const [updateAutoRenewal, { isLoading: isUpdatingAutoRenewal }] = useUpdateSubscriptionAutoRenewalMutation();

  const liveRows = useMemo(() => {
    const src = lifecycleRes?.results || lifecycleRes;
    return Array.isArray(src) ? src : [];
  }, [lifecycleRes]);

  useEffect(() => {
    const mapped: SubscriptionLifecycleItem[] = liveRows.map((row: any, idx: number) => {
      const rawStatus = String(
        row.Status_Label || row.Normalized_Status || row.Status || row.status || (row.SubInvoicePaidFlag ? 'Active' : 'Pending')
      );
      const low = rawStatus.toLowerCase();
      const endDateStr = row.End_Date || row.end_date || row.Trial_End_Date || '-';

      let statusNorm: SubscriptionLifecycleItem['status'] = 'Active';
      if (low === 'cancelled') statusNorm = 'Cancelled';
      else if (low === 'suspended') statusNorm = 'Suspended';
      else if (low === 'expired') statusNorm = 'Expired';
      else if (low.includes('grace')) statusNorm = 'Grace Period';
      else if (low.includes('pending')) statusNorm = 'Pending Payment';
      else if (low === 'trial' || Boolean(row.is_trial)) statusNorm = 'Trial';
      else if (low.includes('renewal')) statusNorm = 'Renewal Due';
      else if (low.includes('expir')) statusNorm = 'Expiring';

      return {
        id: String(row.id ?? idx),
        subscriptionNo: row.Subscription_Id || `SUB-${row.id}`,
        tenantCustomer: row.Customer_Name || row.Organization_Name || 'Valued Customer',
        tenantCode: row.Tenant_Code || `TEN-${row.Customer_Id || row.id}`,
        product: row.Product_Name || 'CRM',
        planEdition: row.Plan_Name || 'Professional',
        cycle: String(row.SubscriptionPeriod || row.Plantype || row.Billing_Cycle || '').toLowerCase().includes('month') ? 'Monthly' : 'Annual',
        startDate: row.Start_Date || row.start_date || row.SubscriptionDate || '-',
        currentPeriodEnd: endDateStr,
        status: statusNorm,
        usersLicensed: `Up to ${Number(row.Total_Licensed_Users ?? row.No_Of_Users ?? row.Base_Users ?? 0)}`,
        priceFormatted: `₹${Number(row.SuscriptionAmount || row.Amount || 0).toLocaleString('en-IN')}`,
        nextRenewal: row.Next_Renewal_Date || endDateStr,
        paymentStatus: row.Last_Payment_Status || (row.SubInvoicePaidFlag ? 'Paid' : 'Pending'),
        autoRenewal: row.Auto_Renewal_Flag !== undefined ? Boolean(row.Auto_Renewal_Flag) : Boolean(row.auto_renew),
        cancellationReason: row.Cancellation_Reason || '',
        suspensionReason: row.Suspension_Reason || '',
      };
    });
    setSubscriptions(mapped);
    setSelectedSubId((prev) => (mapped.some((m) => m.id === prev) ? prev : mapped[0]?.id || ''));
  }, [liveRows]);

  const filteredSubscriptions = subscriptions;

  const selectedSub =
    filteredSubscriptions.find((s) => s.id === selectedSubId) ||
    filteredSubscriptions[0] ||
    subscriptions[0];

  const selectedNumericId = selectedSub?.id && /^\d+$/.test(selectedSub.id) ? Number(selectedSub.id) : 0;

  const {
    data: lifecycleDetailRes,
    isLoading: isDetailLoading,
    isFetching: isDetailFetching,
    refetch: refetchDetail,
  } = useGetSubscriptionLifecycleDetailQuery(
    { Subscription_Id: selectedNumericId },
    { skip: !selectedNumericId, refetchOnMountOrArgChange: true }
  );

  const {
    data: usageOverviewRes,
    isLoading: isUsageLoading,
    isFetching: isUsageFetching,
  } = useGetSubscriptionUsageOverviewQuery(
    { Subscription_Id: selectedNumericId },
    { skip: detailsTab !== 'usage' || !selectedNumericId, refetchOnMountOrArgChange: true }
  );

  const detailData = lifecycleDetailRes?.Data;
  const usageOverviewData = usageOverviewRes?.Data || detailData?.usage;
  const selectedSubInvoices = useMemo(
    () => (Array.isArray(detailData?.invoices) ? detailData.invoices : []),
    [detailData]
  );
  const selectedSubHistory = useMemo(
    () => (Array.isArray(detailData?.history) ? detailData.history : []),
    [detailData]
  );
  const availablePlansForSelected = useMemo(() => {
    if (Array.isArray(detailData?.available_plans) && detailData.available_plans.length > 0) {
      return detailData.available_plans;
    }
    return planOptions;
  }, [detailData, planOptions]);

  const kpiStats = useMemo(() => {
    if (lifecycleKpi && typeof lifecycleKpi.total_subscriptions === 'number') {
      const total = lifecycleKpi.total_subscriptions;
      const active = lifecycleKpi.active_count ?? 0;
      const trial = lifecycleKpi.trial_count ?? 0;
      const expiring = lifecycleKpi.expiring_due_count ?? 0;
      const pct = (n: number) => (total > 0 ? ((n / total) * 100).toFixed(1) : '0.0');
      const renewalRate = String(lifecycleKpi.retention_rate ?? '0.0');
      return { total, active, trial, expiring, pct, renewalRate };
    }
    const total = subscriptions.length;
    const active = subscriptions.filter((s) => s.status === 'Active').length;
    const trial = subscriptions.filter((s) => s.status === 'Trial').length;
    const expiring = subscriptions.filter((s) => s.status === 'Expiring' || s.status === 'Renewal Due').length;
    const pct = (n: number) => (total > 0 ? ((n / total) * 100).toFixed(1) : '0.0');
    const renewalRate = total > 0 ? (((total - subscriptions.filter((s) => s.status === 'Cancelled').length) / total) * 100).toFixed(1) : '0.0';
    return { total, active, trial, expiring, pct, renewalRate };
  }, [lifecycleKpi, subscriptions]);

  const handleActivate = async () => {
    if (!selectedNumericId) return;
    try {
      await activateSubscription({ Subscription_Id: selectedNumericId }).unwrap();
      toast.success(`Subscription ${selectedSub?.subscriptionNo} activated`);
      refetchList();
      refetchLifecycleKpi();
      refetchDetail();
    } catch (err: any) {
      toast.error(err?.data?.detail || err?.data?.Error || 'Failed to activate subscription');
    }
  };

  const handleToggleAutoRenewal = async () => {
    if (!selectedNumericId || !selectedSub) return;
    try {
      await updateAutoRenewal({
        Subscription_Id: selectedNumericId,
        Auto_Renewal_Flag: !selectedSub.autoRenewal,
      }).unwrap();
      toast.success(`Auto-renewal ${!selectedSub.autoRenewal ? 'enabled' : 'disabled'}`);
      refetchList();
      refetchLifecycleKpi();
      refetchDetail();
    } catch (err: any) {
      toast.error(err?.data?.detail || err?.data?.Error || 'Failed to update auto-renewal');
    }
  };

  const handleSubmitActionModal = async () => {
    if (!selectedNumericId || !actionModal) return;
    try {
      if (actionModal === 'change_plan') {
        if (!selectedNewPlanId) {
          toast.error('Please select a target plan');
          return;
        }
        await changeSubscriptionPlan({
          Subscription_Id: selectedNumericId,
          New_Plan_Id: Number(selectedNewPlanId),
        }).unwrap();
        toast.success(`Plan changed for ${selectedSub?.subscriptionNo}`);
      } else if (actionModal === 'suspend') {
        if (!actionReason.trim()) {
          toast.error('Suspension reason is required');
          return;
        }
        await suspendSubscription({
          Subscription_Id: selectedNumericId,
          Remarks: actionReason.trim(),
        }).unwrap();
        toast.warning(`Suspended ${selectedSub?.subscriptionNo}`);
      } else if (actionModal === 'reactivate') {
        if (!actionReason.trim()) {
          toast.error('Reactivation reason is required');
          return;
        }
        await reactivateSubscription({
          Subscription_Id: selectedNumericId,
          Remarks: actionReason.trim(),
        }).unwrap();
        toast.success(`Reactivated ${selectedSub?.subscriptionNo}`);
      } else if (actionModal === 'cancel') {
        if (!actionReason.trim()) {
          toast.error('Cancellation reason is required');
          return;
        }
        await cancelSubscription({
          Subscription_Id: selectedNumericId,
          Cancellation_Reason: actionReason.trim(),
        }).unwrap();
        toast.error(`Cancelled ${selectedSub?.subscriptionNo}`);
      }
      setActionModal(null);
      setActionReason('');
      setSelectedNewPlanId('');
      refetchList();
      refetchLifecycleKpi();
      refetchDetail();
    } catch (err: any) {
      toast.error(
        err?.data?.detail ||
          err?.data?.Cancellation_Reason ||
          err?.data?.Remarks ||
          err?.data?.New_Plan_Id ||
          err?.data?.Error ||
          'Action failed'
      );
    }
  };

  const handleCreateSubscription = () => {
    setEditingSubId(null);
    setShowCreatePlanSide(true);
  };

  const handleApplyFilters = () => {
    refetchList();
    refetchLifecycleKpi();
    toast.success('Subscription filters applied');
  };

  const handleExport = async () => {
    const ok = await downloadSubscriptionLifecycleExportCsv({
      Product: filterProduct !== 'All Products' ? filterProduct : undefined,
      Plan: filterPlan !== 'All Plans' ? filterPlan : undefined,
      Status: effectiveStatusFilter,
      Billing_Cycle: filterCycle !== 'All Cycles' ? filterCycle : undefined,
      period_date: periodDate || undefined,
      search: searchQuery.trim() || undefined,
      sort_by: sortBy,
      sort_dir: sortDir,
    });
    if (ok) toast.success('Subscriptions exported to CSV');
  };

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* 1. BREADCRUMBS */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="hover:text-slate-800 cursor-pointer" onClick={() => router.push('/subscriptions/plans')}>
          Subscriptions
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">Subscription Lifecycle</span>
      </div>

      {/* 2. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Subscription Lifecycle
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track, manage and control the complete lifecycle of tenant subscriptions from trial to renewal, upgrade or cancellation.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleCreateSubscription}
          className="bg-[#6222cc] hover:bg-[#521cb0] text-white font-medium text-xs sm:text-sm h-9 px-4 rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Create Subscription</span>
        </Button>
      </div>

      {/* 3. STAT CARDS (Live API Counts) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Subscriptions */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl border border-purple-100/70 shrink-0">
            <Users className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Total Subscriptions</span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
              {isInitialKpiLoading ? '...' : kpiStats.total.toLocaleString()}
            </h3>
          </div>
        </div>

        {/* Active */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100/70 shrink-0">
            <CheckCircle2 className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Active</span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
              {isInitialKpiLoading ? '...' : kpiStats.active.toLocaleString()}{' '}
              <span className="text-xs font-medium text-slate-500">({kpiStats.pct(kpiStats.active)}%)</span>
            </h3>
          </div>
        </div>

        {/* Trial */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl border border-purple-100/70 shrink-0">
            <Hourglass className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Trial</span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
              {isInitialKpiLoading ? '...' : kpiStats.trial.toLocaleString()}{' '}
              <span className="text-xs font-medium text-slate-500">({kpiStats.pct(kpiStats.trial)}%)</span>
            </h3>
          </div>
        </div>

        {/* Expiring / Renewal Due */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl border border-amber-100/70 shrink-0">
            <Clock className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Expiring / Due</span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
              {isInitialKpiLoading ? '...' : kpiStats.expiring.toLocaleString()}{' '}
              <span className="text-xs font-medium text-slate-500">({kpiStats.pct(kpiStats.expiring)}%)</span>
            </h3>
          </div>
        </div>

        {/* Retention / Renewal Rate */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100/70 shrink-0">
            <TrendingUp className="h-5 w-5 stroke-[1.9]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Retention Rate</span>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
              {isInitialKpiLoading ? '...' : `${kpiStats.renewalRate}%`}
            </h3>
          </div>
        </div>
      </div>

      {/* 4. TABS */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-5 sm:space-x-7 text-xs sm:text-sm overflow-x-auto">
          {[
            { id: 'all', label: 'All Subscriptions' },
            { id: 'active', label: 'Active' },
            { id: 'trial', label: 'Trial' },
            { id: 'expiring', label: 'Expiring Soon' },
            { id: 'renewal_due', label: 'Renewal Due' },
            { id: 'cancelled', label: 'Cancelled' },
            { id: 'suspended', label: 'Suspended' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id as any);
                setCurrentPage(1);
              }}
              className={cn(
                'pb-3 font-semibold transition-all relative cursor-pointer whitespace-nowrap',
                activeTab === tab.id
                  ? 'text-[#6222cc] border-b-2 border-[#6222cc] -mb-[1px]'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* 5. FILTER BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 flex-1 max-w-4xl">
            {/* Product */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">Product</label>
              <div className="relative">
                <select
                  value={filterProduct}
                  onChange={(e) => setFilterProduct(e.target.value)}
                  className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                >
                  <option value="All Products">All Products</option>
                  {productLookups.map((p: any) => (
                    <option key={p.id} value={p.Product_Name}>
                      {p.Product_Name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Plan */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">Plan</label>
              <div className="relative">
                <select
                  value={filterPlan}
                  onChange={(e) => setFilterPlan(e.target.value)}
                  className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                >
                  <option value="All Plans">All Plans</option>
                  {Array.from(
                    new Set(
                      planOptions
                        .map((pl: any) => String(pl.Plan_Name || pl.name || '').trim())
                        .filter(Boolean)
                    )
                  ).map((planName) => (
                    <option key={planName} value={planName}>
                      {planName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Status */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">Status</label>
              <div className="relative">
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                >
                  <option value="All Status">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Trial">Trial</option>
                  <option value="Expiring">Expiring</option>
                  <option value="Renewal Due">Renewal Due</option>
                  <option value="Grace Period">Grace Period</option>
                  <option value="Pending Payment">Pending Payment</option>
                  <option value="Suspended">Suspended</option>
                  <option value="Expired">Expired</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Billing Cycle */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">Billing Cycle</label>
              <div className="relative">
                <select
                  value={filterCycle}
                  onChange={(e) => setFilterCycle(e.target.value)}
                  className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                >
                  <option value="All Cycles">All Cycles</option>
                  <option value="Annual">Annual</option>
                  <option value="Monthly">Monthly</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Period */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">Period</label>
              <div className="relative">
                <Input
                  type="date"
                  value={periodDate}
                  onChange={(e) => {
                    setPeriodDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-9 text-xs pl-8 font-medium bg-slate-50/70 border-slate-200 rounded-lg"
                />
                <Calendar className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2 sm:pt-0">
            <button
              type="button"
              onClick={() => {
                setFilterProduct('All Products');
                setFilterPlan('All Plans');
                setFilterStatus('All Status');
                setFilterCycle('All Cycles');
                setPeriodDate('');
                setSearchQuery('');
                setSortBy('id');
                setSortDir('desc');
                setCurrentPage(1);
                setActiveTab('all');
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Reset
            </button>
            <Button
              type="button"
              onClick={handleApplyFilters}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 rounded-lg font-medium shadow-2xs cursor-pointer"
            >
              Apply
            </Button>
          </div>
        </div>
      </div>

      {/* 6. TWO-COLUMN LAYOUT: TABLE (LEFT) & DETAILS (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: TABLE (7 COLS) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by subscription no, tenant or customer..."
                className="pl-9 h-9 text-xs rounded-xl border-slate-200/90 bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleExport}
                className="bg-white hover:bg-slate-50 text-slate-700 text-xs h-9 px-3 rounded-xl border-slate-200 gap-1.5 shadow-2xs"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                <span>Export</span>
              </Button>
              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowColumnsMenu((prev) => !prev)}
                  className="bg-white hover:bg-slate-50 text-slate-700 text-xs h-9 px-3 rounded-xl border-slate-200 gap-1.5 shadow-2xs cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                  <span>Columns</span>
                </Button>
                {showColumnsMenu && (
                  <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl border border-slate-200 shadow-lg p-2.5 z-30 space-y-1.5 text-xs">
                    <div className="font-bold text-slate-800 pb-1 border-b border-slate-100">Visible Columns</div>
                    {[
                      { key: 'product', label: 'Product' },
                      { key: 'planEdition', label: 'Plan (Edition)' },
                      { key: 'cycle', label: 'Cycle' },
                      { key: 'startDate', label: 'Start Date' },
                      { key: 'currentPeriodEnd', label: 'Current Period End' },
                      { key: 'status', label: 'Status' },
                    ].map((col) => (
                      <label key={col.key} className="flex items-center gap-2 cursor-pointer py-0.5 text-slate-700">
                        <input
                          type="checkbox"
                          checked={visibleCols[col.key as keyof typeof visibleCols]}
                          onChange={() =>
                            setVisibleCols((prev) => ({
                              ...prev,
                              [col.key]: !prev[col.key as keyof typeof visibleCols],
                            }))
                          }
                          className="rounded border-slate-300 accent-[#6222cc] h-3.5 w-3.5"
                        />
                        <span>{col.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                    <th className="py-3 px-3 w-8 text-center">
                      <span className="sr-only">Select</span>
                    </th>
                    <th
                      onClick={() => handleSortColumn('subscription_no')}
                      className="py-3 px-3 font-semibold text-slate-800 cursor-pointer hover:text-[#6222cc] select-none whitespace-nowrap"
                    >
                      Subscription No. {sortBy === 'subscription_no' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    <th
                      onClick={() => handleSortColumn('customer')}
                      className="py-3 px-3 font-semibold text-slate-800 cursor-pointer hover:text-[#6222cc] select-none whitespace-nowrap"
                    >
                      Tenant / Customer {sortBy === 'customer' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </th>
                    {visibleCols.product && (
                      <th
                        onClick={() => handleSortColumn('product')}
                        className="py-3 px-3 font-semibold text-slate-800 cursor-pointer hover:text-[#6222cc] select-none whitespace-nowrap"
                      >
                        Product {sortBy === 'product' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                      </th>
                    )}
                    {visibleCols.planEdition && (
                      <th
                        onClick={() => handleSortColumn('plan')}
                        className="py-3 px-3 font-semibold text-slate-800 cursor-pointer hover:text-[#6222cc] select-none whitespace-nowrap"
                      >
                        Plan (Edition) {sortBy === 'plan' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                      </th>
                    )}
                    {visibleCols.cycle && (
                      <th
                        onClick={() => handleSortColumn('cycle')}
                        className="py-3 px-3 font-semibold text-slate-800 cursor-pointer hover:text-[#6222cc] select-none whitespace-nowrap"
                      >
                        Cycle {sortBy === 'cycle' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                      </th>
                    )}
                    {visibleCols.startDate && (
                      <th
                        onClick={() => handleSortColumn('start_date')}
                        className="py-3 px-3 font-semibold text-slate-800 cursor-pointer hover:text-[#6222cc] select-none whitespace-nowrap"
                      >
                        Start Date {sortBy === 'start_date' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                      </th>
                    )}
                    {visibleCols.currentPeriodEnd && (
                      <th
                        onClick={() => handleSortColumn('end_date')}
                        className="py-3 px-3 font-semibold text-slate-800 cursor-pointer hover:text-[#6222cc] select-none whitespace-nowrap"
                      >
                        Current Period End {sortBy === 'end_date' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                      </th>
                    )}
                    {visibleCols.status && (
                      <th
                        onClick={() => handleSortColumn('status')}
                        className="py-3 px-3 text-center font-semibold text-slate-800 cursor-pointer hover:text-[#6222cc] select-none whitespace-nowrap"
                      >
                        Status {sortBy === 'status' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                      </th>
                    )}
                    <th className="py-3 px-3 text-center font-semibold text-slate-800">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isSubsBusy ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-500">
                        <div className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                          <span>Loading subscriptions...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredSubscriptions.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        No subscriptions found matching your filters.
                      </td>
                    </tr>
                  ) : (
                  filteredSubscriptions.map((sub) => {
                    const isSelected = !showCreatePlanSide && selectedSubId === sub.id;
                    return (
                      <tr
                        key={sub.id}
                        onClick={() => {
                          setSelectedSubId(sub.id);
                          setShowCreatePlanSide(false);
                        }}
                        className={cn(
                          'transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-[#f8f5ff] border-l-2 border-l-[#6222cc]'
                            : 'hover:bg-slate-50/70'
                        )}
                      >
                        <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              setSelectedSubId(sub.id);
                              setShowCreatePlanSide(false);
                            }}
                            className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                          />
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-[#6222cc] underline decoration-[#6222cc]/40 whitespace-nowrap">
                          {sub.subscriptionNo}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                          {sub.tenantCustomer}
                        </td>
                        {visibleCols.product && (
                          <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                            {sub.product}
                          </td>
                        )}
                        {visibleCols.planEdition && (
                          <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                            {sub.planEdition}
                          </td>
                        )}
                        {visibleCols.cycle && (
                          <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                            {sub.cycle}
                          </td>
                        )}
                        {visibleCols.startDate && (
                          <td className="py-3 px-3 text-slate-600 whitespace-nowrap font-mono text-[11px]">
                            {sub.startDate}
                          </td>
                        )}
                        {visibleCols.currentPeriodEnd && (
                          <td className="py-3 px-3 text-slate-600 whitespace-nowrap font-mono text-[11px]">
                            {sub.currentPeriodEnd}
                          </td>
                        )}
                        {visibleCols.status && (
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <span
                              className={cn(
                                'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                                sub.status === 'Active'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : sub.status === 'Trial'
                                  ? 'bg-purple-100 text-purple-700'
                                  : sub.status === 'Expiring'
                                  ? 'bg-orange-100 text-orange-700'
                                  : sub.status === 'Renewal Due' || sub.status === 'Grace Period'
                                  ? 'bg-amber-100 text-amber-700'
                                  : sub.status === 'Suspended'
                                  ? 'bg-slate-200 text-slate-700'
                                  : sub.status === 'Cancelled' || sub.status === 'Expired'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-blue-100 text-blue-700'
                              )}
                            >
                              {sub.status}
                            </span>
                          </td>
                        )}
                        <td className="py-3 px-3 text-center whitespace-nowrap relative" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSubId(sub.id);
                                setDetailsTab('lifecycle');
                                setShowCreatePlanSide(false);
                                setOpenActionMenu(null);
                              }}
                              className="p-1 rounded text-slate-400 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                              title="View details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (openActionMenu?.sub?.id === sub.id) {
                                  setOpenActionMenu(null);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                const menuWidth = 160;
                                const left = Math.min(
                                  window.innerWidth - menuWidth - 12,
                                  Math.max(12, rect.right - menuWidth)
                                );
                                const top = Math.min(window.innerHeight - 180, rect.bottom + 4);
                                setOpenActionMenu({ sub, top, left });
                              }}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                              title="More actions"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            {(() => {
              const totalCount = Number(lifecycleRes?.count ?? filteredSubscriptions.length);
              const totalPages = Math.max(1, Math.ceil(totalCount / rowsPerPage));
              return (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
                  <div>
                    Showing {filteredSubscriptions.length} of {totalCount} subscriptions
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span>Rows per page:</span>
                      <select
                        value={rowsPerPage}
                        onChange={(e) => {
                          setRowsPerPage(Number(e.target.value));
                          setCurrentPage(1);
                        }}
                        className="border border-slate-200 rounded px-1.5 py-0.5 bg-white text-slate-700 font-medium cursor-pointer"
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => setCurrentPage(1)}
                        className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-40 cursor-pointer"
                      >
                        «
                      </button>
                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-40 cursor-pointer"
                      >
                        &lt;
                      </button>
                      <span className="h-6 px-2 rounded bg-[#6222cc] text-white font-semibold text-xs flex items-center justify-center shadow-xs">
                        {currentPage} / {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-40 cursor-pointer"
                      >
                        &gt;
                      </button>
                      <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() => setCurrentPage(totalPages)}
                        className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-40 cursor-pointer"
                      >
                        »
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* RIGHT COLUMN: CREATE PLAN SIDE PANEL OR SUBSCRIPTION DETAILS (5 COLS) */}
        <div className="lg:col-span-5">
          {showCreatePlanSide ? (
            <SubscriptionCreateSidePanel
              editSubscriptionId={editingSubId}
              onClose={() => {
                setShowCreatePlanSide(false);
                setEditingSubId(null);
              }}
              onCreated={() => {
                setShowCreatePlanSide(false);
                setEditingSubId(null);
                refetchList();
                refetchLifecycleKpi();
              }}
            />
          ) : !selectedSub ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-8 text-center text-xs text-slate-500">
              {isSubsBusy ? (
                <div className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                  <span>Loading subscription details...</span>
                </div>
              ) : (
                'Select a subscription to inspect lifecycle, usage, and history.'
              )}
            </div>
          ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Subscription: {selectedSub.subscriptionNo}
              </h3>
              <span
                className={cn(
                  'text-[11px] font-semibold px-2.5 py-0.5 rounded-full',
                  selectedSub.status === 'Active'
                    ? 'bg-emerald-100 text-emerald-700'
                    : selectedSub.status === 'Trial'
                    ? 'bg-purple-100 text-purple-700'
                    : selectedSub.status === 'Expiring'
                    ? 'bg-orange-100 text-orange-700'
                    : selectedSub.status === 'Renewal Due' || selectedSub.status === 'Grace Period'
                    ? 'bg-amber-100 text-amber-700'
                    : selectedSub.status === 'Suspended'
                    ? 'bg-slate-200 text-slate-700'
                    : selectedSub.status === 'Cancelled' || selectedSub.status === 'Expired'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-blue-100 text-blue-700'
                )}
              >
                {selectedSub.status}
              </span>
            </div>

            {/* Banner */}
            <div className="flex items-start gap-3 pt-1">
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl border border-purple-100/70 shrink-0">
                <Building2 className="h-5 w-5 stroke-[1.8]" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">{selectedSub.tenantCustomer}</h4>
                <p className="text-xs text-slate-500">
                  {selectedSub.product.toLowerCase().startsWith('pegatto')
                    ? selectedSub.product
                    : `Pegatto ${selectedSub.product}`}{' '}
                  &gt; {selectedSub.planEdition} ({selectedSub.cycle})
                </p>
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="border-b border-slate-100 pt-2">
              <nav className="flex space-x-4 text-xs font-medium">
                {[
                  // { id: 'overview', label: 'Overview' },
                  { id: 'lifecycle', label: 'Lifecycle' },
                  // { id: 'usage', label: 'Usage' },
                  { id: 'invoices', label: 'Invoices' },
                  { id: 'history', label: 'History' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailsTab(tab.id as any)}
                    className={cn(
                      'pb-2 font-semibold transition-all relative cursor-pointer',
                      detailsTab === tab.id
                        ? 'text-[#6222cc] border-b-2 border-[#6222cc] -mb-[1px]'
                        : 'text-slate-500 hover:text-slate-800'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* COMMENTED OUT: OVERVIEW TAB CONTENT
            {detailsTab === 'overview' && (
              <>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs pt-1">
                  ...
                </div>
              </>
            )}
            */}

            {/* TAB CONTENT: LIFECYCLE */}
            {detailsTab === 'lifecycle' && (
              <div className="space-y-4 pt-1">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Subscription No.</span>
                    <p className="font-semibold text-slate-900 font-mono">{selectedSub.subscriptionNo}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Tenant Code</span>
                    <p className="font-semibold text-slate-900 font-mono">{selectedSub.tenantCode}</p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Plan / Edition</span>
                    <p className="font-semibold text-slate-900">{selectedSub.planEdition}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Users (Licensed)</span>
                    <p className="font-semibold text-slate-900">{selectedSub.usersLicensed}</p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Billing Cycle</span>
                    <p className="font-semibold text-slate-900">{selectedSub.cycle}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Price</span>
                    <p className="font-bold text-slate-900">{selectedSub.priceFormatted}</p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Start Date</span>
                    <p className="font-semibold text-slate-900 font-mono">{selectedSub.startDate}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Next Renewal</span>
                    <p className="font-semibold text-slate-900 font-mono">{selectedSub.nextRenewal}</p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Current Period End</span>
                    <p className="font-semibold text-slate-900 font-mono">{selectedSub.currentPeriodEnd}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Payment Status</span>
                    <p
                      className={cn(
                        'font-semibold',
                        ['paid', 'success', 'not required'].includes(selectedSub.paymentStatus.toLowerCase())
                          ? 'text-emerald-600'
                          : ['overdue', 'failed'].includes(selectedSub.paymentStatus.toLowerCase())
                            ? 'text-rose-600'
                            : 'text-amber-600'
                      )}
                    >
                      {selectedSub.paymentStatus}
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-slate-500 font-medium">Auto Renewal</span>
                    <div className="flex items-center gap-2">
                      <p className={cn('font-semibold', selectedSub.autoRenewal ? 'text-emerald-600' : 'text-slate-500')}>
                        {selectedSub.autoRenewal ? 'Yes' : 'No'}
                      </p>
                      {['Active', 'Expiring', 'Renewal Due'].includes(selectedSub.status) && (
                        <button
                          type="button"
                          disabled={isUpdatingAutoRenewal}
                          onClick={handleToggleAutoRenewal}
                          className="text-[10px] font-semibold text-[#6222cc] hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {isUpdatingAutoRenewal ? 'Saving...' : selectedSub.autoRenewal ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {detailData?.instance && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-slate-500">Provisioned Tenant Instance</span>
                      <p className="font-semibold text-slate-900 font-mono">{detailData.instance.Domain_Name}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 capitalize">
                      {detailData.instance.status || 'active'}
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <h4 className="font-bold text-slate-900 text-xs">Subscription Lifecycle</h4>
                  {(selectedSub.cancellationReason || selectedSub.suspensionReason) && (
                    <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-900">
                      <span className="font-semibold">
                        {selectedSub.cancellationReason ? 'Cancellation Reason: ' : 'Suspension Reason: '}
                      </span>
                      <span>{selectedSub.cancellationReason || selectedSub.suspensionReason}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                    {(Array.isArray(detailData?.lifecycle_steps) && detailData.lifecycle_steps.length > 0
                      ? detailData.lifecycle_steps
                      : [
                          {
                            key: 'trial',
                            label: 'Trial',
                            status: selectedSub.status === 'Trial' ? 'in_progress' : 'skipped',
                            detail: selectedSub.status === 'Trial' ? 'In Progress' : 'Skipped / Direct',
                          },
                          {
                            key: 'active',
                            label: 'Active',
                            status: selectedSub.status === 'Active' ? 'completed' : 'pending',
                            detail: `${selectedSub.startDate} – ${selectedSub.currentPeriodEnd}`,
                          },
                          {
                            key: 'renewal',
                            label: 'Renewal',
                            status: 'pending',
                            detail: selectedSub.nextRenewal,
                          },
                          {
                            key: 'outcome',
                            label: 'Auto-Renew',
                            status: selectedSub.autoRenewal ? 'active' : 'pending',
                            detail: selectedSub.autoRenewal ? 'Enabled' : 'Manual',
                          },
                        ]
                    ).map((step: any) => {
                      const isGood = step.status === 'completed' || step.status === 'active' || step.status === 'in_progress';
                      const isBad = step.status === 'cancelled' || step.status === 'expired' || step.status === 'suspended';
                      return (
                        <div key={step.key} className="space-y-1">
                          <div
                            className={cn(
                              'h-6 w-6 rounded-full flex items-center justify-center mx-auto',
                              isGood
                                ? 'bg-emerald-100 text-emerald-600'
                                : isBad
                                  ? 'bg-rose-100 text-rose-600'
                                  : 'bg-slate-100 text-slate-400'
                            )}
                          >
                            {isGood ? (
                              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                            ) : isBad ? (
                              <XCircle className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                          </div>
                          <p className="font-bold text-[11px] text-slate-900">{step.label}</p>
                          <p className="text-[10px] text-slate-500 leading-tight line-clamp-2">{step.detail}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Key Lifecycle Dates */}
                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[11px] text-slate-500">Grace Period Days</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {detailData?.subscription?.Grace_Period_Days ?? 0} days
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[11px] text-slate-500">Last Renewed</span>
                    <p className="font-semibold text-slate-900 font-mono mt-0.5">
                      {detailData?.subscription?.Renewal_Date || '—'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[11px] text-slate-500">Trial Window</span>
                    <p className="font-semibold text-slate-900 font-mono mt-0.5 text-[11px]">
                      {detailData?.subscription?.Trial_Start_Date
                        ? `${detailData.subscription.Trial_Start_Date} → ${detailData.subscription.Trial_End_Date || '—'}`
                        : 'No Trial'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[11px] text-slate-500">
                      {detailData?.subscription?.Cancelled_Date ? 'Cancelled On' : detailData?.subscription?.Suspended_Date ? 'Suspended On' : 'Period End'}
                    </span>
                    <p className="font-semibold text-slate-900 font-mono mt-0.5 text-[11px]">
                      {(detailData?.subscription?.Cancelled_Date || detailData?.subscription?.Suspended_Date || selectedSub.currentPeriodEnd || '—').slice(0, 10)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* COMMENTED OUT: USAGE TAB CONTENT (SubscriptionUsageOverview API)
            {detailsTab === 'usage' && (
              <div className="py-2 space-y-3 text-xs">
                {isUsageLoading || isUsageFetching || isDetailLoading ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                    <span>Loading usage overview...</span>
                  </div>
                ) : !usageOverviewData ? (
                  <p className="py-8 text-center text-slate-400">No usage data returned for this subscription.</p>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-[11px] text-slate-500">Total Users</span>
                        <p className="text-base font-bold text-slate-900 mt-0.5">
                          {usageOverviewData.User_Usage?.Used_Users ?? usageOverviewData.User_Usage?.Total_Allocated_Users ?? 0}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-[11px] text-slate-500">Total Storage</span>
                        <p className="text-base font-bold text-slate-900 mt-0.5">
                          {usageOverviewData.Storage_Usage?.Total_Allocated_Storage ?? 0} GB
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            */}

            {/* TAB CONTENT: INVOICES (SubscriptionLifecycleDetail API) */}
            {detailsTab === 'invoices' && (
              <div className="py-2 space-y-2.5 text-xs">
                {isDetailLoading || isDetailFetching ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                    <span>Loading invoices...</span>
                  </div>
                ) : selectedSubInvoices.length === 0 ? (
                  <div className="py-6 text-center text-slate-500 space-y-2">
                    <p>No invoices found for {selectedSub.subscriptionNo}.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {selectedSubInvoices.map((inv: any, idx: number) => (
                      <div
                        key={`${inv.source || 'inv'}-${inv.id ?? idx}`}
                        className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-mono font-semibold text-[#6222cc]">
                            {inv.Invoice_No || inv.Invoice_Id || `INV-${inv.id}`}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {inv.Invoice_Date || '-'} {inv.Invoice_For ? `· ${inv.Invoice_For}` : ''}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900">
                            ₹{Number(inv.Total_Amount ?? inv.Amount ?? 0).toLocaleString('en-IN')}
                          </div>
                          <span className="text-[10px] font-semibold text-emerald-700">
                            {inv.Payment_Status || inv.Status || selectedSub.paymentStatus}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => router.push('/purchase-activation/invoices')}
                  className="w-full text-xs h-8 cursor-pointer"
                >
                  Open Billing &amp; Invoices &rarr;
                </Button>
              </div>
            )}

            {/* TAB CONTENT: HISTORY (SubscriptionLifecycleDetail API) */}
            {detailsTab === 'history' && (
              <div className="py-2 space-y-2 max-h-72 overflow-y-auto text-xs">
                {isDetailLoading || isDetailFetching ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                    <span>Loading subscription history...</span>
                  </div>
                ) : selectedSubHistory.length === 0 ? (
                  <p className="py-8 text-center text-slate-400">No history events recorded for this subscription.</p>
                ) : (
                  selectedSubHistory.map((item: any, idx: number) => (
                    <div key={item.id ?? idx} className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          {item.Action_Label || item.Action || 'Lifecycle Event'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {item.Created_Date ? String(item.Created_Date).slice(0, 10) : ''}
                        </span>
                      </div>
                      {item.Remarks && <p className="text-[11px] text-slate-600">{item.Remarks}</p>}
                      {(item.Old_Status || item.New_Status) && (
                        <p className="text-[10px] text-slate-500">
                          Status: {item.Old_Status || '—'} &rarr;{' '}
                          <span className="font-semibold text-[#6222cc]">{item.New_Status || '—'}</span>
                        </p>
                      )}
                      {item.Old_Plan && item.New_Plan && item.Old_Plan !== item.New_Plan && (
                        <p className="text-[10px] text-slate-500">
                          Plan: {item.Old_Plan} &rarr;{' '}
                          <span className="font-semibold text-[#6222cc]">{item.New_Plan}</span>
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Bottom Action Buttons wired to Live Lifecycle APIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                disabled={
                  isChangingPlan ||
                  selectedSub.status === 'Cancelled' ||
                  selectedSub.status === 'Suspended' ||
                  selectedSub.status === 'Expired'
                }
                onClick={() => {
                  setSelectedNewPlanId('');
                  setActionModal('change_plan');
                }}
                className="text-xs h-9 px-1 gap-1 text-slate-700 cursor-pointer"
              >
                <ArrowUpRight className="h-3.5 w-3.5 text-[#6222cc]" />
                <span>Change Plan</span>
              </Button>
              {selectedSub.status === 'Suspended' ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isReactivating}
                  onClick={() => {
                    setActionReason('');
                    setActionModal('reactivate');
                  }}
                  className="text-xs h-9 px-1 gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reactivate</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    isActivating ||
                    !['Trial', 'Pending Payment', 'Grace Period'].includes(selectedSub.status)
                  }
                  onClick={handleActivate}
                  className="text-xs h-9 px-1 gap-1 text-slate-700 cursor-pointer"
                >
                  <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{isActivating ? 'Activating...' : 'Activate'}</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                disabled={isSuspending || selectedSub.status === 'Suspended' || selectedSub.status === 'Cancelled'}
                onClick={() => {
                  setActionReason('');
                  setActionModal('suspend');
                }}
                className="text-xs h-9 px-1 gap-1 text-slate-700 cursor-pointer"
              >
                <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                <span>Suspend</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={isCancelling || selectedSub.status === 'Cancelled'}
                onClick={() => {
                  setActionReason('');
                  setActionModal('cancel');
                }}
                className="text-xs h-9 px-1 gap-1 text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
            </div>
          </div>
          )}
        </div>
      </div>

      {/* LIFECYCLE ACTION DIALOG */}
      <Dialog open={Boolean(actionModal)} onOpenChange={(open) => !open && setActionModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {actionModal === 'change_plan'
                ? 'Change Subscription Plan'
                : actionModal === 'suspend'
                  ? 'Suspend Subscription'
                  : actionModal === 'reactivate'
                    ? 'Reactivate Subscription'
                    : 'Cancel Subscription'}
            </DialogTitle>
            <DialogDescription>
              {selectedSub
                ? `Target subscription: ${selectedSub.subscriptionNo} (${selectedSub.tenantCustomer})`
                : ''}
            </DialogDescription>
          </DialogHeader>

          {actionModal === 'change_plan' ? (
            <div className="space-y-2 py-2">
              <label className="text-xs font-semibold text-slate-700">Select New Plan</label>
              <select
                value={selectedNewPlanId}
                onChange={(e) => setSelectedNewPlanId(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-white text-slate-800"
              >
                <option value="">-- Choose a Plan --</option>
                {availablePlansForSelected.map((pl: any) => (
                  <option key={pl.id} value={String(pl.id)}>
                    {pl.Plan_Name || pl.name} ({pl.billing_cycle || pl.Product_name || 'Standard'})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-2 py-2">
              <label className="text-xs font-semibold text-slate-700">
                {actionModal === 'cancel' ? 'Cancellation Reason' : 'Remarks'}
              </label>
              <Input
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Enter reason / remarks..."
                className="text-xs"
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setActionModal(null)} className="text-xs h-8">
              Close
            </Button>
            <Button
              type="button"
              disabled={isChangingPlan || isSuspending || isReactivating || isCancelling}
              onClick={handleSubmitActionModal}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8"
            >
              {isChangingPlan || isSuspending || isReactivating || isCancelling ? 'Processing...' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {openActionMenu && (
        <div
          ref={actionMenuRef}
          style={{ top: openActionMenu.top, left: openActionMenu.left }}
          onClick={(e) => e.stopPropagation()}
          className="fixed w-40 bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-50 flex flex-col text-left text-xs"
        >
          <button
            type="button"
            onClick={() => {
              setSelectedSubId(openActionMenu.sub.id);
              setDetailsTab('lifecycle');
              setShowCreatePlanSide(false);
              setEditingSubId(null);
              setOpenActionMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            View Lifecycle
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedSubId(openActionMenu.sub.id);
              setEditingSubId(openActionMenu.sub.id);
              setShowCreatePlanSide(true);
              setOpenActionMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-purple-50 text-[#6222cc] font-medium cursor-pointer"
          >
            Edit Subscription
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedSubId(openActionMenu.sub.id);
              setSelectedNewPlanId('');
              setShowCreatePlanSide(false);
              setActionModal('change_plan');
              setOpenActionMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            Change Plan
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedSubId(openActionMenu.sub.id);
              setDetailsTab('history');
              setShowCreatePlanSide(false);
              setOpenActionMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            View History
          </button>
          {openActionMenu.sub.status !== 'Suspended' && openActionMenu.sub.status !== 'Cancelled' && (
            <button
              type="button"
              onClick={() => {
                setSelectedSubId(openActionMenu.sub.id);
                setActionReason('');
                setShowCreatePlanSide(false);
                setActionModal('suspend');
                setOpenActionMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-amber-50 text-amber-700 cursor-pointer"
            >
              Suspend
            </button>
          )}
          {openActionMenu.sub.status !== 'Cancelled' && (
            <button
              type="button"
              onClick={() => {
                setSelectedSubId(openActionMenu.sub.id);
                setActionReason('');
                setShowCreatePlanSide(false);
                setActionModal('cancel');
                setOpenActionMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-rose-50 text-rose-600 cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
}
