'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  FileText,
  Check,
  Clock,
  XCircle,
  Coins,
  Search,
  Download,
  LayoutGrid,
  Eye,
  Mail,
  MoreVertical,
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  X,
  Printer,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PurchaseActivationTabs } from './PurchaseActivationTabs';
import { INITIAL_INVOICES } from './purchaseActivationData';
import { InvoiceRecord } from './purchaseActivationTypes';
import { getProductBadgeStyle, getStatusBadgeStyle } from './purchaseActivationUtils';
import { formatPurchaseAmount } from './PurchaseSubscriptionFields';
import { CreateInvoiceModal } from './CreateInvoiceModal';
import { StandardInvoiceTemplate, printStandardInvoice } from './StandardInvoiceTemplate';
import {
  useGetPurchaseInvoicePaginatedQuery,
  useSearchPurchaseInvoiceQuery,
  useFilterPurchaseInvoiceQuery,
  useGetPurchaseInvoiceKPIQuery,
  usePurchaseInvoiceActionMutation,
  useDeletePurchaseInvoiceMutation,
  useGetPurchaseActivationLookupsQuery,
  useGetCompanyDetailsQuery,
  downloadPurchaseInvoiceExportCsv,
  downloadSinglePurchaseInvoiceCsv,
} from '@/service/api/superAdminService';

interface LiveInvoiceRecord extends InvoiceRecord {
  backendId?: number;
}

function canEmailInvoice(invoice: LiveInvoiceRecord) {
  return Boolean(invoice.backendId) && invoice.status !== 'Cancelled';
}

function mapBackendToInvoice(row: any): LiveInvoiceRecord {
  const status: InvoiceRecord['status'] = (row.Status || row.Payment_Status || 'Pending') as any;
  const totalAmt = Number(row.Total_Amount ?? row.NetAmount ?? 0);
  const exclTax = Number(row.Amount_Excl_Tax ?? Math.round(totalAmt / 1.18));
  const taxAmt = Number(row.Tax_Amount ?? Math.max(0, totalAmt - exclTax));
  const prod = row.Product_Name || (row.Product_Id?.Product_Name) || 'Pegatto CRM';
  const plan = row.Plan_Edition_Name || (row.Plan_Id?.Plan_Name) || '';
  const timelineRaw = Array.isArray(row.Invoice_Timeline) ? row.Invoice_Timeline : [];

  return {
    backendId: Number(row.id),
    id: row.Invoice_No || row.Invoice_Code || row.Invoice_Id || `INV-${row.id}`,
    customerTenant: row.Customer_Name || 'Unknown',
    productPlan: plan ? `${prod} – ${plan}` : prod,
    invoiceDate: row.Invoice_Date || '-',
    dueDate: row.Due_Date || row.Invoice_Date || '-',
    amount: totalAmt,
    currency: row.Currency || undefined,
    taxPercentage: Number(row.Tax_Percentage ?? 18),
    purchaseCode: row.purchase_code || undefined,
    customerId: row.Customer_Id ? Number(row.Customer_Id) : undefined,
    notes: row.Notes || undefined,
    sentToEmail: row.Sent_To_Email || undefined,
    sentAt: row.Sent_At || undefined,
    purchaseId: row.Purchase_Id ? Number(row.Purchase_Id) : undefined,
    outstandingAmount: row.Outstanding_Amount == null ? undefined : Number(row.Outstanding_Amount),
    status,
    amountExclTax: exclTax,
    gst18: taxAmt,
    paymentInfo: {
      status,
      date: row.Payment_Date || (status === 'Paid' ? 'Paid' : 'Pending'),
      method: row.Payment_Method || 'Online Gateway',
      transactionId: row.Payment_Ref_No || '-',
    },
    timeline:
      timelineRaw.length > 0
        ? timelineRaw.map((t: any) => ({
            title: t.step || t.title || 'Step',
            date: t.timestamp || t.date || '',
            completed: String(t.status || '').toLowerCase() === 'completed' || Boolean(t.completed),
          }))
        : [
            { title: 'Invoice Generated', date: row.Invoice_Date || '-', completed: true },
            { title: 'Payment Status', date: status, completed: status === 'Paid' },
          ],
  };
}

