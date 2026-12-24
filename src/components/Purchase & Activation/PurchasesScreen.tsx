'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingCart,
  Check,
  Clock,
  XCircle,
  Layers,
  Search,
  Download,
  LayoutGrid,
  Eye,
  MoreVertical,
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  Zap,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PurchaseActivationTabs } from './PurchaseActivationTabs';
import { PurchaseRecord, ProductType, PlanEdition } from './purchaseActivationTypes';
import { getProductBadgeStyle, getStatusBadgeStyle } from './purchaseActivationUtils';
import { formatPurchaseAmount } from './PurchaseSubscriptionFields';
import { RegisterPurchaseModal } from './RegisterPurchaseModal';
import {
  useGetPurchaseActivationPaginatedQuery,
  useFilterPurchaseActivationQuery,
  useGetPurchaseActivationKPIQuery,
  useGetPurchaseActivationLookupsQuery,
  usePurchaseActivationActionMutation,
  useDeletePurchaseActivationMutation,
  downloadPurchaseActivationExportCsv,
} from '@/service/api/superAdminService';

type LivePurchaseRecord = PurchaseRecord;

function mapBackendPurchase(row: any): LivePurchaseRecord {
  const timelineRaw = Array.isArray(row.Activation_Timeline) ? row.Activation_Timeline : [];
  const timeline =
    timelineRaw.length > 0
      ? timelineRaw.map((t: any) => ({
          title: t.step || t.title || 'Step',
          date: t.timestamp || t.date || '',
          completed: String(t.status || '').toLowerCase() === 'completed' || Boolean(t.completed),
        }))
      : [
          { title: 'Purchase Received', date: row.Purchase_Date || 'Recorded', completed: true },
          {
            title: 'Payment Confirmed',
            date: row.Payment_Status === 'Paid' ? row.Purchase_Date || 'Confirmed' : 'Pending',
            completed: row.Payment_Status === 'Paid',
          },
          {
            title: 'Activation Completed',
            date: row.Activation_Status === 'Activated' ? row.Activation_Date || 'Activated' : 'Pending',
            completed: row.Activation_Status === 'Activated',
          },
        ];

  return {
    backendId: Number(row.id),
    customerId: row.Customer_Id ? Number(row.Customer_Id) : undefined,
    subscriptionId: row.Subscription_Id ? Number(row.Subscription_Id) : undefined,
    subscriptionCode: row.subscription_code || undefined,
    id: row.Purchase_Id || row.Purchase_Code || `PUR-${row.id}`,
    customerTenant: row.customer_name || row.Customer_Name || 'Unknown Customer',
    product: (row.product_name || row.Product_Name || 'Pegatto CRM') as ProductType,
    planEdition: (row.plan_edition_display || row.Plan_Edition_Name || row.plan_name || 'Standard') as PlanEdition,
    purchaseDate: row.Purchase_Date || '-',
    amount: Number(row.Amount || 0),
    currency: row.Currency || undefined,
    paymentStatus: (row.Payment_Status || 'Pending') as any,
    activationStatus: (row.Activation_Status || 'Pending') as any,
    channel: row.Purchase_Channel || 'Direct',
    invoiceNo: row.invoice_code || undefined,
    activationDate: row.Activation_Date || (row.Activation_Status === 'Activated' ? 'Activated' : 'Pending'),
    validity: row.license_validity_label || '1 Year License',
    timeline,
  };
}

