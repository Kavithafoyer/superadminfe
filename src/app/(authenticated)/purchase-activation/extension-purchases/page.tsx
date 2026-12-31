'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  FileText,
  IndianRupee,
  Layers,
  Mail,
  PackageCheck,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  createExtensionPurchaseRequest,
  ExtensionActivationRecord,
  ExtensionCustomerAccountRecord,
  ExtensionInvoiceRecord,
  ExtensionPurchaseKPIData,
  ExtensionPurchaseRequestRecord,
  ExtensionTenantRecord,
  getExtensionPurchaseKPI,
  listAccountsForExtensionPurchase,
  listCustomerTenantsForExtension,
  listExtensionActivations,
  listExtensionInvoices,
  listExtensionPurchases,
  listProjectExtensions,
  performExtensionPurchaseAction,
  ProjectExtensionComponentRecord,
} from '@/service/api/extensionService';
import { useGetProductMasterListWithoutPaginationQuery } from '@/service/api/productAdminAccessApi';

const PROJECT_OPTIONS = ['ALL', 'IT_CRM', 'EDUCATION_CRM', 'REALESTATE_CRM'];

function formatCurrency(amount: string | number | undefined, currency = 'INR') {
  const num = Number(amount || 0);
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₹';
  return `${symbol}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  if (s === 'ACTIVATED' || s === 'PAID') {
    return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50">{s.replace('_', ' ')}</Badge>;
  }
  if (s === 'INVOICE_GENERATED') {
    return <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50">INVOICE GENERATED</Badge>;
  }
  if (s === 'REQUESTED' || s === 'PENDING') {
    return <Badge className="bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50">{s}</Badge>;
  }
  if (s === 'REJECTED' || s === 'FAILED' || s === 'SUSPENDED') {
    return <Badge className="bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-50">{s}</Badge>;
  }
  return <Badge variant="outline">{s}</Badge>;
}

function buildPageNumbers(current: number, totalPages: number): Array<number | '...'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | '...'> = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < totalPages - 2) pages.push('...');
  pages.push(totalPages);
  return pages;
}

function TablePaginationFooter({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  label,
}: {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (next: number) => void;
  onPageSizeChange: (next: number) => void;
  label: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageNumbers = buildPageNumbers(safePage, totalPages);
  const startRow = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(safePage * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-xs text-slate-500">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(1)}
          className="h-7 w-7 rounded-md border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          title="First page"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="h-7 w-7 rounded-md border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          title="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {pageNumbers.map((p, idx) =>
          p === '...' ? (
            <span key={`ellipsis-${idx}`} className="h-7 px-1.5 flex items-center text-slate-400">
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`h-7 min-w-7 px-2 rounded-md flex items-center justify-center font-semibold cursor-pointer transition-colors ${
                p === safePage
                  ? 'bg-[#6222cc] text-white shadow-xs'
                  : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="h-7 w-7 rounded-md border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          title="Next page"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(totalPages)}
          className="h-7 w-7 rounded-md border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          title="Last page"
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex items-center gap-2.5">
        <span>
          Showing <span className="font-semibold text-slate-800">{startRow}–{endRow}</span> of{' '}
          <span className="font-semibold text-slate-800">{total}</span> {label}
        </span>
        <select
          value={pageSize}
          onChange={(e) => {
            onPageSizeChange(Number(e.target.value));
            onPageChange(1);
          }}
          className="h-7 px-2 rounded-md border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
        >
          <option value={8}>8 / page</option>
          <option value={10}>10 / page</option>
          <option value={20}>20 / page</option>
          <option value={50}>50 / page</option>
        </select>
      </div>
    </div>
  );
}

