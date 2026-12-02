'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useGetSubscriptionsListQuery,
  useGetProductMasterLookupsQuery,
  useFilterPlansQuery,
  useGetSubscriptionUsageOverviewQuery,
  useStartTenantTrialMutation,
  useExtendTenantTrialMutation,
  useConvertTenantTrialMutation,
} from '@/service/api/superAdminService';
import {
  Hourglass,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Clock,
  Search,
  Download,
  SlidersHorizontal,
  ChevronDown,
  Check,
  Sparkles,
  Plus,
  Loader2,
  PlayCircle,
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

export interface TenantTrialItem {
  id: string;
  trialCode: string;
  tenantName: string;
  tenantCode: string;
  product: string;
  productColor: string;
  edition: string;
  startDate: string;
  endDate: string;
  daysRemaining: number;
  totalDurationDays: number;
  usersActive: number;
  userLimit: number;
  storageUsedGb: number;
  storageLimitGb: number;
  status: 'Active' | 'Expiring Soon' | 'Converted' | 'Expired' | 'Pending';
  rawStatus: string;
  contactPerson: string;
  contactEmail: string;
}

function daysBetween(start?: string | null, end?: string | null): { remaining: number; total: number } {
  const s = start && start !== '-' ? new Date(start) : null;
  const e = end && end !== '-' ? new Date(end) : null;
  const now = new Date();
  const remaining = e && !Number.isNaN(e.getTime())
    ? Math.ceil((e.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : 14;
  const total = s && e && !Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime())
    ? Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)))
    : 14;
  return { remaining, total };
}