export function PurchasesScreen() {
  const [selectedPurchase, setSelectedPurchase] = useState<LivePurchaseRecord | null>(null);
  const [editPurchase, setEditPurchase] = useState<LivePurchaseRecord | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(true);
  const [createResetKey, setCreateResetKey] = useState(0);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [visibleCols, setVisibleCols] = useState({
    purchaseId: true,
    customer: true,
    product: true,
    plan: true,
    date: true,
    amount: true,
    paymentStatus: true,
    activationStatus: true,
  });

  // Filters
  const [productFilter, setProductFilter] = useState('All Products');
  const [planFilter, setPlanFilter] = useState('All Plans');
  const [channelFilter, setChannelFilter] = useState('All Channels');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState('10');

  const filterPayload = useMemo(
    () => ({
      Product_Id: productFilter !== 'All Products' ? productFilter : undefined,
      Plan_Id: planFilter !== 'All Plans' ? planFilter : undefined,
      Purchase_Channel: channelFilter !== 'All Channels' ? channelFilter : undefined,
      Activation_Status: statusFilter !== 'All Status' ? statusFilter : undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      search: searchQuery.trim() || undefined,
      page: currentPage,
      page_size: Number(rowsPerPage) || 10,
    }),
    [productFilter, planFilter, channelFilter, statusFilter, fromDate, toDate, searchQuery, currentPage, rowsPerPage]
  );

  const hasActiveFilter =
    productFilter !== 'All Products' ||
    planFilter !== 'All Plans' ||
    channelFilter !== 'All Channels' ||
    statusFilter !== 'All Status' ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    Boolean(searchQuery.trim());

  const { data: kpiData } = useGetPurchaseActivationKPIQuery(filterPayload, {
    refetchOnMountOrArgChange: true,
  });
  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const {
    data: paginatedResponse,
    isLoading: isPaginatedLoading,
    refetch: refetchPaginated,
  } = useGetPurchaseActivationPaginatedQuery(
    { page: currentPage, page_size: Number(rowsPerPage) || 10 },
    { skip: hasActiveFilter, refetchOnMountOrArgChange: true }
  );
  const {
    data: filteredResponse,
    isLoading: isFilteredLoading,
    refetch: refetchFiltered,
  } = useFilterPurchaseActivationQuery(filterPayload, {
    skip: !hasActiveFilter,
    refetchOnMountOrArgChange: true,
  });
  const [triggerAction, { isLoading: isActionRunning }] = usePurchaseActivationActionMutation();
  const [deletePurchase] = useDeletePurchaseActivationMutation();

  const activeResponse = hasActiveFilter ? filteredResponse : paginatedResponse;
  const isPurchasesLoading = hasActiveFilter ? isFilteredLoading : isPaginatedLoading;
  const refetchPurchases = () => {
    if (hasActiveFilter) refetchFiltered();
    else refetchPaginated();
  };

  const filteredPurchases: LivePurchaseRecord[] = useMemo(() => {
    const raw = Array.isArray(activeResponse)
      ? activeResponse
      : activeResponse?.results || activeResponse?.data || [];
    return raw.map(mapBackendPurchase);
  }, [activeResponse]);

  useEffect(() => {
    if (!openActionRowId && !isColumnsOpen) return;
    const handleOutsideClick = () => {
      setOpenActionRowId(null);
      setActionMenuPos(null);
      setIsColumnsOpen(false);
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [openActionRowId, isColumnsOpen]);

  const totalCount = Number(activeResponse?.count ?? filteredPurchases.length);
  const totalPages = Math.max(1, Math.ceil(totalCount / (Number(rowsPerPage) || 10)));

  useEffect(() => {
    if (filteredPurchases.length > 0) {
      setSelectedPurchase((prev) =>
        prev && filteredPurchases.some((p) => p.id === prev.id) ? prev : filteredPurchases[0]
      );
    } else {
      setSelectedPurchase(null);
    }
  }, [filteredPurchases]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredPurchases.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openPurchaseEditor = (purchase: LivePurchaseRecord) => {
    setSelectedPurchase(purchase);
    setEditPurchase(purchase);
    setIsModalOpen(true);
    setCreateResetKey((key) => key + 1);
  };

  const handleReset = () => {
    setProductFilter('All Products');
    setPlanFilter('All Plans');
    setChannelFilter('All Channels');
    setStatusFilter('All Status');
    setFromDate('');
    setToDate('');
    setSearchQuery('');
    setCurrentPage(1);
    toast.info('Filters have been reset');
  };

  const handleExport = async () => {
    const { page: _p, page_size: _ps, ...exportFilters } = filterPayload;
    const ok = await downloadPurchaseActivationExportCsv(exportFilters);
    if (ok) toast.success('All matching purchases exported to CSV');
  };

  const handleDeletePurchase = async (purchase: LivePurchaseRecord) => {
    if (!purchase.backendId) return;
    try {
      await deletePurchase({ id: purchase.backendId }).unwrap();
      toast.success(`Deleted purchase ${purchase.id}`);
      setOpenActionRowId(null);
      refetchPurchases();
    } catch (err: any) {
      toast.error(err?.data?.Error || 'Failed to delete purchase');
    }
  };

  const handleRowAction = async (
    purchase: LivePurchaseRecord,
    action: 'activate' | 'retry' | 'mark_paid' | 'cancel'
  ) => {
    try {
      await triggerAction({
        action,
        id: purchase.backendId,
        Purchase_Id: purchase.id,
      }).unwrap();
      toast.success(`Action "${action}" completed for ${purchase.id}`);
      refetchPurchases();
    } catch (err: any) {
      toast.error(err?.data?.Error || 'Failed to execute action');
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* 1. Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <span>Subscriptions</span>
            <span className="text-slate-400">&rsaquo;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Purchase & Activation</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Purchase & Activation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage customer purchases, payments, license provisioning and add-on activation.
          </p>
        </div>

        <Button
          onClick={() => {
            setCreateResetKey((k) => k + 1);
            setEditPurchase(null);
            setIsModalOpen(true);
          }}
          className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-lg flex items-center gap-2 shadow-xs transition-all shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Register Purchase</span>
        </Button>
      </div>

      {/* 2. Top Metric Cards (5 Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Purchases */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <ShoppingCart className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Number of customer purchases" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Purchases</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.total_purchases ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Activated */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#dcfce7] dark:bg-emerald-950/60 text-[#16a34a] rounded-xl shrink-0">
            <Check className="h-6 w-6 stroke-[3]" />
          </div>
          <div>
            <p data-customer-tip="Purchases with completed activation" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Activated</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.activated_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Pending Activation */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#ffedd5] dark:bg-amber-950/60 text-[#ea580c] rounded-xl shrink-0">
            <Clock className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Purchases waiting for activation" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Activation</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.pending_activation_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Failed */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#fee2e2] dark:bg-rose-950/60 text-[#ef4444] rounded-xl shrink-0">
            <XCircle className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Records marked as failed" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Failed</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.failed_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <Layers className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Combined revenue from purchases" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Revenue</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpiData?.total_revenue_formatted ?? '₹0'}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Horizontal Sub-Menus / Tabs */}
      <PurchaseActivationTabs activeTab="Purchases" />

      {/* 4. Filters Bar */}
      <div className="flex flex-wrap items-end gap-3 text-xs">
        <div className="flex flex-col gap-1 min-w-[125px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Product</span>
          <CustomerSelect
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Products">All Products</option>
            {(lookups?.products || []).map((p: any) => (
              <option key={p.id} value={String(p.id)}>
                {p.Product_Name}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[110px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Plan / Edition</span>
          <CustomerSelect
            value={planFilter}
            onChange={(e) => {
              setPlanFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Plans">All Plans</option>
            {(lookups?.plans || []).map((pl: any) => (
              <option key={pl.id} value={String(pl.id)}>
                {pl.Plan_Name}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[125px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Purchase Channel</span>
          <CustomerSelect
            value={channelFilter}
            onChange={(e) => {
              setChannelFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Channels">All Channels</option>
            {(lookups?.purchase_channels || ['Direct', 'Partner', 'Online', 'Sales Team', 'Marketplace']).map((ch: string) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[115px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Activation Status</span>
          <CustomerSelect
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Status">All Status</option>
            <option value="Activated">Activated</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[135px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">From Date</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          />
        </div>

        <div className="flex flex-col gap-1 min-w-[135px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">To Date</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-semibold text-[#6222cc] hover:underline px-2 cursor-pointer pb-1"
          >
            Reset
          </button>
          <Button
            onClick={() => toast.success('Filters applied')}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs px-5 py-2 rounded-lg shadow-xs cursor-pointer"
          >
            Apply
          </Button>
        </div>
      </div>

      {/* 5. Search Bar & Export Tools */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by purchase ID, customer, tenant or invoice..."
            className="pl-9 text-xs h-9 bg-white dark:bg-slate-900 rounded-lg border-slate-200 dark:border-slate-800 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            onClick={handleExport}
            className="text-xs h-9 px-3.5 gap-1.5 text-[#6222cc] border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 font-semibold shadow-2xs hover:bg-purple-50/50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>Export</span>
          </Button>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              onClick={() => setIsColumnsOpen((v) => !v)}
              className="text-xs h-9 px-3.5 gap-1.5 text-[#6222cc] border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 font-semibold shadow-2xs hover:bg-purple-50/50 cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#6222cc]" />
              <span>Columns</span>
            </Button>
            {isColumnsOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-3 z-30 space-y-2">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 pb-1 border-b border-slate-100 dark:border-slate-800">
                  Visible Columns
                </div>
                {(
                  [
                    ['purchaseId', 'Purchase ID'],
                    ['customer', 'Customer / Tenant'],
                    ['product', 'Product'],
                    ['plan', 'Plan / Edition'],
                    ['date', 'Purchase Date'],
                    ['amount', 'Amount (₹)'],
                    ['paymentStatus', 'Payment Status'],
                    ['activationStatus', 'Activation Status'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={visibleCols[key]}
                      onChange={() =>
                        setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      className="accent-[#6222cc] rounded"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 6. Main Content Area: Table + Right Side Details Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Table Column (8 cols on large) */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        selectedIds.length > 0 && selectedIds.length === filteredPurchases.length
                      }
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                    />
                  </th>
                  {visibleCols.purchaseId && <th className="p-3.5 font-bold">Purchase ID</th>}
                  {visibleCols.customer && <th className="p-3.5 font-bold">Customer / Tenant</th>}
                  {visibleCols.product && <th className="p-3.5 font-bold">Product</th>}
                  {visibleCols.plan && <th className="p-3.5 font-bold">Plan / Edition</th>}
                  {visibleCols.date && <th className="p-3.5 font-bold">Purchase Date</th>}
                  {visibleCols.amount && <th className="p-3.5 font-bold">Amount (₹)</th>}
                  {visibleCols.paymentStatus && <th className="p-3.5 font-bold">Payment Status</th>}
                  {visibleCols.activationStatus && <th className="p-3.5 font-bold">Activation Status</th>}
                  <th className="p-3.5 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {isPurchasesLoading ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                        Loading purchases...
                      </span>
                    </td>
                  </tr>
                ) : filteredPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-400">
                      No purchases found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredPurchases.map((purchase) => {
                    const isSelected = selectedPurchase?.id === purchase.id;
                    const isChecked = selectedIds.includes(purchase.id);

                    return (
                      <tr
                        key={purchase.id}
                        onClick={() => openPurchaseEditor(purchase)}
                        className={cn(
                          'hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-colors cursor-pointer',
                          isSelected && 'bg-[#f6f2fe] dark:bg-purple-950/40'
                        )}
                      >
                        <td
                          className="p-3.5 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSelect(purchase.id)}
                            className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                          />
                        </td>
                        {visibleCols.purchaseId && (
                          <td className="p-3.5 font-bold text-[#6222cc] underline underline-offset-2">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                openPurchaseEditor(purchase);
                              }}
                              aria-label={`Edit purchase ${purchase.id}`}
                              className="cursor-pointer underline underline-offset-2"
                            >
                              {purchase.id}
                            </button>
                          </td>
                        )}
                        {visibleCols.customer && (
                          <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100">
                            {purchase.customerTenant}
                          </td>
                        )}
                        {visibleCols.product && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap',
                                getProductBadgeStyle(purchase.product)
                              )}
                            >
                              {purchase.product}
                            </span>
                          </td>
                        )}
                        {visibleCols.plan && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 font-normal">
                            {purchase.planEdition}
                          </td>
                        )}
                        {visibleCols.date && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap font-normal">
                            {purchase.purchaseDate}
                          </td>
                        )}
                        {visibleCols.amount && (
                          <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100">
                            {formatPurchaseAmount(purchase.amount, purchase.currency)}
                          </td>
                        )}
                        {visibleCols.paymentStatus && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold',
                                getStatusBadgeStyle(purchase.paymentStatus)
                              )}
                            >
                              {purchase.paymentStatus}
                            </span>
                          </td>
                        )}
                        {visibleCols.activationStatus && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold',
                                getStatusBadgeStyle(purchase.activationStatus)
                              )}
                            >
                              {purchase.activationStatus}
                            </span>
                          </td>
                        )}
                        <td className="p-3.5 text-center relative">
                          <div
                            className="flex items-center justify-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEditPurchase(null);
                                setIsModalOpen(false);
                                setSelectedPurchase(purchase);
                              }}
                              aria-label="View Details"
                              className="p-1 rounded-md text-slate-500 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                if (openActionRowId === purchase.id) {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                } else {
                                  const menuHeight = 190;
                                  const openUpwards = rect.bottom + menuHeight > window.innerHeight;
                                  setOpenActionRowId(purchase.id);
                                  setActionMenuPos({
                                    top: openUpwards ? rect.top - menuHeight - 4 : rect.bottom + 4,
                                    left: Math.max(8, rect.right - 176),
                                  });
                                }
                              }}
                              aria-label="Actions"
                              className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </div>
                          {openActionRowId === purchase.id && actionMenuPos && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ top: actionMenuPos.top, left: actionMenuPos.left }}
                              className="fixed w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1.5 z-50 text-left text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  handleRowAction(purchase, 'activate');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-purple-50 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Activate &amp; Provision
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  handleRowAction(purchase, 'mark_paid');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                              >
                                Mark Paid
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  handleRowAction(purchase, 'retry');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Retry Activation
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  handleRowAction(purchase, 'cancel');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-amber-50 text-amber-700 cursor-pointer"
                              >
                                Cancel Purchase
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePurchase(purchase)}
                                className="w-full px-3 py-1.5 text-left hover:bg-rose-50 text-rose-600 border-t border-slate-100 mt-1 pt-1.5 cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-3.5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 gap-3">
            <div className="font-medium text-slate-600 dark:text-slate-400">
              Showing {filteredPurchases.length === 0 ? 0 : (currentPage - 1) * Number(rowsPerPage) + 1}-
              {Math.min(currentPage * Number(rowsPerPage), totalCount)} of {totalCount.toLocaleString()} purchases
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span>Rows per page:</span>
                <CustomerSelect
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-0.5 text-xs bg-white dark:bg-slate-800 cursor-pointer"
                >
                  <option value="10">10</option>
                  <option value="25">25</option>
                  <option value="50">50</option>
                </CustomerSelect>
              </div>

              <div className="flex items-center gap-1">
                <button aria-label="First page"
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(1)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronsLeft className="h-4 w-4" />
                </button>
                <button aria-label="Previous page"
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2.5 py-1 rounded-md font-bold text-xs bg-[#6222cc] text-white shadow-xs">
                  {currentPage} / {totalPages}
                </span>
                <button aria-label="Next page"
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button aria-label="Last page"
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(totalPages)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronsRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Details or Inline Register Purchase Panel */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {isModalOpen || !selectedPurchase ? (
            <RegisterPurchaseModal
              key={createResetKey}
              editPurchase={editPurchase ?? undefined}
              inline
              isOpen={true}
              canClose={Boolean(selectedPurchase)}
              onClose={() => {
                setEditPurchase(null);
                if (selectedPurchase) {
                  setIsModalOpen(false);
                } else {
                  setCreateResetKey((k) => k + 1);
                }
              }}
              onSuccess={(newP) => {
                setEditPurchase(null);
                setSelectedPurchase(newP);
                setIsModalOpen(false);
                refetchPurchases();
              }}
            />
          ) : (
            <>
              {/* Card 1: Purchase Details */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4">
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">Purchase Details</span>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{selectedPurchase.id}</span>
              </div>
              <span className="bg-[#16a34a] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-2xs">
                {selectedPurchase.activationStatus}
              </span>
            </div>

            <div className="space-y-2 text-xs pt-1">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Customer</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedPurchase.customerTenant}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Product</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedPurchase.product}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Plan / Edition</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedPurchase.planEdition}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Purchase Date</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedPurchase.purchaseDate}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Amount</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {formatPurchaseAmount(selectedPurchase.amount, selectedPurchase.currency)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Payment Status</span>
                <span className="font-semibold text-[#16a34a]">
                  {selectedPurchase.paymentStatus}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Activation Date</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedPurchase.activationDate || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400 font-medium">License Validity</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedPurchase.validity || '1 Year License'}
                </span>
              </div>
            </div>

            {/* Live Action Buttons (PurchaseActivationAction/) */}
            <div className="flex flex-wrap items-center gap-2 pt-3 mt-3 border-t border-slate-100 dark:border-slate-800">
              {selectedPurchase.activationStatus !== 'Activated' && (
                <Button
                  type="button"
                  size="sm"
                  disabled={isActionRunning}
                  onClick={() => handleRowAction(selectedPurchase, 'activate')}
                  className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-[11px] h-7 px-2.5 gap-1 cursor-pointer"
                >
                  <Zap className="h-3 w-3" />
                  Activate &amp; Provision
                </Button>
              )}
              {selectedPurchase.paymentStatus !== 'Paid' && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isActionRunning}
                  onClick={() => handleRowAction(selectedPurchase, 'mark_paid')}
                  className="text-[11px] h-7 px-2.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                >
                  Mark Paid
                </Button>
              )}
              {selectedPurchase.activationStatus === 'Failed' && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isActionRunning}
                  onClick={() => handleRowAction(selectedPurchase, 'retry')}
                  className="text-[11px] h-7 px-2.5 gap-1 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry
                </Button>
              )}
            </div>
          </div>

          {/* Card 2: Activation Timeline */}
          <div className="bg-[#f8f5fe] dark:bg-purple-950/20 rounded-xl p-4 border border-purple-100/80 dark:border-purple-900/40 shadow-xs">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 mb-3.5">
              Activation Timeline
            </h3>

            <div className="space-y-3">
              {(selectedPurchase.timeline || []).map((step, idx, arr) => {
                const isLastCompleted = idx === arr.length - 1 && step.completed;
                return (
                  <React.Fragment key={`${step.title}-${idx}`}>
                    {isLastCompleted ? (
                      <div className="bg-[#dcfce7] dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 rounded-xl px-3 py-2 flex items-center gap-2.5">
                        <div className="w-5 h-5 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{step.title}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                            {step.date || 'Completed'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            'w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-white',
                            step.completed ? 'bg-[#16a34a]' : 'bg-amber-400'
                          )}
                        >
                          {step.completed ? <Check className="h-3 w-3 stroke-[3]" /> : <Clock className="h-3 w-3" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{step.title}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                            {step.date || (step.completed ? 'Completed' : 'Pending')}
                          </p>
                        </div>
                      </div>
                    )}
                    {idx < arr.length - 1 && (
                      <div
                        className={cn(
                          'w-0.5 h-3.5 ml-2.5 -my-1.5',
                          step.completed ? 'bg-[#16a34a]' : 'bg-slate-300 dark:bg-slate-700'
                        )}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default PurchasesScreen;
