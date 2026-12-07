'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useGetSubscriptionsListQuery,
  useGetRenewalDueListQuery,
  useGetRenewalDashboardAnalyticsQuery,
  useGetProductMasterLookupsQuery,
  useFilterPlansQuery,
  useUpdateSubscriptionAutoRenewalMutation,
  useGetSubscriptionUsageOverviewQuery,
  useActivateSubscriptionMutation,
  useStartTenantTrialMutation,
  useExtendTenantTrialMutation,
  useConvertTenantTrialMutation,
} from '@/service/api/superAdminService';
import {
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Clock,
  Search,
  Download,
  SlidersHorizontal,
  ChevronDown,
  Calendar,
  Check,
  CreditCard,
  Mail,
  FileText,
  Loader2,
  PlayCircle,
  Sparkles,
  Hourglass,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface RenewalItem {
  id: string;
  subscriptionNo: string;
  tenantName: string;
  tenantCode: string;
  product: string;
  productColor: string;
  plan: string;
  cycle: 'Monthly' | 'Annual';
  expiryDate: string;
  daysRemaining: number;
  amountValue: number;
  amount: string;
  autoRenew: boolean;
  isTrial: boolean;
  rawStatus: string;
  status: 'Upcoming' | 'Due Soon' | 'Overdue' | 'Processing' | 'Grace Period';
  paymentMethod: string;
  billingEmail: string;
  lastReminderSent?: string;
}

function computeDaysRemaining(endDate?: string | null): number {
  if (!endDate || endDate === '-') return 30;
  const target = new Date(endDate);
  if (Number.isNaN(target.getTime())) return 30;
  const now = new Date();
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function SubscriptionRenewalsScreen() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<
    'all' | 'upcoming' | 'due-soon' | 'auto-renew' | 'manual' | 'overdue'
  >('all');

  const [filterProduct, setFilterProduct] = useState('All Products');
  const [filterPlan, setFilterPlan] = useState('All Plans');
  const [filterCycle, setFilterCycle] = useState('All Cycles');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [searchQuery, setSearchQuery] = useState('');
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    productPlan: true,
    cycle: true,
    renewalDate: true,
    amount: true,
    autoRenew: true,
    status: true,
  });

  const [selectedRenewalId, setSelectedRenewalId] = useState<string>('');
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [detailTab, setDetailTab] = useState<'overview' | 'usage' | 'invoice' | 'payment' | 'reminders'>('overview');

  // Trial Action Modal State
  const [trialModal, setTrialModal] = useState<null | 'extend' | 'convert'>(null);
  const [extensionDays, setExtensionDays] = useState('7');
  const [extensionRemarks, setExtensionRemarks] = useState('');
  const [convertPaymentId, setConvertPaymentId] = useState('');

  // Live APIs
  const {
    data: subscriptionsRaw,
    isLoading: isSubsLoading,
    isFetching: isSubsFetching,
    refetch: refetchSubscriptions,
  } = useGetSubscriptionsListQuery(undefined, { refetchOnMountOrArgChange: true });

  const { refetch: refetchRenewalDues } = useGetRenewalDueListQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  useGetRenewalDashboardAnalyticsQuery(undefined, { refetchOnMountOrArgChange: true });

  const { data: productLookups = [] } = useGetProductMasterLookupsQuery();
  const { data: plansRaw } = useFilterPlansQuery({});
  const planNameOptions = useMemo(() => {
    const raw = Array.isArray(plansRaw)
      ? plansRaw
      : (plansRaw as any)?.results || (plansRaw as any)?.data || [];
    return Array.from(
      new Set(
        (Array.isArray(raw) ? raw : [])
          .map((p: any) => String(p.Plan_Name || p.name || '').trim())
          .filter(Boolean)
      )
    );
  }, [plansRaw]);

  const [updateAutoRenewal, { isLoading: isUpdatingAutoRenewal }] = useUpdateSubscriptionAutoRenewalMutation();
  const [activateSubscription, { isLoading: isActivating }] = useActivateSubscriptionMutation();
  const [startTenantTrial, { isLoading: isStartingTrial }] = useStartTenantTrialMutation();
  const [extendTenantTrial, { isLoading: isExtendingTrial }] = useExtendTenantTrialMutation();
  const [convertTenantTrial, { isLoading: isConvertingTrial }] = useConvertTenantTrialMutation();

  const renewals: RenewalItem[] = useMemo(() => {
    const rawList = Array.isArray(subscriptionsRaw) ? subscriptionsRaw : [];
    return rawList.map((row: any, idx: number) => {
      const endDate = row.End_Date || row.end_date || '-';
      const daysRemaining = computeDaysRemaining(endDate);
      const rawStatus = String(row.Status || row.status || '').toLowerCase();
      const isTrial = Boolean(row.is_trial) || rawStatus === 'trial';
      const statusNorm: RenewalItem['status'] =
        daysRemaining < 0 || rawStatus === 'expired'
          ? 'Overdue'
          : daysRemaining <= 7
            ? 'Due Soon'
            : rawStatus === 'pending_payment'
              ? 'Processing'
              : 'Upcoming';
      const amountNum = Number(row.SuscriptionAmount ?? row.Amount ?? row.UnitPrice ?? 0);
      const cycle: 'Monthly' | 'Annual' = String(
        row.SubscriptionPeriod || row.Plantype || ''
      )
        .toLowerCase()
        .includes('month')
        ? 'Monthly'
        : 'Annual';

      return {
        id: String(row.id ?? idx),
        subscriptionNo: row.Subscription_Id || `SUB-${row.id}`,
        tenantName: row.Customer_Name || 'Valued Customer',
        tenantCode: `TEN-${row.Customer_Id || row.id}`,
        product: row.Product_Name || 'Global',
        productColor: 'bg-purple-100 text-purple-800',
        plan: row.Plan_Name || 'Standard',
        cycle,
        expiryDate: endDate,
        daysRemaining,
        amountValue: amountNum,
        amount: `₹${amountNum.toLocaleString('en-IN')}`,
        autoRenew:
          row.Auto_Renewal_Flag !== undefined
            ? Boolean(row.Auto_Renewal_Flag)
            : row.auto_renew !== false,
        isTrial,
        rawStatus,
        status: statusNorm,
        paymentMethod: row.Payment_Method || 'Configured Gateway',
        billingEmail: row.Customer_Email || row.Mail || '—',
        lastReminderSent: row.Last_Reminder_Date || 'Not Sent',
      };
    });
  }, [subscriptionsRaw]);

  const filteredRenewals = useMemo(() => {
    return renewals.filter((item) => {
      if (activeTab === 'upcoming' && item.status !== 'Upcoming') return false;
      if (activeTab === 'due-soon' && item.status !== 'Due Soon') return false;
      if (activeTab === 'auto-renew' && !item.autoRenew) return false;
      if (activeTab === 'manual' && item.autoRenew) return false;
      if (activeTab === 'overdue' && item.status !== 'Overdue') return false;

      if (filterProduct !== 'All Products' && item.product !== filterProduct) return false;
      if (filterPlan !== 'All Plans' && item.plan !== filterPlan) return false;
      if (filterCycle !== 'All Cycles' && item.cycle !== filterCycle) return false;
      if (filterStatus !== 'All Status' && item.status !== filterStatus) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !item.subscriptionNo.toLowerCase().includes(q) &&
          !item.tenantName.toLowerCase().includes(q) &&
          !item.product.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [renewals, activeTab, filterProduct, filterPlan, filterCycle, filterStatus, searchQuery]);

  const selectedRenewal =
    filteredRenewals.find((r) => r.id === selectedRenewalId) ||
    filteredRenewals[0] ||
    renewals[0];

  const selectedNumericId =
    selectedRenewal?.id && /^\d+$/.test(selectedRenewal.id) ? Number(selectedRenewal.id) : 0;

  const {
    data: usageOverviewData,
    isLoading: isUsageLoading,
    isFetching: isUsageFetching,
  } = useGetSubscriptionUsageOverviewQuery(
    { Subscription_Id: selectedNumericId },
    { skip: !selectedNumericId, refetchOnMountOrArgChange: true }
  );

  const kpi = useMemo(() => {
    const total = renewals.length;
    const pipeline = renewals.reduce((acc, r) => acc + r.amountValue, 0);
    const autoCount = renewals.filter((r) => r.autoRenew).length;
    const autoPct = total > 0 ? ((autoCount / total) * 100).toFixed(1) : '0.0';
    const dueSoon = renewals.filter((r) => r.daysRemaining >= 0 && r.daysRemaining <= 7).length;
    const overdue = renewals.filter((r) => r.status === 'Overdue').length;
    return { total, pipeline, autoCount, autoPct, dueSoon, overdue };
  }, [renewals]);

  const handleSelectAll = (checked: boolean) => {
    setSelectedRowIds(checked ? filteredRenewals.map((r) => r.id) : []);
  };

  const handleRowCheckbox = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedRowIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleToggleAutoRenew = async (item: RenewalItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const numericId = /^\d+$/.test(item.id) ? Number(item.id) : 0;
    if (!numericId) return;
    try {
      await updateAutoRenewal({
        Subscription_Id: numericId,
        Auto_Renewal_Flag: !item.autoRenew,
      }).unwrap();
      toast.success(`Auto-renewal ${!item.autoRenew ? 'enabled' : 'disabled'} for ${item.subscriptionNo}`);
      refetchSubscriptions();
    } catch (err: any) {
      toast.error(err?.data?.detail || err?.data?.Error || 'Failed to update auto-renewal');
    }
  };

  const handleProcessRenew = async (item: RenewalItem) => {
    const numericId = /^\d+$/.test(item.id) ? Number(item.id) : 0;
    if (!numericId) return;
    try {
      await activateSubscription({ Subscription_Id: numericId }).unwrap();
      toast.success(`Renewal / activation processed for ${item.subscriptionNo}`);
      refetchSubscriptions();
    } catch (err: any) {
      toast.error(err?.data?.detail || err?.data?.Error || 'Failed to process renewal');
    }
  };

  const handleBatchRenewals = async () => {
    const ids = selectedRowIds.filter((id) => /^\d+$/.test(id)).map(Number);
    if (ids.length === 0) {
      toast.info('Select at least one subscription to process batch renewals');
      return;
    }
    let ok = 0;
    for (const subId of ids) {
      try {
        await activateSubscription({ Subscription_Id: subId }).unwrap();
        ok += 1;
      } catch {
        // continue remaining
      }
    }
    toast.success(`Processed renewal for ${ok} of ${ids.length} subscription(s)`);
    refetchSubscriptions();
  };

  const handleStartTrial = async (item: RenewalItem) => {
    const numericId = /^\d+$/.test(item.id) ? Number(item.id) : 0;
    if (!numericId) return;
    try {
      const res: any = await startTenantTrial({ Subscription_Id: numericId }).unwrap();
      toast.success(res?.Message || `Trial started for ${item.subscriptionNo}`);
      refetchSubscriptions();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to start trial');
    }
  };

  const handleSubmitTrialModal = async () => {
    if (!selectedNumericId || !trialModal) return;
    try {
      if (trialModal === 'extend') {
        if (!extensionRemarks.trim()) {
          toast.error('Remarks are required to extend a trial');
          return;
        }
        await extendTenantTrial({
          Subscription_Id: selectedNumericId,
          Extension_Days: Math.min(30, Math.max(1, Number(extensionDays) || 7)),
          Remarks: extensionRemarks.trim(),
        }).unwrap();
        toast.success(`Trial extended by ${extensionDays} day(s)`);
      } else {
        const payId = Number(convertPaymentId);
        if (!payId || payId < 1) {
          toast.error('Valid Payment ID is required to convert trial');
          return;
        }
        await convertTenantTrial({
          Subscription_Id: selectedNumericId,
          Payment_Id: payId,
        }).unwrap();
        toast.success(`Trial converted to paid subscription`);
      }
      setTrialModal(null);
      setExtensionRemarks('');
      setConvertPaymentId('');
      refetchSubscriptions();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Trial action failed');
    }
  };

  const handleExportSchedule = () => {
    if (filteredRenewals.length === 0) {
      toast.info('No renewal records to export');
      return;
    }
    const headers = ['Subscription No', 'Tenant / Customer', 'Product', 'Plan', 'Cycle', 'Renewal Date', 'Amount', 'Auto-Renew', 'Status'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredRenewals.map((r) =>
      [r.subscriptionNo, r.tenantName, r.product, r.plan, r.cycle, r.expiryDate, r.amount, r.autoRenew ? 'Yes' : 'No', r.status]
        .map(esc)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `renewals-schedule-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredRenewals.length} renewal record(s) to CSV`);
  };

  const handleResetFilters = () => {
    setFilterProduct('All Products');
    setFilterPlan('All Plans');
    setFilterCycle('All Cycles');
    setFilterStatus('All Status');
    setSearchQuery('');
    setActiveTab('all');
  };

  const isBusy = isSubsLoading || isSubsFetching;

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* 1. BREADCRUMBS */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="hover:text-slate-800 cursor-pointer" onClick={() => router.push('/subscriptions/plans')}>
          Subscriptions
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">Renewals &amp; Expiry</span>
      </div>

      {/* 2. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Renewals &amp; Expiry</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Monitor upcoming subscription renewals, track expiring tenant contracts, and manage auto-renewal &amp; trial workflows.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportSchedule}
            className="h-9 gap-1.5 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export Schedule
          </Button>
          <Button
            onClick={handleBatchRenewals}
            disabled={isActivating}
            className="h-9 gap-1.5 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isActivating ? 'Processing...' : 'Process Batch Renewals'}
          </Button>
        </div>
      </div>

      {/* 3. METRIC CARDS (Live API Counts) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
            <CalendarClock className="h-5 w-5 text-[#6222cc]" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Tracked Subscriptions</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isBusy ? '...' : kpi.total}</div>
            <div className="text-[11px] font-medium text-slate-400 mt-0.5">
              Pipeline: ₹{kpi.pipeline.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Auto-Renew Enabled</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isBusy ? '...' : `${kpi.autoPct}%`}</div>
            <div className="text-[11px] font-medium text-emerald-600 mt-0.5">{kpi.autoCount} Subscriptions</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Due in &lt; 7 Days</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isBusy ? '...' : kpi.dueSoon}</div>
            <div className="text-[11px] font-medium text-amber-600 mt-0.5">Expiring soon</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-rose-50 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Overdue / Expired</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isBusy ? '...' : kpi.overdue}</div>
            <div className="text-[11px] font-medium text-rose-600 mt-0.5">Action required</div>
          </div>
        </div>
      </div>

      {/* 4. TABS */}
      <div className="border-b border-slate-200">
        <div className="flex items-center gap-6 overflow-x-auto">
          {[
            { id: 'all', label: 'All Renewals' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'due-soon', label: 'Due This Week' },
            { id: 'auto-renew', label: 'Auto-Renew Active' },
            { id: 'manual', label: 'Manual Renewal' },
            { id: 'overdue', label: 'Grace Period & Overdue' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  'pb-3 text-sm font-medium transition-colors relative whitespace-nowrap cursor-pointer',
                  isActive ? 'text-[#6222cc] font-semibold' : 'text-slate-500 hover:text-slate-800'
                )}
              >
                {tab.label}
                {isActive && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6222cc] rounded-full" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. FILTER BAR */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="flex flex-col gap-1 min-w-[130px]">
            <span className="text-[11px] font-medium text-slate-500">Product</span>
            <div className="relative">
              <select
                value={filterProduct}
                onChange={(e) => setFilterProduct(e.target.value)}
                className="w-full h-8 pl-2.5 pr-7 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 appearance-none focus:outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
              >
                <option value="All Products">All Products</option>
                {productLookups.map((p: any) => (
                  <option key={p.id} value={p.Product_Name}>
                    {p.Product_Name}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-col gap-1 min-w-[110px]">
            <span className="text-[11px] font-medium text-slate-500">Plan</span>
            <div className="relative">
              <select
                value={filterPlan}
                onChange={(e) => setFilterPlan(e.target.value)}
                className="w-full h-8 pl-2.5 pr-7 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 appearance-none focus:outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
              >
                <option value="All Plans">All Plans</option>
                {planNameOptions.map((pn) => (
                  <option key={pn} value={pn}>
                    {pn}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-col gap-1 min-w-[110px]">
            <span className="text-[11px] font-medium text-slate-500">Cycle</span>
            <div className="relative">
              <select
                value={filterCycle}
                onChange={(e) => setFilterCycle(e.target.value)}
                className="w-full h-8 pl-2.5 pr-7 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 appearance-none focus:outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
              >
                <option>All Cycles</option>
                <option>Monthly</option>
                <option>Annual</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-col gap-1 min-w-[110px]">
            <span className="text-[11px] font-medium text-slate-500">Renewal Status</span>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full h-8 pl-2.5 pr-7 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 appearance-none focus:outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
              >
                <option>All Status</option>
                <option>Upcoming</option>
                <option>Due Soon</option>
                <option>Overdue</option>
                <option>Processing</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetFilters}
            className="h-8 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Reset
          </Button>
          <Button
            size="sm"
            onClick={() => {
              refetchSubscriptions();
              refetchRenewalDues();
              toast.success('Renewal list refreshed');
            }}
            className="h-8 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold px-4 rounded-lg shadow-xs cursor-pointer"
          >
            Apply
          </Button>
        </div>
      </div>

      {/* 6. SEARCH AND MAIN TWO-COLUMN SPLIT */}
      <div className="flex flex-col lg:flex-row items-start gap-5">
        <div className="w-full min-w-0 lg:flex-1 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <Input
                placeholder="Search subscription no, tenant or customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 pl-8 text-xs bg-white border-slate-200 rounded-lg"
              />
            </div>

            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowColumnsMenu((prev) => !prev)}
                className="h-8 gap-1 text-xs border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <SlidersHorizontal className="h-3 w-3 text-slate-400" />
                Columns
              </Button>
              {showColumnsMenu && (
                <div className="absolute right-0 mt-1.5 w-44 bg-white rounded-xl border border-slate-200 shadow-lg p-2.5 z-30 space-y-1.5 text-xs">
                  <div className="font-bold text-slate-800 pb-1 border-b border-slate-100">Visible Columns</div>
                  {[
                    { key: 'productPlan', label: 'Product & Plan' },
                    { key: 'cycle', label: 'Cycle' },
                    { key: 'renewalDate', label: 'Renewal Date' },
                    { key: 'amount', label: 'Amount' },
                    { key: 'autoRenew', label: 'Auto-Renew' },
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

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3 w-8 text-center">
                      <input
                        type="checkbox"
                        checked={selectedRowIds.length === filteredRenewals.length && filteredRenewals.length > 0}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Subscription No.</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Tenant / Customer</th>
                    {visibleCols.productPlan && <th className="py-2.5 px-3 whitespace-nowrap">Product &amp; Plan</th>}
                    {visibleCols.cycle && <th className="py-2.5 px-3 whitespace-nowrap">Cycle</th>}
                    {visibleCols.renewalDate && <th className="py-2.5 px-3 whitespace-nowrap">Renewal Date</th>}
                    {visibleCols.amount && <th className="py-2.5 px-3 whitespace-nowrap">Amount</th>}
                    {visibleCols.autoRenew && <th className="py-2.5 px-3 whitespace-nowrap">Auto-Renew</th>}
                    {visibleCols.status && <th className="py-2.5 px-3 whitespace-nowrap">Status</th>}
                    <th className="py-2.5 px-3 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isBusy ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-500">
                        <div className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                          <span>Loading renewals...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredRenewals.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        No renewal records found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredRenewals.map((item) => {
                      const isSelected = selectedRenewalId === item.id;
                      const isChecked = selectedRowIds.includes(item.id);

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedRenewalId(item.id)}
                          className={cn(
                            'transition-colors cursor-pointer text-slate-700',
                            isSelected ? 'bg-purple-50/60 font-medium' : 'hover:bg-slate-50/60'
                          )}
                        >
                          <td className="py-3 px-3 text-center" onClick={(e) => handleRowCheckbox(item.id, e)}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 font-semibold text-[#6222cc] whitespace-nowrap">
                            {item.subscriptionNo}
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-800 whitespace-nowrap">
                            {item.tenantName}
                          </td>
                          {visibleCols.productPlan && (
                            <td className="py-3 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-semibold', item.productColor)}>
                                  {item.product}
                                </span>
                                <span className="text-slate-500 text-[11px] font-normal">{item.plan}</span>
                              </div>
                            </td>
                          )}
                          {visibleCols.cycle && (
                            <td className="py-3 px-3 whitespace-nowrap text-slate-600">{item.cycle}</td>
                          )}
                          {visibleCols.renewalDate && (
                            <td className="py-3 px-3 whitespace-nowrap">
                              <div className="text-slate-800">{item.expiryDate}</div>
                              <div className="text-[10px] text-slate-400">
                                {item.daysRemaining >= 0 ? `in ${item.daysRemaining} days` : `${Math.abs(item.daysRemaining)}d overdue`}
                              </div>
                            </td>
                          )}
                          {visibleCols.amount && (
                            <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">{item.amount}</td>
                          )}
                          {visibleCols.autoRenew && (
                            <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => handleToggleAutoRenew(item, e)}>
                              <button
                                type="button"
                                disabled={isUpdatingAutoRenewal}
                                className={cn(
                                  'relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                                  item.autoRenew ? 'bg-[#6222cc]' : 'bg-slate-300'
                                )}
                              >
                                <span
                                  className={cn(
                                    'pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow transition',
                                    item.autoRenew ? 'translate-x-4' : 'translate-x-0'
                                  )}
                                />
                              </button>
                            </td>
                          )}
                          {visibleCols.status && (
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                  item.status === 'Upcoming' && 'bg-emerald-50 text-emerald-700',
                                  item.status === 'Due Soon' && 'bg-amber-50 text-amber-700',
                                  item.status === 'Processing' && 'bg-blue-50 text-[#6222cc]',
                                  item.status === 'Overdue' && 'bg-rose-50 text-rose-700'
                                )}
                              >
                                {item.status}
                              </span>
                            </td>
                          )}
                          <td className="py-3 px-3 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRenewalId(item.id);
                                  setDetailTab('usage');
                                }}
                                title="Inspect Usage Overview"
                                className="p-1 text-slate-400 hover:text-[#6222cc] cursor-pointer"
                              >
                                <Calendar className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleProcessRenew(item)}
                                title="Renew / Activate"
                                className="p-1 text-slate-400 hover:text-[#6222cc] cursor-pointer"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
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

            <div className="bg-slate-50/75 border-t border-slate-200 px-4 py-2.5 flex items-center justify-between text-xs text-slate-500">
              <div>Showing {filteredRenewals.length} of {renewals.length} renewal records</div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: RENEWAL, USAGE & TRIAL DETAILS PANEL */}
        <div className="w-full lg:w-[360px] xl:w-[390px] bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4 shrink-0">
          {!selectedRenewal ? (
            <div className="py-12 text-center text-xs text-slate-400">
              {isBusy ? 'Loading renewal details...' : 'Select a subscription to inspect renewal, usage, and trial controls.'}
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    Renewal: {selectedRenewal.subscriptionNo}
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                        selectedRenewal.status === 'Upcoming' && 'bg-emerald-50 text-emerald-700',
                        selectedRenewal.status === 'Due Soon' && 'bg-amber-50 text-amber-700',
                        selectedRenewal.status === 'Processing' && 'bg-blue-50 text-[#6222cc]',
                        selectedRenewal.status === 'Overdue' && 'bg-rose-50 text-rose-700'
                      )}
                    >
                      {selectedRenewal.status}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-800 mt-1">{selectedRenewal.tenantName}</div>
                  <div className="text-xs text-slate-400">
                    {selectedRenewal.product} &gt; {selectedRenewal.plan} ({selectedRenewal.cycle})
                  </div>
                </div>
              </div>

              {/* Sub-tabs */}
              <div className="flex items-center gap-3.5 border-b border-slate-100 text-xs font-medium text-slate-500 pb-2 overflow-x-auto">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'usage', label: 'Usage' },
                  { id: 'invoice', label: 'Quote' },
                  { id: 'payment', label: 'Payment' },
                  { id: 'reminders', label: 'Reminders' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setDetailTab(tab.id as any)}
                    className={cn(
                      'cursor-pointer pb-0.5 transition-colors whitespace-nowrap',
                      detailTab === tab.id ? 'text-[#6222cc] font-semibold border-b-2 border-[#6222cc]' : 'hover:text-slate-800'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {detailTab === 'overview' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2 bg-slate-50/70 p-3 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Tenant Code</span>
                      <span className="font-semibold text-slate-700">{selectedRenewal.tenantCode}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Renewal Date</span>
                      <span className="font-semibold text-slate-900">{selectedRenewal.expiryDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Renewal Amount</span>
                      <span className="font-bold text-[#6222cc] text-sm">{selectedRenewal.amount}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Days Remaining</span>
                      <span className={cn('font-semibold', selectedRenewal.daysRemaining <= 7 ? 'text-amber-600 font-bold' : 'text-slate-700')}>
                        {selectedRenewal.daysRemaining >= 0 ? `${selectedRenewal.daysRemaining} Days` : 'Overdue'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-white">
                    <div>
                      <span className="font-medium text-slate-800 block text-xs">Auto-Renewal</span>
                      <span className="text-[11px] text-slate-400">Update via SubscriptionAutoRenewalUpdate</span>
                    </div>
                    <button
                      type="button"
                      disabled={isUpdatingAutoRenewal}
                      onClick={() => handleToggleAutoRenew(selectedRenewal)}
                      className={cn(
                        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                        selectedRenewal.autoRenew ? 'bg-[#6222cc]' : 'bg-slate-300'
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition',
                          selectedRenewal.autoRenew ? 'translate-x-4' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>

                  {/* Trial Lifecycle Quick Actions */}
                  <div className="p-3 rounded-lg border border-purple-100 bg-purple-50/40 space-y-2">
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5 text-xs">
                      <Hourglass className="h-3.5 w-3.5 text-[#6222cc]" />
                      Trial Controls
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isStartingTrial}
                        onClick={() => handleStartTrial(selectedRenewal)}
                        className="h-7 text-[11px] px-1.5 cursor-pointer"
                      >
                        <PlayCircle className="h-3 w-3 mr-1 text-[#6222cc]" />
                        Start
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isExtendingTrial}
                        onClick={() => {
                          setExtensionDays('7');
                          setExtensionRemarks('');
                          setTrialModal('extend');
                        }}
                        className="h-7 text-[11px] px-1.5 cursor-pointer"
                      >
                        Extend
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isConvertingTrial}
                        onClick={() => {
                          setConvertPaymentId('');
                          setTrialModal('convert');
                        }}
                        className="h-7 text-[11px] px-1.5 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3 mr-1 text-emerald-600" />
                        Convert
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Usage Tab Content (SubscriptionUsageOverview API) */}
              {detailTab === 'usage' && (
                <div className="space-y-2.5 text-xs">
                  {isUsageLoading || isUsageFetching ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                      <span>Loading usage overview...</span>
                    </div>
                  ) : !usageOverviewData ? (
                    <p className="py-8 text-center text-slate-400">No usage data returned for this subscription.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                        <span className="text-[11px] text-slate-400 block">Total Users</span>
                        <span className="font-bold text-slate-900 text-sm">
                          {usageOverviewData.Total_Users ?? usageOverviewData.total_users ?? '—'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                        <span className="text-[11px] text-slate-400 block">Total Storage</span>
                        <span className="font-bold text-slate-900 text-sm">
                          {usageOverviewData.Total_Storage ?? usageOverviewData.total_storage ?? '—'} GB
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                        <span className="text-[11px] text-slate-400 block">Base / Add Users</span>
                        <span className="font-semibold text-slate-800">
                          {usageOverviewData.Base_Users ?? 0} + {usageOverviewData.Additional_Users ?? 0}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                        <span className="text-[11px] text-slate-400 block">Base / Add Storage</span>
                        <span className="font-semibold text-slate-800">
                          {usageOverviewData.Base_Storage ?? 0} + {usageOverviewData.Additional_Storage ?? 0} GB
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'invoice' && (
                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Base Plan Fee ({selectedRenewal.plan})</span>
                      <span className="font-medium text-slate-900">{selectedRenewal.amount}</span>
                    </div>
                    <div className="border-t border-slate-200 pt-1.5 flex justify-between font-bold text-slate-900">
                      <span>Total Renewal</span>
                      <span className="text-[#6222cc]">{selectedRenewal.amount}</span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push('/purchase-activation/invoices')}
                    className="w-full text-xs gap-1.5 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Open Invoices
                  </Button>
                </div>
              )}

              {detailTab === 'payment' && (
                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-lg border border-slate-100 bg-slate-50 space-y-1">
                    <span className="text-[11px] text-slate-400 block">Primary Payment Method</span>
                    <span className="font-semibold text-slate-800 block text-xs">{selectedRenewal.paymentMethod}</span>
                    <span className="text-[10px] text-emerald-600 flex items-center gap-1 font-medium">
                      <Check className="h-3 w-3" /> Active Subscription Billing
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push('/purchase-activation/payments')}
                    className="w-full text-xs cursor-pointer"
                  >
                    View Payment Transactions
                  </Button>
                </div>
              )}

              {detailTab === 'reminders' && (
                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 flex items-center justify-between">
                    <div>
                      <span className="font-medium text-slate-700 block">Billing Contact</span>
                      <span className="text-[11px] text-slate-500">{selectedRenewal.billingEmail}</span>
                    </div>
                    <Mail className="h-4 w-4 text-[#6222cc]" />
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <Button
                  onClick={() => handleProcessRenew(selectedRenewal)}
                  disabled={isActivating}
                  className="w-full h-8 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold shadow-xs cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  {isActivating ? 'Processing...' : `Renew Now (${selectedRenewal.amount})`}
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push('/subscriptions/lifecycle')}
                    className="flex-1 h-8 text-xs font-medium border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    Modify Terms
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* TRIAL EXTEND / CONVERT DIALOG */}
      <Dialog open={Boolean(trialModal)} onOpenChange={(open) => !open && setTrialModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {trialModal === 'extend' ? 'Extend Tenant Trial' : 'Convert Trial to Paid'}
            </DialogTitle>
            <DialogDescription>
              {selectedRenewal
                ? `${selectedRenewal.subscriptionNo} — ${selectedRenewal.tenantName}`
                : ''}
            </DialogDescription>
          </DialogHeader>

          {trialModal === 'extend' ? (
            <div className="space-y-3 py-2 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Extension Days (1-30)</label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={extensionDays}
                  onChange={(e) => setExtensionDays(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Remarks *</label>
                <Input
                  value={extensionRemarks}
                  onChange={(e) => setExtensionRemarks(e.target.value)}
                  placeholder="Reason for trial extension..."
                  className="h-8 text-xs"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2 py-2 text-xs">
              <label className="font-semibold text-slate-700">Payment ID *</label>
              <Input
                type="number"
                min={1}
                value={convertPaymentId}
                onChange={(e) => setConvertPaymentId(e.target.value)}
                placeholder="Enter Payment Transaction ID"
                className="h-8 text-xs"
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTrialModal(null)} className="text-xs h-8">
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isExtendingTrial || isConvertingTrial}
              onClick={handleSubmitTrialModal}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8 cursor-pointer"
            >
              {isExtendingTrial || isConvertingTrial ? 'Saving...' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
