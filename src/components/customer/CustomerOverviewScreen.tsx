'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useState, useMemo } from 'react';
import { overviewPosition } from './customerReturn';
import { CustomerActions } from "./CustomerActions";
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Users,
  HeartPulse,
  CircleCheck,
  CircleMinus,
  CircleX,
  Building2,
  MapPin,
  User,
  Phone,
  Mail,
  GraduationCap,
  Calendar,
  Layers,
  BarChart2,
  BarChart3,
  Headphones,
  FileText,
  History,
  Clock,
  Zap,
  ChevronDown,
  SlidersHorizontal,
  IndianRupee,
  Download,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Laptop,
  RefreshCw,
} from 'lucide-react';
import { CustomerRecord } from '@/components/customer/customerData';
import {
  useGetAccountFullListQuery,
  useGetRenewalDueListQuery,
  useGetCustomerDocumentListQuery,
  useGetCustomerAuditHistoryQuery,
  useGetTicketsListQuery,
  useGetCustomerOverviewAnalyticsQuery,
  type CustomerOverviewAnalyticsData,
  downloadAccountsExportCsv,
} from '@/service/api/superAdminService';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import { CustomerInvoiceDialog, invoiceAmount } from './CustomerInvoiceDialog';
import { useCustomerInvoices } from './useCustomerInvoices';
import { CustomerDocuments } from './CustomerDocuments';

