'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import { CustomerDocuments } from './CustomerDocuments';
import styles from './CustomerMaster.module.css';
import React, { useState, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Users,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Layers,
  Search,
  Filter,
  Eye,
  Edit2,
  Plus,
  Download,
  GraduationCap,
  Laptop,
  ShoppingCart,
  Building2,
  Clock,
  FileText,
  BarChart2,
  Zap,
  LayoutGrid,
  User,
  History,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  ShieldCheck,
  CreditCard,
  MapPin,
  Save,
  Loader2,
  RefreshCw,
  Info,
  Trash2,
  ArrowLeft,
  FileCheck,
  ExternalLink,
  FileSpreadsheet,
  Receipt,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { INITIAL_CUSTOMERS, CustomerRecord } from './customerData';
import {
  useGetAccountsPaginatedListQuery,
  useGetAccountLookupsQuery,
  useSearchCustomerAccountsPaginatedQuery,
  useGetAccountFullListQuery,
  useGetProductDropdownQuery,
  useGetPlansListQuery,
  useGetCustomerKpiAnalyticsQuery,
  useGetCustomerOverviewAnalyticsQuery,
  useGetCustomerAuditHistoryQuery,
  useCreateAccountMutation,
  useUpdateAccountMutation,
  useDeleteAccountMutation,
  useGetRenewalDueListQuery,
  useGetInvoiceFullListQuery,
  AccountRecord,
  CustomerAuditHistoryRecord,
  RenewalDueRecord,
  InvoiceRecord,
  downloadAccountsExportCsv,
} from '@/service/api/superAdminService';
import { useGetSLAPoliciesWithoutPaginationQuery } from '@/service/api/slaEscalationsApi';
import { useGetLeadOwnersDropdownQuery } from '@/service/api/leadsApi';

interface CustomerMasterScreenProps {
  initialMode?: 'edit_customer' | 'add_customer';
  initialCustomerId?: string;
  initialTab?: 'profile' | 'contact' | 'subscriptions' | 'sla';
  initialSubTab?: string;
}

const mapAccountToCustomer = (
  acc: any,
  productLookupMap?: Map<number, string>
): CustomerRecord => {
  const industryStr = String(acc.Industry || 'IT Services').toLowerCase();
  let industryIcon: CustomerRecord['industryIcon'] = 'it';
  if (industryStr.includes('edu')) industryIcon = 'education';
  else if (industryStr.includes('retail')) industryIcon = 'retail';
  else if (industryStr.includes('real')) industryIcon = 'real-estate';
  else if (industryStr.includes('people') || industryStr.includes('hrm')) industryIcon = 'people';

  const rawArr = acc.Annual_Contract_ARR ?? acc.arr ?? 0;
  const cleanedArr = String(rawArr).replace(/[^0-9.]/g, '');
  const numericArr = cleanedArr ? Number(cleanedArr) : 0;

  const productPk =
    acc.Product_Id && typeof acc.Product_Id === 'object'
      ? Number(acc.Product_Id.id)
      : Number(acc.Product_Id);
  const resolvedProduct =
    (acc.Product_Id && typeof acc.Product_Id === 'object' && acc.Product_Id.Product_Name) ||
    (!Number.isNaN(productPk) && productLookupMap?.get(productPk)) ||
    acc.Product_Name ||
    acc.Primary_Product ||
    acc.product ||
    acc.Industry ||
    '—';
  const resolvedPlan = acc.Subscribed_Plan || acc.plan || '—';
  const rawStatusCandidate = String(
    acc.Account_Status ??
      acc.Client_Status ??
      acc.Status_Flag ??
      (acc.Active_Flag !== false ? 'Active' : 'Inactive')
  ).trim();
  const rawStatus =
    rawStatusCandidate.toLowerCase() === 'false' || rawStatusCandidate === '0' || !rawStatusCandidate
      ? 'Inactive'
      : rawStatusCandidate.toLowerCase() === 'true' || rawStatusCandidate === '1'
        ? 'Active'
        : rawStatusCandidate;

  return {
    id: String(acc.id || acc.Account_Id || ''),
    name: acc.Organization_Name || acc.Contact_Name || acc.name || 'Unnamed Customer',
    customerId: acc.Account_Id || (acc.id ? `ACC-${acc.id}` : 'CUST-0001'),
    industry: acc.Industry || 'Information Technology',
    industryIcon,
    product: String(resolvedProduct),
    plan: String(resolvedPlan),
    startDate: acc.Created_Date || '—',
    nextRenewal: acc.Next_Renewal || '—',
    status: rawStatus as any,
    arr: numericArr > 0 ? numericArr.toLocaleString('en-IN') : '0',
    arrValue: numericArr,
    location: acc.Location || acc.City || 'India',
    contactPerson: acc.Contact_Name || acc.contactPerson || 'Contact Person',
    phone: acc.Phone_Number || acc.phone || '',
    email: acc.Mail || acc.email || '',
    gst: acc.GST_No || '',
    pan: acc.PAN_No || acc.Company_Json?.PAN_No || '',
    manualArr: String(rawArr),
    productPlans: acc.Company_Json?.product_plans,
    customerSince: acc.Created_Date ? String(acc.Created_Date).slice(0, 7) : '—',
    users: Number(acc.Licensed_User_Seats || acc.users || 0),
    activeUsers: Number(acc.activeUsers || 0),
    students: Number(acc.students || 0),
    studentLogins: Number(acc.studentLogins || 0),
    keyModules: Number(acc.keyModules || 0),
    totalModules: Number(acc.totalModules || 0),
    tenantsCount: Number(acc.tenantsCount || 1),
    healthScore: Number(acc.healthScore || 0),
    healthStatus: acc.healthStatus || rawStatus,
    subscribedProducts: acc.subscribedProducts || [
      {
        name: String(resolvedProduct),
        edition: String(resolvedPlan),
        status: rawStatus,
        icon: 'laptop',
      },
    ],
    addonsList: acc.addonsList || [],
    accountOwner: acc.Account_Owner || '—',
    slaTier: acc.SLA_Tier || '—',
    notes: acc.Description || '',
  };
};

export function CustomerMasterScreen({
  initialMode = 'edit_customer',
  initialCustomerId,
  initialTab = 'profile',
  initialSubTab,
}: CustomerMasterScreenProps) {
  const router = useRouter();
  const documentAccount = useSearchParams().get('documents');

  // Active subtab navigation state (defaults to prop or 'Customer List')
  const [activeSubTab, setActiveSubTab] = useState(documentAccount ? 'Documents' : initialSubTab || 'Customer List');

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Server-side filter, search & pagination state
  const [selectedProductFilter, setSelectedProductFilter] = useState('All Products');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Debounce search query to prevent excessive backend API calls while typing
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Reset to page 1 when search, product filter, or page size changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedProductFilter, rowsPerPage]);

  // Product lookup map to resolve Account.Product_Id integer FK -> Product_Name
  const { data: productDropdownList } = useGetProductDropdownQuery();
  const productLookupMap = useMemo(() => {
    const map = new Map<number, string>();
    if (Array.isArray(productDropdownList)) {
      for (const p of productDropdownList as Array<Record<string, any>>) {
        const pid = Number(p?.id);
        const pname = String(p?.product_name || p?.name || '').trim();
        if (!Number.isNaN(pid) && pname) {
          map.set(pid, pname);
        }
      }
    }
    return map;
  }, [productDropdownList]);

  // Global full accounts list for overall KPI metrics & cross-page filtering
  const {
    data: fullAccountsData,
    refetch: refetchFullAccounts,
  } = useGetAccountFullListQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  // Dedicated backend API for Customer Master KPI Metrics and Charts
  const {
    currentData: customerKpiData,
    isLoading: isKpiLoading,
    isFetching: isKpiFetching,
    isError: kpiFailed,
    refetch: retryKpis,
  } = useGetCustomerKpiAnalyticsQuery(
    selectedProductFilter !== 'All Products' ? { product: selectedProductFilter } : undefined,
    { refetchOnMountOrArgChange: true }
  );

  const isSearchActive = Boolean(debouncedSearch.trim());

  // Server-side paginated query for the customer table list (?page=N)
  const {
    data: paginatedAccountsResponse,
    isLoading,
    isFetching,
    refetch,
  } = useGetAccountsPaginatedListQuery(
    { page: currentPage },
    { skip: isSearchActive, refetchOnMountOrArgChange: true }
  );

  // Server-side search API (superadmin/CustomerAccountSearch/?search=...&page=N)
  const {
    data: searchAccountsResponse,
    isLoading: isSearchLoading,
    isFetching: isSearchFetching,
    isError: isSearchError,
    refetch: refetchSearch,
  } = useSearchCustomerAccountsPaginatedQuery(
    { search: debouncedSearch.trim(), page: currentPage },
    { skip: !isSearchActive, refetchOnMountOrArgChange: true }
  );

  const isTableLoading = isSearchActive ? isSearchLoading : isLoading;
  const isTableFetching = isSearchActive ? isSearchFetching : isFetching;
  const accountsData = isSearchActive
    ? searchAccountsResponse?.results ?? []
    : paginatedAccountsResponse?.results ?? [];

  const { data: accountLookups } = useGetAccountLookupsQuery();
  const { data: plansList = [], isLoading: plansLoading } = useGetPlansListQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const { data: slaPolicies = [] } = useGetSLAPoliciesWithoutPaginationQuery();
  const [selectedSlaPolicyId, setSelectedSlaPolicyId] = useState<number | null>(null);
  const { data: accountOwners = [] } = useGetLeadOwnersDropdownQuery();

  const currentAccountOwner = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const uid = localStorage.getItem('UserId') || localStorage.getItem('userId');
    if (uid) {
      const matched = accountOwners.find((o) => String(o.id) === String(uid));
      if (matched?.label) return matched.label;
    }
    try {
      const raw = localStorage.getItem('userData');
      if (raw) {
        const u = JSON.parse(raw);
        const full = [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim();
        if (full) return full;
        if (u?.name || u?.username || u?.email) return String(u.name || u.username || u.email);
      }
    } catch {
      // ignore invalid JSON
    }
    return localStorage.getItem('username') || localStorage.getItem('UserName') || '';
  }, [accountOwners]);
  const [accountClassification, setAccountClassification] = useState<string>('');
  const [createAccountMutation, { isLoading: isCreating }] = useCreateAccountMutation();
  const [updateAccountMutation, { isLoading: isUpdating }] = useUpdateAccountMutation();
  const [deleteAccountMutation, { isLoading: isDeleting }] = useDeleteAccountMutation();

  const mergeAccountMetrics = (list: CustomerRecord[]) => {
    const metrics = customerKpiData?.account_metrics;
    if (!metrics) return list;
    return list.map((c) => {
      const m = metrics[String(c.id)];
      if (!m) return c;
      const kpiArr = Number(m.arr || 0);
      const nextArrVal = kpiArr;
      const prodList = Array.isArray(m.products) && m.products.length > 0 ? m.products : (c.product && c.product !== '—' ? [c.product] : []);
      const planList = Array.isArray(m.plans) && m.plans.length > 0 ? m.plans : (c.plan && c.plan !== '—' ? [c.plan] : []);
      return {
        ...c,
        arrValue: nextArrVal,
        users: m.licensed_seats ?? c.users,
        arr: nextArrVal.toLocaleString('en-IN', { maximumFractionDigits: 2 }),
        product: c.product && c.product !== '—' ? c.product : (prodList[0] || '—'),
        plan: c.plan && c.plan !== '—' ? c.plan : (planList[0] || '—'),
        products: prodList,
        plans: planList,
      };
    });
  };

  // Map full accounts to CustomerRecord for global KPIs and product filtering
  const fullCustomers = useMemo<CustomerRecord[]>(() => {
    const raw =
      Array.isArray(fullAccountsData) && fullAccountsData.length > 0
        ? fullAccountsData.map((a) => mapAccountToCustomer(a, productLookupMap))
        : Array.isArray(accountsData) && accountsData.length > 0
        ? accountsData.map((a) => mapAccountToCustomer(a, productLookupMap))
        : [];
    return mergeAccountMetrics(raw);
  }, [fullAccountsData, accountsData, productLookupMap, customerKpiData]);

  // Map current page's API (list or CustomerAccountSearch) records to CustomerRecord
  const customers = useMemo<CustomerRecord[]>(() => {
    if (Array.isArray(accountsData) && accountsData.length > 0) {
      return mergeAccountMetrics(accountsData.map((a) => mapAccountToCustomer(a, productLookupMap)));
    }
    return [];
  }, [accountsData, productLookupMap, customerKpiData]);

  // Compute live KPI metrics dynamically from backend API (without fake ARR fallbacks)
  const kpiMetrics = useMemo(() => {
    if (customerKpiData) {
      return {
        total: customerKpiData.total_customers,
        active: customerKpiData.active_customers,
        expiring: customerKpiData.expiring_customers,
        overdue: customerKpiData.overdue_customers,
        formattedArr: '₹' + customerKpiData.total_arr.toLocaleString('en-IN', { maximumFractionDigits: 2 }),
        activePct: customerKpiData.active_pct,
        expiringPct: customerKpiData.expiring_pct,
        overduePct: customerKpiData.overdue_pct,
      };
    }

    const total = paginatedAccountsResponse?.count ?? fullCustomers.length;
    const active = fullCustomers.filter((c) => c.status === 'Active').length;
    const expiring = fullCustomers.filter((c) => c.status === 'Expiring').length;
    const overdue = fullCustomers.filter((c) => c.status === 'Overdue').length;
    const formattedArr = isKpiLoading ? '…' : 'Unavailable';

    const baseTotal = fullCustomers.length || total;
    const activePct = baseTotal > 0 ? Number(((active / baseTotal) * 100).toFixed(1)) : 0;
    const expiringPct = baseTotal > 0 ? Number(((expiring / baseTotal) * 100).toFixed(1)) : 0;
    const overduePct = baseTotal > 0 ? Number(((overdue / baseTotal) * 100).toFixed(1)) : 0;

    return {
      total,
      active,
      expiring,
      overdue,
      formattedArr,
      activePct,
      expiringPct,
      overduePct,
    };
  }, [customerKpiData, fullCustomers, paginatedAccountsResponse?.count, isKpiLoading]);

  const availableProducts = useMemo(() => {
    const names = new Set(productLookupMap.values());
    fullCustomers.forEach(customer => {
      if (customer.product && customer.product !== '—') names.add(customer.product);
      customer.products?.forEach(name => names.add(name));
    });
    return ['All Products', ...Array.from(names).sort()].map(name => ({ id: name, label: name }));
  }, [fullCustomers, productLookupMap]);
  const productAdoption = useMemo(() => {
    if (!customerKpiData) return [];
    const names = new Map(fullCustomers.map(c => [c.id, c.name]));
    const total = customerKpiData.adoption_customers ?? customerKpiData.active_customers;
    return (customerKpiData.product_adoption ?? []).map(product => {
      const summary = `${product.count} of ${total} ${total === 1 ? 'customer' : 'customers'} (${product.pct}%)`;
      const tip = [product.label, summary];
      const ids = product.customer_ids ?? Object.entries(customerKpiData.account_metrics ?? {})
        .filter(([, account]) => (account.adoption_eligible ?? account.status === 'Active') &&
          account.products?.includes(product.label))
        .map(([id]) => id);
      const customers = ids.flatMap(id => names.get(id) || []).sort((a, b) => a.localeCompare(b));
      const visible = customers.slice(0, 8);
      tip.push(...visible);
      if (customers.length > visible.length) tip.push(`+${customers.length - visible.length} more`);
      if (product.count > customers.length) tip.push('Some customer names are unavailable.');
      return { ...product, total, tip: tip.join('\n') };
    });
  }, [customerKpiData, fullCustomers]);

  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);

  // Audit History state & query (triggered by "Activity & History" subtab)
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [debouncedAuditSearch, setDebouncedAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState<'ALL' | 'CREATE' | 'UPDATE' | 'DELETE'>('ALL');
  const [selectedAuditCustomerId, setSelectedAuditCustomerId] = useState<string>('ALL');
  const [selectedAuditDetail, setSelectedAuditDetail] = useState<CustomerAuditHistoryRecord | null>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedAuditSearch(auditSearchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [auditSearchQuery]);

  const {
    data: auditHistoryData = [],
    isLoading: isAuditLoading,
    isFetching: isAuditFetching,
    refetch: refetchAudit,
  } = useGetCustomerAuditHistoryQuery(
    activeSubTab === 'Activity & History'
      ? {
          recordId: selectedAuditCustomerId !== 'ALL' ? selectedAuditCustomerId : undefined,
          action: auditActionFilter !== 'ALL' ? auditActionFilter : undefined,
          search: debouncedAuditSearch.trim() || undefined,
        }
      : undefined,
    { skip: activeSubTab !== 'Activity & History', refetchOnMountOrArgChange: true }
  );

  // ══════════════════════════════════════════════════════════════════════
  // RENEWALS & BILLING STATE & QUERIES (Triggered by "Renewals & Billing")
  // ══════════════════════════════════════════════════════════════════════
  const [renewalSearchQuery, setRenewalSearchQuery] = useState('');
  const [debouncedRenewalSearch, setDebouncedRenewalSearch] = useState('');
  const [renewalStatusFilter, setRenewalStatusFilter] = useState<'ALL' | 'Active' | 'Expiring' | 'Overdue'>('ALL');
  const [selectedRenewalCustomerId, setSelectedRenewalCustomerId] = useState<string>('ALL');
  const [activeRenewalSubView, setActiveRenewalSubView] = useState<'schedule' | 'invoices'>('schedule');
  const [selectedRenewalDetail, setSelectedRenewalDetail] = useState<any | null>(null);
  const [selectedInvoiceDetail, setSelectedInvoiceDetail] = useState<InvoiceRecord | null>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedRenewalSearch(renewalSearchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [renewalSearchQuery]);

  // Live Renewal API: calls superadmin/renewallist/ with filtering
  const {
    data: renewalsData = [],
    isLoading: isRenewalLoading,
    isFetching: isRenewalFetching,
    refetch: refetchRenewals,
  } = useGetRenewalDueListQuery(
    activeSubTab === 'Renewals & Billing'
      ? {
          customerId: selectedRenewalCustomerId !== 'ALL' ? selectedRenewalCustomerId : undefined,
          status: renewalStatusFilter !== 'ALL' ? renewalStatusFilter : undefined,
          search: debouncedRenewalSearch.trim() || undefined,
        }
      : undefined,
    { skip: activeSubTab !== 'Renewals & Billing', refetchOnMountOrArgChange: true }
  );

  // Live Billing & Invoices API: calls superadmin/InvoiceFullList/
  const {
    data: invoicesData = [],
    isLoading: isInvoiceLoading,
    isFetching: isInvoiceFetching,
    refetch: refetchInvoices,
  } = useGetInvoiceFullListQuery(
    activeSubTab === 'Renewals & Billing'
      ? {
          customerId: selectedRenewalCustomerId !== 'ALL' ? selectedRenewalCustomerId : undefined,
          search: debouncedRenewalSearch.trim() || undefined,
        }
      : undefined,
    { skip: activeSubTab !== 'Renewals & Billing', refetchOnMountOrArgChange: true }
  );

  // Helper to calculate days remaining until renewal date with status badge classification
  const getRenewalMeta = (dateStr?: string) => {
    if (!dateStr) return { days: 999, label: 'Not Scheduled', statusType: 'active' as const };
    const target = new Date(dateStr);
    if (isNaN(target.getTime())) {
      return { days: 999, label: dateStr, statusType: 'active' as const };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        days: diffDays,
        label: `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'}`,
        statusType: 'overdue' as const,
      };
    }
    if (diffDays === 0) {
      return {
        days: 0,
        label: 'Due Today',
        statusType: 'expiring' as const,
      };
    }
    if (diffDays <= 30) {
      return {
        days: diffDays,
        label: `Due in ${diffDays} day${diffDays === 1 ? '' : 's'}`,
        statusType: 'expiring' as const,
      };
    }
    const months = Math.floor(diffDays / 30);
    return {
      days: diffDays,
      label: diffDays > 60 ? `In ${diffDays} days (~${months} mo)` : `In ${diffDays} days`,
      statusType: 'active' as const,
    };
  };

  // Build unified renewal list combining live backend Renewal records and Customer Master accounts
  const allUnifiedRenewals = useMemo(() => {
    const list: Array<{
      id: string | number;
      renewalId: string;
      customerId: string;
      customerName: string;
      product: string;
      plan: string;
      startDate: string;
      renewalDate: string;
      renewalAmount: string;
      renewalAmountValue: number;
      status: 'Active' | 'Expiring' | 'Overdue';
      paymentStatus: string;
      daysRemaining: number;
      daysLabel: string;
      rawRenewal?: RenewalDueRecord;
    }> = [];

    // 1. Add dedicated renewal records from live backend API
    if (Array.isArray(renewalsData)) {
      renewalsData.forEach((r, idx) => {
        const meta = getRenewalMeta(r.RenewalDate);
        let derivedStatus: 'Active' | 'Expiring' | 'Overdue' = 'Active';
        if (meta.statusType === 'overdue' || String(r.Renewal_Status || '').toLowerCase().includes('overdue')) {
          derivedStatus = 'Overdue';
        } else if (meta.statusType === 'expiring' || String(r.Renewal_Status || '').toLowerCase().includes('expir')) {
          derivedStatus = 'Expiring';
        }

        const amt = Number(r.RenewalAmount || r.PlanNetAmount || 0);
        const resolvedCustId =
          typeof r.Customer_Id === 'object' && r.Customer_Id !== null
            ? (r.Customer_Id.Account_Id || String(r.Customer_Id.id || ''))
            : String(r.Customer_Id || '');
        const resolvedCustName =
          r.Customer_Name ||
          (typeof r.Customer_Id === 'object' && r.Customer_Id ? r.Customer_Id.Organization_Name : '') ||
          '—';
        const resolvedPlan =
          r.Plan_Name ||
          (typeof r.Customer_Id === 'object' && r.Customer_Id ? r.Customer_Id.Subscribed_Plan : '') ||
          '—';
        const resolvedRenewalDate =
          r.RenewalDate ||
          (typeof r.Customer_Id === 'object' && r.Customer_Id ? r.Customer_Id.Next_Renewal : '') ||
          '—';

        list.push({
          id: r.id || `ren-${idx}`,
          renewalId: r.Renewal_Id || `REN-${r.id || idx + 1}`,
          customerId: resolvedCustId,
          customerName: resolvedCustName,
          product: r.Producttype || '—',
          plan: resolvedPlan,
          startDate: r.Created_Date ? String(r.Created_Date).slice(0, 10) : '—',
          renewalDate: resolvedRenewalDate,
          renewalAmount: amt > 0 ? `₹${amt.toLocaleString('en-IN')}` : '—',
          renewalAmountValue: amt,
          status: derivedStatus,
          paymentStatus: r.Payment_Status || 'Unknown',
          daysRemaining: meta.days,
          daysLabel: meta.label,
          rawRenewal: r,
        });
      });
    }

    // 2. Add customer master records whose renewal schedule isn't already listed
    fullCustomers.forEach((cust, idx) => {
      const alreadyIncluded = list.some(
        (item) =>
          (cust.name && item.customerName.toLowerCase() === cust.name.toLowerCase()) ||
          (cust.customerId && item.customerId === cust.customerId)
      );
      if (!alreadyIncluded) {
        const meta = getRenewalMeta(cust.nextRenewal);
        let derivedStatus: 'Active' | 'Expiring' | 'Overdue' = 'Active';
        if (meta.statusType === 'overdue' || cust.status === 'Overdue') {
          derivedStatus = 'Overdue';
        } else if (meta.statusType === 'expiring' || cust.status === 'Expiring') {
          derivedStatus = 'Expiring';
        }

        list.push({
          id: `cust-ren-${cust.id || idx}`,
          renewalId: cust.customerId || (cust.id ? `ACC-${cust.id}` : `REN-${idx + 1}`),
          customerId: cust.customerId || cust.id,
          customerName: cust.name,
          product: cust.product || '—',
          plan: cust.plan || '—',
          startDate: cust.startDate || '—',
          renewalDate: cust.nextRenewal || '—',
          renewalAmount: cust.arrValue > 0 && cust.arr ? `₹${cust.arr.replace(/[^0-9,]/g, '')}` : '—',
          renewalAmountValue: cust.arrValue || 0,
          status: derivedStatus,
          paymentStatus: 'Unknown',
          daysRemaining: meta.days,
          daysLabel: meta.label,
        });
      }
    });

    // Filter by customer and search query (without status, so badge counts stay globally accurate)
    return list.filter((item) => {
      if (selectedRenewalCustomerId !== 'ALL') {
        const matchCust =
          item.customerId === selectedRenewalCustomerId ||
          item.customerName.toLowerCase() === selectedRenewalCustomerId.toLowerCase();
        if (!matchCust) return false;
      }
      if (debouncedRenewalSearch.trim()) {
        const q = debouncedRenewalSearch.toLowerCase();
        const matches =
          item.customerName.toLowerCase().includes(q) ||
          item.renewalId.toLowerCase().includes(q) ||
          item.customerId.toLowerCase().includes(q) ||
          item.product.toLowerCase().includes(q) ||
          item.plan.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [renewalsData, fullCustomers, selectedRenewalCustomerId, debouncedRenewalSearch]);

  // Compute live Renewal KPI metrics (from allUnifiedRenewals so badge counts are always accurate across statuses)
  const renewalKpiMetrics = useMemo(() => {
    const totalCount = allUnifiedRenewals.length;
    const expiringSoon = allUnifiedRenewals.filter((r) => r.status === 'Expiring' || (r.daysRemaining >= 0 && r.daysRemaining <= 30)).length;
    const overdueCount = allUnifiedRenewals.filter((r) => r.status === 'Overdue' || r.daysRemaining < 0).length;
    const activeCount = allUnifiedRenewals.filter((r) => r.status === 'Active' && r.daysRemaining > 30).length;
    const totalPipelineValue = allUnifiedRenewals.reduce((sum, r) => sum + (r.renewalAmountValue || 0), 0);
    const formattedPipeline =
      totalPipelineValue >= 10000000
        ? `₹${(totalPipelineValue / 10000000).toFixed(2)} Cr`
        : totalPipelineValue >= 100000
        ? `₹${(totalPipelineValue / 100000).toFixed(1)} L`
        : `₹${totalPipelineValue.toLocaleString('en-IN')}`;

    const totalInvoiced = invoicesData.reduce((sum, inv) => sum + (Number(inv.NetAmount || inv.InvoiceAmount || 0)), 0);
    const formattedInvoiced =
      totalInvoiced >= 10000000
        ? `₹${(totalInvoiced / 10000000).toFixed(2)} Cr`
        : totalInvoiced >= 100000
        ? `₹${(totalInvoiced / 100000).toFixed(1)} L`
        : `₹${totalInvoiced.toLocaleString('en-IN')}`;

    return {
      totalCount,
      expiringSoon,
      overdueCount,
      activeCount,
      formattedPipeline,
      formattedInvoiced,
      invoiceCount: invoicesData.length,
    };
  }, [allUnifiedRenewals, invoicesData]);

  // Filtered live renewal list for the table view (filters by renewalStatusFilter)
  const unifiedRenewals = useMemo(() => {
    if (renewalStatusFilter === 'ALL') return allUnifiedRenewals;
    return allUnifiedRenewals.filter((item) => item.status === renewalStatusFilter);
  }, [allUnifiedRenewals, renewalStatusFilter]);

  // Filtered live billing invoices from backend (strictly real data, never fake/mock)
  const filteredInvoices = useMemo(() => {
    if (!Array.isArray(invoicesData)) return [];
    return invoicesData.filter((inv) => {
      if (selectedRenewalCustomerId !== 'ALL') {
        const custId = String(inv.Customer_Id?.Account_Id || inv.Customer_Id?.id || inv.Customer_Id || '');
        const custName = String(inv.Customer_Name || inv.Customer_Id?.Organization_Name || '').toLowerCase();
        const selected = selectedRenewalCustomerId.toLowerCase();
        if (custId !== selectedRenewalCustomerId && !custName.includes(selected)) {
          return false;
        }
      }
      if (debouncedRenewalSearch.trim()) {
        const q = debouncedRenewalSearch.toLowerCase();
        const matches =
          String(inv.Customer_Name || inv.Customer_Id?.Organization_Name || '').toLowerCase().includes(q) ||
          String(inv.Invoice_Id || '').toLowerCase().includes(q) ||
          String(inv.Subscription_Name || inv.Subscription_Id?.Plan_Name || inv.InvoiceFor || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [invoicesData, selectedRenewalCustomerId, debouncedRenewalSearch]);

  // Split Screen Drawer State (matching ProductMasterScreen layout)
  const [activeDrawerTab, setActiveDrawerTab] = useState<'profile' | 'contact' | 'subscriptions' | 'sla'>(initialTab);
  const [compact, setCompact] = useState(false);
  const [drawerOverride, setIsDrawerOpen] = useState<boolean | null>(
    initialCustomerId || initialMode === 'add_customer' ? true : null
  );
  const isDrawerOpen = drawerOverride ?? false;
  const compactEditor = compact && isDrawerOpen && activeSubTab === 'Customer List';
  const editorRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    if (compactEditor) editorRef.current?.scrollIntoView({ block: 'start' });
  }, [compactEditor, activeDrawerTab]);
  const [drawerMode, setDrawerMode] = useState<'edit_customer' | 'add_customer'>(initialMode);

  // Selected Customer ID
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(() => {
    return initialCustomerId || '';
  });

  const selectedCustomer = useMemo<CustomerRecord | null>(() => {
    const pool = [...fullCustomers, ...customers];
    if (pool.length === 0) return null;
    return selectedCustomerId ? pool.find((c) => c.id === selectedCustomerId) || null : pool[0];
  }, [customers, fullCustomers, selectedCustomerId]);

  const showOverviewArr = drawerMode === 'edit_customer' && isDrawerOpen &&
    activeDrawerTab === 'subscriptions' && !!selectedCustomer;
  const { currentData: overview, isError: arrError, refetch: reloadArr } = useGetCustomerOverviewAnalyticsQuery(
    selectedCustomer ? { customerId: selectedCustomer.id } : undefined,
    { skip: !showOverviewArr, refetchOnMountOrArgChange: true }
  );
  const overviewArr = overview?.kpis?.arr;
  const canEnterArr = drawerMode === 'add_customer' || overview?.kpis?.arr_source === 'account';
  const arrHint = canEnterArr
    ? 'Enter the yearly recurring amount in rupees.'
    : overview?.kpis?.arr_source === 'subscriptions'
      ? 'Calculated from active paid subscriptions.'
      : arrError ? 'Could not load annual revenue.' : overview ? 'Annual recurring revenue from Customer Overview.' : 'Loading annual revenue…';

  useEffect(() => {
    if (!selectedCustomerId && customers.length > 0) {
      setSelectedCustomerId(customers[0].id);
    }
  }, [customers, selectedCustomerId]);

  // Form State for Drawer
  const [formState, setFormState] = useState<Partial<CustomerRecord>>({ status: 'Active' });

  const managed = drawerMode === 'edit_customer' && (overview?.kpis?.arr_source === 'subscriptions' ||
    !!customerKpiData?.account_metrics?.[formState.id || '']?.has_contracts);
  type PlanRow = NonNullable<CustomerRecord['productPlans']>[number];
  const rawRows: PlanRow[] = formState.productPlans?.length ? formState.productPlans
    : [{ product: formState.product || '', plan: formState.plan || '' }];
  const rows = rawRows.map(row => ({ ...row, product_id: row.product_id ??
    Array.from(productLookupMap).find(([, name]) => name === row.product)?.[0] }));
  const optionsFor = (row: PlanRow) => plansList.filter(plan =>
    plan.Is_Active_Flg !== false && !plan.Is_Archived && !plan.Is_Deleted &&
    (plan.Product_id != null ? Number(plan.Product_id) === row.product_id
      : plan.Producttype === row.product || (!row.product && !plan.Producttype)));
  const assignments = rows.map(row => {
    const plan = optionsFor(row).find(p => row.plan_id ? Number(p.id) === row.plan_id : p.name === row.plan);
    const seats = plan?.includedSeats;
    return {
      product_id: row.product_id,
      plan_id: plan ? Number(plan.id) : undefined,
      seats: seats == null || String(seats).trim() === '' ? undefined : Number(seats),
    };
  });
  const setRows = (next: PlanRow[]) => setFormState(prev => ({
    ...prev, productPlans: next, plansChanged: true, product: next[0].product, plan: next[0].plan,
  }));
  const saveAssignments = !managed && (drawerMode === 'add_customer' || formState.plansChanged);
  const licensedSeats = managed ? overview?.kpis?.licensed_seats ?? formState.users ?? assignments[0]?.seats
    : assignments.every(a => a.seats != null) ? assignments.reduce((sum, a) => sum + Number(a.seats), 0)
    : saveAssignments ? undefined : formState.users;

  const editingId = React.useRef<string | null>(null);
  useEffect(() => {
    if (!isDrawerOpen || drawerMode !== 'edit_customer') {
      editingId.current = null;
      return;
    }
    if (selectedCustomer && editingId.current !== selectedCustomer.id) {
      editingId.current = selectedCustomer.id;
      setFormState({ ...selectedCustomer });
      const source = fullAccountsData?.find(item => String(item.id) === selectedCustomer.id);
      setAccountClassification((source as any)?.Account_Classification || '');
    }
  }, [selectedCustomer, drawerMode, fullAccountsData, isDrawerOpen]);

  // If initialCustomerId changes from props
  useEffect(() => {
    if (initialCustomerId) {
      setSelectedCustomerId(initialCustomerId);
      setDrawerMode('edit_customer');
      setIsDrawerOpen(true);
    }
  }, [initialCustomerId]);

  // If initialMode changes from props
  useEffect(() => {
    if (initialMode === 'add_customer') {
      handleStartAddCustomer();
    }
  }, [initialMode]);

  // Handle select row from table
  const handleSelectCustomer = (cust: CustomerRecord) => {
    setActiveDrawerTab('profile');
    setSelectedCustomerId(cust.id);
    setDrawerMode('edit_customer');
    editingId.current = null;
    setFormState({ ...cust });
    setIsDrawerOpen(true);
  };

  // Open "Add Customer" mode in right drawer
  const handleStartAddCustomer = () => {
    setDrawerMode('add_customer');
    setAccountClassification('');
    setSelectedSlaPolicyId(null);
    setActiveDrawerTab('profile');
    setFormState({ status: 'Active', manualArr: '' });
    setIsDrawerOpen(true);
  };

  function validateTaxDetails() {
    const gst = formState.gst?.trim().toUpperCase() || '';
    const pan = formState.pan?.trim().toUpperCase() || '';
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(gst)) {
      toast.error('Enter a valid 15-character GST number.');
    } else if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan) || gst.slice(2, 12) !== pan) {
      toast.error('Enter the PAN associated with this GST number.');
    } else return true;
    setActiveDrawerTab('profile');
    return false;
  }

  const steps = ['profile', 'contact', 'subscriptions', 'sla'] as const;
  const creating = drawerMode === 'add_customer';
  const requiredMark = creating ? <span className="text-red-500">*</span> : null;

  function validateBefore(target: typeof activeDrawerTab) {
    const stop = (step: typeof activeDrawerTab, message: string) => {
      setActiveDrawerTab(step);
      toast.error(message);
      return false;
    };
    if (target === 'profile') return true;
    if (!formState.name?.trim()) return stop('profile', 'Enter Company Legal Name.');
    if (!creating && !formState.status?.trim()) return stop('profile', 'Select Account Status.');
    if (!validateTaxDetails()) return false;
    if (creating && !formState.industry?.trim()) return stop('profile', 'Select Industry / Domain.');
    if (creating && !accountClassification.trim()) return stop('profile', 'Select Account Classification.');
    if (target === 'contact') return true;
    if (!formState.contactPerson?.trim()) return stop('contact', 'Enter Primary Contact Person.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email?.trim() || ''))
      return stop('contact', 'Enter a valid Official Email.');
    if (creating && !formState.phone?.trim()) return stop('contact', 'Enter Contact Phone.');
    if (creating && !formState.location?.trim()) return stop('contact', 'Enter Headquarters Address.');
    if (target === 'subscriptions' || !saveAssignments) return true;
    if (plansLoading) return stop('subscriptions', 'Please wait for the plan details to load.');
    if (assignments.some(a => !a.product_id || !a.plan_id || a.seats == null || !Number.isSafeInteger(a.seats) || a.seats < 0))
      return stop('subscriptions', 'Choose a product and a matching plan with seats for every row.');
    if (new Set(assignments.map(a => a.product_id)).size !== assignments.length)
      return stop('subscriptions', 'Choose each product only once.');
    if (!creating) return true;
    const amount = formState.manualArr?.trim() || '';
    if (!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(amount))
      return stop('subscriptions', 'Enter annual recurring revenue. Use 0 for no revenue.');
    if (licensedSeats == null || !Number.isSafeInteger(licensedSeats) || licensedSeats < 0)
      return stop('subscriptions', 'Enter a valid licensed user seat count.');
    return true;
  }

  function openStep(target: typeof activeDrawerTab) {
    if (creating && steps.indexOf(target) > steps.indexOf(activeDrawerTab) && !validateBefore(target)) return;
    setActiveDrawerTab(target);
  }

  function nextStep() {
    const next = steps[steps.indexOf(activeDrawerTab) + 1];
    if (next) openStep(next);
  }

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (plansLoading && formState.plan) {
      toast.error('Please wait for the plan details to load.');
      return;
    }
    if (drawerMode === 'edit_customer' && (!selectedCustomer || selectedCustomer.id !== formState.id)) {
      toast.error('Wait for the selected account to load or choose a customer.');
      return;
    }
    if (creating && activeDrawerTab !== 'sla') {
      nextStep();
      return;
    }
    if (!validateBefore('sla')) return;
    const trimmedEmail = formState.email?.trim() || '';

    const currentUserId = Number(
      (typeof window !== 'undefined' &&
        (localStorage.getItem('UserId') || localStorage.getItem('userId'))) ||
        1
    );

    const accountStatus = drawerMode === 'add_customer' ? 'Active' : formState.status;
    const payload: Partial<AccountRecord> & { Account_Classification?: string } = {
      Organization_Name: formState.name?.trim() || '',
      GST_No: formState.gst?.trim().toUpperCase(),
      PAN_No: formState.pan?.trim().toUpperCase(),
      Contact_Name: formState.contactPerson?.trim() || '',
      Mail: trimmedEmail,
      Phone_Number: formState.phone?.trim() || '',
      Industry: formState.industry || '',
      Account_Classification: accountClassification || '',
      Location: formState.location?.trim() || '',
      ...(saveAssignments ? { product_plans: assignments.map(({ product_id, plan_id }) => ({ product_id, plan_id })) } : {}),
      ...(!managed && formState.manualArr != null ? { Annual_Contract_ARR: String(formState.manualArr || '0').replace(/,/g, '') } : {}),
      Account_Status: accountStatus,
      Active_Flag: accountStatus === 'Active',
      Account_Owner: formState.accountOwner?.trim() || currentAccountOwner || '',
      SLA_Tier: formState.slaTier || '',
      SLA_Policy_Id:
        selectedSlaPolicyId ??
        slaPolicies.find((p) => p.Policy_Name === formState.slaTier)?.id ??
        null,
      Description: formState.notes || '',
      ...(drawerMode === 'add_customer' ? { Created_By: currentUserId } : {}),
      Updated_By: currentUserId,
    };

    try {
      if (drawerMode === 'add_customer') {
        const res = await createAccountMutation(payload).unwrap();
        const createdId = String(res?.data?.id || res?.id || res?.Account_Id || '');
        setSelectedCustomerId(createdId);
        setDrawerMode('edit_customer');
        toast.success(`Customer "${formState.name}" created successfully in backend!`);
      } else {
        await updateAccountMutation({
          id: selectedCustomerId,
          ...payload,
        }).unwrap();
        toast.success(`Customer "${formState.name}" updated successfully!`);
      }
      setIsDrawerOpen(false);
    } catch (err: any) {
      toast.error(err?.data?.message || err?.data?.Error || err?.message || 'Failed to save customer');
    }
  };

  // Handle Delete Customer via Backend Mutation
  const handleDeleteCustomer = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete customer "${name}"?`)) return;
    try {
      await deleteAccountMutation({ id, Account_Id: id }).unwrap();
      toast.success(`Customer "${name}" deleted successfully!`);
      if (selectedCustomerId === id) {
        setIsDrawerOpen(false);
      }
      setSelectedCustomerIds((prev) => prev.filter((item) => item !== id));
    } catch (err: any) {
      toast.error(err?.data?.message || err?.data?.Error || err?.message || 'Failed to delete customer');
    }
  };

  // Handle Bulk Delete Selected Customers via Backend Mutation
  const handleBulkDelete = async () => {
    if (selectedCustomerIds.length === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedCustomerIds.length} selected customer(s)?`)) return;
    try {
      for (const id of selectedCustomerIds) {
        await deleteAccountMutation({ id, Account_Id: id }).unwrap();
      }
      toast.success(`Successfully deleted ${selectedCustomerIds.length} customer(s)!`);
      if (selectedCustomerIds.includes(selectedCustomerId)) {
        setIsDrawerOpen(false);
      }
      setSelectedCustomerIds([]);
    } catch (err: any) {
      toast.error('Failed to delete some selected customers');
    }
  };

  // Export customer records as CSV directly from backend API (with client fallback)
  const handleExportCustomers = async (targetList?: CustomerRecord[]) => {
    const listToExport =
      targetList ||
      (selectedCustomerIds.length > 0
        ? filteredCustomers.filter((c) => selectedCustomerIds.includes(c.id))
        : filteredCustomers.length > 0
        ? filteredCustomers
        : customers);

    if (!listToExport || listToExport.length === 0) {
      toast.error('No customer records available to export');
      return;
    }

    try {
      const exportIds = targetList
        ? targetList.map((c) => c.id)
        : selectedCustomerIds.length > 0
        ? selectedCustomerIds
        : undefined;

      // Try Backend Export API first
      const serverSuccess = await downloadAccountsExportCsv({
        product: selectedProductFilter !== 'All Products' ? selectedProductFilter : undefined,
        search: debouncedSearch.trim() || undefined,
        ids: exportIds,
      });

      if (serverSuccess) {
        toast.success(`Successfully exported customer data from server!`);
        return;
      }

      // Client-side fallback if server is unreachable
      const headers = [
        'Customer ID',
        'Company Name',
        'Industry',
        'Primary Product',
        'Subscribed Plan',
        'Status',
        'Annual Contract ARR',
        'Licensed Users',
        'Contact Person',
        'Official Phone',
        'Official Email',
        'Location',
        'Account Owner',
        'SLA Tier',
        'Contract Start Date',
        'Next Renewal Date',
      ];

      const csvRows = listToExport.map((cust) => [
        `"${(cust.customerId || '').replace(/"/g, '""')}"`,
        `"${(cust.name || '').replace(/"/g, '""')}"`,
        `"${(cust.industry || '').replace(/"/g, '""')}"`,
        `"${(cust.products?.join(", ") || cust.product || '').replace(/"/g, '""')}"`,
        `"${(cust.plans?.join(", ") || cust.plan || '').replace(/"/g, '""')}"`,
        `"${(cust.status || '').replace(/"/g, '""')}"`,
        `"${(cust.arr || '').replace(/"/g, '""')}"`,
        `"${cust.users || 0}"`,
        `"${(cust.contactPerson || '').replace(/"/g, '""')}"`,
        `"${(cust.phone || '').replace(/"/g, '""')}"`,
        `"${(cust.email || '').replace(/"/g, '""')}"`,
        `"${(cust.location || '').replace(/"/g, '""')}"`,
        `"${(cust.accountOwner || '').replace(/"/g, '""')}"`,
        `"${(cust.slaTier || '').replace(/"/g, '""')}"`,
        `"${(cust.startDate || '').replace(/"/g, '""')}"`,
        `"${(cust.nextRenewal || '').replace(/"/g, '""')}"`,
      ]);

      const csvContent = [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\r\n');
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `customer_master_${listToExport.length}_records_${dateStr}.csv`;
      link.setAttribute('href', downloadUrl);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);

      toast.success(`Successfully exported ${listToExport.length} customer record(s) to CSV!`);
    } catch (err) {
      console.error('CSV Export Error:', err);
      toast.error('Failed to export customer data');
    }
  };

  // Server-paginated unfiltered list OR server-paginated CustomerAccountSearch API
  const isServerPaginated = isSearchActive
    ? selectedProductFilter === 'All Products'
    : selectedProductFilter === 'All Products' && rowsPerPage === 10;

  const filteredCustomers = useMemo(() => {
    if (isServerPaginated) return customers;
    const query = debouncedSearch.trim().toLowerCase();
    return fullCustomers.filter(c => {
      if (selectedProductFilter !== 'All Products' && !(customerKpiData?.account_metrics
        ? customerKpiData.account_metrics[c.id]
        : [c.product, ...(c.products || [])].includes(selectedProductFilter))) return false;
      return !query || [c.name, c.customerId, c.phone, c.email, c.contactPerson, c.plan, c.product]
        .some(value => value?.toLowerCase().includes(query));
    });
  }, [customers, fullCustomers, debouncedSearch, isServerPaginated, selectedProductFilter, customerKpiData]);

  const effectivePageSize = isSearchActive || isServerPaginated ? 10 : rowsPerPage;
  const totalCustomersCount = isSearchActive
    ? selectedProductFilter === 'All Products'
      ? searchAccountsResponse?.count ?? filteredCustomers.length
      : filteredCustomers.length
    : isServerPaginated
    ? paginatedAccountsResponse?.count ?? (fullCustomers.length || filteredCustomers.length)
    : filteredCustomers.length;
  const totalPages = Math.max(1, Math.ceil(totalCustomersCount / effectivePageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedCustomers = useMemo(() => {
    if (isServerPaginated) return filteredCustomers;
    const start = (safeCurrentPage - 1) * effectivePageSize;
    return filteredCustomers.slice(start, start + effectivePageSize);
  }, [isServerPaginated, filteredCustomers, safeCurrentPage, effectivePageSize]);

  const visiblePageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: Array<number | 'ellipsis-start' | 'ellipsis-end'> = [1];
    const startPage = Math.max(2, safeCurrentPage - 1);
    const endPage = Math.min(totalPages - 1, safeCurrentPage + 1);
    if (startPage > 2) pages.push('ellipsis-start');
    for (let p = startPage; p <= endPage; p++) pages.push(p);
    if (endPage < totalPages - 1) pages.push('ellipsis-end');
    pages.push(totalPages);
    return pages;
  }, [totalPages, safeCurrentPage]);

  // Handle select all checkbox for current visible page
  const handleSelectAll = (checked: boolean) => {
    const visibleIds = paginatedCustomers.map((c) => c.id);
    if (checked) {
      setSelectedCustomerIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    } else {
      setSelectedCustomerIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Industry Icon Renderer matching Image 4
  const renderIndustryIcon = (type: string) => {
    switch (type) {
      case 'education':
        return <GraduationCap className="h-4 w-4 text-[#5046e5]" />;
      case 'it':
        return <Laptop className="h-4 w-4 text-[#5046e5]" />;
      case 'retail':
        return <ShoppingCart className="h-4 w-4 text-[#5046e5]" />;
      case 'real-estate':
        return <Building2 className="h-4 w-4 text-[#5046e5]" />;
      case 'people':
      default:
        return <Users className="h-4 w-4 text-[#5046e5]" />;
    }
  };

  return (
    <div className={cn(styles.page, compactEditor && styles.editing, 'space-y-4 max-w-[1600px] mx-auto pb-10 font-sans text-slate-800 antialiased')}>
      {/* ══════════════════════════════════════════════════════════════════════
          1. HEADER BAR MATCHING PRODUCT MASTER PATTERN
      ══════════════════════════════════════════════════════════════════════ */}
      <div className={cn(styles.header, 'flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-0.5')}>
        <div className="flex items-center gap-3">
          {isDrawerOpen && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setIsDrawerOpen(false)}
              aria-label="Back to Customer List"
              className="h-10 w-10 rounded-xl border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shrink-0 cursor-pointer shadow-xs"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-[#5046e5] border border-purple-100 shadow-xs">
            <Users className="h-6 w-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Customer Master
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Manage all customers, enterprise accounts, subscriptions, products and status
            </p>
          </div>
        </div>

        {/* Top Right Controls */}
        <div className={cn(styles.controls, 'flex flex-wrap items-center gap-2.5')}>
          <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-xs shadow-xs">
            <span className="text-slate-500 font-medium">Product</span>
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <GraduationCap className="h-4 w-4 text-[#5046e5]" />
              <CustomerSelect
                value={selectedProductFilter}
                onChange={(e) => setSelectedProductFilter(e.target.value)}
                className="bg-transparent border-none outline-hidden font-semibold text-slate-800 cursor-pointer text-xs"
              >
                {availableProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </CustomerSelect>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleStartAddCustomer}
            className="bg-[#5046e5] hover:bg-[#4338ca] text-white font-semibold text-xs sm:text-sm px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Customer</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleExportCustomers()}
            className="h-9 px-3 text-xs bg-white border-slate-200 text-slate-700 hover:bg-slate-50 gap-1.5 rounded-lg font-semibold shadow-xs cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export</span>
          </Button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. 5 KPI METRIC CARDS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className={cn(styles.metrics, 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5')}>
        {/* Metric 1: Total Customers */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#5046e5] rounded-xl shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p data-customer-tip="Number of customer accounts" tabIndex={0} className="text-xs font-semibold text-slate-500">Total Customers</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{kpiMetrics.total}</p>
          </div>
        </div>

        {/* Metric 2: Active Customers */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p data-customer-tip="Customer accounts currently marked active" tabIndex={0} className="text-xs font-semibold text-slate-500">Active Customers</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-slate-900">{kpiMetrics.active}</span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                Live
              </span>
            </div>
          </div>
        </div>

        {/* Metric 3: Expiring (30 Days) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#5046e5] rounded-xl shrink-0">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <p data-customer-tip="Customer accounts due to expire in the next 30 days" tabIndex={0} className="text-xs font-semibold text-slate-500">Expiring (30 Days)</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{kpiMetrics.expiring}</p>
          </div>
        </div>

        {/* Metric 4: Overdue */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p data-customer-tip="Accounts past their renewal or payment date" tabIndex={0} className="text-xs font-semibold text-slate-500">Overdue</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{kpiMetrics.overdue}</p>
          </div>
        </div>

        {/* Metric 5: Total ARR */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="p-2.5 bg-purple-50 text-[#5046e5] rounded-xl shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p data-customer-tip="Total annual recurring revenue across customer accounts" tabIndex={0} className="text-xs font-semibold text-slate-500">Total ARR</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{kpiMetrics.formattedArr}</p>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          3. SUB-NAVIGATION TABS BAR
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { label: 'Customer List', icon: LayoutGrid, path: '/customer/master' },
          /*
          { label: 'Customer Details', icon: User, path: '/customer/overview' },
          { label: 'Subscriptions', icon: Layers, path: '/customer/subscription-management' },
          { label: 'Usage & Adoption', icon: BarChart2, path: '/customer/usage' },
          { label: 'Renewals & Billing', icon: Calendar, path: '/customer/renewals-expiry' },
          { label: 'Documents', icon: FileText, path: '/customer/master' },
          { label: 'Activity & History', icon: History, path: '/customer/master' },
          */
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.label;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                setActiveSubTab(tab.label);
                // Keep Customer List, Activity & History, Documents, and Renewals & Billing inline within Customer Master
                if (
                  tab.label !== 'Customer List' &&
                  tab.label !== 'Activity & History' &&
                  tab.label !== 'Documents' &&
                  tab.label !== 'Renewals & Billing'
                ) {
                  router.push(tab.path);
                }
              }}
              className={cn(
                'px-4 py-2 text-xs md:text-sm font-semibold rounded-xl flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer',
                isActive
                  ? 'bg-[#5046e5] text-white shadow-xs'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs'
              )}
            >
              <Icon className={cn('h-4 w-4', isActive ? 'text-white' : 'text-[#5046e5]')} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          4. MAIN 2-COLUMN SPLIT LAYOUT OR ACTIVITY & HISTORY AUDIT VIEW
      ══════════════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'Activity & History' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 text-[#5046e5] rounded-xl border border-purple-100 shrink-0">
                <History className="h-5 w-5 stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Customer Activity & Audit History
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-[#5046e5]">
                    {auditHistoryData.length} Events
                  </span>
                  {isAuditFetching && (
                    <span className="flex items-center gap-1 text-[11px] text-[#5046e5] font-semibold">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Syncing...
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time audit log of customer account registrations, profile modifications, plan changes, and deletions
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  try {
                    refetchAudit();
                  } catch (_) {}
                }}
                disabled={isAuditFetching}
                className="h-8.5 gap-1.5 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer shadow-xs"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 text-slate-500', isAuditFetching && 'animate-spin')} />
                <span>{isAuditFetching ? 'Syncing...' : 'Refresh'}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActiveSubTab('Customer List')}
                className="h-8.5 gap-1.5 text-xs font-semibold bg-[#5046e5] text-white hover:bg-[#4338ca] border-transparent rounded-lg cursor-pointer shadow-xs"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Back to Customer List</span>
              </Button>
            </div>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {/* Action Filter Pills */}
              <span className="text-xs font-semibold text-slate-500 mr-1">Action:</span>
              {(['ALL', 'CREATE', 'UPDATE', 'DELETE'] as const).map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => setAuditActionFilter(act)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                    auditActionFilter === act
                      ? 'bg-[#5046e5] text-white shadow-2xs'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                  )}
                >
                  {act === 'ALL' ? 'All Actions' : act}
                </button>
              ))}

              {/* Customer Selector Dropdown */}
              <div className="flex items-center gap-1.5 ml-0 md:ml-3">
                <span className="text-xs font-semibold text-slate-500">Customer:</span>
                <CustomerSelect
                  value={selectedAuditCustomerId}
                  onChange={(e) => setSelectedAuditCustomerId(e.target.value)}
                  className="h-7.5 px-2.5 text-xs bg-white border border-slate-200/90 rounded-lg font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5] cursor-pointer"
                >
                  <option value="ALL">All Customers</option>
                  {fullCustomers.map((c) => (
                    <option key={c.id} value={c.customerId || c.id}>
                      {c.name} ({c.customerId})
                    </option>
                  ))}
                </CustomerSelect>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search audit trail..."
                value={auditSearchQuery}
                onChange={(e) => setAuditSearchQuery(e.target.value)}
                className="pl-8 h-8.5 text-xs bg-white border-slate-200 rounded-lg"
              />
              {auditSearchQuery && (
                <button aria-label="Clear search"
                  type="button"
                  onClick={() => setAuditSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Audit History Table */}
          <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/90 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Audit ID</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Customer Record</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3">Performed By</th>
                  <th className="py-2.5 px-3">IP Address</th>
                  <th className="py-2.5 px-3 text-center">Changes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isAuditLoading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-[#5046e5]" />
                        <p className="text-xs font-medium text-slate-500">Loading audit history from server...</p>
                      </div>
                    </td>
                  </tr>
                ) : auditHistoryData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <History className="h-8 w-8 text-slate-300" />
                        <p className="font-semibold text-slate-600 text-sm">No Audit History Records Found</p>
                        <p className="text-xs text-slate-400">
                          {selectedAuditCustomerId !== 'ALL' || auditActionFilter !== 'ALL' || auditSearchQuery
                            ? 'Try clearing your filters to see more audit events.'
                            : 'All customer creations, modifications, and deletions will be logged here automatically.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  auditHistoryData.map((item) => {
                    const custName = fullCustomers.find(
                      (c) => c.customerId === item.Record_Id || c.id === item.Record_Id
                    )?.name;
                    const performedByName =
                      typeof item.Created_By === 'object' && item.Created_By !== null
                        ? item.Created_By.username || item.Created_By.email || 'Admin'
                        : typeof item.User_Id === 'object' && item.User_Id !== null
                        ? item.User_Id.username || item.User_Id.email || 'Admin'
                        : 'SuperAdmin';

                    const formattedDate = item.Created_Date
                      ? new Date(item.Created_Date).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—';

                    return (
                      <tr key={item.id} className="hover:bg-purple-50/30 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                          {item.Audit_Id || `AUD-${item.id}`}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>{formattedDate}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {custName || 'Account Record'}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {item.Record_Id || '—'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <span
                            className={cn(
                              'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                              item.Action === 'CREATE' && 'bg-emerald-100 text-emerald-700',
                              item.Action === 'UPDATE' && 'bg-blue-100 text-blue-700',
                              item.Action === 'DELETE' && 'bg-rose-100 text-rose-700'
                            )}
                          >
                            {item.Action}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 max-w-[280px] truncate" title={item.Description}>
                          {item.Description || `${item.Action} operation on ${item.Record_Id || 'customer'}`}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="font-medium text-slate-800">{performedByName}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                          {item.IP_Address || '127.0.0.1'}
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          {item.Old_Data || item.New_Data ? (
                            <button
                              type="button"
                              onClick={() => setSelectedAuditDetail(item)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-[#5046e5] bg-purple-50 hover:bg-purple-100 rounded-md transition-colors cursor-pointer"
                            >
                              View Diff
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeSubTab === 'Documents' ? (
        <CustomerDocuments fullCustomers={fullCustomers} documentAccount={documentAccount} onBack={() => setActiveSubTab('Customer List')} />
      ) : activeSubTab === 'Renewals & Billing' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 text-[#5046e5] rounded-xl border border-purple-100 shrink-0">
                <Calendar className="h-5 w-5 stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Customer Renewals &amp; Billing Invoices
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-[#5046e5]">
                    {allUnifiedRenewals.length} Contracts
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                    {filteredInvoices.length} Invoices
                  </span>
                  {(isRenewalFetching || isInvoiceFetching) && (
                    <span className="flex items-center gap-1 text-[11px] text-[#5046e5] font-semibold">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Syncing...
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live tracking of customer renewal dates, expiry schedules, ARR pipelines, and billing invoices
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Toggle Subview: Schedule vs Invoices */}
              <div className="flex items-center bg-slate-100/80 p-0.5 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setActiveRenewalSubView('schedule')}
                  className={cn(
                    'px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer',
                    activeRenewalSubView === 'schedule'
                      ? 'bg-white text-[#5046e5] shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Renewal Schedule ({allUnifiedRenewals.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRenewalSubView('invoices')}
                  className={cn(
                    'px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer',
                    activeRenewalSubView === 'invoices'
                      ? 'bg-white text-[#5046e5] shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <Receipt className="h-3.5 w-3.5" />
                  <span>Invoices &amp; Billing ({filteredInvoices.length})</span>
                </button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  try {
                    refetchRenewals();
                    refetchInvoices();
                  } catch (_) {}
                }}
                disabled={isRenewalFetching || isInvoiceFetching}
                className="h-8.5 gap-1.5 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer shadow-xs"
              >
                <RefreshCw
                  className={cn(
                    'h-3.5 w-3.5 text-slate-500',
                    (isRenewalFetching || isInvoiceFetching) && 'animate-spin'
                  )}
                />
                <span>{isRenewalFetching || isInvoiceFetching ? 'Syncing...' : 'Refresh'}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActiveSubTab('Customer List')}
                className="h-8.5 gap-1.5 text-xs font-semibold bg-[#5046e5] text-white hover:bg-[#4338ca] border-transparent rounded-lg cursor-pointer shadow-xs"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Back to Customer List</span>
              </Button>
            </div>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {activeRenewalSubView === 'schedule' && (
                <>
                  <span className="text-xs font-semibold text-slate-500 mr-1">Status:</span>
                  {(['ALL', 'Active', 'Expiring', 'Overdue'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setRenewalStatusFilter(st)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                        renewalStatusFilter === st
                          ? 'bg-[#5046e5] text-white shadow-2xs'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                      )}
                    >
                      {st === 'ALL'
                        ? 'All Statuses'
                        : st === 'Active'
                        ? `Active (${renewalKpiMetrics.activeCount})`
                        : st === 'Expiring'
                        ? `Expiring (${renewalKpiMetrics.expiringSoon})`
                        : `Overdue (${renewalKpiMetrics.overdueCount})`}
                    </button>
                  ))}
                </>
              )}

              {/* Customer Selector Dropdown */}
              <div className="flex items-center gap-1.5 ml-0 md:ml-2">
                <span className="text-xs font-semibold text-slate-500">Customer:</span>
                <CustomerSelect
                  value={selectedRenewalCustomerId}
                  onChange={(e) => setSelectedRenewalCustomerId(e.target.value)}
                  className="h-7.5 px-2.5 text-xs bg-white border border-slate-200/90 rounded-lg font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5] cursor-pointer"
                >
                  <option value="ALL">All Customers</option>
                  {fullCustomers.map((c) => (
                    <option key={c.id} value={c.customerId || c.id}>
                      {c.name} ({c.customerId})
                    </option>
                  ))}
                </CustomerSelect>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder={
                  activeRenewalSubView === 'schedule'
                    ? 'Search customer, renewal ID, product...'
                    : 'Search invoices by customer, ID, plan...'
                }
                value={renewalSearchQuery}
                onChange={(e) => setRenewalSearchQuery(e.target.value)}
                className="pl-8 h-8.5 text-xs bg-white border-slate-200 rounded-lg"
              />
              {renewalSearchQuery && (
                <button aria-label="Clear search"
                  type="button"
                  onClick={() => setRenewalSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* VIEW 1: RENEWAL SCHEDULE TABLE */}
          {activeRenewalSubView === 'schedule' && (
            <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50/90 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Renewal ID</th>
                    <th className="py-2.5 px-3">Customer Account</th>
                    <th className="py-2.5 px-3">Product &amp; Plan</th>
                    <th className="py-2.5 px-3">Contract Start</th>
                    <th className="py-2.5 px-3">Renewal Date &amp; Countdown</th>
                    <th data-customer-tip="Annual recurring revenue" tabIndex={0} className="py-2.5 px-3 text-right">Annual Value (ARR)</th>
                    <th className="py-2.5 px-3 text-center">Renewal Status</th>
                    <th className="py-2.5 px-3 text-center">Payment</th>
                    <th className="py-2.5 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isRenewalLoading ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-[#5046e5]" />
                          <p className="text-xs font-medium text-slate-500">Loading renewal schedule from server...</p>
                        </div>
                      </td>
                    </tr>
                  ) : unifiedRenewals.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Calendar className="h-8 w-8 text-slate-300" />
                          <p className="text-xs font-medium text-slate-600">No renewals found matching your filters</p>
                          <p className="text-[11px] text-slate-400">
                            Try adjusting your search query, status filter, or customer selection.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    unifiedRenewals.map((item, index) => {
                      const isOverdue = item.status === 'Overdue' || item.daysRemaining < 0;
                      const isExpiring = item.status === 'Expiring' || (item.daysRemaining >= 0 && item.daysRemaining <= 30);

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-3 text-slate-400 font-medium">{index + 1}</td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                            {item.renewalId}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">{item.customerName}</div>
                            <div className="text-[11px] font-mono text-slate-400">{item.customerId || '—'}</div>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="font-medium text-slate-800">{item.product}</div>
                            <div className="text-[11px] text-slate-500">{item.plan}</div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {item.startDate}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span className="font-bold text-slate-900">{item.renewalDate}</span>
                            </div>
                            <div className="mt-1">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide',
                                  isOverdue && 'bg-rose-100 text-rose-700',
                                  isExpiring && !isOverdue && 'bg-amber-100 text-amber-800',
                                  !isOverdue && !isExpiring && 'bg-emerald-100 text-emerald-700'
                                )}
                              >
                                {isOverdue && <AlertTriangle className="h-3 w-3" />}
                                {isExpiring && !isOverdue && <Clock className="h-3 w-3" />}
                                {!isOverdue && !isExpiring && <CheckCircle2 className="h-3 w-3" />}
                                <span>{item.daysLabel}</span>
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                            {item.renewalAmount}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={cn(
                                'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                                item.status === 'Active' && 'bg-emerald-100 text-emerald-700',
                                item.status === 'Expiring' && 'bg-amber-100 text-amber-800',
                                item.status === 'Overdue' && 'bg-rose-100 text-rose-700'
                              )}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={cn(
                                'inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                String(item.paymentStatus).toLowerCase().includes('paid')
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              )}
                            >
                              {item.paymentStatus}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedRenewalDetail(item)}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-600 hover:text-[#5046e5] hover:bg-purple-50 transition-colors cursor-pointer"
                                aria-label="View Renewal Contract Details"
                              >
                                <Eye className="h-4 w-4 shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRenewalCustomerId(item.customerId || item.customerName);
                                  setActiveRenewalSubView('invoices');
                                }}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                                aria-label="View Invoices for Customer"
                              >
                                <Receipt className="h-4 w-4 shrink-0" />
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
          )}

          {/* VIEW 2: BILLING & INVOICES TABLE */}
          {activeRenewalSubView === 'invoices' && (
            <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50/90 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Invoice ID</th>
                    <th className="py-2.5 px-3">Customer Name</th>
                    <th className="py-2.5 px-3">Subscription / Plan</th>
                    <th className="py-2.5 px-3">Invoice Date</th>
                    <th className="py-2.5 px-3 text-right">Base Amount</th>
                    <th className="py-2.5 px-3 text-right">Tax Amount</th>
                    <th className="py-2.5 px-3 text-right">Net Amount</th>
                    <th className="py-2.5 px-3 text-center">Payment Status</th>
                    <th className="py-2.5 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isInvoiceLoading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-[#5046e5]" />
                          <p className="text-xs font-medium text-slate-500">Loading billing invoices from server...</p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Receipt className="h-8 w-8 text-slate-300" />
                          <p className="text-xs font-medium text-slate-600">No billing invoices found</p>
                          <p className="text-[11px] text-slate-400">
                            No billing invoice records exist in the database for the selected filter.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const isPaid = inv.Is_Archived === true || String(inv.Payment_Status).toLowerCase() === 'paid';
                      const customerName =
                        inv.Customer_Name ||
                        inv.Customer_Id?.Organization_Name ||
                        inv.Customer_Id?.name ||
                        (typeof inv.Customer_Id === 'string' ? inv.Customer_Id : '—');
                      const planName =
                        inv.Subscription_Name ||
                        inv.Subscription_Id?.Plan_Name ||
                        inv.Subscription_Id?.Subscription_Name ||
                        inv.InvoiceFor ||
                        '—';

                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                            {inv.Invoice_Id || `INV-${inv.id}`}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-800">
                            {customerName}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {planName}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>{inv.Invoice_Date ? String(inv.Invoice_Date).slice(0, 10) : '—'}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700 whitespace-nowrap">
                            {inv.InvoiceAmount ? `₹${Number(inv.InvoiceAmount).toLocaleString('en-IN')}` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-500 whitespace-nowrap">
                            {inv.TaxAmount ? `₹${Number(inv.TaxAmount).toLocaleString('en-IN')}` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                            {inv.NetAmount || inv.InvoiceAmount
                              ? `₹${Number(inv.NetAmount || inv.InvoiceAmount).toLocaleString('en-IN')}`
                              : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={cn(
                                'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                                isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                              )}
                            >
                              {isPaid ? 'Paid' : 'Unpaid / Due'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedInvoiceDetail(inv)}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-600 hover:text-[#5046e5] hover:bg-purple-50 transition-colors cursor-pointer"
                              aria-label="View Invoice Breakdown"
                            >
                              <Eye className="h-4 w-4 shrink-0" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ============================================================
            LEFT COLUMN: TABLE CONTAINER
           ============================================================ */}
        <div
          className={cn(
            styles.list, 'min-w-0 space-y-3 transition-all duration-300',
            isDrawerOpen ? 'lg:col-span-7' : 'lg:col-span-12'
          )}
        >
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
            {/* Table Top Controls Bar */}
            <div className="flex flex-wrap flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[#5046e5]" />
                <h3 className="text-base font-bold text-slate-900 flex flex-wrap items-center gap-2">
                  <span>Customers ({totalCustomersCount})</span>
                  {totalPages > 1 && (
                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                      Page {safeCurrentPage} of {totalPages}
                    </span>
                  )}
                  {isTableFetching && (
                    <span className="inline-flex items-center text-[10px] text-[#5046e5] font-semibold bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200 animate-pulse">
                      {isSearchActive ? 'Searching API...' : 'Loading...'}
                    </span>
                  )}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    if (isSearchActive) {
                      refetchSearch();
                    } else {
                      refetch();
                    }
                    refetchFullAccounts();
                  }}
                  disabled={isTableFetching}
                  className="p-1 text-slate-400 hover:text-[#5046e5] rounded-md transition-colors cursor-pointer"
                  aria-label="Refresh customer data"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', isTableFetching && 'animate-spin text-[#5046e5]')} />
                </button>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:flex-1 sm:max-w-md sm:ml-auto">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by customer name, code or contact..."
                    className="pl-9 pr-8 py-1.5 text-xs h-9 bg-white border-slate-200 rounded-lg placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-[#5046e5]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {isSearchActive && isSearchError && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2 text-xs text-rose-800">
                <span>Failed to fetch live search results from CustomerAccountSearch API.</span>
                <button
                  type="button"
                  onClick={() => refetchSearch()}
                  className="font-semibold underline hover:text-rose-950 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Bulk Action Bar when checkboxes are selected */}
            {selectedCustomerIds.length > 0 && (
              <div className="bg-purple-50/90 border border-purple-200/90 text-slate-800 px-3.5 py-2 rounded-xl flex flex-wrap items-center justify-between gap-2 shadow-2xs animate-in fade-in duration-150">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-800">
                  <span className="h-2 w-2 rounded-full bg-[#5046e5] animate-pulse" />
                  <span>{selectedCustomerIds.length} customer(s) selected</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleExportCustomers()}
                    className="h-7.5 px-2.5 text-xs bg-white border-purple-200 text-[#5046e5] hover:bg-purple-100/60 gap-1 rounded-lg font-semibold shadow-2xs cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export Selected ({selectedCustomerIds.length})</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={handleBulkDelete}
                    className="h-7.5 px-2.5 text-xs bg-red-600 hover:bg-red-700 text-white gap-1 rounded-lg font-semibold shadow-2xs cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Selected</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerIds([])}
                    className="text-xs text-slate-500 hover:text-slate-800 font-semibold px-2 py-1 rounded-md cursor-pointer"
                  >
                    Deselect All
                  </button>
                </div>
              </div>
            )}

            {/* Customer Records Table */}
            <div className="border border-slate-200/90 rounded-xl overflow-hidden bg-white shadow-2xs">
              <div className="overflow-x-auto">
                <table className={cn(styles.records, 'w-full text-left text-xs')}>
                  <thead>
                    <tr className="bg-slate-50/80 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                      <th className="py-2.5 px-3 w-8 text-center">
                        <input
                          type="checkbox"
                          aria-label="Select all customers on this page"
                          checked={
                            paginatedCustomers.length > 0 &&
                            paginatedCustomers.every((c) => selectedCustomerIds.includes(c.id))
                          }
                          onChange={(e) => handleSelectAll(e.target.checked)}
                          className="rounded border-slate-300 text-[#5046e5] focus:ring-[#5046e5] h-3.5 w-3.5 cursor-pointer accent-[#5046e5]"
                        />
                      </th>
                      <th className="py-2.5 px-2.5 w-8 text-center font-bold text-slate-900">#</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Customer Name</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Industry</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Product</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Plan</th>
                      <th className="py-2.5 px-3 text-center font-bold text-slate-900">Status</th>
                      <th data-customer-tip="Annual recurring revenue" tabIndex={0} className="py-2.5 px-3 text-right font-bold text-slate-900">ARR</th>
                      <th className="py-2.5 px-3 text-center whitespace-nowrap font-bold text-slate-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {paginatedCustomers.map((cust, idx) => {
                      const isSelected = selectedCustomerId === cust.id;
                      const displayStatus = customerKpiData?.account_metrics?.[cust.id]?.status || cust.status;
                      const displayArr = customerKpiData?.account_metrics?.[cust.id] ? '₹' + cust.arr : isKpiFetching ? '…' : '—';
                      const prods = cust.products?.length ? cust.products : [cust.product];
                      const plans = cust.plans?.length ? cust.plans : [cust.plan];
                      const identity = [cust.name, cust.customerId].filter(Boolean).join('\n');
                      const rowNumber = (safeCurrentPage - 1) * effectivePageSize + idx + 1;
                      return (
                        <tr
                          key={cust.id}
                          className={cn(
                            'transition-colors group cursor-pointer',
                            isSelected
                              ? 'bg-purple-50/60 font-semibold'
                              : 'hover:bg-slate-50/70'
                          )}
                          onClick={() => handleSelectCustomer(cust)}
                        >
                          <td
                            className="py-2.5 px-3 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={selectedCustomerIds.includes(cust.id)}
                              aria-label={`Select ${cust.name}`}
                              onChange={() => handleSelectOne(cust.id)}
                              className="rounded border-slate-300 text-[#5046e5] focus:ring-[#5046e5] h-3.5 w-3.5 cursor-pointer accent-[#5046e5]"
                            />
                          </td>
                          <td data-customer-tip={String(rowNumber)} className="py-2.5 px-2.5 text-center text-slate-500 font-semibold text-[11px]">
                            {rowNumber}
                          </td>
                          <td data-customer-tip={identity} className="py-2.5 px-3 font-bold text-slate-900">
                            <div>
                              <button
                                data-customer-tip={identity}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/customer/overview?id=${cust.id}`);
                                }}
                                className="text-left hover:text-[#5046e5] hover:underline transition-colors block cursor-pointer"
                              >
                                {cust.name}
                              </button>
                              <span className="text-[10px] text-slate-400 font-normal">
                                {cust.customerId}
                              </span>
                            </div>
                          </td>
                          <td data-customer-tip={cust.industry} className="py-2.5 px-3 text-slate-700">
                            <div className="flex items-center gap-1.5">
                              {renderIndustryIcon(cust.industryIcon)}
                              <span className="truncate max-w-[110px]">{cust.industry}</span>
                            </div>
                          </td>
                          <td data-customer-tip={prods.join('\n')} className="py-2.5 px-3">
                            {(() => {
                              const visible = prods.slice(0, 2);
                              const extra = prods.length - visible.length;
                              return (
                                <div className="flex flex-wrap items-center gap-1">
                                  {visible.map((p) => (
                                    <span key={p} className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#ede9fe] text-[#6d28d9] whitespace-nowrap">
                                      {p}
                                    </span>
                                  ))}
                                  {extra > 0 && (
                                    <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 whitespace-nowrap">
                                      +{extra} more
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td data-customer-tip={plans.join('\n')} className="py-2.5 px-3 text-slate-700 font-medium">
                            {(() => {
                              const visible = plans.slice(0, 2);
                              const extra = plans.length - visible.length;
                              return (
                                <div className="flex flex-wrap items-center gap-1">
                                  <span>{visible.join(', ')}</span>
                                  {extra > 0 && (
                                    <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 whitespace-nowrap">
                                      +{extra} more
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td data-customer-tip={displayStatus} className="py-2.5 px-3 text-center">
                            <span
                              className={cn(
                                'inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold',
                                displayStatus === 'Active' && 'bg-[#dcfce7] text-[#15803d]',
                                displayStatus === 'Expiring' && 'bg-[#fef3c7] text-[#b45309]',
                                displayStatus === 'Overdue' && 'bg-[#fee2e2] text-[#b91c1c]'
                              )}
                            >
                              {displayStatus}
                            </span>
                          </td>
                          <td data-customer-tip={displayArr} className="py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                            {customerKpiData?.account_metrics?.[cust.id]?.arr_review && <span data-customer-tip={customerKpiData.account_metrics[cust.id].arr_review_reason || "Review billing details"} tabIndex={0}>⚠ </span>}
                            {displayArr}
                          </td>
                          <td
                            className="py-2.5 px-3 text-center whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => router.push(`/customer/overview?id=${cust.id}`)}
                                aria-label="View Customer Overview"
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#5046e5] hover:bg-purple-50 transition-colors cursor-pointer"
                              >
                                <Eye className="h-4 w-4 shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectCustomer(cust)}
                                aria-label="Edit Customer in Panel"
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#5046e5] hover:bg-purple-50 transition-colors cursor-pointer"
                              >
                                <Edit2 className="h-4 w-4 shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteCustomer(cust.id, cust.name);
                                }}
                                aria-label="Delete Customer"
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4 shrink-0" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {paginatedCustomers.length === 0 && (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            {isTableLoading || isTableFetching ? (
                              <>
                                <Loader2 className="h-7 w-7 text-[#5046e5] animate-spin" />
                                <p className="font-semibold text-slate-600 text-sm">
                                  {isSearchActive
                                    ? 'Searching customer records via API...'
                                    : 'Loading customer records...'}
                                </p>
                              </>
                            ) : (
                              <>
                                <Users className="h-8 w-8 text-slate-300" />
                                <p className="font-semibold text-slate-600 text-sm">
                                  {debouncedSearch.trim() || selectedProductFilter !== 'All Products'
                                    ? 'No matching customers found'
                                    : 'No customers in database'}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {debouncedSearch.trim() || selectedProductFilter !== 'All Products'
                                    ? 'Try clearing your search query or switching back to All Products.'
                                    : 'Click “Add Customer” to register your first customer account.'}
                                </p>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer Bar */}
              <div className="px-3.5 py-2.5 border-t border-slate-200/80 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-500">
                <div>
                  Showing{' '}
                  <span className="font-semibold text-slate-700">
                    {totalCustomersCount > 0 ? (safeCurrentPage - 1) * effectivePageSize + 1 : 0}
                    –
                    {Math.min(
                      (safeCurrentPage - 1) * effectivePageSize + paginatedCustomers.length,
                      totalCustomersCount
                    )}
                  </span>{' '}
                  of <span className="font-semibold text-slate-700">{totalCustomersCount}</span> customers
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span>Rows per page:</span>
                    <CustomerSelect
                      value={isSearchActive ? 10 : rowsPerPage}
                      disabled={isSearchActive}
                      onChange={(e) => {
                        setRowsPerPage(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      title={isSearchActive ? 'Search API returns 10 results per page' : 'Rows per page'}
                      className="h-7 px-2 rounded border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#5046e5] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </CustomerSelect>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 max-sm:[&_button]:size-9">
                    <button
                      type="button"
                      disabled={safeCurrentPage <= 1 || isTableFetching}
                      onClick={() => setCurrentPage(1)}
                      aria-label="First Page"
                      className="h-6 px-1.5 rounded hover:bg-slate-200/70 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      &laquo;
                    </button>
                    <button
                      type="button"
                      disabled={safeCurrentPage <= 1 || isTableFetching}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      aria-label="Previous Page"
                      className="h-6 px-1.5 rounded hover:bg-slate-200/70 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>

                    {visiblePageNumbers.map((pageItem) =>
                      typeof pageItem === 'string' ? (
                        <span key={pageItem} className="px-1 text-slate-400 select-none">
                          ...
                        </span>
                      ) : (
                        <button
                          key={pageItem}
                          type="button"
                          disabled={isTableFetching}
                          onClick={() => setCurrentPage(pageItem)}
                          className={cn(
                            'h-6 min-w-6 px-1.5 rounded text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60',
                            safeCurrentPage === pageItem
                              ? 'bg-[#5046e5] text-white shadow-2xs'
                              : 'text-slate-600 hover:bg-slate-200/70'
                          )}
                        >
                          {pageItem}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safeCurrentPage >= totalPages || isTableFetching}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Next Page"
                      className="h-6 px-1.5 rounded hover:bg-slate-200/70 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={safeCurrentPage >= totalPages || isTableFetching}
                      onClick={() => setCurrentPage(totalPages)}
                      aria-label="Last Page"
                      className="h-6 px-1.5 rounded hover:bg-slate-200/70 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      &raquo;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================
            RIGHT COLUMN: CREATE / EDIT CUSTOMER DRAWER
            MATCHING PRODUCT MASTER RIGHT-HAND DETAILS PANEL
           ============================================================ */}
        {isDrawerOpen && (
          <div ref={editorRef} className={cn(styles.editor, 'min-w-0 lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3 sm:p-5 space-y-4')}>
            {/* Header: Customer Icon + Name + Badge + Close Button */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 bg-purple-50 text-[#5046e5] rounded-xl border border-purple-100 shrink-0">
                  <Users className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {drawerMode === 'add_customer' ? 'New Customer Account' : formState.name || selectedCustomer?.name || 'Customer'}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] font-mono text-slate-400">
                      {drawerMode === 'add_customer' ? 'Auto-generated' : formState.customerId}
                    </span>
                    <span
                      className={cn(
                        'px-2 py-0.2 rounded-full text-[10px] font-semibold',
                        (formState.status || 'Active') === 'Active'
                          ? 'bg-[#dcfce7] text-[#15803d]'
                          : 'bg-[#fef3c7] text-[#b45309]'
                      )}
                    >
                      {drawerMode === 'add_customer' ? 'Active' : formState.status || selectedCustomer?.status || 'Active'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                aria-label="Collapse side panel"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Pill Tabs matching Product Master */}
            <div className={cn(styles.tabs, 'grid grid-cols-2 gap-1.5 pb-1 text-xs')}>
              {[
                { id: 'profile', label: 'Customer Profile' },
                { id: 'contact', label: 'Contact & HQ' },
                { id: 'subscriptions', label: 'Subscriptions & Plan' },
                { id: 'sla', label: 'SLA & Governance' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => openStep(tab.id as typeof activeDrawerTab)}
                  aria-pressed={activeDrawerTab === tab.id}
                  className={cn(
                    'min-w-0 px-1.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer leading-tight',
                    activeDrawerTab === tab.id
                      ? 'bg-[#5046e5] text-white shadow-xs font-semibold'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Form Container */}
            <form onSubmit={handleSaveCustomer} className="space-y-3.5 text-xs">
              {drawerMode === 'add_customer' && (
                <div className="p-2.5 bg-purple-50 border border-purple-100 rounded-lg text-xs text-[#5046e5] font-semibold flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  <span>Creating New Customer Master Record</span>
                </div>
              )}

              {/* TAB 1: CUSTOMER PROFILE */}
              {activeDrawerTab === 'profile' && (
                <div className="space-y-3 pt-1">
                  <div className={drawerMode === 'edit_customer' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">
                        Customer ID <span className="text-slate-400 font-normal">(Auto-generated)</span>
                      </label>
                      <Input
                        value={drawerMode === 'add_customer' ? '' : formState.customerId || ''}
                        readOnly
                        disabled
                        placeholder="Auto generated"
                        className="h-8.5 font-mono text-xs bg-slate-100 text-slate-500 border-slate-200 rounded-lg uppercase font-semibold cursor-not-allowed"
                      />
                    </div>

                    {drawerMode === 'edit_customer' && (
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">
                          Account Status <span className="text-red-500">*</span>
                        </label>
                        <SearchableSelect
                          value={formState.status || accountLookups?.statuses?.[0] || 'Active'}
                          options={(accountLookups?.statuses ?? ['Active', 'Expiring', 'Overdue', 'Prospect']).map(value => ({ value, label: value }))}
                          onChange={status => setFormState({ ...formState, status: status as CustomerRecord['status'] })}
                          placeholder="Select Account Status"
                          triggerClassName="flex items-center justify-between w-full h-8.5 px-2.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Company Legal Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={formState.name || ''}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      placeholder="e.g. Bright Future School or Euro Textiles Pvt Ltd"
                      className="h-8.5 text-xs bg-white border-slate-200 rounded-lg font-medium"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['gst', 'pan'] as const).map(key => (
                      <div key={key} className="space-y-1">
                        <label htmlFor={'customer-' + key} className="font-semibold text-slate-700">
                          {key.toUpperCase()} Number <span className="text-red-500">*</span>
                        </label>
                        <Input required id={'customer-' + key} maxLength={key === 'gst' ? 15 : 10}
                          autoComplete="off" value={formState[key] || ''}
                          placeholder={key === 'gst' ? '15-character GSTIN' : '10-character PAN'}
                          onChange={event => setFormState({ ...formState, [key]: event.target.value.toUpperCase().replace(/\s/g, '') })} />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Industry / Domain {requiredMark}</label>
                      <SearchableSelect
                        value={formState.industry || ''}
                        options={(accountLookups?.industries ?? []).map(value => ({ value, label: value }))}
                        onChange={industry => setFormState({ ...formState, industry })}
                        placeholder="Select Industry"
                        triggerClassName="flex items-center justify-between w-full h-8.5 px-2.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Account Classification {requiredMark}</label>
                      <SearchableSelect
                        value={accountClassification || ''}
                        options={(accountLookups?.account_classifications ?? []).map(value => ({ value, label: value }))}
                        onChange={setAccountClassification}
                        placeholder="Select Classification"
                        triggerClassName="flex items-center justify-between w-full h-8.5 px-2.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CONTACT & HQ */}
              {activeDrawerTab === 'contact' && (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Primary Contact Person <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={formState.contactPerson || ''}
                      onChange={(e) => setFormState({ ...formState, contactPerson: e.target.value })}
                      placeholder="e.g. Vikram Patel – Managing Director"
                      className="h-8.5 text-xs bg-white border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">
                        Official Email <span className="text-red-500">*</span>
                      </label>
                      <Input
                        type="email"
                        value={formState.email || ''}
                        onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                        placeholder="contact@company.com"
                        className="h-8.5 text-xs bg-white border-slate-200 rounded-lg"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Contact Phone {requiredMark}</label>
                      <Input
                        value={formState.phone || ''}
                        onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="h-8.5 text-xs bg-white border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Headquarters Address {requiredMark}</label>
                    <Textarea
                      rows={2}
                      value={formState.location || ''}
                      onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                      placeholder="Street address, business park, city, country..."
                      className="text-xs bg-white border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: SUBSCRIPTIONS & PLAN */}
              {activeDrawerTab === 'subscriptions' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
                    {managed ? (
                      <div className="col-span-full space-y-2">
                        <strong>Current subscriptions</strong>
                        {overview?.subscribed_products?.map(sub => (
                          <div key={sub.id} className="flex flex-wrap justify-between gap-2">
                            <span>{sub.name} · {sub.edition}</span><span>{sub.seats} seats</span>
                          </div>
                        ))}
                        <button type="button" className="text-indigo-700 font-semibold"
                          onClick={() => router.push('/sales/subscriptions?account=' + encodeURIComponent(formState.id || ''))}>
                          Manage subscriptions
                        </button>
                      </div>
                    ) : <>
                      {rows.map((row, index) => (
                        <div className="col-span-full grid grid-cols-1 sm:grid-cols-2 gap-3" key={index}>
                          <div className="min-w-0 space-y-1.5">
                            <label htmlFor={'customer-product-' + index} className="block font-semibold">Products {requiredMark}</label>
                            <CustomerSelect id={'customer-product-' + index} value={row.product_id ?? ''}
                              className="w-full h-8.5 px-2.5 text-xs bg-white border border-slate-200 rounded-lg font-medium"
                              onChange={event => {
                                const id = Number(event.target.value);
                                setRows(rows.map((item, i) => index === i
                                  ? { product: productLookupMap.get(id) || '', product_id: id, plan: '' } : item));
                              }}>
                              <option value="">{row.product_id ? 'Select Product' : row.product || 'Select Product'}</option>
                              {Array.from(productLookupMap).map(([id, name]) => (
                                <option key={id} value={id} disabled={rows.some((other, i) => i !== index && other.product_id === id)}>{name}</option>
                              ))}
                            </CustomerSelect>
                          </div>
                          <div className="min-w-0 space-y-1.5">
                            <label htmlFor={'customer-plan-' + index} className="block font-semibold">Plans {requiredMark}</label>
                            <CustomerSelect id={'customer-plan-' + index} value={assignments[index].plan_id ?? ''}
                              disabled={!row.product_id || plansLoading}
                              className="w-full h-8.5 px-2.5 text-xs bg-white border border-slate-200 rounded-lg font-medium"
                              onChange={event => {
                                const plan = optionsFor(row).find(p => String(p.id) === event.target.value);
                                setRows(rows.map((item, i) => index === i
                                  ? { ...item, plan: plan?.name || '', plan_id: plan ? Number(plan.id) : undefined } : item));
                              }}>
                              <option value="">{!assignments[index].plan_id && row.plan ? row.plan : 'Select Plan'}</option>
                              {optionsFor(row).map(plan => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
                            </CustomerSelect>
                          </div>
                          {rows.length > 1 && <div className="col-span-full flex justify-between">
                            <span>{assignments[index].seats ?? '—'} seats</span>
                            <button type="button" className="text-red-600" onClick={() => setRows(rows.filter((_, i) => i !== index))}>Remove product</button>
                          </div>}
                        </div>
                      ))}
                      <button type="button" className="col-span-full justify-self-start font-semibold text-indigo-700 disabled:opacity-50"
                        disabled={rows.length >= productLookupMap.size || assignments.some(a => !a.plan_id)}
                        onClick={() => setRows([...rows, { product: '', plan: '' }])}>+ Add Product</button>
                    </>}
                    <div className="min-w-0 space-y-1.5 relative">
                      <label htmlFor="customer-contract-arr" data-customer-tip={arrHint} className="flex items-center gap-1.5 font-semibold text-slate-700">
                        Annual Recurring Revenue (₹) {requiredMark}
                        <Info className="size-3.5 text-slate-400" aria-hidden />
                      </label>
                      <Input
                        id="customer-contract-arr"
                        data-customer-tip={arrHint}
                        aria-describedby="customer-arr-hint"
                        readOnly={!canEnterArr}
                        value={canEnterArr ? formState.manualArr ?? '' : overviewArr != null
                          ? Number(overviewArr).toLocaleString('en-IN', { maximumFractionDigits: 2 })
                          : ''}
                        onChange={(e) => setFormState({ ...formState, manualArr: e.target.value })}
                        placeholder={canEnterArr ? 'e.g. 18,00,000' : arrError ? 'Unavailable' : 'Loading…'}
                        className="mb-0 h-8.5 text-xs md:text-xs bg-white border-slate-200 rounded-lg font-medium tabular-nums read-only:bg-slate-50"
                      />
                      {overview?.kpis?.arr_review_reason && <p className="text-xs text-amber-700">{overview.kpis.arr_review_reason}</p>}
                      <span id="customer-arr-hint" className="sr-only">{arrHint}</span>
                      {showOverviewArr && arrError && (
                        <button type="button" onClick={() => reloadArr()} aria-label="Retry loading annual revenue"
                          className="absolute bottom-0 right-1 h-8.5 px-2 text-indigo-600">Retry</button>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <label htmlFor="customer-seats" className="block font-semibold text-slate-700">Licensed User Seats</label>
                      <Input id="customer-seats" readOnly value={licensedSeats ?? ''} placeholder="Select a plan"
                        className="h-8.5 text-xs bg-slate-50 border-slate-200 rounded-lg font-medium" />
                    </div>
                  </div>
              )}

              {/* TAB 4: SLA & GOVERNANCE */}
              {activeDrawerTab === 'sla' && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Account Owner (VP/Director)</label>
                      <SearchableSelect
                        value={formState.accountOwner || currentAccountOwner || ''}
                        options={(() => {
                          const opts = accountOwners.map((o) => ({ value: o.label, label: o.label }));
                          const currentVal = formState.accountOwner || currentAccountOwner;
                          if (currentVal && !opts.some((o) => o.value === currentVal)) {
                            opts.unshift({ value: currentVal, label: currentVal });
                          }
                          return opts;
                        })()}
                        onChange={(owner) => setFormState({ ...formState, accountOwner: owner })}
                        placeholder="Select Account Owner"
                        triggerClassName="flex items-center justify-between w-full h-8.5 px-2.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label data-customer-tip="Service level agreement for this customer" className="font-semibold text-slate-700">SLA Tier</label>
                      <CustomerSelect
                        value={formState.slaTier || ''}
                        onChange={(e) => {
                          const policyName = e.target.value;
                          const matched = slaPolicies.find((p) => p.Policy_Name === policyName);
                          setSelectedSlaPolicyId(matched?.id ?? null);
                          setFormState({ ...formState, slaTier: policyName });
                        }}
                        className="w-full h-8.5 px-2.5 text-xs bg-white border border-slate-200 rounded-lg font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5]"
                      >
                        <option value="">Select SLA Policy</option>
                        {formState.slaTier &&
                          !slaPolicies.some((p) => p.Policy_Name === formState.slaTier) && (
                            <option value={formState.slaTier}>{formState.slaTier}</option>
                          )}
                        {slaPolicies.map((policy) => (
                          <option key={policy.id} value={policy.Policy_Name}>
                            {policy.Policy_Name} ({policy.Priority} · {policy.Response_Time} {policy.Response_Unit} / {policy.Resolution_Time} {policy.Resolution_Unit})
                          </option>
                        ))}
                      </CustomerSelect>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Internal Account Notes</label>
                    <Textarea
                      rows={2}
                      value={formState.notes || ''}
                      onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                      placeholder="Add strategic notes, account owner notes or milestones..."
                      className="text-xs bg-white border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Drawer Bottom Actions */}
              <div className={cn(styles.footer, 'pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5')}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (drawerMode === 'add_customer') {
                      if (activeDrawerTab === 'sla') setActiveDrawerTab('subscriptions');
                      else if (activeDrawerTab === 'subscriptions') setActiveDrawerTab('contact');
                      else if (activeDrawerTab === 'contact') setActiveDrawerTab('profile');
                      else setIsDrawerOpen(false);
                    } else {
                      setIsDrawerOpen(false);
                    }
                  }}
                  className="h-8.5 px-3.5 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  {drawerMode === 'add_customer' && activeDrawerTab !== 'profile' ? 'Previous' : 'Cancel'}
                </Button>

                {drawerMode === 'add_customer' && activeDrawerTab !== 'sla' ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={nextStep}
                    className="h-8.5 px-4 bg-[#5046e5] hover:bg-[#4338ca] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isCreating || isUpdating}
                    className="h-8.5 px-4 bg-[#5046e5] hover:bg-[#4338ca] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isCreating || isUpdating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isCreating
                        ? 'Creating...'
                        : isUpdating
                        ? 'Updating...'
                        : drawerMode === 'add_customer'
                        ? 'Create Customer'
                        : 'Update Customer'}
                    </span>
                  </Button>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
      )}

      {/* Audit Detail Diff Modal */}
      <Dialog open={!!selectedAuditDetail} onOpenChange={(open) => !open && setSelectedAuditDetail(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-[10px] font-bold uppercase',
                  selectedAuditDetail?.Action === 'CREATE' && 'bg-emerald-100 text-emerald-700',
                  selectedAuditDetail?.Action === 'UPDATE' && 'bg-blue-100 text-blue-700',
                  selectedAuditDetail?.Action === 'DELETE' && 'bg-rose-100 text-rose-700'
                )}
              >
                {selectedAuditDetail?.Action}
              </span>
              <DialogTitle className="text-base font-bold text-slate-900">
                Audit Record: {selectedAuditDetail?.Audit_Id || `AUD-${selectedAuditDetail?.id}`}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Customer: {selectedAuditDetail?.Record_Id} &bull; Recorded on{' '}
              {selectedAuditDetail?.Created_Date ? new Date(selectedAuditDetail.Created_Date).toLocaleString('en-IN') : '—'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 text-xs pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block">Performed By</span>
                <span className="font-semibold text-slate-800">
                  {typeof selectedAuditDetail?.Created_By === 'object' && selectedAuditDetail?.Created_By !== null
                    ? selectedAuditDetail.Created_By.username || selectedAuditDetail.Created_By.email || 'Admin'
                    : 'SuperAdmin'}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block">IP Address</span>
                <span className="font-mono text-slate-800">{selectedAuditDetail?.IP_Address || '127.0.0.1'}</span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block">Status</span>
                <span className="font-semibold text-emerald-600">{selectedAuditDetail?.Action_Status || 'Success'}</span>
              </div>
            </div>

            {selectedAuditDetail?.Description && (
              <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100">
                <span className="text-[11px] font-semibold text-[#5046e5] block mb-0.5">Operation Summary</span>
                <p className="text-slate-700 font-medium">{selectedAuditDetail.Description}</p>
              </div>
            )}

            {/* Changed Fields / New Data */}
            {selectedAuditDetail?.New_Data && (
              <div className="space-y-1.5">
                <span className="font-bold text-slate-800 text-xs">New Data Payload</span>
                <pre className="p-3 bg-slate-900 text-slate-100 rounded-xl text-[11px] font-mono overflow-x-auto max-h-56">
                  {JSON.stringify(selectedAuditDetail.New_Data, null, 2)}
                </pre>
              </div>
            )}

            {/* Old Data Payload if available */}
            {selectedAuditDetail?.Old_Data && (
              <div className="space-y-1.5">
                <span className="font-bold text-slate-800 text-xs">Previous Data (Before Change)</span>
                <pre className="p-3 bg-slate-100 text-slate-800 rounded-xl text-[11px] font-mono overflow-x-auto max-h-48 border border-slate-200">
                  {JSON.stringify(selectedAuditDetail.Old_Data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>


      {/* Renewal Details Modal */}
      <Dialog open={!!selectedRenewalDetail} onOpenChange={(open) => !open && setSelectedRenewalDetail(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#5046e5]" />
              <span>Contract Renewal Details</span>
            </DialogTitle>
          </DialogHeader>

          {selectedRenewalDetail && (
            <div className="space-y-3 pt-1 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Renewal ID:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedRenewalDetail.renewalId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Customer Name:</span>
                  <span className="font-semibold text-slate-900">{selectedRenewalDetail.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Customer ID:</span>
                  <span className="font-mono text-slate-700">{selectedRenewalDetail.customerId || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Product &amp; Plan:</span>
                  <span className="font-semibold text-[#5046e5]">
                    {selectedRenewalDetail.product} ({selectedRenewalDetail.plan})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Contract Start:</span>
                  <span className="text-slate-700">{selectedRenewalDetail.startDate}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-semibold">Renewal Date:</span>
                  <div className="text-right">
                    <span className="font-bold text-slate-900 block">{selectedRenewalDetail.renewalDate}</span>
                    <span className="text-[11px] font-semibold text-purple-600">{selectedRenewalDetail.daysLabel}</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Annual Value (ARR):</span>
                  <span className="font-mono font-bold text-slate-900">{selectedRenewalDetail.renewalAmount}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-semibold">Status:</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-[#5046e5]">
                    {selectedRenewalDetail.status}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-semibold">Payment Status:</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                    {selectedRenewalDetail.paymentStatus}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const custName = selectedRenewalDetail.customerName;
                    setSelectedRenewalDetail(null);
                    setSelectedRenewalCustomerId(selectedRenewalDetail.customerId || custName);
                    setActiveRenewalSubView('invoices');
                  }}
                  className="h-8.5 px-3.5 text-xs font-semibold text-[#5046e5] border-purple-200 hover:bg-purple-50 cursor-pointer"
                >
                  <Receipt className="h-3.5 w-3.5 mr-1" />
                  View Customer Invoices
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedRenewalDetail(null)}
                  className="h-8.5 px-3.5 text-xs font-semibold border-slate-200 text-slate-700 cursor-pointer"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Invoice Details Modal */}
      <Dialog open={!!selectedInvoiceDetail} onOpenChange={(open) => !open && setSelectedInvoiceDetail(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="h-5 w-5 text-[#5046e5]" />
              <span>Billing Invoice Breakdown</span>
            </DialogTitle>
          </DialogHeader>

          {selectedInvoiceDetail && (
            <div className="space-y-3 pt-1 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Invoice Number:</span>
                  <span className="font-mono font-bold text-slate-800">
                    {selectedInvoiceDetail.Invoice_Id || `INV-${selectedInvoiceDetail.id}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Customer:</span>
                  <span className="font-semibold text-slate-900">{selectedInvoiceDetail.Customer_Name || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Subscription / Product:</span>
                  <span className="font-medium text-slate-700">{selectedInvoiceDetail.Subscription_Name || 'Standard Enterprise'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Invoice Date:</span>
                  <span className="text-slate-700">{selectedInvoiceDetail.Invoice_Date || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Payment Terms:</span>
                  <span className="text-slate-700">{selectedInvoiceDetail.Payment_Terms || 'Net 30'}</span>
                </div>
              </div>

              <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Base Amount:</span>
                  <span>₹{(Number(selectedInvoiceDetail.InvoiceAmount) || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax Amount:</span>
                  <span>₹{(Number(selectedInvoiceDetail.TaxAmount) || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-purple-200/60 text-sm">
                  <span>Net Total Amount:</span>
                  <span className="text-[#5046e5]">
                    ₹{(Number(selectedInvoiceDetail.NetAmount || selectedInvoiceDetail.InvoiceAmount) || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-semibold text-slate-600">Payment Status:</span>
                <span
                  className={cn(
                    'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                    selectedInvoiceDetail.Is_Archived === true
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  )}
                >
                  {selectedInvoiceDetail.Is_Archived === true ? 'Paid' : 'Unpaid / Pending'}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedInvoiceDetail(null)}
                  className="h-8.5 px-3.5 text-xs font-semibold border-slate-200 text-slate-700 cursor-pointer"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════════════
          5. BOTTOM 3 CARDS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className={cn(styles.summary, 'grid grid-cols-1 xl:grid-cols-3 gap-3.5 pt-2')}>
        {/* Card 1: Customer Overview Donut Chart */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-4.5 w-4.5 text-[#5046e5]" />
              <h4 className="text-sm font-bold text-slate-900">Customer Overview</h4>
            </div>
            {(isFetching || isKpiFetching) && (
              <span className="flex items-center gap-1 text-[11px] text-[#5046e5] font-medium">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span className="text-[10px]">Syncing</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            {/* SVG Donut Chart */}
            <div className="relative w-32 h-32 shrink-0">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-100"
                  strokeWidth="3.8"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                {kpiMetrics.total > 0 && kpiMetrics.activePct > 0 && (
                  <path
                    className="text-emerald-500"
                    strokeDasharray={`${kpiMetrics.activePct}, 100`}
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                )}
                {kpiMetrics.total > 0 && kpiMetrics.expiringPct > 0 && (
                  <path
                    className="text-amber-500"
                    strokeDasharray={`${kpiMetrics.expiringPct}, 100`}
                    strokeDashoffset={`-${kpiMetrics.activePct}`}
                    strokeWidth="3.8"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                )}
                {kpiMetrics.total > 0 && kpiMetrics.overduePct > 0 && (
                  <path
                    className="text-rose-500"
                    strokeDasharray={`${kpiMetrics.overduePct}, 100`}
                    strokeDashoffset={`-${kpiMetrics.activePct + kpiMetrics.expiringPct}`}
                    strokeWidth="3.8"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-extrabold text-slate-900 leading-none">
                  {kpiMetrics.total}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">Customers</span>
              </div>
            </div>

            {/* Legend */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-emerald-500 shrink-0" />
                <span className="text-slate-700 font-medium">
                  Active ({kpiMetrics.active}) – {kpiMetrics.activePct}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-amber-500 shrink-0" />
                <span className="text-slate-700 font-medium">
                  Expiring ({kpiMetrics.expiring}) – {kpiMetrics.expiringPct}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-rose-500 shrink-0" />
                <span className="text-slate-700 font-medium">
                  Overdue ({kpiMetrics.overdue}) – {kpiMetrics.overduePct}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Products Adoption */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layers className="h-4.5 w-4.5 text-[#5046e5]" />
              <h4 className="text-sm font-bold text-slate-900">
                Customers by Product
              </h4>
            </div>
            {(isFetching || isKpiFetching) && (
              <span className="flex items-center gap-1 text-[11px] text-[#5046e5] font-medium">
                <Loader2 className="h-3 w-3 animate-spin" />
              </span>
            )}
          </div>

          <div className="space-y-2.5 text-xs">
            {kpiFailed && (
              <p role="alert" className="text-slate-600">
                {customerKpiData ? 'Showing the last available counts.' : 'Could not load product counts.'}{' '}
                <button type="button" onClick={() => retryKpis()} className="font-semibold text-indigo-700 underline">Retry</button>
              </p>
            )}
            {productAdoption.length > 0 && (
              <p className="text-slate-500 leading-5">
                Includes Active and Expiring customers. Each customer counts once per product.
              </p>
            )}
            {!kpiFailed && !productAdoption.length && <p className="text-slate-500">{isKpiFetching ? 'Loading products…' : customerKpiData ? 'No current product assignments for these customers.' : 'Product data unavailable.'}</p>}
            {productAdoption.map((p) => {
              const Icon = Layers;
              return (
                <div key={p.label} data-customer-tip={p.tip} tabIndex={0} aria-label={p.tip} role="group" className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.4fr)_minmax(2rem,1fr)_auto] items-center gap-x-2.5 gap-y-1">
                  <div className="min-w-0 flex items-center gap-1.5 text-slate-700 font-medium">
                    <Icon className="h-3.5 w-3.5 text-[#5046e5] shrink-0" />
                    <span className="break-words">{p.label}</span>
                  </div>
                  <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto bg-slate-100 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-[#5046e5] h-full rounded-full transition-all duration-500"
                      style={{ width: `${p.pct}%` }}
                    />
                  </div>
                  <span className="whitespace-nowrap text-right font-semibold tabular-nums text-slate-800">
                    {p.count} of {p.total} ({p.pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 3: Quick Actions */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-3 flex flex-col justify-between">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Zap className="h-4.5 w-4.5 text-[#5046e5]" />
            <h4 className="text-sm font-bold text-slate-900">Quick Actions</h4>
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                router.push(
                  selectedCustomer?.id
                    ? `/sales/subscriptions?account=${encodeURIComponent(selectedCustomer.id)}`
                    : '/sales/subscriptions'
                )
              }
              className="w-full h-9 text-xs font-semibold border-slate-200/90 hover:border-[#5046e5] hover:bg-purple-50/40 text-slate-800 justify-start gap-2.5 rounded-xl cursor-pointer"
            >
              <Users className="h-4 w-4 text-[#5046e5]" />
              <span>Manage Subscription</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/subscriptions/renewals?tab=reminders')}
              className="w-full h-9 text-xs font-semibold border-slate-200/90 hover:border-[#5046e5] hover:bg-purple-50/40 text-slate-800 justify-start gap-2.5 rounded-xl cursor-pointer"
            >
              <Calendar className="h-4 w-4 text-[#5046e5]" />
              <span>Renewal Reminder</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                router.push(
                  selectedCustomer?.id
                    ? `/customer/overview?tab=usage&id=${encodeURIComponent(selectedCustomer.id)}`
                    : '/customer/overview?tab=usage'
                )
              }
              className="w-full h-9 text-xs font-semibold border-slate-200/90 hover:border-[#5046e5] hover:bg-purple-50/40 text-slate-800 justify-start gap-2.5 rounded-xl cursor-pointer"
            >
              <BarChart2 className="h-4 w-4 text-[#5046e5]" />
              <span>View Usage</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => handleExportCustomers()}
              className="w-full h-9 text-xs font-semibold border-slate-200/90 hover:border-[#5046e5] hover:bg-purple-50/40 text-slate-800 justify-start gap-2.5 rounded-xl cursor-pointer"
            >
              <Download className="h-4 w-4 text-[#5046e5]" />
              <span>Download Customer List</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
