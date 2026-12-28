'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useState, useMemo, useEffect } from 'react';
import {
  IndianRupee,
  RefreshCw,
  XCircle,
  TrendingUp,
  Search,
  Download,
  LayoutGrid,
  Eye,
  MoreVertical,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Receipt,
  Layers,
  Loader2,
  Trash2,
  RotateCcw,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PurchaseActivationTabs } from './PurchaseActivationTabs';
import { PaymentTxnRecord } from './purchaseActivationTypes';
import { getProductBadgeStyle, getStatusBadgeStyle } from './purchaseActivationUtils';
import { formatPurchaseAmount } from './PurchaseSubscriptionFields';
import { CreatePaymentTransactionModal } from './CreatePaymentTransactionModal';
import {
  useGetPurchasePaymentTransactionPaginatedQuery,
  useFilterPurchasePaymentTransactionQuery,
  useGetPurchasePaymentTransactionKPIQuery,
  usePurchasePaymentTransactionActionMutation,
  useDeletePurchasePaymentTransactionMutation,
  useGetPurchaseActivationLookupsQuery,
  downloadPurchasePaymentTransactionExportCsv,
} from '@/service/api/superAdminService';

interface LivePaymentTxnRecord extends PaymentTxnRecord {
  editData?: React.ComponentProps<typeof CreatePaymentTransactionModal>['editRow'];
  currency?: string;
  backendId?: number;
  productName?: string;
  planEdition?: string;
  transactionType?: string;
  refundedAmount?: number;
  failureReason?: string;
}