function CustomerHealthCard({ health, loading }: {
  health?: CustomerOverviewAnalyticsData['customer_health'];
  loading: boolean;
}) {
  const validHealth = health && ((health.checklist?.length ?? 0) > 0 || health.available_weight != null)
    ? health
    : undefined;
  const score = validHealth && validHealth.available_weight && validHealth.score != null && validHealth.available_weight < 100
    ? validHealth.checklist.reduce((sum, item) => sum + (item.passed ? item.weight ?? 0 : 0), 0)
    : validHealth?.score;
  const status = score == null ? 'Insufficient data' : score >= 80
    ? 'Healthy' : score >= 50 ? 'Needs Attention' : 'At Risk';
  const color = score == null ? 'text-slate-400' : score >= 80
    ? 'text-emerald-600' : score >= 50 ? 'text-amber-500' : 'text-rose-600';
  const badgeTone = score == null
    ? 'border-slate-200 bg-slate-50 text-slate-600'
    : score >= 80
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : score >= 50
        ? 'border-amber-200 bg-amber-50 text-amber-700'
        : 'border-rose-200 bg-rose-50 text-rose-700';
  const checklist = validHealth?.checklist ?? [];

  return (
    <section aria-label="Customer Health" className="flex h-full flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-[#6222cc]">
            <HeartPulse className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Customer Health</h3>
            <p className="text-[11px] text-slate-500">Billing, subscription &amp; support standing</p>
          </div>
        </div>
        {validHealth && (
          <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', badgeTone)}>
            {status}
          </span>
        )}
      </div>
      {!validHealth ? (
        <p role="status" className="flex flex-1 items-center justify-center py-6 text-sm text-slate-500">
          {loading ? 'Loading customer health…' : 'Business health score unavailable.'}
        </p>
      ) : (
        <div className="flex flex-1 flex-col justify-center">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className={cn('relative grid h-28 w-28 shrink-0 self-center place-items-center', color)}>
              <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="8" stroke="#f1f5f9" />
                {score != null && (
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    strokeWidth="8"
                    strokeLinecap="round"
                    stroke="currentColor"
                    pathLength="100"
                    strokeDasharray={`${score} 100`}
                  />
                )}
              </svg>
              <div className="w-20 text-center" aria-label={score == null ? status : `${score} out of 100`}>
                <div className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                  {score == null ? '—' : `${score}%`}
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {score == null ? 'No data' : 'Health'}
                </div>
              </div>
            </div>

            {checklist.length > 0 && (
              <ul className="min-w-44 flex-1 space-y-2 text-xs">
                {checklist.map((item) => {
                  const Icon = item.passed == null ? CircleMinus : item.passed ? CircleCheck : CircleX;
                  return (
                    <li
                      key={item.key || item.label}
                      title={item.weight != null ? `Weight: ${item.weight}%` : undefined}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            'h-4 w-4 shrink-0',
                            item.passed == null ? 'text-slate-300' : item.passed ? 'text-emerald-500' : 'text-rose-500',
                          )}
                        />
                        <span className="sr-only">{item.passed == null ? 'Unknown' : item.passed ? 'Passed' : 'Failed'} </span>
                        <span className={cn('truncate', item.passed === false ? 'font-semibold text-rose-700' : 'font-medium text-slate-700')}>
                          {item.label}
                        </span>
                      </div>
                      {item.passed == null && (
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                          Unknown
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}


const mapAccountToCustomer = (acc: any): CustomerRecord => {
  const industryStr = String(acc.Industry || 'IT Services').toLowerCase();
  let industryIcon: CustomerRecord['industryIcon'] = 'it';
  if (industryStr.includes('edu')) industryIcon = 'education';
  else if (industryStr.includes('retail')) industryIcon = 'retail';
  else if (industryStr.includes('real')) industryIcon = 'real-estate';
  else if (industryStr.includes('people') || industryStr.includes('hrm')) industryIcon = 'people';

  const rawArr = acc.Annual_Contract_ARR ?? acc.arr ?? 0;
  const numericArr = Number(String(rawArr).replace(/[^0-9.]/g, '')) || 0;

  const productName = acc.Primary_Product || '';
  const planName = acc.Subscribed_Plan || '';

  return {
    id: String(acc.id || acc.Account_Id || ''),
    name: acc.Organization_Name || acc.Contact_Name || acc.name || 'Unnamed Customer',
    customerId: acc.Account_Id || (acc.id ? `ACC-${acc.id}` : 'CUST-0001'),
    industry: acc.Industry || '—',
    industryIcon,
    product: productName,
    plan: planName,
    startDate: acc.Created_Date || '',
    nextRenewal: acc.Next_Renewal || '',
    status: (acc.Account_Status || (acc.Active_Flag == null ? '—' : acc.Active_Flag ? 'Active' : 'Inactive')) as any,
    arr: typeof rawArr === 'number' ? rawArr.toLocaleString('en-IN') : String(rawArr),
    arrValue: numericArr,
    location: acc.Location || acc.City || '—',
    contactPerson: acc.Contact_Name || acc.contactPerson || '—',
    phone: acc.Phone_Number || acc.phone || '',
    email: acc.Mail || acc.email || '',
    customerSince: acc.Created_Date ? String(acc.Created_Date).slice(0, 7) : '—',
    users: Number(acc.Licensed_User_Seats || acc.users || 0),
    activeUsers: Number(acc.activeUsers || 0),
    students: Number(acc.students || 0),
    studentLogins: Number(acc.studentLogins || 0),
    keyModules: Number(acc.keyModules || 0),
    totalModules: Number(acc.totalModules || 0),
    tenantsCount: Number(acc.tenantsCount || 0),
    healthScore: Number(acc.healthScore || 0),
    healthStatus: acc.healthStatus || '—',
    subscribedProducts: productName ? [
      {
        name: productName,
        edition: planName,
        status: acc.Account_Status || (acc.Active_Flag == null ? '—' : acc.Active_Flag ? 'Active' : 'Inactive'),
        icon: industryIcon === 'education' ? 'graduation-cap' : 'laptop',
      },
    ] : [],
    addonsList: Array.isArray(acc.addonsList) ? acc.addonsList : [],
    accountOwner: acc.Account_Owner || '—',
    slaTier: acc.SLA_Tier || '—',
    notes: acc.Description || '',
  };
};

export function CustomerOverviewScreen({ customerId }: { customerId?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetId = customerId || searchParams?.get('id') || searchParams?.get('customerId');

  // Fetch live accounts from database
  const {
    data: accountsData = [],
    isLoading,
    isFetching,
    refetch,
  } = useGetAccountFullListQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  // Map backend accounts to CustomerRecord
  const liveCustomers = useMemo<CustomerRecord[]>(() => {
    if (Array.isArray(accountsData) && accountsData.length > 0) {
      return accountsData.map(mapAccountToCustomer);
    }
    return [];
  }, [accountsData]);

  // Find customer by targetId or default to the first real customer in the database
  const customer: CustomerRecord | undefined = useMemo(() => {
    if (liveCustomers.length > 0) {
      if (targetId) {
        const found = liveCustomers.find(
          (c) =>
            String(c.id).toLowerCase() === String(targetId).toLowerCase() ||
            String(c.customerId).toLowerCase() === String(targetId).toLowerCase()
        );
        return found;
      }
      return liveCustomers[0];
    }

    return undefined;
  }, [liveCustomers, targetId]);

  // 2. Live Renewal Schedule API
  const {
    currentData: renewalsData = [],
    isLoading: isRenewalsLoading,
    isFetching: isRenewalsFetching,
    refetch: refetchRenewals,
  } = useGetRenewalDueListQuery(
    customer?.customerId ? { customerId: customer.customerId } : undefined,
    { refetchOnMountOrArgChange: true }
  );

  const { invoicesData, isLoading: isInvoicesLoading, isFetching: isInvoicesFetching,
    isError: invoicesError, refetchInvoices } = useCustomerInvoices(customer?.id, !customer?.id);
  const invoiceCount = invoicesError || isInvoicesLoading ? null : invoicesData.length;

  // 4. Live Customer Documents API
  const {
    currentData: documentsData = [],
    isError: documentsError,
    isFetching: isDocumentsFetching,
    refetch: refetchDocuments,
  } = useGetCustomerDocumentListQuery(
    customer?.id ? { accountId: customer.id } : undefined,
    { skip: !customer?.id, refetchOnMountOrArgChange: true }
  );

  // 5. Live Activity & Audit History API
  const {
    currentData: auditData = [],
    isLoading: isAuditLoading,
    isFetching: isAuditFetching,
    refetch: refetchAudit,
  } = useGetCustomerAuditHistoryQuery(
    customer?.customerId ? { recordId: customer.customerId } : undefined,
    { refetchOnMountOrArgChange: true }
  );

  // 6. Live Tickets API
  const {
    currentData: ticketsData = [],
    isLoading: isTicketsLoading,
    isFetching: isTicketsFetching,
    refetch: refetchTickets,
  } = useGetTicketsListQuery(customer?.id, {
    skip: !customer?.id,
    refetchOnMountOrArgChange: true,
  });

  const customerTickets = useMemo(() => {
    if (!customer || !Array.isArray(ticketsData)) return [];
    return ticketsData.filter((t: any) => {
      const tCust = String(t.Account_Id?.Account_Id || t.Account_Id?.id || t.Account_Id || t.Customer_Name || '').toLowerCase();
      return (
        tCust === customer.id || tCust === customer.customerId.toLowerCase() ||
        tCust === customer.name.toLowerCase()
      );
    });
  }, [ticketsData, customer]);

  const [showActionsMenu, setShowActionsMenu] = useState(false);

  const customerPk = useMemo(() => {
    if (customer?.id && /^\d+$/.test(String(customer.id))) {
      return Number(customer.id);
    }
    if (targetId && /^\d+$/.test(String(targetId))) {
      return Number(targetId);
    }
    return undefined;
  }, [customer?.id, targetId]);

  const { currentData: overviewResult, refetch: refetchSubscriptions, isFetching: isSubsFetching, isError: subscriptionError } = useGetCustomerOverviewAnalyticsQuery(
    customerPk ? { customerId: String(customerPk) } : undefined,
    { skip: !customerPk, refetchOnMountOrArgChange: true }
  );

  const path = usePathname();
  const overviewAnalytics = subscriptionError ? undefined : overviewResult;
  const requestedTab = searchParams.get('tab') || (path?.endsWith('/usage') ? 'usage' : path?.endsWith('/subscription-management') ? 'subscriptions' : 'overview');
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'subscriptions'
    | 'usage'
    | 'tickets'
    | 'billing'
    | 'documents'
    | 'activity'
  >('overview');

  React.useEffect(() => {
    switch (requestedTab) {
      case 'usage': case 'subscriptions': case 'tickets': case 'billing': case 'documents': case 'activity':
        setActiveTab(requestedTab);
        break;
      default: setActiveTab('overview');
    }
  }, [requestedTab]);

  const [quickOrigin, setQuickOrigin] = useState<{ id: string; position: number }>();
  const returnScroll = searchParams.get('overviewScroll');
  const restored = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!customer || activeTab !== 'overview' || isSubsFetching) return;
    const fromTab = quickOrigin?.id === customer.id ? quickOrigin.position : undefined;
    const key = customer.id + ':' + returnScroll;
    if (fromTab == null && (restored.current === key || !returnScroll || !/^\d{1,8}$/.test(returnScroll))) return;
    const position = fromTab ?? Number(returnScroll);
    const frame = requestAnimationFrame(() => {
      const shell = document.querySelector<HTMLElement>('.app-page-shell');
      if (shell) shell.scrollTop = position;
      else window.scrollTo(0, position);
      restored.current = key;
      setQuickOrigin(undefined);
    });
    return () => cancelAnimationFrame(frame);
  }, [customer, activeTab, isSubsFetching, quickOrigin, returnScroll]);

  const [selectedInvoice, setSelectedInvoice] = useState<{ account: string; id: number | string } | null>(null);
  const [billingSubView, setBillingSubView] = useState<'schedule' | 'invoices'>('schedule');
  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadReport = async () => {
    if (!customer?.customerId) {
      toast.error('No customer selected');
      return;
    }
    try {
      setIsExporting(true);
      toast.info(`Preparing live report for ${customer.name || customer.customerId}...`);
      const success = await downloadAccountsExportCsv({ ids: [customer.id] });
      if (success) {
        toast.success(`Report downloaded successfully for ${customer.name || customer.customerId}`);
      } else {
        toast.error('Failed to download report from server');
      }
    } catch (err) {
      console.error('Export error:', err);
      toast.error('Error initiating report download');
    } finally {
      setIsExporting(false);
    }
  };

  // Trigger explicit API network calls on button clicks safely
  const handleTabClick = (tabId: typeof activeTab) => {
    setActiveTab(tabId);
    try {
      if (tabId === 'overview' || tabId === 'usage') {
        if (customerPk) refetchSubscriptions?.();
      } else if (tabId === 'billing') {
        refetchRenewals?.();
        refetchInvoices?.();
      } else if (tabId === 'documents') {
        refetchDocuments?.();
      } else if (tabId === 'activity') {
        refetchAudit?.();
      } else if (tabId === 'subscriptions') {
        refetchSubscriptions?.();
      } else if (tabId === 'tickets') {
        refetchTickets?.();
      }
    } catch (e) {
      // safe fallback if query is not yet started or in flight
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'subscriptions', label: 'Subscriptions', icon: Layers },
    { id: 'usage', label: 'Products & License Overview', icon: BarChart2 },
    { id: 'tickets', label: 'Support & Tickets', icon: Headphones },
    { id: 'billing', label: 'Renewal & Billing', icon: Calendar },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'activity', label: 'Activity History', icon: History },
  ] as const;

  const handleAction = (actionName: string) => {
    setShowActionsMenu(false);
    if (actionName === 'Download Customer CSV') {
      handleDownloadReport();
      return;
    }
    if (!customer) return;
    if (actionName === 'Change Plan') {
      router.push('/sales/subscriptions?account=' + encodeURIComponent(customer.id) + '&customer=' + encodeURIComponent(customer.name));
    } else if (actionName === 'Edit Status') {
      router.push('/customer/master/edit/' + encodeURIComponent(customer.id));
    }
  };

  if (isLoading && !customer) {
    return (
      <div className="w-full flex flex-col items-center justify-center min-h-[450px] gap-3 text-slate-500">
        <Loader2 className="h-9 w-9 animate-spin text-[#6222cc]" />
        <p className="text-sm font-semibold">Loading live customer details from database...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="w-full bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-purple-50 text-[#6222cc] mx-auto flex items-center justify-center">
          <Users className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">No Customer Found</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          The requested customer could not be found in the database. Please select a customer from the customer master list.
        </p>
        <button
          type="button"
          onClick={() => router.push('/customer/master')}
          className="inline-flex items-center gap-2 bg-[#6222cc] hover:bg-[#5046e5] text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-xs transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Customer List</span>
        </button>
      </div>
    );
  }

  const displayCustomerName = customer.name;
  const displayAccountCode = customer.customerId;
  const customerSubscriptions = overviewAnalytics?.subscribed_products ?? [];
  const scheduled = overviewAnalytics?.scheduled_products ?? [];
  const accountPlan = overviewAnalytics?.account_assignment;
  const liveAddonsList = overviewAnalytics?.addons ?? [];
  const currentPlanDisplay = customerSubscriptions.length > 1
    ? customerSubscriptions.length + ' current subscriptions'
    : customerSubscriptions[0]?.edition || accountPlan?.plan || '—';
  const emptySubscriptionText = subscriptionError ? 'Could not load subscriptions.'
    : !overviewAnalytics ? 'Loading subscriptions…'
    : accountPlan ? [accountPlan.product, accountPlan.plan, accountPlan.seats + ' seats'].filter(Boolean).join(' · ') + ' (account only)'
    : 'No current subscriptions.';

  const annualArrDisplay = overviewAnalytics?.kpis?.arr == null ? '—'
    : '₹' + Number(overviewAnalytics.kpis.arr).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const nextRenewalDisplay = overviewAnalytics?.kpis ? overviewAnalytics.kpis.next_renewal || 'Not scheduled' : '—';
  const daysUntilRenewalComputed = overviewAnalytics?.kpis?.days_until_renewal ?? null;
  const displayStatus = overviewAnalytics?.kpis?.renewal_status || customer.status;

  const licensedSeatsDisplay = overviewAnalytics?.kpis?.licensed_seats ?? accountPlan?.seats ?? '—';
  const subscriptions = overviewAnalytics?.subscribed_products;
  const productNames = new Set(subscriptions?.map(row => row.name?.trim().toLowerCase()).filter(Boolean));
  const licenseSummary = (
    <section aria-label="License summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: 'Licensed users', value: overviewAnalytics?.kpis?.licensed_seats ?? accountPlan?.seats,
          note: accountPlan ? 'Seats assigned on the account' : 'Seats across current plans', icon: Users },
        { label: 'Active subscriptions', value: subscriptions?.filter(row => row.status?.toLowerCase() === 'active').length,
          note: 'Excludes trials and scheduled plans', icon: Layers },
        { label: 'Subscribed products', value: subscriptions?.every(row => row.name?.trim()) ? productNames.size : undefined,
          note: 'Distinct product names on current plans', icon: Laptop },
        { label: 'Linked tenants', value: overviewAnalytics?.kpis?.tenants_count,
          note: 'Tenant profiles linked to this account', icon: Building2 },
      ].map(({label, value, note, icon: Icon}) => (
        <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-sm font-medium text-slate-700">
            {label}<Icon className="h-5 w-5 text-[#6222cc]" />
          </div>
          <div className="my-2 text-2xl font-bold tabular-nums text-slate-950">{value?.toLocaleString() ?? '—'}</div>
          <p className="text-xs text-slate-500">{note}</p>
        </div>
      ))}
    </section>
  );

  return (
    <div className="w-full space-y-4 pb-14 font-sans text-slate-800 antialiased">
      {/* ══════════════════════════════════════════════════════════════════════
          1. HEADER & ACTIONS BAR
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Title & Breadcrumbs */}
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => quickOrigin?.id === customer.id && activeTab !== 'overview'
              ? handleTabClick('overview') : router.push('/customer/master')}
            aria-label={quickOrigin?.id === customer.id && activeTab !== 'overview' ? 'Return to Overview' : 'Back to Customer Master'}
            className="h-10 w-10 rounded-xl border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shrink-0 cursor-pointer shadow-xs"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-[#6222cc] border border-purple-100 shadow-xs">
            <Users className="h-6 w-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
              Customer Overview
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <span
                className="hover:text-slate-800 cursor-pointer"
                onClick={() => router.push('/customer/master')}
              >
                Customer Management
              </span>
              <span>&gt;</span>
              <span className="text-slate-700 font-semibold">Customer Overview</span>
            </div>
          </div>
        </div>

        {/* Top Right Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Customer Switcher Selector */}
          <div className="relative">
            <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs cursor-pointer hover:bg-slate-50">
              <Users className="h-3.5 w-3.5 text-[#6222cc]" />
              <CustomerSelect
                value={customer.id}
                onChange={(e) => {
                  setQuickOrigin(undefined);
                  router.push(`/customer/overview?id=${encodeURIComponent(e.target.value)}&tab=${activeTab}`);
                }}
                className="appearance-none bg-transparent pr-4 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                {(liveCustomers.length > 0 ? liveCustomers : [customer]).map((c) => (
                  <option key={c.id || c.customerId} value={c.id}>
                    {c.name} ({c.customerId})
                  </option>
                ))}
              </CustomerSelect>
            </div>
          </div>

          {/* Refresh Live Data */}
          <button
            type="button"
            onClick={() => {
              try { refetch?.(); } catch (e) {}
              try { refetchRenewals?.(); } catch (e) {}
              try { refetchInvoices?.(); } catch (e) {}
              try { refetchDocuments?.(); } catch (e) {}
              try { refetchAudit?.(); } catch (e) {}
              try { refetchSubscriptions?.(); } catch (e) {}
              try { refetchTickets?.(); } catch (e) {}
              toast.success('Refreshing customer data from database');
            }}
            disabled={isFetching || isSubsFetching}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
            aria-label="Refresh from Database"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 text-[#6222cc]', (isFetching || isSubsFetching) && 'animate-spin')} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Actions Dropdown Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowActionsMenu(!showActionsMenu)}
              className="flex items-center gap-2 bg-[#6222cc] hover:bg-[#5046e5] text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Actions</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-80" />
            </button>

            {showActionsMenu && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-30 text-xs font-medium text-slate-700">
                <button
                  type="button"
                  onClick={() => router.push(`/customer/master/edit/${customer.id}`)}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 hover:text-[#6222cc] flex items-center gap-2"
                >
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  Edit Customer Profile
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('Change Plan')}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 hover:text-[#6222cc] flex items-center gap-2"
                >
                  <Layers className="h-3.5 w-3.5 text-slate-400" />
                  Upgrade / Change Plan
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('Download Customer CSV')}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 hover:text-[#6222cc] flex items-center gap-2"
                >
                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                  Download Customer CSV
                </button>
                <div className="border-t border-slate-100 my-1" />
                <button
                  type="button"
                  onClick={() => handleAction('Edit Status')}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-red-600 flex items-center gap-2"
                >
                  <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                  Edit Customer Status
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {subscriptionError && (
        <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
          Could not load product and license details.
          <button className="ml-3 underline" onClick={() => refetchSubscriptions()}>Retry</button>
        </div>
      )}
      {!customerPk && <p role="status">Select a customer to view license details.</p>}
      {/* ══════════════════════════════════════════════════════════════════════
          2. CUSTOMER HERO PROFILE CARD + 3 STAT CARDS (ROW 1)
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
        {/* Main Customer Profile Card (8 Cols) */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col md:flex-row items-center gap-4">
          {/* Organization Thumbnail / Illustration (Education Campus or Modern Tech Enterprise) */}
          <div className="relative w-full md:w-36 h-32 shrink-0 rounded-xl overflow-hidden border border-slate-200/80 shadow-xs bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-50">
            {customer.industryIcon === 'education' ? (
              <svg
                viewBox="0 0 200 160"
                className="w-full h-full object-cover"
                preserveAspectRatio="xMidYMid slice"
              >
                {/* Sky */}
                <rect width="200" height="160" fill="#bae6fd" />
                {/* Sun & Clouds */}
                <circle cx="165" cy="30" r="14" fill="#fef08a" />
                <path
                  d="M20 35 Q30 25 45 35 Q55 25 70 35 A10 10 0 0 1 70 45 L20 45 Z"
                  fill="#ffffff"
                  opacity="0.85"
                />
                {/* Trees background */}
                <circle cx="25" cy="95" r="22" fill="#15803d" />
                <circle cx="175" cy="95" r="22" fill="#15803d" />
                <circle cx="15" cy="105" r="18" fill="#166534" />
                <circle cx="185" cy="105" r="18" fill="#166534" />

                {/* Main Brick Building */}
                <rect x="35" y="55" width="130" height="75" rx="3" fill="#b91c1c" />
                <rect x="40" y="60" width="120" height="70" fill="#991b1b" opacity="0.4" />

                {/* Roof Trim & Triangular Pediment */}
                <polygon points="100,28 65,55 135,55" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
                <rect x="32" y="52" width="136" height="5" fill="#f8fafc" />

                {/* Pediment Clock / Emblem */}
                <circle cx="100" cy="44" r="5" fill="#ffffff" stroke="#991b1b" strokeWidth="1" />

                {/* School Signboard */}
                <rect x="52" y="60" width="96" height="11" rx="2" fill="#ffffff" />
                <text
                  x="100"
                  y="68"
                  fontSize="5.5"
                  fontWeight="bold"
                  fill="#991b1b"
                  textAnchor="middle"
                  fontFamily="sans-serif"
                >
                  {(customer.name || 'SCHOOL').slice(0, 22).toUpperCase()}
                </text>

                {/* Windows Grid */}
                <g fill="#e0f2fe" stroke="#ffffff" strokeWidth="1">
                  <rect x="46" y="77" width="14" height="14" rx="2" />
                  <rect x="66" y="77" width="14" height="14" rx="2" />
                  <rect x="120" y="77" width="14" height="14" rx="2" />
                  <rect x="140" y="77" width="14" height="14" rx="2" />
                  <rect x="46" y="98" width="14" height="14" rx="2" />
                  <rect x="66" y="98" width="14" height="14" rx="2" />
                  <rect x="120" y="98" width="14" height="14" rx="2" />
                  <rect x="140" y="98" width="14" height="14" rx="2" />
                </g>

                {/* Center Entrance Portico */}
                <rect x="88" y="75" width="24" height="55" fill="#f8fafc" />
                <path
                  d="M93 130 V98 Q100 90 107 98 V130 Z"
                  fill="#475569"
                  stroke="#334155"
                  strokeWidth="1"
                />
                <line x1="100" y1="94" x2="100" y2="130" stroke="#f8fafc" strokeWidth="1" />

                {/* Entrance Steps & Front Lawn */}
                <polygon points="82,130 118,130 126,145 74,145" fill="#cbd5e1" />
                <polygon points="74,145 126,145 140,160 60,160" fill="#94a3b8" />
                <polygon points="0,130 82,130 74,145 60,160 0,160" fill="#22c55e" />
                <polygon points="118,130 200,130 200,160 140,160 126,145" fill="#22c55e" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 200 160"
                className="w-full h-full object-cover"
                preserveAspectRatio="xMidYMid slice"
              >
                {/* Modern Tech Enterprise Tower */}
                <defs>
                  <linearGradient id="corpSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e0e7ff" />
                    <stop offset="100%" stopColor="#c7d2fe" />
                  </linearGradient>
                  <linearGradient id="corpGlass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#4338ca" />
                    <stop offset="100%" stopColor="#6222cc" />
                  </linearGradient>
                </defs>
                <rect width="200" height="160" fill="url(#corpSky)" />
                <circle cx="168" cy="28" r="16" fill="#fbcfe8" opacity="0.6" />
                <rect x="25" y="45" width="40" height="100" rx="3" fill="#818cf8" opacity="0.4" />
                <rect x="135" y="35" width="45" height="110" rx="3" fill="#818cf8" opacity="0.4" />
                {/* Main Glass Tower */}
                <rect x="58" y="24" width="84" height="126" rx="4" fill="url(#corpGlass)" />
                {/* Glass Panels Grid */}
                <g stroke="#ffffff" strokeWidth="0.8" opacity="0.35">
                  <line x1="58" y1="44" x2="142" y2="44" />
                  <line x1="58" y1="64" x2="142" y2="64" />
                  <line x1="58" y1="84" x2="142" y2="84" />
                  <line x1="58" y1="104" x2="142" y2="104" />
                  <line x1="58" y1="124" x2="142" y2="124" />
                  <line x1="79" y1="24" x2="79" y2="150" />
                  <line x1="100" y1="24" x2="100" y2="150" />
                  <line x1="121" y1="24" x2="121" y2="150" />
                </g>
                {/* Corporate Header Signboard */}
                <rect x="64" y="30" width="72" height="10" rx="2" fill="#ffffff" opacity="0.95" />
                <text
                  x="100"
                  y="37.5"
                  fontSize="5"
                  fontWeight="bold"
                  fill="#4338ca"
                  textAnchor="middle"
                  fontFamily="sans-serif"
                >
                  {(customer.name || 'ENTERPRISE').slice(0, 18).toUpperCase()}
                </text>
                {/* Foundation Base */}
                <rect x="0" y="146" width="200" height="14" fill="#312e81" />
              </svg>
            )}
          </div>

          {/* Center Info: Name, Status & Contacts */}
          <div className="flex-1 min-w-0 w-full space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg md:text-xl font-bold text-slate-900 truncate">
                {displayCustomerName}
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-100 text-emerald-700">
                {displayStatus}
              </span>
            </div>

            <div className="space-y-1 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                <span className="font-semibold text-slate-800">{customer.industry}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                <span className="text-slate-600">{customer.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                <span className="text-slate-700">{customer.contactPerson}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                <span className="text-slate-700">{customer.phone || '—'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                {customer.email ? (
                  <a
                    href={`mailto:${customer.email}`}
                    className="text-slate-700 hover:text-[#6222cc] transition-colors"
                  >
                    {customer.email}
                  </a>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </div>
            </div>
          </div>

          {/* Right Meta Column: Since, ID, Plan */}
          <div className="w-full md:w-auto md:min-w-[170px] border-t md:border-t-0 md:border-l border-slate-200/80 pt-3 md:pt-0 md:pl-5 space-y-3 shrink-0">
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Customer Since</div>
              <div className="text-xs md:text-sm font-bold text-slate-900 mt-0.5">
                {customer.customerSince}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Customer ID</div>
              <div className="text-xs md:text-sm font-bold text-slate-900 mt-0.5">
                {displayAccountCode}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Plan</div>
              <div className="text-xs md:text-sm font-bold text-slate-900 mt-0.5">
                {currentPlanDisplay}
              </div>
            </div>
          </div>
        </div>

        {/* 3 Right Stat Cards (4 Cols) - Real, Non-redundant Business KPIs */}
        <div className="xl:col-span-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Card 1: Annual Contract Value (ARR) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col items-center justify-between text-center">
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-[#6222cc] flex items-center justify-center">
              <IndianRupee className="h-5 w-5" />
            </div>
            <div data-customer-tip="Annual recurring revenue for this customer" tabIndex={0} className="mt-2 text-xs font-semibold text-slate-500">Annual recurring revenue</div>
            <div className="text-lg md:text-xl font-extrabold text-slate-900 mt-1 truncate max-w-full">
              {annualArrDisplay}
            </div>
            <div className="text-[11px] text-slate-400 font-medium mt-0.5">{overviewAnalytics?.kpis?.arr_review ? overviewAnalytics.kpis.arr_review_reason || 'Check billing period and currency' : overviewAnalytics?.kpis?.arr_source === 'account' ? 'Account value' : overviewAnalytics ? 'Current subscriptions' : ''}</div>
          </div>

          {/* Card 2: Licensed Users & Plan */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col items-center justify-between text-center">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
            <div data-customer-tip="Number of users covered by the customer’s licenses" tabIndex={0} className="mt-2 text-xs font-semibold text-slate-500">Licensed Users</div>
            <div className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-1">
              {licensedSeatsDisplay.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-0.5">{currentPlanDisplay}</div>
          </div>

          {/* Card 3: Contract Renewal & Countdown */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col items-center justify-between text-center">
            <div className={cn(
              'h-10 w-10 rounded-xl flex items-center justify-center',
              displayStatus === 'Overdue'
                ? 'bg-rose-50 text-rose-600'
                : daysUntilRenewalComputed !== null && daysUntilRenewalComputed <= 30
                ? 'bg-amber-50 text-amber-600'
                : 'bg-emerald-50 text-emerald-600'
            )}>
              <Calendar className="h-5 w-5" />
            </div>
            <div data-customer-tip="Next scheduled subscription renewal date" tabIndex={0} className="mt-2 text-xs font-semibold text-slate-500">Next Renewal</div>
            <div className="text-lg md:text-xl font-extrabold text-slate-900 mt-1">
              {daysUntilRenewalComputed == null ? nextRenewalDisplay : daysUntilRenewalComputed < 0 ? Math.abs(daysUntilRenewalComputed) + 'd overdue' : daysUntilRenewalComputed + 'd left'}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-0.5">{nextRenewalDisplay}</div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          3. TAB NAVIGATION BAR
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center gap-2 pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isTabFetching =
            (tab.id === 'billing' && (isRenewalsFetching || isInvoicesFetching)) ||
            (tab.id === 'documents' && isDocumentsFetching) ||
            (tab.id === 'activity' && isAuditFetching) ||
            (tab.id === 'subscriptions' && isSubsFetching) ||
            (tab.id === 'tickets' && isTicketsFetching);

          const badgeCount =
            tab.id === 'billing'
              ? (invoiceCount == null ? null : renewalsData.length + invoiceCount)
              : tab.id === 'documents'
              ? (documentsError ? null : documentsData.length)
              : tab.id === 'activity'
              ? auditData.length
              : tab.id === 'subscriptions'
              ? customerSubscriptions.length
              : tab.id === 'tickets'
              ? customerTickets.length
              : null;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabClick(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#6222cc] text-white shadow-xs'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 shadow-2xs'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-[#6222cc]'}`} />
              <span>{tab.label}</span>
              {isTabFetching ? (
                <RefreshCw className="h-3 w-3 animate-spin opacity-80" />
              ) : badgeCount !== null && badgeCount > 0 ? (
                <span
                  className={cn(
                    'text-[10px] px-1.5 py-0.5 rounded-full font-bold',
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  )}
                >
                  {badgeCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          4. MAIN VIEW CONTENT
      ══════════════════════════════════════════════════════════════════════ */}
      {quickOrigin?.id === customer.id && activeTab !== 'overview' && (
        <button type="button" onClick={() => handleTabClick('overview')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:underline">
          <ArrowLeft className="size-4" />Back to Customer Overview
        </button>
      )}
      {activeTab === 'overview' && (
        <div className="space-y-3.5">
          {licenseSummary}
          <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-3.5">
            {/* Box 1: Subscribed Products & Add-ons */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm mb-3">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  <span>Subscribed Products &amp; Add-ons</span>
                </div>

                <div className="space-y-3">
                  {customerSubscriptions && customerSubscriptions.length > 0 ? (
                    customerSubscriptions.map((p: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-b-0"
                      >
                        <div className="flex items-center gap-2.5 font-semibold text-slate-900">
                          {customer.industryIcon === 'education' ? (
                            <GraduationCap className="h-4 w-4 text-[#6222cc]" />
                          ) : (
                            <Laptop className="h-4 w-4 text-[#6222cc]" />
                          )}
                          <span>{p.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-md bg-[#e0e7ff] text-[#4338ca] text-[11px] font-semibold">
                            {p.edition}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md bg-[#dcfce7] text-[#15803d] text-[11px] font-semibold">
                            {p.status}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-600">{emptySubscriptionText}</p>
                  )}

                  {/* Add-ons */}
                  <div className="flex items-start justify-between text-xs py-1.5">
                    <div className="flex items-start gap-2.5">
                      <BarChart3 className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-slate-900">
                          Add-ons ({liveAddonsList.length})
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {liveAddonsList.join(', ')}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-md bg-[#dcfce7] text-[#15803d] text-[11px] font-semibold">
                      Active
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm mb-3">
                  <Calendar className="h-4 w-4 text-[#6222cc]" />
                  <span>Subscription &amp; Renewal</span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-600 font-medium w-28">{accountPlan ? 'Account plan' : 'Current plan'}</span>
                      <span className="font-bold text-slate-900">{currentPlanDisplay}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span data-customer-tip="Annual recurring revenue" tabIndex={0} className="text-slate-600 font-medium w-28">Annual Fee (ARR)</span>
                      <span className="font-extrabold text-slate-900">
                        {annualArrDisplay}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span data-customer-tip="Next scheduled subscription renewal date" tabIndex={0} className="text-slate-600 font-medium w-28">Next Renewal</span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900">{nextRenewalDisplay}</span>
                        {daysUntilRenewalComputed !== null && (
                          <span
                            className={cn(
                              'text-[10px] font-semibold px-2 py-0.5 rounded',
                              daysUntilRenewalComputed <= 0
                                ? 'text-rose-800 bg-rose-100'
                                : daysUntilRenewalComputed <= 30
                                ? 'text-amber-800 bg-amber-100'
                                : 'text-emerald-800 bg-emerald-100'
                            )}
                          >
                            {daysUntilRenewalComputed <= 0
                              ? 'Expired'
                              : `(${daysUntilRenewalComputed} days left)`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
            <CustomerHealthCard health={overviewAnalytics?.customer_health} loading={isSubsFetching} />
          </div>

          {/* ──────────────────────────────────────────────────────────
              ROW 3: RECENT ACTIVITY & QUICK ACTIONS
          ────────────────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Left: Recent Activity (8 Cols) */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm mb-3">
                <Clock className="h-4 w-4 text-[#6222cc]" />
                <span>Recent Activity</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                      <th className="pb-2 font-bold text-slate-900">Date &amp; Time</th>
                      <th className="pb-2 font-bold text-slate-900">Activity</th>
                      <th className="pb-2 font-bold text-slate-900">User</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {auditData.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-6 text-center text-slate-400 text-xs font-medium">
                          No recent activity recorded for this customer
                        </td>
                      </tr>
                    ) : (
                      auditData.slice(0, 4).map((audit: any, idx: number) => {
                        const userName =
                          typeof audit.Created_By === 'object' && audit.Created_By
                            ? audit.Created_By.username || audit.Created_By.email || 'Admin'
                            : String(audit.Created_By || 'Admin');
                        const timeStr = audit.Created_Date
                          ? String(audit.Created_Date).replace('T', ' ').slice(0, 16)
                          : '—';
                        return (
                          <tr key={audit.id || idx}>
                            <td className="py-2.5 text-slate-700 whitespace-nowrap">{timeStr}</td>
                            <td className="py-2.5 text-slate-900">
                              <div className="flex items-center gap-2">
                                <Clock className="h-3.5 w-3.5 text-[#6222cc]" />
                                <span>{audit.Description || `${audit.Action} event on customer account`}</span>
                              </div>
                            </td>
                            <td className="py-2.5 text-slate-700">{userName}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Quick Actions (4 Cols) */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm mb-3">
                <Zap className="h-4 w-4 text-[#6222cc]" />
                <span>Quick Actions</span>
              </div>

              <CustomerActions key={customer.id} customer={customer} onTab={tab => {
                  setQuickOrigin({ id: customer.id, position: overviewPosition() });
                  handleTabClick(tab);
                }}
                emailContext={{ overview: overviewAnalytics, renewals: renewalsData, invoices: invoicesData,
                  documents: documentsData, documentsError, documentsLoading: isDocumentsFetching,
                  refreshDocuments: refetchDocuments, invoicesError }} />
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          5. OTHER TABS (SUBSCRIPTIONS, USAGE, TICKETS, BILLING, DOCUMENTS, AUDIT)
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'usage' && (
        <div className="space-y-4">
          {licenseSummary}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">Current product licenses</h3>
              <button className="text-sm font-semibold text-[#6222cc]" onClick={() => handleTabClick('subscriptions')}>View subscriptions</button>
            </div>
            {!subscriptions?.length ? <p className="text-sm text-slate-600">{emptySubscriptionText}</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600"><tr>
                    {['Product', 'Plan', 'Seats', 'Status', 'End date'].map(label => <th key={label} className="p-3">{label}</th>)}
                  </tr></thead>
                  <tbody>{subscriptions.map(row => (
                    <tr key={row.id} className="border-t border-slate-100">
                      <td className="p-3 font-medium">{row.name || 'Unnamed product'}</td>
                      <td className="p-3">{row.edition || 'Unspecified'}</td>
                      <td className="p-3">{row.seats?.toLocaleString() ?? '—'}</td>
                      <td className="p-3">{row.status}</td>
                      <td className="p-3">{row.end_date || '—'}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'subscriptions' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#6222cc]" />
              Current subscriptions ({customerSubscriptions.length})
            </h3>
            <button
              type="button"
              onClick={() => handleAction('Change Plan')}
              className="text-xs font-semibold text-[#6222cc] hover:underline"
            >
              Manage in Subscription Portal &rarr;
            </button>
          </div>

          {[customerSubscriptions, scheduled].map((rows, group) => (
            <React.Fragment key={group}>
              {group === 1 && rows.length > 0 && (
                <h4 className="text-sm font-bold">Scheduled subscriptions ({rows.length})</h4>
              )}
              {group === 0 && !rows.length && <p className="text-sm text-slate-600">{emptySubscriptionText}</p>}
              {rows.length > 0 && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rows.map(sub => (
                  <div key={sub.id} className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900">{sub.name || '—'}</span>
                      <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-semibold',
                        group ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800')}>
                        {sub.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold">{sub.edition || '—'}</span>
                      {sub.seats != null && <span> · {sub.seats} seats</span>}
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap gap-4">
                      <span>Start: {sub.start_date || '—'}</span>
                      <span>End: {sub.end_date || '—'}</span>
                    </div>
                  </div>
                ))}
              </div>}
            </React.Fragment>
          ))}

          <div className="pt-3 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
              Enabled Add-ons
            </h4>
            <div className="flex flex-wrap gap-2">
              {liveAddonsList.map((addon, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-lg bg-purple-50 text-[#6222cc] border border-purple-100 text-xs font-semibold"
                >
                  + {addon}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Headphones className="h-5 w-5 text-[#6222cc]" />
              Support Tickets &amp; SLA Performance
            </h3>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              {customerTickets.filter((t: any) => String(t.Status || '').toLowerCase() !== 'resolved').length} Open Tickets
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="pb-2">Ticket ID</th>
                  <th className="pb-2">Subject</th>
                  <th className="pb-2">Priority</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customerTickets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 text-xs font-medium">
                      No support tickets found for {customer.name}
                    </td>
                  </tr>
                ) : (
                  customerTickets.map((t: any, idx: number) => (
                    <tr key={t.id || idx}>
                      <td className="py-2.5 font-semibold text-slate-800">{t.Ticket_Id || `TICK-${t.id || idx + 1}`}</td>
                      <td className="py-2.5 text-slate-700">{t.Ticket_Title || t.Subject || t.Details || 'Support Request'}</td>
                      <td className="py-2.5 text-amber-600 font-medium">{t.Priority || 'Normal'}</td>
                      <td className="py-2.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                          {t.Status || 'Open'}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-500">{t.Created_Date ? String(t.Created_Date).slice(0, 10) : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'billing' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-[#6222cc]" />
                Customer Renewals &amp; Billing Invoices
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-[#6222cc] border border-purple-100">
                  {renewalsData.length} Contract{renewalsData.length === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                  {invoiceCount == null ? 'Invoices' : invoiceCount + (invoiceCount === 1 ? ' Invoice' : ' Invoices')}
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live tracking of customer renewal dates, expiry schedules, ARR pipelines, and billing invoices
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingSubView('schedule')}
                  className={cn(
                    'px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5',
                    billingSubView === 'schedule'
                      ? 'bg-white text-[#6222cc] shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Renewal Schedule ({renewalsData.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBillingSubView('invoices')}
                  className={cn(
                    'px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5',
                    billingSubView === 'invoices'
                      ? 'bg-white text-[#6222cc] shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Invoices &amp; Billing{invoiceCount != null && ' (' + invoiceCount + ')'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  refetchRenewals();
                  refetchInvoices();
                }}
                disabled={isRenewalsFetching || isInvoicesFetching}
                className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                aria-label="Refresh Renewal &amp; Billing API"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 text-[#6222cc]', (isRenewalsFetching || isInvoicesFetching) && 'animate-spin')} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {/* Subview 1: Renewal Schedule */}
          {billingSubView === 'schedule' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Live Contract Renewal Schedule ({renewalsData.length})
                </h4>
              </div>
              <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50/80 text-slate-500 border-b border-slate-200 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Renewal ID</th>
                      <th className="py-2.5 px-3">Customer Account</th>
                      <th className="py-2.5 px-3">Product &amp; Plan</th>
                      <th data-customer-tip="Scheduled date for renewing the subscription" tabIndex={0} className="py-2.5 px-3">Renewal Date</th>
                      <th data-customer-tip="Annual recurring revenue" tabIndex={0} className="py-2.5 px-3">Renewal amount</th>
                      <th className="py-2.5 px-3">Renewal Status</th>
                      <th className="py-2.5 px-3">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isRenewalsLoading || isRenewalsFetching ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400 text-xs font-medium">
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                            <span>Loading live renewal schedule from API...</span>
                          </div>
                        </td>
                      </tr>
                    ) : renewalsData.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-slate-400 font-medium">
                          No renewal schedule found for this customer account
                        </td>
                      </tr>
                    ) : (
                      renewalsData.map((item: any, idx: number) => {
                        const renewalId = item.Renewal_Id || `REN-${item.id}`;
                        const custName = item.Customer_Name || customer.name;
                        const prodPlan = `${item.Producttype || customer.product} - ${item.Plan_Name || customer.plan}`;
                        const dateStr = item.RenewalDate || customer.nextRenewal;
                        const amt = item.RenewalAmount ?? item.PlanNetAmount ?? item.PlangrossAmount;
                        const st = String(item.Renewal_Status || item.status || customer.status).toUpperCase();
                        const paySt = item.Payment_Status || 'Unknown';
                        return (
                          <tr key={item.id || idx} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-2.5 px-3 text-slate-400">{idx + 1}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{renewalId}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800">{custName}</td>
                            <td className="py-2.5 px-3 text-slate-700">{prodPlan}</td>
                            <td className="py-2.5 px-3 font-medium text-slate-700">{dateStr}</td>
                            <td className="py-2.5 px-3 font-bold text-slate-900">{amt == null ? '—' : '₹' + Number(amt).toLocaleString('en-IN')}</td>
                            <td className="py-2.5 px-3">
                              <span className={cn(
                                'px-2 py-0.5 rounded text-[10px] font-bold uppercase',
                                st === 'ACTIVE' && 'bg-emerald-100 text-emerald-800',
                                st === 'OVERDUE' && 'bg-rose-100 text-rose-800',
                                st === 'EXPIRING' && 'bg-amber-100 text-amber-800'
                              )}>
                                {st}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={cn(
                                'px-2 py-0.5 rounded text-[10px] font-semibold',
                                paySt.toLowerCase() === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                              )}>
                                {paySt}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <CustomerInvoiceDialog
            invoice={selectedInvoice?.account === customer.id
              ? invoicesData.find(row => (row.id ?? row.Invoice_Id ?? row.Invoice_Number) === selectedInvoice.id)
              : undefined}
            onClose={() => setSelectedInvoice(null)}
          />
          {billingSubView === 'invoices' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Billing Invoices{invoiceCount != null && ' (' + invoiceCount + ')'}
                </h4>
              </div>
              <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                {invoicesError && invoicesData.length > 0 && <p role="alert">Some invoices could not be loaded. Select Refresh to retry.</p>}
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50/80 text-slate-500 border-b border-slate-200 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Invoice ID</th>
                      <th className="py-2.5 px-3">Description / Plan</th>
                      <th className="py-2.5 px-3">Invoice Date</th>
                      <th className="py-2.5 px-3">Base Amount</th>
                      <th className="py-2.5 px-3">Tax Amount</th>
                      <th className="py-2.5 px-3">Net Amount</th>
                      <th className="py-2.5 px-3">Payment Status</th>
                      <th className="px-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isInvoicesLoading || isInvoicesFetching ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400 text-xs font-medium">
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                            <span>Loading live invoices from API...</span>
                          </div>
                        </td>
                      </tr>
                    ) : invoicesError && !invoicesData.length ? (
                      <tr>
                        <td colSpan={8} role="alert" className="py-6 text-center text-rose-700">
                          Could not load invoices for {customer.name}.
                          <button type="button" className="ml-2 underline" onClick={() => refetchInvoices()}>Retry</button>
                        </td>
                      </tr>
                    ) : invoicesData.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-slate-400 font-medium">
                          No billing invoices found for this account
                        </td>
                      </tr>
                    ) : (
                      invoicesData.map((inv: any, idx: number) => {
                        const invId = inv.Invoice_Id || inv.Invoice_Number || inv.id || `INV-${idx + 1}`;
                        const baseAmt = inv.InvoiceAmount ?? inv.Amount;
                        const taxAmt = inv.TaxAmount;
                        const netAmt = inv.NetAmount;
                        const dateStr = inv.Invoice_Date || inv.InvoiceDate || inv.Created_Date ? String(inv.Invoice_Date || inv.InvoiceDate || inv.Created_Date).slice(0, 10) : '—';
                        const desc = inv.InvoiceFor || inv.Subscription_Name || customer.plan;
                        const payStatus = inv.Payment_Status || 'Unknown';
                        return (
                          <tr key={inv.id || idx} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-2.5 px-3 font-semibold text-slate-900">{invId}{inv.source && <div className="text-xs font-normal text-slate-500">{inv.source}</div>}</td>
                            <td className="py-2.5 px-3 text-slate-700">{desc}</td>
                            <td className="py-2.5 px-3 text-slate-500">{dateStr}</td>
                            <td className="py-2.5 px-3 text-slate-700">{invoiceAmount(baseAmt, inv.Currency)}</td>
                            <td className="py-2.5 px-3 text-slate-500">{invoiceAmount(taxAmt, inv.Currency)}</td>
                            <td className="py-2.5 px-3 font-bold text-slate-900">{invoiceAmount(netAmt, inv.Currency)}</td>
                            <td className="py-2.5 px-3">
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded text-[11px] font-semibold',
                                  payStatus.toLowerCase() === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : payStatus.toLowerCase().includes('overdue')
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                )}
                              >
                                {payStatus}
                              </span>
                            </td>
                            <td className="px-3">
                              <button type="button" className="whitespace-nowrap font-semibold text-indigo-700 hover:underline"
                                aria-label={`View invoice ${invId}`}
                                onClick={() => setSelectedInvoice({ account: customer.id, id: inv.id ?? invId })}>
                                View Invoice
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && (
        <CustomerDocuments
          key={customer.customerId}
          fullCustomers={liveCustomers}
          fixedCustomer={customer}
          onBack={() => router.push('/customer/master')}
        />
      )}

      {activeTab === 'activity' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <History className="h-5 w-5 text-[#6222cc]" />
                Customer Activity History &amp; Audit Log ({auditData.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Full chronological audit trail of all updates, status changes, and administrative actions
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  refetchAudit();
                  toast.success('Refreshed audit history from API');
                }}
                disabled={isAuditFetching}
                className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer"
                aria-label="Refresh Activity API"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 text-[#6222cc]', isAuditFetching && 'animate-spin')} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            {isAuditLoading || isAuditFetching ? (
              <div className="p-8 text-center text-slate-400 text-xs font-medium flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-[#6222cc]" />
                <span>Loading live activity history from database...</span>
              </div>
            ) : auditData.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-medium border border-dashed border-slate-200 rounded-xl">
                No activity history found for this customer record.
              </div>
            ) : (
              auditData.map((item: any, idx: number) => {
                const userName =
                  typeof item.Created_By === 'object' && item.Created_By
                    ? item.Created_By.username || item.Created_By.email || 'Admin'
                    : String(item.Created_By || 'Admin');
                const timeStr = item.Created_Date
                  ? String(item.Created_Date).replace('T', ' ').slice(0, 19)
                  : '—';
                const action = String(item.Action || 'ACTION').toUpperCase();
                return (
                  <div
                    key={item.id || idx}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/60 transition-colors"
                  >
                    <Clock className="h-4 w-4 text-[#6222cc] mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          {item.Description || `${item.Action} on customer account`}
                        </span>
                        <span className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-bold uppercase',
                          action.includes('CREATE') && 'bg-emerald-100 text-emerald-800',
                          action.includes('UPDATE') && 'bg-blue-100 text-blue-800',
                          action.includes('DELETE') && 'bg-rose-100 text-rose-800',
                          !action.includes('CREATE') && !action.includes('UPDATE') && !action.includes('DELETE') && 'bg-purple-100 text-[#6222cc]'
                        )}>
                          {action}
                        </span>
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        {timeStr} • by <span className="font-semibold text-slate-700">{userName}</span>
                        {item.IP_Address ? ` • IP: ${item.IP_Address}` : ''}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