export function InvoicesScreen() {
  const { data: companyDetails } = useGetCompanyDetailsQuery();
  const [invoiceToEdit, setInvoiceToEdit] = useState<InvoiceRecord>();
  const [selectedInvoice, setSelectedInvoice] = useState<LiveInvoiceRecord | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(true);
  const [createResetKey, setCreateResetKey] = useState(0);
  const [pdfPreviewInvoice, setPdfPreviewInvoice] = useState<any | null>(null);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [visibleCols, setVisibleCols] = useState({
    invoiceNo: true,
    customer: true,
    productPlan: true,
    invoiceDate: true,
    dueDate: true,
    amount: true,
    status: true,
  });

  // Sub-tabs
  const [statusSubTab, setStatusSubTab] = useState('All Invoices');

  // Filters
  const [productFilter, setProductFilter] = useState('All Products');
  const [planFilter, setPlanFilter] = useState('All Plans');
  const [tenantFilter, setTenantFilter] = useState('All Tenants');
  const [isPeriodOpen, setIsPeriodOpen] = useState(false);
  const [dateRange, setDateRange] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState('10');

  const filterPayload = useMemo(
    () => ({
      Product_Id: productFilter !== 'All Products' ? productFilter : undefined,
      Plan_Id: planFilter !== 'All Plans' ? planFilter : undefined,
      Customer_Id: tenantFilter !== 'All Tenants' ? tenantFilter : undefined,
      Status: statusSubTab !== 'All Invoices' ? statusSubTab : undefined,
      from_date: dateRange || undefined,
      to_date: toDate || undefined,
      search: searchQuery.trim() || undefined,
      page: currentPage,
      page_size: Number(rowsPerPage) || 10,
    }),
    [productFilter, planFilter, tenantFilter, statusSubTab, dateRange, toDate, searchQuery, currentPage, rowsPerPage]
  );

  const hasDropdownOrDateFilter =
    productFilter !== 'All Products' ||
    planFilter !== 'All Plans' ||
    tenantFilter !== 'All Tenants' ||
    statusSubTab !== 'All Invoices' ||
    Boolean(dateRange) ||
    Boolean(toDate);

  const hasSearchOnly = !hasDropdownOrDateFilter && Boolean(searchQuery.trim());

  const { data: kpiData } = useGetPurchaseInvoiceKPIQuery(filterPayload, {
    refetchOnMountOrArgChange: true,
  });
  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const {
    data: paginatedRes,
    isLoading: isPaginatedLoading,
    refetch: refetchPaginated,
  } = useGetPurchaseInvoicePaginatedQuery(
    {
      Status: statusSubTab !== 'All Invoices' ? statusSubTab : undefined,
      page: currentPage,
      page_size: Number(rowsPerPage) || 10,
    },
    { skip: hasDropdownOrDateFilter || hasSearchOnly, refetchOnMountOrArgChange: true }
  );
  const {
    data: searchRes,
    isLoading: isSearchLoading,
    refetch: refetchSearch,
  } = useSearchPurchaseInvoiceQuery(
    {
      search: searchQuery.trim(),
      Status: statusSubTab !== 'All Invoices' ? statusSubTab : undefined,
      page: currentPage,
      page_size: Number(rowsPerPage) || 10,
    },
    { skip: !hasSearchOnly, refetchOnMountOrArgChange: true }
  );
  const {
    data: filteredRes,
    isLoading: isFilteredLoading,
    refetch: refetchFiltered,
  } = useFilterPurchaseInvoiceQuery(filterPayload, {
    skip: !hasDropdownOrDateFilter,
    refetchOnMountOrArgChange: true,
  });
  const [triggerInvoiceAction, { isLoading: isActionRunning }] = usePurchaseInvoiceActionMutation();
  const [deleteInvoice] = useDeletePurchaseInvoiceMutation();

  useEffect(() => {
    if (!openActionRowId && !isColumnsOpen) return;
    const closeMenus = () => {
      setOpenActionRowId(null);
      setActionMenuPos(null);
      setIsColumnsOpen(false);
    };
    document.addEventListener('click', closeMenus);
    return () => document.removeEventListener('click', closeMenus);
  }, [openActionRowId, isColumnsOpen]);

  const activeRes = hasDropdownOrDateFilter ? filteredRes : hasSearchOnly ? searchRes : paginatedRes;
  const isInvoicesLoading = hasDropdownOrDateFilter
    ? isFilteredLoading
    : hasSearchOnly
      ? isSearchLoading
      : isPaginatedLoading;
  const refetchInvoices = () => {
    if (hasDropdownOrDateFilter) refetchFiltered();
    else if (hasSearchOnly) refetchSearch();
    else refetchPaginated();
  };

  const filteredInvoices: LiveInvoiceRecord[] = useMemo(() => {
    const raw = Array.isArray(activeRes) ? activeRes : activeRes?.results || activeRes?.data || [];
    return raw.map(mapBackendToInvoice);
  }, [activeRes]);

  const totalCount = Number(activeRes?.count ?? filteredInvoices.length);
  const totalPages = Math.max(1, Math.ceil(totalCount / (Number(rowsPerPage) || 10)));

  useEffect(() => {
    if (filteredInvoices.length > 0) {
      setSelectedInvoice((prev) =>
        prev && filteredInvoices.some((inv) => inv.id === prev.id) ? prev : filteredInvoices[0]
      );
    } else {
      setSelectedInvoice(null);
    }
  }, [filteredInvoices]);

  const handleInvoiceAction = async (
    inv: LiveInvoiceRecord,
    action: 'view_pdf' | 'download' | 'send' | 'mark_paid' | 'cancel'
  ) => {
    if (action === 'send' && (isActionRunning || !canEmailInvoice(inv))) return;
    if (action === 'download' && inv.backendId) {
      const ok = await downloadSinglePurchaseInvoiceCsv(inv.backendId, inv.id);
      if (ok) toast.success(`Downloaded ${inv.id}`);
      return;
    }
    try {
      const res: any = await triggerInvoiceAction({
        action,
        id: inv.backendId,
        Invoice_No: inv.id,
      }).unwrap();
      if (action === 'view_pdf') {
        setPdfPreviewInvoice(res?.data || inv);
        return;
      }
      if (action === 'send') {
        toast.success(`Invoice sent to ${res?.data?.Sent_To_Email || 'the customer'}.`);
        if (!res?.has_payment_link && Number(res?.data?.Outstanding_Amount) > 0) {
          toast.info(res?.payment_link_unavailable_reason || 'The email was sent without a Pay Now link.');
        }
      } else {
        toast.success(`Action "${action}" completed for ${inv.id}`);
      }
      if (res?.data && selectedInvoice?.id === inv.id) setSelectedInvoice(mapBackendToInvoice(res.data));
      refetchInvoices();
    } catch (err: any) {
      toast.error(err?.data?.Error || `Failed to run ${action}`);
    }
  };

  const handlePrintInvoicePdf = (data: any) => {
    printStandardInvoice(data, companyDetails);
  };

  const handleDeleteInvoice = async (inv: LiveInvoiceRecord) => {
    if (!inv.backendId) return;
    try {
      await deleteInvoice({ id: inv.backendId }).unwrap();
      toast.success(`Deleted invoice ${inv.id}`);
      setOpenActionRowId(null);
      refetchInvoices();
    } catch (err: any) {
      toast.error(err?.data?.Error || 'Failed to delete invoice');
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredInvoices.map((inv) => inv.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openInvoiceEditor = (invoice: LiveInvoiceRecord) => {
    setSelectedInvoice(invoice);
    setInvoiceToEdit(invoice);
    setCreateResetKey((key) => key + 1);
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* 1. Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <span>Purchase & Activation</span>
            <span className="text-slate-400">&rsaquo;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Invoices</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Invoices
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Create, view and manage customer invoices for subscriptions, add-ons and other charges.
          </p>
        </div>

        <Button
          onClick={() => {
            setInvoiceToEdit(undefined);
            setCreateResetKey((k) => k + 1);
            setIsModalOpen(true);
          }}
          className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-lg flex items-center gap-2 shadow-xs transition-all shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Create Invoice</span>
        </Button>
      </div>

      {/* 2. Top Metric Cards (5 Cards matching Image) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <FileText className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Number of invoices issued" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Invoices</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.total_invoices ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#dcfce7] dark:bg-emerald-950/60 text-[#16a34a] rounded-xl shrink-0">
            <Check className="h-6 w-6 stroke-[3]" />
          </div>
          <div>
            <p data-customer-tip="Invoices marked as paid" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Paid</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.paid_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#ffedd5] dark:bg-amber-950/60 text-[#ea580c] rounded-xl shrink-0">
            <Clock className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Invoices awaiting payment" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.pending_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#fee2e2] dark:bg-rose-950/60 text-[#ef4444] rounded-xl shrink-0">
            <XCircle className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Unpaid invoices past their due date" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Overdue</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.overdue_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <Coins className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Combined value of issued invoices" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Invoiced Amount</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpiData?.total_invoiced_amount_formatted ?? '₹0'}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Horizontal Sub-Menus / Tabs */}
      <PurchaseActivationTabs activeTab="Invoices" />

      {/* 3.1 Status Sub-tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold px-1 overflow-x-auto">
        {[
          { label: `All Invoices (${kpiData?.tab_counts?.all_invoices ?? kpiData?.total_invoices ?? 0})`, key: 'All Invoices' },
          { label: `Paid (${kpiData?.tab_counts?.paid ?? kpiData?.paid_count ?? 0})`, key: 'Paid' },
          { label: 'Partially Paid', key: 'Partially Paid' },
          { label: `Pending (${kpiData?.tab_counts?.pending ?? kpiData?.pending_count ?? 0})`, key: 'Pending' },
          { label: `Overdue (${kpiData?.tab_counts?.overdue ?? kpiData?.overdue_count ?? 0})`, key: 'Overdue' },
          { label: `Draft (${kpiData?.tab_counts?.draft ?? kpiData?.draft_count ?? 0})`, key: 'Draft' },
          { label: `Cancelled (${kpiData?.tab_counts?.cancelled ?? kpiData?.cancelled_count ?? 0})`, key: 'Cancelled' },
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
                'pb-2.5 transition-colors relative cursor-pointer',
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

      <div className="grid grid-cols-1 gap-5 items-start lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-8">
      {/* 4. Filters Bar */}
      <div className="grid grid-cols-2 items-end gap-3 text-xs xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.5fr)_auto]">
        <div className="flex min-w-0 flex-col gap-1">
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

        <div className="flex min-w-0 flex-col gap-1">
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

        <div className="flex min-w-0 flex-col gap-1">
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
            {(lookups?.customers || []).map((c: any) => (
              <option key={c.id} value={String(c.id)}>
                {c.Organization_Name || c.Contact_Name}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="relative min-w-0">
          <span className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300">Invoice Period</span>
          <button
            type="button"
            aria-expanded={isPeriodOpen}
            aria-controls="invoice-period-fields"
            onClick={() => setIsPeriodOpen((open) => !open)}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left dark:border-slate-700 dark:bg-slate-800"
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{[dateRange, toDate].filter(Boolean).join(' / ') || 'All dates'}</span>
          </button>
          {isPeriodOpen && (
            <div id="invoice-period-fields" className="absolute right-0 z-30 mt-2 grid w-56 gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-800">
              <label className="grid gap-1">From date
                <input type="date" value={dateRange} max={toDate || undefined}
                  onChange={(event) => { setDateRange(event.target.value); setCurrentPage(1); }}
                  className="rounded border border-slate-200 bg-transparent p-1 dark:border-slate-700" />
              </label>
              <label className="grid gap-1">To date
                <input type="date" value={toDate} min={dateRange || undefined}
                  onChange={(event) => { setToDate(event.target.value); setCurrentPage(1); }}
                  className="rounded border border-slate-200 bg-transparent p-1 dark:border-slate-700" />
              </label>
              <Button type="button" size="sm" variant="outline" onClick={() => setIsPeriodOpen(false)}>Done</Button>
            </div>
          )}
        </div>
        <div className="col-span-2 flex items-center justify-end gap-2 xl:col-span-1">
          <button
            type="button"
            onClick={() => {
              setProductFilter('All Products');
              setPlanFilter('All Plans');
              setTenantFilter('All Tenants');
              setStatusSubTab('All Invoices');
              setDateRange('');
              setToDate('');
              setIsPeriodOpen(false);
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
              setIsPeriodOpen(false);
              refetchInvoices();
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
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by invoice No., customer, tenant or amount..."
            className="pl-9 text-xs h-9 bg-white dark:bg-slate-900 rounded-lg border-slate-200 dark:border-slate-800 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            onClick={async () => {
              const { page: _p, page_size: _ps, ...exportFilters } = filterPayload;
              const ok = await downloadPurchaseInvoiceExportCsv(exportFilters);
              if (ok) toast.success('All matching invoices exported to CSV');
            }}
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
                    ['invoiceNo', 'Invoice No.'],
                    ['customer', 'Customer / Tenant'],
                    ['productPlan', 'Product / Plan'],
                    ['invoiceDate', 'Invoice Date'],
                    ['dueDate', 'Due Date'],
                    ['amount', 'Amount (₹)'],
                    ['status', 'Status'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleCols[key]}
                      onChange={() => setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))}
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
        {/* Invoice table */}
        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        selectedIds.length > 0 && selectedIds.length === filteredInvoices.length
                      }
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                    />
                  </th>
                  {visibleCols.invoiceNo && <th className="p-3.5 font-bold">Invoice No.</th>}
                  {visibleCols.customer && <th className="p-3.5 font-bold">Customer / Tenant</th>}
                  {visibleCols.productPlan && <th className="p-3.5 font-bold">Product / Plan</th>}
                  {visibleCols.invoiceDate && <th className="p-3.5 font-bold">Invoice Date</th>}
                  {visibleCols.dueDate && <th className="p-3.5 font-bold">Due Date</th>}
                  {visibleCols.amount && <th className="p-3.5 font-bold">Amount (₹)</th>}
                  {visibleCols.status && <th className="p-3.5 font-bold">Status</th>}
                  <th className="sticky right-0 z-10 w-px whitespace-nowrap border-l border-slate-100 bg-white px-3 py-3.5 text-center font-bold dark:border-slate-800 dark:bg-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {isInvoicesLoading ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                        Loading invoices...
                      </span>
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      No invoices found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => {
                    const isSelected = selectedInvoice?.id === inv.id;
                    const isChecked = selectedIds.includes(inv.id);
                    const prodName = inv.productPlan.split('–')[0]?.trim() || inv.productPlan;

                    return (
                      <tr
                        key={inv.id}
                        onClick={() => openInvoiceEditor(inv)}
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
                            onChange={() => handleToggleSelect(inv.id)}
                            className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                          />
                        </td>
                        {visibleCols.invoiceNo && (
                          <td className="p-3.5 font-bold text-[#6222cc] underline underline-offset-2">
                            <button type="button" aria-label={`Edit invoice ${inv.id}`} onClick={(event) => {
                              event.stopPropagation();
                              openInvoiceEditor(inv);
                            }} className="cursor-pointer underline underline-offset-2">
                              {inv.id}
                            </button>
                          </td>
                        )}
                        {visibleCols.customer && (
                          <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100">
                            {inv.customerTenant}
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
                              {inv.productPlan}
                            </span>
                          </td>
                        )}
                        {visibleCols.invoiceDate && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap font-normal">
                            {inv.invoiceDate}
                          </td>
                        )}
                        {visibleCols.dueDate && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap font-normal">
                            {inv.dueDate}
                          </td>
                        )}
                        {visibleCols.amount && (
                          <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100">
                            {formatPurchaseAmount(inv.amount, inv.currency)}
                          </td>
                        )}
                        {visibleCols.status && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold',
                                getStatusBadgeStyle(inv.status)
                              )}
                            >
                              {inv.status}
                            </span>
                          </td>
                        )}
                        <td
                          className={cn(
                            'sticky right-0 w-px whitespace-nowrap border-l border-slate-100 px-3 py-2 text-center dark:border-slate-800',
                            openActionRowId === inv.id ? 'z-20' : 'z-10',
                            isSelected ? 'bg-[#f6f2fe] dark:bg-[#201238]' : 'bg-white dark:bg-slate-900'
                          )}
                        >
                          <div
                            className="flex items-center justify-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={isActionRunning || !canEmailInvoice(inv)}
                              onClick={() => handleInvoiceAction(inv, 'send')}
                              title="Send Invoice Email"
                              aria-label={`Send invoice ${inv.id} by email`}
                              className="inline-flex shrink-0 items-center rounded-md p-1 text-[#6222cc] hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setInvoiceToEdit(undefined);
                                setIsModalOpen(false);
                                setSelectedInvoice(inv);
                              }}
                              title="Invoice Overview"
                              aria-label={`View overview for invoice ${inv.id}`}
                              className="p-1 rounded-md text-slate-500 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                if (openActionRowId === inv.id) {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                } else {
                                  const menuHeight = 215;
                                  const openUpwards = rect.bottom + menuHeight > window.innerHeight;
                                  setOpenActionRowId(inv.id);
                                  setActionMenuPos({
                                    top: openUpwards ? rect.top - menuHeight - 4 : rect.bottom + 4,
                                    left: Math.max(8, rect.right - 176),
                                  });
                                }
                              }}
                              title="More Actions"
                              aria-label={`More actions for invoice ${inv.id}`}
                              aria-expanded={openActionRowId === inv.id}
                              className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </div>
                          {openActionRowId === inv.id && actionMenuPos && createPortal(
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ top: actionMenuPos.top, left: actionMenuPos.left }}
                              className="fixed w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1.5 z-50 text-left text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                  openInvoiceEditor(inv);
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-purple-50 text-[#6222cc] font-semibold cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                  handleInvoiceAction(inv, 'view_pdf');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-purple-50 text-[#6222cc] font-semibold cursor-pointer"
                              >
                                View PDF
                              </button>
                              {!inv.purchaseId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                  handleInvoiceAction(inv, 'mark_paid');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                              >
                                Mark Paid
                              </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                  handleInvoiceAction(inv, 'download');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Download CSV
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                  handleInvoiceAction(inv, 'cancel');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-amber-50 text-amber-700 cursor-pointer"
                              >
                                Cancel Invoice
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteInvoice(inv)}
                                className="w-full px-3 py-1.5 text-left hover:bg-rose-50 text-rose-600 border-t border-slate-100 mt-1 pt-1.5 cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>,
                            document.body,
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
              Showing {filteredInvoices.length === 0 ? 0 : (currentPage - 1) * Number(rowsPerPage) + 1}-
              {Math.min(currentPage * Number(rowsPerPage), totalCount)} of {totalCount.toLocaleString()} invoices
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

        </div>

        {/* Right Side Details or Inline Create Invoice Panel */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {isModalOpen || !selectedInvoice ? (
            <CreateInvoiceModal
              key={createResetKey}
              editInvoice={invoiceToEdit}
              inline
              isOpen={true}
              canClose={Boolean(selectedInvoice)}
              onClose={() => {
                setInvoiceToEdit(undefined);
                if (selectedInvoice) {
                  setIsModalOpen(false);
                } else {
                  setCreateResetKey((k) => k + 1);
                }
              }}
              onSuccess={(newInv) => {
                setInvoiceToEdit(undefined);
                setSelectedInvoice(newInv);
                setIsModalOpen(false);
                refetchInvoices();
              }}
            />
          ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 flex flex-col gap-4">
          {/* Header */}
          <div className="flex items-center justify-between pb-1">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Invoice Details
            </h3>
            <span className="bg-[#16a34a] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-2xs">
              {selectedInvoice.status}
            </span>
          </div>

          {/* Subheader */}
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-lg bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4 stroke-[2.5]" />
            </div>
            <div>
              <p className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                {selectedInvoice.id}
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {selectedInvoice.customerTenant} &rsaquo; {selectedInvoice.productPlan}
              </p>
            </div>
          </div>

          {/* Key-Value Details */}
          <div className="space-y-1.5 text-xs">
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Invoice Date</span>
              <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                : {selectedInvoice.invoiceDate}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Due Date</span>
              <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                : {selectedInvoice.dueDate}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Amount (Excl. Tax)</span>
              <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                : {formatPurchaseAmount(selectedInvoice.amountExclTax, selectedInvoice.currency)}
              </span>
            </div>
            {selectedInvoice.purchaseCode && (
              <div className="grid grid-cols-12 text-xs">
                <span className="col-span-5 font-medium">Purchase</span>
                <span className="col-span-7">: {selectedInvoice.purchaseCode}</span>
              </div>
            )}
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Tax ({selectedInvoice.taxPercentage ?? 18}%)</span>
              <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                : {formatPurchaseAmount(selectedInvoice.gst18, selectedInvoice.currency)}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5 font-bold text-xs">
              <span className="col-span-5 text-slate-900 dark:text-slate-100">Total Amount</span>
              <span className="col-span-7 text-slate-900 dark:text-slate-100">
                : {formatPurchaseAmount(selectedInvoice.amount, selectedInvoice.currency)}
              </span>
            </div>
          </div>

          {selectedInvoice.outstandingAmount !== undefined && (
            <p className="text-xs font-semibold">
              Outstanding balance {formatPurchaseAmount(selectedInvoice.outstandingAmount, selectedInvoice.currency)}
            </p>
          )}

          {selectedInvoice.sentAt && selectedInvoice.sentToEmail && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Last emailed to {selectedInvoice.sentToEmail} on {new Date(selectedInvoice.sentAt).toLocaleString('en-IN')}
            </p>
          )}

          {/* Payment Information */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-1">
              Payment Information
            </h4>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Payment Status</span>
              <span className="col-span-7 font-semibold text-[#16a34a]">
                : {selectedInvoice.paymentInfo?.status || selectedInvoice.status}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Payment Date</span>
              <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                : {selectedInvoice.paymentInfo?.date || '-'}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Payment Method</span>
              <span className="col-span-7 font-semibold text-slate-900 dark:text-slate-100">
                : {selectedInvoice.paymentInfo?.method || '-'}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-5 text-slate-600 dark:text-slate-400 font-medium">Transaction ID</span>
              <span className="col-span-7 font-mono font-bold text-slate-900 dark:text-slate-100">
                : {selectedInvoice.paymentInfo?.transactionId || '-'}
              </span>
            </div>
          </div>

          {/* Invoice Timeline */}
          <div className="bg-[#f8f5fe] dark:bg-purple-950/20 rounded-xl p-3.5 border border-purple-100/80 dark:border-purple-900/40 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Invoice Timeline
            </h4>
            <div className="space-y-2">
              {(selectedInvoice.timeline || []).map((step, idx, arr) => {
                const isLastCompleted = idx === arr.length - 1 && step.completed;
                return (
                  <React.Fragment key={`${step.title}-${idx}`}>
                    {isLastCompleted ? (
                      <div className="bg-[#dcfce7] dark:bg-emerald-950/50 border border-emerald-200/80 rounded-lg px-2.5 py-1.5 flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{step.title}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">{step.date || 'Completed'}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2">
                        <div
                          className={cn(
                            'w-4 h-4 rounded-full text-white flex items-center justify-center shrink-0 mt-0.5',
                            step.completed ? 'bg-[#16a34a]' : 'bg-amber-400'
                          )}
                        >
                          {step.completed ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : <Clock className="h-2.5 w-2.5" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{step.title}</p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">
                            {step.date || (step.completed ? 'Completed' : 'Pending')}
                          </p>
                        </div>
                      </div>
                    )}
                    {idx < arr.length - 1 && (
                      <div
                        className={cn(
                          'w-0.5 h-3 ml-2 -my-1',
                          step.completed ? 'bg-[#16a34a]' : 'bg-slate-300 dark:bg-slate-700'
                        )}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {selectedInvoice.status === 'Draft' && selectedInvoice.purchaseId && selectedInvoice.customerId && (
            <Button
              type="button"
              variant="outline"
              onClick={() => openInvoiceEditor(selectedInvoice)}
            >
              Edit Draft
            </Button>
          )}

          {!selectedInvoice.purchaseId && selectedInvoice.status !== 'Paid' && (
            <Button
              type="button"
              size="sm"
              disabled={isActionRunning}
              onClick={() => handleInvoiceAction(selectedInvoice, 'mark_paid')}
              className="w-full bg-[#16a34a] hover:bg-[#15803d] text-white text-xs h-8 font-semibold cursor-pointer"
            >
              Mark as Paid
            </Button>
          )}

          {/* Action Buttons (Row of 3 buttons) */}
          <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              disabled={isActionRunning}
              onClick={() => handleInvoiceAction(selectedInvoice, 'view_pdf')}
              className="text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50 font-semibold flex items-center gap-1.5 justify-center cursor-pointer shadow-2xs"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>View PDF</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isActionRunning}
              onClick={() => handleInvoiceAction(selectedInvoice, 'download')}
              className="text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50 font-semibold flex items-center gap-1.5 justify-center cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isActionRunning || !canEmailInvoice(selectedInvoice)}
              onClick={() => handleInvoiceAction(selectedInvoice, 'send')}
              className="text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50 font-semibold flex items-center gap-1.5 justify-center cursor-pointer shadow-2xs"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Send Invoice</span>
            </Button>
          </div>
        </div>
          )}
        </div>
      </div>

      {/* Tax Invoice PDF Preview Modal */}
      {pdfPreviewInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setPdfPreviewInvoice(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-50 dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Tax Invoice — {pdfPreviewInvoice.Invoice_No || pdfPreviewInvoice.id}
                </h3>
                <p className="text-xs text-slate-500">
                  {companyDetails?.company_name || pdfPreviewInvoice.organization_name || 'Pegatto Retail'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handlePrintInvoicePdf(pdfPreviewInvoice)}
                  className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-8 px-3 gap-1.5 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </Button>
                <button aria-label="Close"
                  type="button"
                  onClick={() => setPdfPreviewInvoice(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto">
              <StandardInvoiceTemplate invoice={pdfPreviewInvoice} companyDetails={companyDetails} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default InvoicesScreen;