function formatDateTime(raw?: string): string {
  if (!raw || raw === '-') return '-';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function mapBackendToPaymentTxn(row: any): LivePaymentTxnRecord {
  const rawStatus = String(row.Status || row.Payment_Status || 'Pending');
  const status: PaymentTxnRecord['status'] =
    rawStatus.toLowerCase() === 'paid' || rawStatus.toLowerCase() === 'success'
      ? 'Success'
      : (rawStatus as any);
  const prod = row.product_name || row.Product_Name || 'Pegatto CRM';
  const plan = row.plan_edition_display || row.Plan_Edition_Name || row.plan_name || '';
  const timelineRaw = Array.isArray(row.Payment_Timeline) ? row.Payment_Timeline : [];

  return {
    backendId: Number(row.id),
    editData: row,
    id: row.Transaction_Id || row.Transaction_Code || row.Transaction_No || `TXN-${row.id}`,
    orderId: row.Order_Id || row.purchase_code || `ORD-${row.id}`,
    customerTenant: row.customer_name || row.Customer_Name || 'Unknown',
    productPlan: row.product_plan_display || (plan ? `${prod} – ${plan}` : prod),
    productName: prod,
    planEdition: plan || '-',
    transactionType: row.Transaction_Type || 'Purchase',
    paymentMethod: row.Payment_Method || row.Payment_Mode || 'Online / UPI',
    amount: Number(row.Amount || 0),
    currency: row.Currency || undefined,
    refundedAmount: Number(row.Refunded_Amount || 0),
    dateTime: formatDateTime(row.Transaction_Date || row.Payment_Date),
    status,
    paymentRefNo: row.Payment_Ref_No || '-',
    invoiceNo: row.invoice_no || row.purchase_code || '-',
    failureReason: row.Failure_Reason || '',
    timeline:
      timelineRaw.length > 0
        ? timelineRaw.map((t: any) => ({
            title: t.step || t.title || 'Step',
            date: formatDateTime(t.timestamp || t.date),
            completed: String(t.status || '').toLowerCase() === 'completed' || Boolean(t.completed),
          }))
        : [
            { title: 'Payment Initiated', date: formatDateTime(row.Transaction_Date), completed: true },
            { title: `Payment ${status}`, date: formatDateTime(row.Transaction_Date), completed: status === 'Success' },
          ],
  };
}

export function PaymentTransactionsScreen() {
  const [selectedTxn, setSelectedTxn] = useState<LivePaymentTxnRecord | null>(null);
  const [editing, setEditing] = useState<LivePaymentTxnRecord | null>(null);
  const [formKey, setFormKey] = useState(0);
  const openEditor = (record: LivePaymentTxnRecord) => {
    setSelectedTxn(record);
    const canEdit = Boolean(record.backendId && record.editData);
    setEditing(canEdit ? record : null);
    setFormKey((key) => key + 1);
    setIsCreateOpen(canEdit);
  };
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(true);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [visibleCols, setVisibleCols] = useState({
    txnId: true,
    orderId: true,
    customer: true,
    productPlan: true,
    amount: true,
    method: true,
    status: true,
    dateTime: true,
  });

  // Sub-tabs
  const [statusSubTab, setStatusSubTab] = useState('All Transactions');

  // Filters
  const [productFilter, setProductFilter] = useState('All Products');
  const [typeFilter, setTypeFilter] = useState('All Types');
  const [methodFilter, setMethodFilter] = useState('All Methods');
  const [tenantFilter, setTenantFilter] = useState('All Tenants');
  const [dateRange, setDateRange] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState('10');

  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const [runTxnAction, { isLoading: isActionRunning }] = usePurchasePaymentTransactionActionMutation();
  const [deleteTxn] = useDeletePurchasePaymentTransactionMutation();

  const statusParam = useMemo(() => {
    if (statusSubTab === 'Successful') return 'Success';
    if (statusSubTab === 'All Transactions') return undefined;
    return statusSubTab;
  }, [statusSubTab]);

  const scopeParams = useMemo(
    () => ({
      Product_Id: productFilter !== 'All Products' ? productFilter : undefined,
      Transaction_Type: typeFilter !== 'All Types' ? typeFilter : undefined,
      Payment_Method: methodFilter !== 'All Methods' ? methodFilter : undefined,
      Customer_Id: tenantFilter !== 'All Tenants' ? tenantFilter : undefined,
      Status: statusParam,
      from_date: dateRange || undefined,
      to_date: toDate || undefined,
      search: searchQuery.trim() || undefined,
      page: currentPage,
      page_size: Number(rowsPerPage) || 10,
    }),
    [
      productFilter,
      typeFilter,
      methodFilter,
      tenantFilter,
      statusParam,
      dateRange,
      toDate,
      searchQuery,
      currentPage,
      rowsPerPage,
    ]
  );

  const hasFilters = Boolean(
    productFilter !== 'All Products' ||
      typeFilter !== 'All Types' ||
      methodFilter !== 'All Methods' ||
      tenantFilter !== 'All Tenants' ||
      statusParam ||
      dateRange ||
      toDate ||
      searchQuery.trim()
  );

  const {
    data: paginatedRes,
    isLoading: isListLoading,
    isFetching: isListFetching,
    refetch: refetchPaginated,
  } = useGetPurchasePaymentTransactionPaginatedQuery(scopeParams, {
    skip: hasFilters,
    refetchOnMountOrArgChange: true,
  });

  const {
    data: filteredRes,
    isLoading: isFilterLoading,
    isFetching: isFilterFetching,
    refetch: refetchFiltered,
  } = useFilterPurchasePaymentTransactionQuery(scopeParams, {
    skip: !hasFilters,
    refetchOnMountOrArgChange: true,
  });

  const { data: kpiData, refetch: refetchKpi } = useGetPurchasePaymentTransactionKPIQuery(
    {
      Product_Id: scopeParams.Product_Id,
      Transaction_Type: scopeParams.Transaction_Type,
      Payment_Method: scopeParams.Payment_Method,
      Customer_Id: scopeParams.Customer_Id,
      from_date: scopeParams.from_date,
      to_date: scopeParams.to_date,
      search: scopeParams.search,
    },
    { refetchOnMountOrArgChange: true }
  );

  const activeRes = hasFilters ? filteredRes : paginatedRes;
  const isLoading = isListLoading || isFilterLoading || isListFetching || isFilterFetching;

  const transactions: LivePaymentTxnRecord[] = useMemo(() => {
    const raw = Array.isArray(activeRes) ? activeRes : activeRes?.results || activeRes?.data || [];
    return raw.map(mapBackendToPaymentTxn);
  }, [activeRes]);

  const totalCount = Number(activeRes?.count ?? transactions.length);
  const pageSizeNum = Number(rowsPerPage) || 10;
  const totalPages = Math.max(1, Number(activeRes?.total_pages ?? Math.ceil(totalCount / pageSizeNum)));

  useEffect(() => {
    if (transactions.length > 0) {
      setSelectedTxn((prev) =>
        prev && transactions.some((t) => t.id === prev.id) ? prev : transactions[0]
      );
    } else {
      setSelectedTxn(null);
    }
  }, [transactions]);

  const refetchAll = () => {
    if (hasFilters) {
      refetchFiltered();
    } else {
      refetchPaginated();
    }
    refetchKpi();
  };

  const handleTxnAction = async (
    txn: LivePaymentTxnRecord,
    action: 'mark_success' | 'mark_failed' | 'refund' | 'retry'
  ) => {
    if (!txn.backendId) return;
    try {
      const res: any = await runTxnAction({ action, id: txn.backendId }).unwrap();
      toast.success(`Transaction ${txn.id}: ${action.replace('_', ' ')} completed`);
      setOpenActionRowId(null);
      if (res?.data) {
        setSelectedTxn(mapBackendToPaymentTxn(res.data));
      }
      refetchAll();
    } catch (err: any) {
      toast.error(err?.data?.Error || `Failed to run ${action}`);
    }
  };

  const handleDeleteTxn = async (txn: LivePaymentTxnRecord) => {
    if (!txn.backendId) return;
    try {
      await deleteTxn({ id: txn.backendId }).unwrap();
      toast.success(`Deleted transaction ${txn.id}`);
      setOpenActionRowId(null);
      refetchAll();
    } catch (err: any) {
      toast.error(err?.data?.Error || 'Failed to delete transaction');
    }
  };

  const handleExport = async () => {
    const ok = await downloadPurchasePaymentTransactionExportCsv({
      Product_Id: scopeParams.Product_Id,
      Transaction_Type: scopeParams.Transaction_Type,
      Payment_Method: scopeParams.Payment_Method,
      Customer_Id: scopeParams.Customer_Id,
      Status: scopeParams.Status,
      from_date: scopeParams.from_date,
      to_date: scopeParams.to_date,
      search: scopeParams.search,
    });
    if (ok) toast.success('Transactions exported to CSV');
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(transactions.map((t) => t.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    const item = transactions.find((t) => t.id === id);
    if (item) setSelectedTxn(item);
  };

  const tabCounts = kpiData?.tab_counts || {};
  const productOptions: any[] = lookups?.products || [];
  const customerOptions: any[] = lookups?.customers || [];

  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * pageSizeNum + 1;
  const endIndex = Math.min(totalCount, currentPage * pageSizeNum);

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* 1. Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <span>Purchase & Activation</span>
            <span className="text-slate-400">&rsaquo;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Payment Transactions</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Payment Transactions
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track and manage all payments, refunds and transaction details across products, plans and add-ons.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            onClick={handleExport}
            className="border-purple-200 dark:border-purple-900/60 text-[#6222cc] hover:bg-purple-50 font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-lg flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <Download className="h-4 w-4 stroke-[2.2]" />
            <span>Export Transactions</span>
          </Button>
          <Button
            onClick={() => { setEditing(null); setFormKey((key) => key + 1); setIsCreateOpen(true); }}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Create Payment</span>
          </Button>
        </div>
      </div>

      {/* 2. Top Metric Cards (Live KPI API) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <Layers className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Number of payment transactions" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Transactions</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {Number(kpiData?.total_transactions ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#dcfce7] dark:bg-emerald-950/60 text-[#16a34a] rounded-xl shrink-0">
            <IndianRupee className="h-6 w-6 stroke-[2.5]" />
          </div>
          <div>
            <p data-customer-tip="Amount received from customer payments" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Received</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpiData?.total_received_formatted || '₹0'}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#ffedd5] dark:bg-amber-950/60 text-[#ea580c] rounded-xl shrink-0">
            <RefreshCw className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <p data-customer-tip="Payments returned to customers" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Refunded</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpiData?.refunded_amount_formatted || '₹0'}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#fee2e2] dark:bg-rose-950/60 text-[#ef4444] rounded-xl shrink-0">
            <XCircle className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Records marked as failed" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Failed</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {Number(kpiData?.failed_count ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <TrendingUp className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Revenue after refunds" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Net Revenue</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpiData?.net_revenue_formatted || '₹0'}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Horizontal Sub-Menus / Tabs */}
      <PurchaseActivationTabs activeTab="Payment Transactions" />

      {/* 3.1 Status Sub-tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold px-1 overflow-x-auto">
        {[
          { label: `All Transactions (${Number(tabCounts.all_transactions ?? kpiData?.total_transactions ?? 0).toLocaleString('en-IN')})`, key: 'All Transactions' },
          { label: `Successful (${Number(tabCounts.successful ?? kpiData?.successful_count ?? 0).toLocaleString('en-IN')})`, key: 'Successful' },
          { label: `Failed (${Number(tabCounts.failed ?? kpiData?.failed_count ?? 0).toLocaleString('en-IN')})`, key: 'Failed' },
          { label: `Refunded (${Number(tabCounts.refunded ?? kpiData?.refunded_count ?? 0).toLocaleString('en-IN')})`, key: 'Refunded' },
          { label: `Pending (${Number(tabCounts.pending ?? kpiData?.pending_count ?? 0).toLocaleString('en-IN')})`, key: 'Pending' },
        ].map((tab) => {
          const isActive = statusSubTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusSubTab(tab.key);
                setCurrentPage(1);
              }}
              className={cn(
                'pb-2.5 transition-colors relative cursor-pointer whitespace-nowrap',
                isActive
                  ? 'text-[#6222cc] dark:text-[#a78bfa] font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              )}
            >
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#6222cc] dark:bg-[#a78bfa] rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Filters Bar */}
      <div className="flex flex-wrap items-end gap-3 text-xs">
        <div className="flex flex-col gap-1 min-w-[135px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Product</span>
          <CustomerSelect
            value={productFilter}
            onChange={(e) => {
              setProductFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Products">All Products</option>
            {productOptions.map((p: any) => (
              <option key={p.id} value={String(p.id)}>
                {p.Product_Name}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[120px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Transaction Type</span>
          <CustomerSelect
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Types">All Types</option>
            <option value="Purchase">Purchase</option>
            <option value="Renewal">Renewal</option>
            <option value="Add-on">Add-on</option>
            <option value="Upgrade">Upgrade</option>
            <option value="Refund">Refund</option>
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[135px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Payment Method</span>
          <CustomerSelect
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Methods">All Methods</option>
            <option value="Razorpay">Razorpay</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Net Banking">Net Banking</option>
            <option value="UPI">UPI</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[145px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Tenant / Customer</span>
          <CustomerSelect
            value={tenantFilter}
            onChange={(e) => {
              setTenantFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Tenants">All Tenants</option>
            {customerOptions.map((c: any) => (
              <option key={c.id} value={String(c.id)}>
                {c.Organization_Name || c.Contact_Name || c.Account_Id}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[135px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">From Date</span>
          <input
            type="date"
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value);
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
            onClick={() => {
              setProductFilter('All Products');
              setTypeFilter('All Types');
              setMethodFilter('All Methods');
              setTenantFilter('All Tenants');
              setStatusSubTab('All Transactions');
              setDateRange('');
              setToDate('');
              setSearchQuery('');
              setCurrentPage(1);
              toast.info('Filters have been reset');
            }}
            className="text-xs font-semibold text-[#6222cc] hover:underline px-2 cursor-pointer pb-1"
          >
            Reset
          </button>
          <Button
            onClick={() => {
              setCurrentPage(1);
              refetchAll();
              toast.success('Filters applied');
            }}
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
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by transaction ID, order ID, customer, or amount..."
            className="pl-9 text-xs h-9 bg-white dark:bg-slate-900 rounded-lg border-slate-200 dark:border-slate-800 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto relative">
          <Button
            variant="outline"
            onClick={handleExport}
            className="text-xs h-9 px-3.5 gap-1.5 text-[#6222cc] border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 font-semibold shadow-2xs hover:bg-purple-50/50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>Export</span>
          </Button>
          <div className="relative">
            <Button
              variant="outline"
              onClick={() => setIsColumnsOpen((v) => !v)}
              className="text-xs h-9 px-3.5 gap-1.5 text-[#6222cc] border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 font-semibold shadow-2xs hover:bg-purple-50/50 cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#6222cc]" />
              <span>Columns</span>
            </Button>
            {isColumnsOpen && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-2.5 z-30 text-xs space-y-1.5">
                {[
                  { key: 'txnId', label: 'Transaction ID' },
                  { key: 'orderId', label: 'Order ID' },
                  { key: 'customer', label: 'Customer / Tenant' },
                  { key: 'productPlan', label: 'Product / Plan' },
                  { key: 'amount', label: 'Amount' },
                  { key: 'method', label: 'Payment Method' },
                  { key: 'status', label: 'Status' },
                  { key: 'dateTime', label: 'Date & Time' },
                ].map((col) => (
                  <label key={col.key} className="flex items-center gap-2 cursor-pointer py-0.5">
                    <input
                      type="checkbox"
                      checked={(visibleCols as any)[col.key]}
                      onChange={() =>
                        setVisibleCols((prev: any) => ({ ...prev, [col.key]: !prev[col.key] }))
                      }
                      className="rounded border-slate-300 text-[#6222cc]"
                    />
                    <span className="text-slate-700 dark:text-slate-200">{col.label}</span>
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
                      checked={selectedIds.length > 0 && selectedIds.length === transactions.length}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                    />
                  </th>
                  {visibleCols.txnId && <th className="p-3.5 font-bold">Transaction ID</th>}
                  {visibleCols.orderId && <th className="p-3.5 font-bold">Order ID</th>}
                  {visibleCols.customer && <th className="p-3.5 font-bold">Customer / Tenant</th>}
                  {visibleCols.productPlan && <th className="p-3.5 font-bold">Product / Plan</th>}
                  {visibleCols.amount && <th className="p-3.5 font-bold">Amount</th>}
                  {visibleCols.method && <th className="p-3.5 font-bold">Payment Method</th>}
                  {visibleCols.status && <th className="p-3.5 font-bold">Status</th>}
                  {visibleCols.dateTime && <th className="p-3.5 font-bold">Date & Time</th>}
                  <th className="p-3.5 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {isLoading ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-400">
                      <Loader2 className="h-5 w-5 animate-spin inline mr-2 text-[#6222cc]" />
                      Loading payment transactions...
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-400">
                      No transactions found matching your filters.
                    </td>
                  </tr>
                ) : (
                  transactions.map((txn) => {
                    const isSelected = (Boolean(editing) || !isCreateOpen) && selectedTxn?.id === txn.id;
                    const isChecked = selectedIds.includes(txn.id);
                    const prodName = txn.productName || txn.productPlan.split('–')[0]?.trim() || txn.productPlan;

                    return (
                      <tr
                        key={txn.id}
                        onClick={() => openEditor(txn)}
                        className={cn(
                          'hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-colors cursor-pointer',
                          isSelected && 'bg-[#f6f2fe] dark:bg-purple-950/40'
                        )}
                      >
                        <td
                          className="p-3.5 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSelect(txn.id);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                          />
                        </td>
                        {visibleCols.txnId && (
                          <td className="p-3.5 font-bold text-[#6222cc] underline underline-offset-2 whitespace-nowrap">
                            <button type="button" aria-label={`Edit ${txn.id}`} className="cursor-pointer underline"
                              onClick={(event) => { event.stopPropagation(); openEditor(txn); }}>
                              {txn.id}
                            </button>
                          </td>
                        )}
                        {visibleCols.orderId && (
                          <td className="p-3.5 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {txn.orderId}
                          </td>
                        )}
                        {visibleCols.customer && (
                          <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100">
                            {txn.customerTenant}
                          </td>
                        )}
                        {visibleCols.productPlan && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap',
                                getProductBadgeStyle(prodName)
                              )}
                            >
                              {txn.productPlan}
                            </span>
                          </td>
                        )}
                        {visibleCols.amount && (
                          <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                            {formatPurchaseAmount(txn.amount, txn.currency)}
                          </td>
                        )}
                        {visibleCols.method && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 font-normal">
                            {txn.paymentMethod}
                          </td>
                        )}
                        {visibleCols.status && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold',
                                getStatusBadgeStyle(txn.status)
                              )}
                            >
                              {txn.status}
                            </span>
                          </td>
                        )}
                        {visibleCols.dateTime && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap font-normal">
                            {txn.dateTime}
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
                                setSelectedTxn(txn);
                                setEditing(null);
                                setIsCreateOpen(false);
                              }}
                              aria-label="View Details"
                              className="p-1 rounded-md text-slate-500 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button aria-label="More actions"
                              type="button"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                if (openActionRowId === txn.id) {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                } else {
                                  setOpenActionRowId(txn.id);
                                  setActionMenuPos({
                                    top: rect.bottom + 4,
                                    left: Math.max(12, rect.right - 165),
                                  });
                                }
                              }}
                              className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" />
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

          {openActionRowId && actionMenuPos && (() => {
            const activeRow = transactions.find((t) => t.id === openActionRowId);
            if (!activeRow) return null;
            return (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => {
                    setOpenActionRowId(null);
                    setActionMenuPos(null);
                  }}
                />
                <div
                  style={{ top: actionMenuPos.top, left: actionMenuPos.left }}
                  className="fixed w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1.5 z-50 text-left text-xs"
                >
                  {activeRow.status !== 'Success' && (
                    <button
                      type="button"
                      disabled={isActionRunning}
                      onClick={() => handleTxnAction(activeRow, 'mark_success')}
                      className="w-full px-3 py-1.5 text-left text-emerald-600 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mark Success</span>
                    </button>
                  )}
                  {activeRow.status !== 'Failed' && (
                    <button
                      type="button"
                      disabled={isActionRunning}
                      onClick={() => handleTxnAction(activeRow, 'mark_failed')}
                      className="w-full px-3 py-1.5 text-left text-amber-600 hover:bg-amber-50 flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Mark Failed</span>
                    </button>
                  )}
                  {activeRow.status === 'Success' && (
                    <button
                      type="button"
                      disabled={isActionRunning}
                      onClick={() => handleTxnAction(activeRow, 'refund')}
                      className="w-full px-3 py-1.5 text-left text-orange-600 hover:bg-orange-50 flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Mark Refunded</span>
                    </button>
                  )}
                  {activeRow.status === 'Failed' && (
                    <button
                      type="button"
                      disabled={isActionRunning}
                      onClick={() => handleTxnAction(activeRow, 'retry')}
                      className="w-full px-3 py-1.5 text-left text-[#6222cc] hover:bg-purple-50 flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Retry Payment</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteTxn(activeRow)}
                    className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer font-medium"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </>
            );
          })()}

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-3.5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 gap-3">
            <div className="font-medium text-slate-600 dark:text-slate-400">
              Showing {startIndex}-{endIndex} of {totalCount.toLocaleString('en-IN')} transactions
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
                {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={cn(
                      'w-6 h-6 rounded-md text-xs flex items-center justify-center cursor-pointer',
                      currentPage === pageNum
                        ? 'font-bold bg-[#6222cc] text-white shadow-xs'
                        : 'font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    {pageNum}
                  </button>
                ))}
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

        {/* Right Side Details Panel or Create Payment Panel */}
        <div className="lg:col-span-4">
          {isCreateOpen ? (
            <CreatePaymentTransactionModal
              key={formKey}
              editRow={editing?.editData}
              inline
              isOpen={isCreateOpen}
              onClose={() => { setEditing(null); setIsCreateOpen(false); }}
              onSuccess={(created) => {
                if (created) setSelectedTxn(mapBackendToPaymentTxn(created));
                refetchAll();
              }}
            />
          ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-1">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Transaction Details
            </h3>
            {selectedTxn && (
              <span
                className={cn(
                  'text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-2xs',
                  getStatusBadgeStyle(selectedTxn.status)
                )}
              >
                {selectedTxn.status}
              </span>
            )}
          </div>

          {!selectedTxn ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Select a transaction from the table to view details.
            </p>
          ) : (
            <>
              <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="w-9 h-9 rounded-lg bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] flex items-center justify-center shrink-0">
                  <Receipt className="h-4 w-4 stroke-[2.5]" />
                </div>
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                    {selectedTxn.id}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Order ID: {selectedTxn.orderId}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Customer / Tenant</span>
                  <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedTxn.customerTenant}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Product</span>
                  <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedTxn.productName || selectedTxn.productPlan.split('–')[0]?.trim()}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Plan / Edition</span>
                  <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedTxn.planEdition || '-'}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Amount</span>
                  <span className="col-span-7 font-bold text-slate-900 dark:text-slate-100">
                    : {formatPurchaseAmount(selectedTxn.amount, selectedTxn.currency)}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Payment Method</span>
                  <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedTxn.paymentMethod}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Transaction Date</span>
                  <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedTxn.dateTime}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Status</span>
                  <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedTxn.status}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Payment Ref. No.</span>
                  <span className="col-span-7 font-mono font-bold text-slate-900 dark:text-slate-100">
                    : {selectedTxn.paymentRefNo}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Invoice</span>
                  <span className="col-span-7 font-semibold text-[#6222cc]">
                    : {selectedTxn.invoiceNo}
                  </span>
                </div>
                {selectedTxn.failureReason && (
                  <div className="grid grid-cols-12 gap-1 py-0.5">
                    <span className="col-span-5 text-rose-600 font-medium">Failure Reason</span>
                    <span className="col-span-7 text-rose-600">: {selectedTxn.failureReason}</span>
                  </div>
                )}
              </div>

              {/* Payment Timeline */}
              <div className="bg-[#f8f5fe] dark:bg-purple-950/20 rounded-xl p-3.5 border border-purple-100/80 dark:border-purple-900/40 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Payment Timeline
                </h4>
                <div className="space-y-2">
                  {selectedTxn.timeline.map((step, i) => (
                    <React.Fragment key={i}>
                      <div className="flex items-start gap-2">
                        <div
                          className={cn(
                            'w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                            step.completed ? 'bg-[#16a34a] text-white' : 'bg-amber-400 text-white'
                          )}
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{step.title}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">{step.date || '-'}</p>
                        </div>
                      </div>
                      {i < selectedTxn.timeline.length - 1 && (
                        <div className="w-0.5 h-3 bg-[#16a34a]/50 ml-2 -my-1" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                {selectedTxn.status !== 'Success' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isActionRunning}
                    onClick={() => handleTxnAction(selectedTxn, 'mark_success')}
                    className="text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-semibold cursor-pointer"
                  >
                    Mark Success
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isActionRunning}
                    onClick={() => handleTxnAction(selectedTxn, 'refund')}
                    className="text-xs border-orange-200 text-orange-700 hover:bg-orange-50 font-semibold cursor-pointer"
                  >
                    Refund
                  </Button>
                )}
                {selectedTxn.status === 'Failed' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isActionRunning}
                    onClick={() => handleTxnAction(selectedTxn, 'retry')}
                    className="text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50 font-semibold cursor-pointer"
                  >
                    Retry
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isActionRunning}
                    onClick={() => handleTxnAction(selectedTxn, 'mark_failed')}
                    className="text-xs border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                  >
                    Mark Failed
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PaymentTransactionsScreen;