export default function ExtensionPurchasesPage() {
  const [purchases, setPurchases] = useState<ExtensionPurchaseRequestRecord[]>([]);
  const [invoices, setInvoices] = useState<ExtensionInvoiceRecord[]>([]);
  const [activations, setActivations] = useState<ExtensionActivationRecord[]>([]);
  const [mainSection, setMainSection] = useState<'requests' | 'invoices' | 'activations'>('requests');
  const [activationStatusFilter, setActivationStatusFilter] = useState('ACTIVATED');
  const [kpi, setKpi] = useState<ExtensionPurchaseKPIData>({
    total_requests: 0,
    requested_count: 0,
    invoice_generated_count: 0,
    paid_count: 0,
    activated_count: 0,
    total_revenue: 0,
  });
  const [catalog, setCatalog] = useState<ProjectExtensionComponentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Filters
  const [activeTab, setActiveTab] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Pagination state for each of the 3 tabs
  const [reqPage, setReqPage] = useState(1);
  const [reqPageSize, setReqPageSize] = useState(10);
  const [invPage, setInvPage] = useState(1);
  const [invPageSize, setInvPageSize] = useState(10);
  const [actPage, setActPage] = useState(1);
  const [actPageSize, setActPageSize] = useState(10);

  useEffect(() => {
    setReqPage(1);
    setInvPage(1);
    setActPage(1);
  }, [activeTab, projectFilter, searchTerm, activationStatusFilter]);

  const paginatedPurchases = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(purchases.length / reqPageSize));
    const safe = Math.min(reqPage, totalPages);
    return purchases.slice((safe - 1) * reqPageSize, safe * reqPageSize);
  }, [purchases, reqPage, reqPageSize]);

  const paginatedInvoices = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(invoices.length / invPageSize));
    const safe = Math.min(invPage, totalPages);
    return invoices.slice((safe - 1) * invPageSize, safe * invPageSize);
  }, [invoices, invPage, invPageSize]);

  const paginatedActivations = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(activations.length / actPageSize));
    const safe = Math.min(actPage, totalPages);
    return activations.slice((safe - 1) * actPageSize, safe * actPageSize);
  }, [activations, actPage, actPageSize]);

  // Modals
  const [selectedRecord, setSelectedRecord] = useState<ExtensionPurchaseRequestRecord | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [payModalRecord, setPayModalRecord] = useState<ExtensionPurchaseRequestRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentRefNo, setPaymentRefNo] = useState('');
  const [autoActivate, setAutoActivate] = useState(true);

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const { data: products = [] } = useGetProductMasterListWithoutPaginationQuery();
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [productCustomers, setProductCustomers] = useState<ExtensionCustomerAccountRecord[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [customerTenants, setCustomerTenants] = useState<ExtensionTenantRecord[]>([]);
  const [loadingTenants, setLoadingTenants] = useState(false);
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');

  const [newForm, setNewForm] = useState({
    Customer_Id: '',
    Customer_Name: '',
    Project_Code: '',
    Component_Key: '',
    Tenant_Slug: '',
    Organization_Id: '',
    Organization_Name: '',
    Admin_Name: '',
    Admin_Email: '',
    Billing_Cycle: 'MONTHLY' as 'MONTHLY' | 'ANNUAL',
    Notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const proj = projectFilter === 'ALL' ? undefined : projectFilter;
      const q = searchTerm.trim() || undefined;
      const [listRes, kpiRes, catRes, invRes, actRes] = await Promise.all([
        listExtensionPurchases({
          Project_Code: proj,
          Request_Status: activeTab === 'ALL' ? undefined : activeTab,
          search: q,
        }),
        getExtensionPurchaseKPI(proj),
        listProjectExtensions({ Is_Active: true }),
        listExtensionInvoices({ Project_Code: proj, search: q }).catch(() => []),
        listExtensionActivations({
          Project_Code: proj,
          Activation_Status: activationStatusFilter === 'ALL' ? undefined : activationStatusFilter,
          search: q,
        }).catch(() => []),
      ]);
      setPurchases(listRes);
      if (kpiRes) setKpi(kpiRes);
      setCatalog(catRes);
      setInvoices(invRes);
      setActivations(actRes);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load extension purchase requests');
    } finally {
      setLoading(false);
    }
  }, [activeTab, projectFilter, searchTerm, activationStatusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedProductObj = useMemo(
    () => products.find((p) => String(p.id) === selectedProductId) || null,
    [products, selectedProductId]
  );

  const filteredCatalogForNew = useMemo(() => {
    if (!selectedProductId) return [];
    const pidNum = Number(selectedProductId);
    const pLabel = (selectedProductObj?.label || '').trim().toLowerCase();
    return catalog.filter((c) => {
      if (Number(c.Product_Id) === pidNum) return true;
      if (Array.isArray(c.Product_Ids) && c.Product_Ids.map(Number).includes(pidNum)) return true;
      if (pLabel && String(c.Project_Code || '').trim().toLowerCase() === pLabel) return true;
      if (pLabel && String((c as any).Product_Name || '').trim().toLowerCase() === pLabel) return true;
      return false;
    });
  }, [catalog, selectedProductId, selectedProductObj]);

  const handleProductChange = async (pidStr: string | null) => {
    const val = pidStr || '';
    setSelectedProductId(val);
    const prod = products.find((p) => String(p.id) === val);
    const prodLabel = prod?.label || '';
    setNewForm((f) => ({
      ...f,
      Project_Code: prodLabel,
      Component_Key: '',
      Customer_Id: '',
      Customer_Name: '',
      Tenant_Slug: '',
      Organization_Name: '',
      Admin_Name: '',
      Admin_Email: '',
    }));
    setSelectedTenantId('');
    setCustomerTenants([]);
    if (!val) {
      setProductCustomers([]);
      return;
    }
    setLoadingCustomers(true);
    try {
      const list = await listAccountsForExtensionPurchase();
      const pidNum = Number(val);
      const pLabelLower = prodLabel.trim().toLowerCase();
      const filtered = list.filter((acc) => {
        const accPid =
          typeof acc.Product_Id === 'object' && acc.Product_Id !== null
            ? acc.Product_Id.id
            : acc.Product_Id;
        if (accPid != null && Number(accPid) === pidNum) return true;
        if (pLabelLower && String(acc.Primary_Product || '').trim().toLowerCase() === pLabelLower) return true;
        return false;
      });
      setProductCustomers(filtered);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load customers for product');
      setProductCustomers([]);
    } finally {
      setLoadingCustomers(false);
    }
  };

  const handleCustomerChange = async (customerIdStr: string | null) => {
    const val = customerIdStr || '';
    const cust = productCustomers.find((c) => String(c.id) === val);
    const custName = cust?.Organization_Name || cust?.Contact_Name || '';
    setNewForm((f) => ({
      ...f,
      Customer_Id: val,
      Customer_Name: custName,
      Organization_Name: cust?.Organization_Name || custName,
      Tenant_Slug: '',
      Admin_Name: cust?.Contact_Name || '',
      Admin_Email: cust?.Mail || '',
    }));
    setSelectedTenantId('');
    if (!val) {
      setCustomerTenants([]);
      return;
    }
    setLoadingTenants(true);
    try {
      const tenants = await listCustomerTenantsForExtension(val);
      const pidNum = Number(selectedProductId);
      const pLabelLower = (selectedProductObj?.label || '').trim().toLowerCase();
      const scopedTenants = selectedProductId
        ? tenants.filter(
            (t) =>
              (t.product != null && Number(t.product) === pidNum) ||
              (pLabelLower && String(t.product_name || '').trim().toLowerCase() === pLabelLower)
          )
        : tenants;
      setCustomerTenants(scopedTenants.length > 0 ? scopedTenants : tenants);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load tenants for customer');
      setCustomerTenants([]);
    } finally {
      setLoadingTenants(false);
    }
  };

  const handleTenantChange = (tenantIdStr: string | null) => {
    const val = tenantIdStr || '';
    setSelectedTenantId(val);
    const t = customerTenants.find((item) => String(item.id) === val);
    if (!t) return;
    setNewForm((f) => ({
      ...f,
      Tenant_Slug: t.subdomain || t.tenant_code || '',
      Admin_Name: t.primary_contact_name || f.Admin_Name || '',
      Admin_Email: t.primary_contact_email || f.Admin_Email || '',
    }));
  };

  const handleAction = async (
    record: ExtensionPurchaseRequestRecord,
    action: 'generate_invoice' | 'send_invoice_email' | 'mark_paid' | 'activate' | 'reject' | 'suspend',
    extra?: Record<string, any>
  ) => {
    setActionBusyId(record.Purchase_Request_Id);
    try {
      const res = await performExtensionPurchaseAction({
        Purchase_Request_Id: record.Purchase_Request_Id,
        action,
        ...extra,
      });
      toast.success(res.Message || 'Updated successfully');
      if (selectedRecord?.Purchase_Request_Id === record.Purchase_Request_Id && res.Data) {
        setSelectedRecord(res.Data);
      }
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || `Failed to ${action}`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmPayment = async () => {
    if (!payModalRecord) return;
    await handleAction(payModalRecord, 'mark_paid', {
      Payment_Method: paymentMethod,
      Payment_Ref_No: paymentRefNo.trim() || undefined,
      auto_activate: autoActivate,
    });
    setPayModalRecord(null);
    setPaymentRefNo('');
  };

  const handleCreatePurchaseRequest = async () => {
    if (!newForm.Component_Key) {
      toast.error('Please select an extension component');
      return;
    }
    try {
      await createExtensionPurchaseRequest(newForm);
      toast.success('Extension purchase request created');
      setIsNewModalOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create purchase request');
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full p-6">
      {/* 1. Header & Breadcrumb (Matches PurchasesScreen) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <span>Purchase &amp; Activation</span>
            <span className="text-slate-400">&rsaquo;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Extension Purchases</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Extension Purchases &amp; Activation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage CRM extension buy requests, invoices, payment links, and customer activations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link href="/purchase-activation/extensions">
            <Button variant="outline" className="gap-2 rounded-lg text-xs sm:text-sm h-10 border-slate-200">
              <Layers className="h-4 w-4" />
              Extension Catalog
            </Button>
          </Link>
          <Button variant="outline" onClick={loadData} disabled={loading} className="gap-2 rounded-lg text-xs sm:text-sm h-10 border-slate-200">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={() => setIsNewModalOpen(true)}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-5 h-10 rounded-lg flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>New Purchase Request</span>
          </Button>
        </div>
      </div>

      {/* 2. Top Metric Cards (Matches PurchasesScreen) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Requests</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpi.total_requests}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#ffedd5] dark:bg-amber-950/60 text-[#ea580c] rounded-xl shrink-0">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending / Invoiced</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpi.requested_count + kpi.invoice_generated_count}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#e0e7ff] dark:bg-indigo-950/60 text-[#4f46e5] rounded-xl shrink-0">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Paid (To Activate)</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpi.paid_count}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#dcfce7] dark:bg-emerald-950/60 text-[#16a34a] rounded-xl shrink-0">
            <PackageCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Activated</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpi.activated_count}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <IndianRupee className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Paid Revenue</p>
            <p className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {formatCurrency(kpi.total_revenue)}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Horizontal Underline Tabs (Matches PurchaseActivationTabs) */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          {[
            { id: 'requests', label: `Purchase Requests (${purchases.length})` },
            { id: 'invoices', label: `Invoices (${invoices.length})` },
            { id: 'activations', label: `Customer Activations (${activations.length})` },
          ].map((tab) => {
            const active = mainSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMainSection(tab.id as any)}
                className={`pb-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#6222cc] text-[#6222cc]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-2">
          {mainSection === 'activations' && (
            <Select value={activationStatusFilter} onValueChange={(v) => setActivationStatusFilter(v || 'ACTIVATED')}>
              <SelectTrigger className="w-[150px] h-9 text-xs bg-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVATED">Active Only</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
                <SelectItem value="ALL">All Statuses</SelectItem>
              </SelectContent>
            </Select>
          )}
          <Select value={projectFilter} onValueChange={(v) => setProjectFilter(v || 'ALL')}>
            <SelectTrigger className="w-[165px] h-9 text-xs bg-white">
              <SelectValue placeholder="Project" />
            </SelectTrigger>
            <SelectContent>
              {PROJECT_OPTIONS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p === 'ALL' ? 'All Projects' : p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search customer, tenant, invoice..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 h-9 text-xs bg-white"
            />
          </div>
        </div>
      </div>

      {/* Filters & Table */}
      {mainSection === 'requests' && (
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="flex-wrap">
                <TabsTrigger value="ALL">All</TabsTrigger>
                <TabsTrigger value="REQUESTED">Requested</TabsTrigger>
                <TabsTrigger value="INVOICE_GENERATED">Invoice Generated</TabsTrigger>
                <TabsTrigger value="PAID">Paid</TabsTrigger>
                <TabsTrigger value="ACTIVATED">Activated</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-x-auto bg-white">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/90 hover:bg-slate-50/90">
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap">Request &amp; Invoice</TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Customer / Tenant</TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Extensions</TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap text-right">Amount</TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap">Status</TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-right whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-sm text-slate-500">
                      Loading extension purchase requests...
                    </TableCell>
                  </TableRow>
                ) : purchases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-sm text-slate-500">
                      No extension purchase requests found.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedPurchases.map((row) => {
                    const busy = actionBusyId === row.Purchase_Request_Id;
                    const itemCount = row.Items?.length || 1;
                    const itemNames = row.Items && row.Items.length > 0
                      ? row.Items.map((it) => it.Component_Name).join(', ')
                      : row.Component_Name;
                    return (
                      <TableRow key={row.Purchase_Request_Id} className="hover:bg-slate-50/70 transition-colors">
                        <TableCell className="align-top py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">{row.Purchase_Request_Id}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {row.Created_Date ? new Date(row.Created_Date).toLocaleDateString() : '—'}
                          </div>
                          {row.Invoice_No ? (
                            <div className="text-[11px] font-mono font-medium text-blue-600 mt-1">{row.Invoice_No}</div>
                          ) : (
                            <div className="text-[11px] text-slate-400 mt-1">No invoice</div>
                          )}
                        </TableCell>

                        <TableCell className="align-top py-3.5 max-w-[220px]">
                          <div className="font-medium text-sm text-slate-900 truncate">
                            {row.Customer_Name || row.Organization_Name || row.Tenant_Slug || 'N/A'}
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {row.Admin_Name || row.Admin_Username || 'Admin'}
                            {row.Tenant_Slug ? ` · ${row.Tenant_Slug}` : ''}
                          </div>
                          {row.Admin_Email && (
                            <div className="text-[11px] text-slate-400 truncate">{row.Admin_Email}</div>
                          )}
                        </TableCell>

                        <TableCell className="align-top py-3.5 max-w-[260px]">
                          <div className="flex items-center gap-1.5 mb-1">
                            <Badge variant="outline" className="text-[10px] font-semibold">{row.Project_Code}</Badge>
                            {itemCount > 1 && (
                              <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] hover:bg-indigo-50">
                                {itemCount} Items
                              </Badge>
                            )}
                          </div>
                          <div className="font-medium text-xs text-slate-900 truncate" title={itemNames}>
                            {itemNames}
                          </div>
                        </TableCell>

                        <TableCell className="align-top py-3.5 text-right whitespace-nowrap tabular-nums">
                          <div className="font-bold text-sm text-slate-900">
                            {formatCurrency(row.Total_Amount, row.Currency_Code)}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{row.Billing_Cycle}</div>
                        </TableCell>

                        <TableCell className="align-top py-3.5 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-400 w-12">Pay:</span>
                              <StatusBadge status={row.Payment_Status} />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-400 w-12">Active:</span>
                              <StatusBadge status={row.Activation_Status} />
                            </div>
                          </div>
                          {row.Plan_End_Date && (
                            <div className="text-[10px] text-slate-400 mt-1">
                              Till {row.Plan_End_Date}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="align-top py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {row.Request_Status === 'REQUESTED' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => handleAction(row, 'generate_invoice', { send_email: true })}
                                className="h-8 gap-1 text-blue-700 border-blue-200 hover:bg-blue-50"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                Send Invoice Mail
                              </Button>
                            )}
                            {row.Request_Status === 'INVOICE_GENERATED' && row.Payment_Status !== 'PAID' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => handleAction(row, 'send_invoice_email')}
                                className="h-8 gap-1 text-blue-700 border-blue-200 hover:bg-blue-50"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                Resend Mail
                              </Button>
                            )}
                            {row.Payment_Status !== 'PAID' && row.Request_Status !== 'REJECTED' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                  setPayModalRecord(row);
                                  setPaymentRefNo(`PAY-${row.Purchase_Request_Id}`);
                                }}
                                className="h-8 gap-1 text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                Mark Paid
                              </Button>
                            )}
                            {row.Payment_Status === 'PAID' && row.Activation_Status !== 'ACTIVATED' && (
                              <Button
                                size="sm"
                                disabled={busy}
                                onClick={() => handleAction(row, 'activate')}
                                className="h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                <Rocket className="h-3.5 w-3.5" />
                                Activate
                              </Button>
                            )}
                            {row.Activation_Status === 'ACTIVATED' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => handleAction(row, 'suspend')}
                                className="h-8 gap-1 text-rose-700 border-rose-200 hover:bg-rose-50"
                              >
                                Suspend
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedRecord(row);
                                setIsDetailOpen(true);
                              }}
                              className="h-8 px-2"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          <TablePaginationFooter
            total={purchases.length}
            page={reqPage}
            pageSize={reqPageSize}
            onPageChange={setReqPage}
            onPageSizeChange={setReqPageSize}
            label="requests"
          />
        </CardContent>
      </Card>
      )}

      {mainSection === 'invoices' && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Extension Invoices ({invoices.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice No</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Customer / Tenant</TableHead>
                    <TableHead>Extensions</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Email / Payment Link</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                        No extension invoices found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedInvoices.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs font-semibold">{inv.Invoice_No}</TableCell>
                        <TableCell><Badge variant="outline">{inv.Project_Code}</Badge></TableCell>
                        <TableCell>
                          <div className="font-medium text-sm">{inv.Customer_Name || inv.Organization_Name || inv.Tenant_Slug || '—'}</div>
                          <div className="text-xs text-slate-500">{inv.Admin_Email || '—'}</div>
                        </TableCell>
                        <TableCell className="text-xs">
                          {inv.Items && inv.Items.length > 0
                            ? inv.Items.map((it) => it.Component_Name).join(', ')
                            : inv.Component_Name}
                        </TableCell>
                        <TableCell className="font-semibold">{formatCurrency(inv.Total_Amount, inv.Currency_Code)}</TableCell>
                        <TableCell><StatusBadge status={inv.Status} /></TableCell>
                        <TableCell className="text-xs">
                          {inv.Sent_To ? (
                            <div className="text-emerald-700">Sent to {inv.Sent_To}</div>
                          ) : (
                            <div className="text-slate-400">Not emailed</div>
                          )}
                          {inv.Payment_Link && (
                            <a href={inv.Payment_Link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-1 mt-0.5">
                              Open Pay Link <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {inv.Payment_Link && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                navigator.clipboard.writeText(inv.Payment_Link || '');
                                toast.success('Payment link copied');
                              }}
                              className="h-8 gap-1"
                            >
                              <Copy className="h-3.5 w-3.5" /> Copy Link
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <TablePaginationFooter
              total={invoices.length}
              page={invPage}
              pageSize={invPageSize}
              onPageChange={setInvPage}
              onPageSizeChange={setInvPageSize}
              label="invoices"
            />
          </CardContent>
        </Card>
      )}

      {mainSection === 'activations' && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Current Customer Extension Activations ({activations.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Activation ID</TableHead>
                    <TableHead>Customer / Tenant / Org</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Activated Extension</TableHead>
                    <TableHead>Cycle</TableHead>
                    <TableHead>Validity</TableHead>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                        No extension activations found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedActivations.map((act) => (
                      <TableRow key={act.id}>
                        <TableCell className="font-mono text-xs font-semibold">{act.Activation_Id}</TableCell>
                        <TableCell>
                          <div className="font-medium text-sm">{act.Customer_Name || act.Tenant_Slug || '—'}</div>
                          <div className="text-xs text-slate-500">
                            Tenant: {act.Tenant_Slug || '—'} • Org: {act.Organization_Id || '—'}
                          </div>
                        </TableCell>
                        <TableCell><Badge variant="outline">{act.Project_Code}</Badge></TableCell>
                        <TableCell>
                          <div className="font-medium text-sm">{act.Component_Name}</div>
                          <div className="text-xs text-slate-500 font-mono">{act.Component_Key}</div>
                        </TableCell>
                        <TableCell className="text-xs">{act.Billing_Cycle}</TableCell>
                        <TableCell className="text-xs">
                          {act.Plan_Start_Date} → {act.Plan_End_Date || '—'}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{act.Invoice_No || '—'}</TableCell>
                        <TableCell><StatusBadge status={act.Activation_Status} /></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <TablePaginationFooter
              total={activations.length}
              page={actPage}
              pageSize={actPageSize}
              onPageChange={setActPage}
              onPageSizeChange={setActPageSize}
              label="activations"
            />
          </CardContent>
        </Card>
      )}

      {/* Mark Paid Modal */}
      <Dialog open={!!payModalRecord} onOpenChange={(o) => !o && setPayModalRecord(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Extension Payment</DialogTitle>
            <DialogDescription>
              Record payment for {payModalRecord?.Component_Name} ({payModalRecord?.Purchase_Request_Id})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-md bg-slate-50 p-3 text-sm flex justify-between">
              <span>Payable Total (incl. tax)</span>
              <span className="font-bold">
                {formatCurrency(payModalRecord?.Total_Amount, payModalRecord?.Currency_Code)}
              </span>
            </div>
            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v || 'UPI')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Razorpay">Razorpay</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer / NEFT</SelectItem>
                  <SelectItem value="Card">Credit / Debit Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Payment Reference / Transaction ID</Label>
              <Input
                value={paymentRefNo}
                onChange={(e) => setPaymentRefNo(e.target.value)}
                placeholder="e.g. TXN12345678"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="auto-activate"
                checked={autoActivate}
                onCheckedChange={(v) => setAutoActivate(Boolean(v))}
              />
              <Label htmlFor="auto-activate" className="text-sm font-normal cursor-pointer">
                Automatically activate extension for admin immediately after payment
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayModalRecord(null)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmPayment}>Confirm Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail & Invoice Modal */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between pr-6">
              <span>Purchase & Invoice Details</span>
              {selectedRecord && <StatusBadge status={selectedRecord.Request_Status} />}
            </DialogTitle>
            <DialogDescription>
              {selectedRecord?.Purchase_Request_Id} · {selectedRecord?.Project_Code}
            </DialogDescription>
          </DialogHeader>

          {selectedRecord && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 rounded-lg border p-4 bg-slate-50">
                <div>
                  <div className="text-xs text-slate-500">Customer / Tenant</div>
                  <div className="font-semibold">
                    {selectedRecord.Organization_Name || selectedRecord.Tenant_Slug || 'N/A'}
                  </div>
                  <div className="text-xs text-slate-600">
                    Admin: {selectedRecord.Admin_Name || 'N/A'} ({selectedRecord.Admin_Email || 'N/A'})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Invoice Details</div>
                  <div className="font-semibold font-mono">{selectedRecord.Invoice_No || 'Pending Generation'}</div>
                  <div className="text-xs text-slate-600">
                    Due Date: {selectedRecord.Invoice_Due_Date || '—'}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border p-4 space-y-2">
                {selectedRecord.Items && selectedRecord.Items.length > 0 ? (
                  <div className="space-y-1.5 border-b pb-2 mb-2">
                    <div className="text-xs font-semibold text-slate-500 uppercase">Requested Extensions ({selectedRecord.Items.length})</div>
                    {selectedRecord.Items.map((it) => (
                      <div key={it.id} className="flex justify-between text-xs">
                        <span>{it.Component_Name} ({it.Billing_Cycle})</span>
                        <span className="font-medium">{formatCurrency(it.Total_Amount, it.Currency_Code)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Extension ({selectedRecord.Billing_Cycle})</span>
                    <span className="font-medium">{selectedRecord.Component_Name}</span>
                  </div>
                )}
                {selectedRecord.Invoice_Details?.Payment_Link && (
                  <div className="flex items-center justify-between text-xs bg-blue-50 text-blue-800 rounded p-2">
                    <span>Payment Link ({selectedRecord.Invoice_Details.Sent_To ? `Sent to ${selectedRecord.Invoice_Details.Sent_To}` : 'Ready'})</span>
                    <div className="flex items-center gap-2">
                      <a href={selectedRecord.Invoice_Details.Payment_Link} target="_blank" rel="noreferrer" className="underline font-semibold">Open</a>
                      <button
                        type="button"
                        className="underline font-semibold cursor-pointer"
                        onClick={() => {
                          navigator.clipboard.writeText(selectedRecord.Invoice_Details?.Payment_Link || '');
                          toast.success('Payment link copied');
                        }}
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600">Base Price</span>
                  <span>{formatCurrency(selectedRecord.Base_Amount, selectedRecord.Currency_Code)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Offer Discount {selectedRecord.Offer_Title ? `(${selectedRecord.Offer_Title})` : ''}</span>
                  <span>-{formatCurrency(selectedRecord.Discount_Amount, selectedRecord.Currency_Code)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Tax ({selectedRecord.Tax_Percentage}%)</span>
                  <span>{formatCurrency(selectedRecord.Tax_Amount, selectedRecord.Currency_Code)}</span>
                </div>
                <div className="flex justify-between border-t pt-2 font-bold text-base">
                  <span>Total Amount</span>
                  <span>{formatCurrency(selectedRecord.Total_Amount, selectedRecord.Currency_Code)}</span>
                </div>
              </div>

              {selectedRecord.Timeline && selectedRecord.Timeline.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase text-slate-500">Workflow Timeline</div>
                  <div className="space-y-2 rounded-lg border p-3">
                    {selectedRecord.Timeline.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          {item.status === 'failed' ? (
                            <XCircle className="h-4 w-4 text-rose-500" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          )}
                          <span className="font-medium">{item.step}</span>
                        </div>
                        <span className="text-slate-400">
                          {item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            {selectedRecord?.Request_Status === 'REQUESTED' && (
              <>
                <Button variant="outline" onClick={() => handleAction(selectedRecord, 'generate_invoice')}>
                  Generate Invoice
                </Button>
                <Button variant="outline" onClick={() => handleAction(selectedRecord, 'generate_invoice', { send_email: true })}>
                  Generate & Send Mail
                </Button>
                <Button
                  variant="outline"
                  className="text-rose-600 border-rose-200 hover:bg-rose-50"
                  onClick={() => handleAction(selectedRecord, 'reject')}
                >
                  Reject
                </Button>
              </>
            )}
            {selectedRecord && selectedRecord.Request_Status === 'INVOICE_GENERATED' && selectedRecord.Payment_Status !== 'PAID' && (
              <Button variant="outline" onClick={() => handleAction(selectedRecord, 'send_invoice_email')}>
                Resend Invoice Mail
              </Button>
            )}
            {selectedRecord && selectedRecord.Payment_Status === 'PAID' && selectedRecord.Activation_Status !== 'ACTIVATED' && (
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() => handleAction(selectedRecord, 'activate')}
              >
                Activate Extension
              </Button>
            )}
            <Button variant="outline" onClick={() => setIsDetailOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Purchase Request Modal */}
      <Dialog open={isNewModalOpen} onOpenChange={setIsNewModalOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-w-2xl p-0 gap-0 overflow-hidden rounded-2xl border-purple-200/80 dark:border-slate-800"
        >
          <div className="relative px-6 py-4 bg-gradient-to-r from-purple-50 via-indigo-50/80 to-sky-50/70 border-b border-purple-100 rounded-t-2xl">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setIsNewModalOpen(false)}
              className="absolute top-4 right-4 h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3 pr-12">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#6222cc] to-indigo-600 text-white shadow-sm flex items-center justify-center shrink-0">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  Create Extension Purchase Request
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Select a product, extension component, customer, and tenant to submit a purchase request.
                </DialogDescription>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto bg-white dark:bg-slate-950/40">
            {/* Section 1: Product & Extension */}
            <div className="rounded-xl border border-purple-200/80 bg-gradient-to-br from-purple-50/50 via-white to-indigo-50/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <span className="h-6 w-6 rounded-lg bg-[#6222cc]/10 text-[#6222cc] flex items-center justify-center">
                  <Layers className="h-3.5 w-3.5" />
                </span>
                <span>Product &amp; Extension Component</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Product *
                  </Label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => handleProductChange(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/30"
                  >
                    <option value="">Select product...</option>
                    {products.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Extension Component *
                  </Label>
                  <select
                    value={newForm.Component_Key}
                    onChange={(e) => setNewForm((f) => ({ ...f, Component_Key: e.target.value }))}
                    disabled={!selectedProductId}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/30"
                  >
                    <option value="">
                      {!selectedProductId
                        ? 'Select product first'
                        : filteredCatalogForNew.length === 0
                          ? 'No extensions for this product'
                          : 'Select extension...'}
                    </option>
                    {filteredCatalogForNew.map((c) => (
                      <option key={c.Extension_Id} value={c.Component_Key}>
                        {c.Component_Name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Customer, Tenant & Admin */}
            <div className="rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50/50 via-white to-indigo-50/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <span className="h-6 w-6 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                  <PackageCheck className="h-3.5 w-3.5" />
                </span>
                <span>Customer, Tenant &amp; Admin Details</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Customer Name *
                  </Label>
                  <select
                    value={newForm.Customer_Id}
                    onChange={(e) => handleCustomerChange(e.target.value)}
                    disabled={!selectedProductId || loadingCustomers}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/30"
                  >
                    <option value="">
                      {!selectedProductId
                        ? 'Select product first'
                        : loadingCustomers
                          ? 'Loading customers...'
                          : productCustomers.length === 0
                            ? 'No customers found'
                            : 'Select customer...'}
                    </option>
                    {productCustomers.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.Organization_Name || c.Contact_Name || `Customer #${c.id}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Tenant *
                  </Label>
                  <select
                    value={selectedTenantId}
                    onChange={(e) => handleTenantChange(e.target.value)}
                    disabled={!newForm.Customer_Id || loadingTenants}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/30"
                  >
                    <option value="">
                      {!newForm.Customer_Id
                        ? 'Select customer first'
                        : loadingTenants
                          ? 'Loading tenants...'
                          : customerTenants.length === 0
                            ? 'No tenants found'
                            : 'Select tenant...'}
                    </option>
                    {customerTenants.map((t) => (
                      <option key={t.id} value={String(t.id)}>
                        {t.tenant_name || t.tenant_code} ({t.tenant_code || t.subdomain || t.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Admin Name
                  </Label>
                  <Input
                    className="h-9 text-xs"
                    placeholder="Auto-filled from tenant"
                    value={newForm.Admin_Name}
                    onChange={(e) => setNewForm((f) => ({ ...f, Admin_Name: e.target.value }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Admin Email
                  </Label>
                  <Input
                    className="h-9 text-xs"
                    placeholder="Auto-filled from tenant"
                    value={newForm.Admin_Email}
                    onChange={(e) => setNewForm((f) => ({ ...f, Admin_Email: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Billing & Notes */}
            <div className="rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <span className="h-6 w-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CreditCard className="h-3.5 w-3.5" />
                </span>
                <span>Billing Cycle &amp; Notes</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Billing Cycle
                  </Label>
                  <select
                    value={newForm.Billing_Cycle}
                    onChange={(e) =>
                      setNewForm((f) => ({
                        ...f,
                        Billing_Cycle: (e.target.value as 'MONTHLY' | 'ANNUAL') || 'MONTHLY',
                      }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/30"
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Tenant Slug
                  </Label>
                  <Input
                    className="h-9 text-xs bg-slate-50 dark:bg-slate-800"
                    placeholder="Auto-filled from tenant"
                    value={newForm.Tenant_Slug}
                    onChange={(e) => setNewForm((f) => ({ ...f, Tenant_Slug: e.target.value }))}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Notes
                  </Label>
                  <Textarea
                    rows={2}
                    className="text-xs"
                    placeholder="Optional purchase notes..."
                    value={newForm.Notes}
                    onChange={(e) => setNewForm((f) => ({ ...f, Notes: e.target.value }))}
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="m-0 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 rounded-b-2xl">
            <Button variant="outline" size="sm" onClick={() => setIsNewModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white"
              onClick={handleCreatePurchaseRequest}
            >
              Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