export function SubscriptionTrialsScreen() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'expiring' | 'converted' | 'expired'>('all');
  const [filterProduct, setFilterProduct] = useState('All Products');
  const [filterEdition, setFilterEdition] = useState('All Plans');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [searchQuery, setSearchQuery] = useState('');
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    productEdition: true,
    trialDates: true,
    daysLeft: true,
    status: true,
  });

  const [selectedTrialId, setSelectedTrialId] = useState<string>('');
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);

  // Modal state for Extend / Convert
  const [trialModal, setTrialModal] = useState<null | 'extend' | 'convert'>(null);
  const [extensionDays, setExtensionDays] = useState('7');
  const [extensionRemarks, setExtensionRemarks] = useState('');
  const [convertPaymentId, setConvertPaymentId] = useState('');

  const {
    data: subscriptionsRaw,
    isLoading: isSubsLoading,
    isFetching: isSubsFetching,
    refetch: refetchSubscriptions,
  } = useGetSubscriptionsListQuery(undefined, { refetchOnMountOrArgChange: true });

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

  const [startTenantTrial, { isLoading: isStartingTrial }] = useStartTenantTrialMutation();
  const [extendTenantTrial, { isLoading: isExtendingTrial }] = useExtendTenantTrialMutation();
  const [convertTenantTrial, { isLoading: isConvertingTrial }] = useConvertTenantTrialMutation();

  const trials: TenantTrialItem[] = useMemo(() => {
    const rawList = Array.isArray(subscriptionsRaw) ? subscriptionsRaw : [];
    const trialCandidates = rawList.filter((row: any) => {
      const st = String(row.Status || row.status || '').toLowerCase();
      return (
        Boolean(row.is_trial) ||
        st === 'trial' ||
        st === 'pending_payment' ||
        Boolean(row.Trial_Start_Date) ||
        Boolean(row.Trial_Converted_Date)
      );
    });

    const source = trialCandidates.length > 0 ? trialCandidates : rawList;
    return source.map((row: any, idx: number) => {
      const rawStatus = String(row.Status || row.status || '').toLowerCase();
      const start = row.Trial_Start_Date || row.Start_Date || row.start_date || row.SubscriptionDate || '-';
      const end = row.Trial_End_Date || row.End_Date || row.end_date || '-';
      const { remaining, total } = daysBetween(start, end);
      const statusNorm: TenantTrialItem['status'] =
        rawStatus === 'active' && row.Trial_Converted_Date
          ? 'Converted'
          : rawStatus === 'pending_payment'
            ? 'Pending'
            : remaining < 0 || rawStatus === 'expired'
              ? 'Expired'
              : remaining <= 3
                ? 'Expiring Soon'
                : 'Active';

      return {
        id: String(row.id ?? idx),
        trialCode: row.Subscription_Id || `TRL-${row.id}`,
        tenantName: row.Customer_Name || 'Valued Customer',
        tenantCode: `TEN-${row.Customer_Id || row.id}`,
        product: row.Product_Name || 'Global',
        productColor: 'bg-purple-100 text-purple-800',
        edition: row.Plan_Name || 'Standard',
        startDate: start,
        endDate: end,
        daysRemaining: remaining,
        totalDurationDays: total,
        usersActive: Number(row.Active_Users ?? 0),
        userLimit: Number(row.No_Of_Users ?? row.Base_Users ?? 10),
        storageUsedGb: Number(row.Storage_Used ?? 0),
        storageLimitGb: Number(row.AllocatedStorage ?? row.Basestorage_Size ?? 10),
        status: statusNorm,
        rawStatus,
        contactPerson: row.Contact_Name || row.Customer_Name || 'Primary Contact',
        contactEmail: row.Customer_Email || row.Mail || '—',
      };
    });
  }, [subscriptionsRaw]);

  const filteredTrials = useMemo(() => {
    return trials.filter((item) => {
      if (activeTab === 'active' && item.status !== 'Active') return false;
      if (activeTab === 'expiring' && item.status !== 'Expiring Soon') return false;
      if (activeTab === 'converted' && item.status !== 'Converted') return false;
      if (activeTab === 'expired' && item.status !== 'Expired') return false;

      if (filterProduct !== 'All Products' && item.product !== filterProduct) return false;
      if (filterEdition !== 'All Plans' && item.edition !== filterEdition) return false;
      if (filterStatus !== 'All Status' && item.status !== filterStatus) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !item.trialCode.toLowerCase().includes(q) &&
          !item.tenantName.toLowerCase().includes(q) &&
          !item.product.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [trials, activeTab, filterProduct, filterEdition, filterStatus, searchQuery]);

  const selectedTrial =
    filteredTrials.find((t) => t.id === selectedTrialId) ||
    filteredTrials[0] ||
    trials[0];

  const selectedNumericId =
    selectedTrial?.id && /^\d+$/.test(selectedTrial.id) ? Number(selectedTrial.id) : 0;

  const {
    data: usageOverviewData,
    isLoading: isUsageLoading,
    isFetching: isUsageFetching,
  } = useGetSubscriptionUsageOverviewQuery(
    { Subscription_Id: selectedNumericId },
    { skip: !selectedNumericId, refetchOnMountOrArgChange: true }
  );

  const kpi = useMemo(() => {
    const active = trials.filter((t) => t.status === 'Active' || t.status === 'Expiring Soon').length;
    const expiring = trials.filter((t) => t.status === 'Expiring Soon').length;
    const converted = trials.filter((t) => t.status === 'Converted').length;
    const convRate = trials.length > 0 ? ((converted / trials.length) * 100).toFixed(1) : '0.0';
    return { active, expiring, converted, convRate, total: trials.length };
  }, [trials]);

  const handleSelectAll = (checked: boolean) => {
    setSelectedRowIds(checked ? filteredTrials.map((t) => t.id) : []);
  };

  const handleRowCheckbox = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedRowIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleStartTrial = async (item: TenantTrialItem) => {
    const numericId = /^\d+$/.test(item.id) ? Number(item.id) : 0;
    if (!numericId) return;
    try {
      const res: any = await startTenantTrial({ Subscription_Id: numericId }).unwrap();
      toast.success(res?.Message || `Trial started for ${item.tenantName}`);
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
          toast.error('Remarks are required');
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
          toast.error('Valid Payment ID is required');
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

  const handleExportTrials = () => {
    if (filteredTrials.length === 0) {
      toast.info('No trial records to export');
      return;
    }
    const headers = ['Trial / Sub No', 'Tenant / Customer', 'Product', 'Plan', 'Start Date', 'End Date', 'Days Remaining', 'Status'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredTrials.map((t) =>
      [t.trialCode, t.tenantName, t.product, t.edition, t.startDate, t.endDate, t.daysRemaining, t.status]
        .map(esc)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tenant-trials-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredTrials.length} trial record(s) to CSV`);
  };

  const handleResetFilters = () => {
    setFilterProduct('All Products');
    setFilterEdition('All Plans');
    setFilterStatus('All Status');
    setSearchQuery('');
    setActiveTab('all');
  };

  const isBusy = isSubsLoading || isSubsFetching;

  const totalUsersLimit = usageOverviewData?.Total_Users ?? usageOverviewData?.total_users ?? selectedTrial?.userLimit ?? 0;
  const totalStorageLimit = usageOverviewData?.Total_Storage ?? usageOverviewData?.total_storage ?? selectedTrial?.storageLimitGb ?? 0;

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* 1. BREADCRUMBS */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="hover:text-slate-800 cursor-pointer" onClick={() => router.push('/subscriptions/plans')}>
          Subscriptions
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">Tenant Trials</span>
      </div>

      {/* 2. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tenant Trials</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track tenant trial subscriptions, inspect live usage quotas, and start, extend, or convert trials.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportTrials}
            className="h-9 gap-1.5 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export Trials
          </Button>
          <Button
            onClick={() => router.push('/subscriptions/lifecycle')}
            className="h-9 gap-1.5 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Provision Trial
          </Button>
        </div>
      </div>

      {/* 3. METRIC CARDS (Live API Counts) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
            <Hourglass className="h-5 w-5 text-[#6222cc]" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Active Trials</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isBusy ? '...' : kpi.active}</div>
            <div className="text-[11px] font-medium text-slate-400 mt-0.5">of {kpi.total} total</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Expiring Soon</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isBusy ? '...' : kpi.expiring}</div>
            <div className="text-[11px] font-medium text-amber-600 mt-0.5">&le; 3 days remaining</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Conversion Rate</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isBusy ? '...' : `${kpi.convRate}%`}</div>
            <div className="text-[11px] font-medium text-emerald-600 mt-0.5">Converted to paid</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5 text-[#6222cc]" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Converted Trials</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isBusy ? '...' : kpi.converted}</div>
            <div className="text-[11px] font-medium text-[#6222cc] mt-0.5">Active subscriptions</div>
          </div>
        </div>
      </div>

      {/* 4. TABS */}
      <div className="border-b border-slate-200">
        <div className="flex items-center gap-6 overflow-x-auto">
          {[
            { id: 'all', label: 'All Trials' },
            { id: 'active', label: 'Active' },
            { id: 'expiring', label: 'Expiring Soon' },
            { id: 'converted', label: 'Converted' },
            { id: 'expired', label: 'Expired' },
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
                value={filterEdition}
                onChange={(e) => setFilterEdition(e.target.value)}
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
            <span className="text-[11px] font-medium text-slate-500">Status</span>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full h-8 pl-2.5 pr-7 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 appearance-none focus:outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
              >
                <option>All Status</option>
                <option>Active</option>
                <option>Expiring Soon</option>
                <option>Converted</option>
                <option>Expired</option>
                <option>Pending</option>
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
              toast.success('Trial list refreshed');
            }}
            className="h-8 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold px-4 rounded-lg shadow-xs cursor-pointer"
          >
            Apply
          </Button>
        </div>
      </div>

      {/* 6. SEARCH AND MAIN TWO-COLUMN SPLIT */}
      <div className="flex flex-col lg:flex-row items-start gap-5">
        <div className="w-full lg:flex-1 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <Input
                placeholder="Search trial code, tenant or product..."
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
                    { key: 'productEdition', label: 'Product & Plan' },
                    { key: 'trialDates', label: 'Trial Dates' },
                    { key: 'daysLeft', label: 'Days Left' },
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
                        checked={selectedRowIds.length === filteredTrials.length && filteredTrials.length > 0}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Trial / Sub No.</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Tenant / Customer</th>
                    {visibleCols.productEdition && <th className="py-2.5 px-3 whitespace-nowrap">Product &amp; Plan</th>}
                    {visibleCols.trialDates && <th className="py-2.5 px-3 whitespace-nowrap">Trial Dates</th>}
                    {visibleCols.daysLeft && <th className="py-2.5 px-3 whitespace-nowrap">Days Left</th>}
                    {visibleCols.status && <th className="py-2.5 px-3 whitespace-nowrap">Status</th>}
                    <th className="py-2.5 px-3 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isBusy ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <div className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                          <span>Loading trials...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredTrials.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No trial subscriptions found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTrials.map((item) => {
                      const isSelected = selectedTrialId === item.id;
                      const isChecked = selectedRowIds.includes(item.id);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedTrialId(item.id)}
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
                          <td className="py-3 px-3 font-semibold text-[#6222cc] whitespace-nowrap">{item.trialCode}</td>
                          <td className="py-3 px-3 font-medium text-slate-800 whitespace-nowrap">{item.tenantName}</td>
                          {visibleCols.productEdition && (
                            <td className="py-3 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-semibold', item.productColor)}>
                                  {item.product}
                                </span>
                                <span className="text-slate-500 text-[11px] font-normal">{item.edition}</span>
                              </div>
                            </td>
                          )}
                          {visibleCols.trialDates && (
                            <td className="py-3 px-3 whitespace-nowrap">
                              <div className="text-slate-800">{item.startDate}</div>
                              <div className="text-[10px] text-slate-400">Ends: {item.endDate}</div>
                            </td>
                          )}
                          {visibleCols.daysLeft && (
                            <td className="py-3 px-3 whitespace-nowrap font-semibold">
                              {item.daysRemaining > 0 ? (
                                <span className={cn(item.daysRemaining <= 3 ? 'text-amber-600' : 'text-slate-700')}>
                                  {item.daysRemaining} days
                                </span>
                              ) : (
                                <span className="text-slate-400">Ended</span>
                              )}
                            </td>
                          )}
                          {visibleCols.status && (
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                  item.status === 'Active' && 'bg-blue-50 text-[#6222cc]',
                                  item.status === 'Expiring Soon' && 'bg-amber-50 text-amber-700',
                                  item.status === 'Converted' && 'bg-emerald-50 text-emerald-700',
                                  item.status === 'Expired' && 'bg-rose-50 text-rose-700',
                                  item.status === 'Pending' && 'bg-slate-100 text-slate-700'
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
                                onClick={() => handleStartTrial(item)}
                                title="Start Trial"
                                className="p-1 text-slate-400 hover:text-[#6222cc] cursor-pointer"
                              >
                                <PlayCircle className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTrialId(item.id);
                                  setExtensionDays('7');
                                  setExtensionRemarks('');
                                  setTrialModal('extend');
                                }}
                                title="Extend Trial"
                                className="p-1 text-slate-400 hover:text-[#6222cc] cursor-pointer"
                              >
                                <Clock className="h-3.5 w-3.5" />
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
              <div>Showing {filteredTrials.length} of {trials.length} trial records</div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: TRIAL DETAILS & USAGE PANEL */}
        <div className="w-full lg:w-[380px] bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4 shrink-0">
          {!selectedTrial ? (
            <div className="py-12 text-center text-xs text-slate-400">
              {isBusy ? 'Loading trial details...' : 'Select a trial record to inspect usage and manage lifecycle.'}
            </div>
          ) : (
            <>
              <div>
                <div className="text-xs font-bold text-slate-900 tracking-tight flex items-center justify-between">
                  <span>Trial: {selectedTrial.trialCode}</span>
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                      selectedTrial.status === 'Active' && 'bg-blue-50 text-[#6222cc]',
                      selectedTrial.status === 'Expiring Soon' && 'bg-amber-50 text-amber-700',
                      selectedTrial.status === 'Converted' && 'bg-emerald-50 text-emerald-700',
                      selectedTrial.status === 'Expired' && 'bg-rose-50 text-rose-700',
                      selectedTrial.status === 'Pending' && 'bg-slate-100 text-slate-700'
                    )}
                  >
                    {selectedTrial.status}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-800 mt-1">{selectedTrial.tenantName}</div>
                <div className="text-xs text-slate-400">
                  {selectedTrial.product} &gt; {selectedTrial.edition}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1.5">
                <div className="flex justify-between text-[11px] font-medium text-slate-600">
                  <span>Start: {selectedTrial.startDate}</span>
                  <span>End: {selectedTrial.endDate}</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#6222cc] h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          5,
                          ((selectedTrial.totalDurationDays - Math.max(0, selectedTrial.daysRemaining)) /
                            selectedTrial.totalDurationDays) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
                <div className="text-right text-[10px] font-semibold text-[#6222cc]">
                  {selectedTrial.daysRemaining > 0
                    ? `${selectedTrial.daysRemaining} days remaining`
                    : 'Trial Period Concluded'}
                </div>
              </div>

              {/* Live SubscriptionUsageOverview Quotas */}
              <div className="space-y-2 text-xs">
                {isUsageLoading || isUsageFetching ? (
                  <div className="py-4 flex items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                    <span>Loading usage overview...</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-center py-1 border-b border-slate-100">
                      <span className="text-slate-500">Allocated User Seats</span>
                      <span className="font-semibold text-slate-800">{totalUsersLimit} Seats</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-slate-100">
                      <span className="text-slate-500">Cloud Storage Allocated</span>
                      <span className="font-semibold text-slate-800">{totalStorageLimit} GB</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-slate-100">
                      <span className="text-slate-500">Tenant Code</span>
                      <span className="font-mono font-semibold text-slate-700">{selectedTrial.tenantCode}</span>
                    </div>
                    <div className="flex justify-between items-center py-1">
                      <span className="text-slate-500">Contact</span>
                      <span className="font-medium text-slate-700">{selectedTrial.contactPerson}</span>
                    </div>
                  </>
                )}
              </div>

              {/* Action buttons wired to TenantTrialStart, TenantTrialExtend, TenantTrialConvert */}
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                {selectedTrial.status !== 'Converted' ? (
                  <Button
                    disabled={isConvertingTrial}
                    onClick={() => {
                      setConvertPaymentId('');
                      setTrialModal('convert');
                    }}
                    className="w-full h-8 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                    Convert to Paid Subscription
                  </Button>
                ) : (
                  <div className="text-center py-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg">
                    <Check className="h-3.5 w-3.5 inline mr-1" />
                    Active Paying Customer
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isStartingTrial}
                    onClick={() => handleStartTrial(selectedTrial)}
                    className="flex-1 h-8 text-xs font-medium border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    {isStartingTrial ? 'Starting...' : 'Start Trial'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isExtendingTrial}
                    onClick={() => {
                      setExtensionDays('7');
                      setExtensionRemarks('');
                      setTrialModal('extend');
                    }}
                    className="flex-1 h-8 text-xs font-medium border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    Extend Trial
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* EXTEND / CONVERT TRIAL MODAL */}
      <Dialog open={Boolean(trialModal)} onOpenChange={(open) => !open && setTrialModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {trialModal === 'extend' ? 'Extend Tenant Trial' : 'Convert Trial to Paid'}
            </DialogTitle>
            <DialogDescription>
              {selectedTrial ? `${selectedTrial.trialCode} — ${selectedTrial.tenantName}` : ''}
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
