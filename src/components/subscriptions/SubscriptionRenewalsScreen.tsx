'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useFilterRenewalsQuery,
  useGetRenewalKPIQuery,
  downloadRenewalExportCsv,
  useGetRenewalDetailQuery,
  usePreviewRenewalMutation,
  useInitiateRenewalMutation,
  useSendRenewalPaymentLinkMutation,
  useExtendGracePeriodMutation,
  useSendRenewalReminderMutation,
  useUpdateSubscriptionAutoRenewalMutation,
  useGetProductMasterLookupsQuery,
} from '@/service/api/superAdminService';
import {
  Activity,
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Tag,
  Wallet,
  X,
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

const TABS = [
  { id: 'all', label: 'All Renewals' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'due_today', label: 'Due Today' },
  { id: 'payment_pending', label: 'Payment Pending' },
  { id: 'grace_period', label: 'Grace Period' },
  { id: 'expired', label: 'Expired' },
  { id: 'renewed', label: 'Renewed' },
] as const;

const REMINDER_TYPE_OPTIONS = [
  { value: 'manual', label: 'Manual Reminder' },
  { value: '15_days', label: '15 Days Before Renewal' },
  { value: '7_days', label: '7 Days Before Renewal' },
  { value: '3_days', label: '3 Days Before Renewal' },
  { value: '1_day', label: '1 Day Before Renewal' },
  { value: 'due_today', label: 'Renewal Due Today' },
  { value: 'grace_period', label: 'Grace Period Reminder' },
  { value: 'expired', label: 'Expiry Notification' },
];

const REMINDER_LABELS: Record<string, string> = {
  manual: 'Manual',
  '15_days': '15d Before',
  '7_days': '7d Before',
  '3_days': '3d Before',
  '1_day': '1d Before',
  due_today: 'Due Today',
  grace_period: 'Grace Period',
  expired: 'Expired',
  payment_link: 'Payment Link',
  renewal_confirmation: 'Confirmed',
};

function fmtMoney(val: unknown, currency = 'INR'): string {
  const num = Number(val ?? 0);
  const symbol = currency === 'USD' ? '$' : '₹';
  return `${symbol}${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function normalizeCycleLabel(raw: unknown): string {
  const val = String(raw ?? '').trim();
  if (!val) return '—';
  const low = val.toLowerCase();
  if (low.includes('12') || low.includes('year') || low.includes('annual')) return 'Yearly';
  if (low.includes('6') || low.includes('half') || low.includes('semi')) return 'Half Yearly';
  if (low.includes('3') || low.includes('quarter')) return 'Quarterly';
  if (low.includes('month')) return 'Monthly';
  return val;
}

function apiError(err: any, fallback: string): string {
  return (
    err?.data?.Error ||
    err?.data?.error ||
    err?.data?.Coupon_Code ||
    err?.data?.Extension_Days ||
    err?.data?.Reason ||
    err?.data?.detail ||
    err?.data?.Message ||
    fallback
  );
}

function renewalBadgeClass(status: string): string {
  switch (String(status || '').toLowerCase()) {
    case 'upcoming':
    case 'renewed':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200/70';
    case 'due_soon':
      return 'bg-amber-50 text-amber-700 border border-amber-200/70';
    case 'due_today':
      return 'bg-orange-50 text-orange-700 border border-orange-200/70';
    case 'payment_pending':
      return 'bg-blue-50 text-blue-700 border border-blue-200/70';
    case 'payment_failed':
    case 'expired':
      return 'bg-rose-50 text-rose-700 border border-rose-200/70';
    case 'grace_period':
      return 'bg-amber-100 text-amber-800 border border-amber-300/70';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}

function paymentBadgeClass(status: string): string {
  switch (String(status || '').toLowerCase()) {
    case 'paid':
    case 'success':
      return 'bg-emerald-50 text-emerald-700';
    case 'failed':
      return 'bg-rose-50 text-rose-700';
    default:
      return 'bg-amber-50 text-amber-700';
  }
}

export function SubscriptionRenewalsScreen() {
  const router = useRouter();
  const requestedTab = useSearchParams().get('tab');

  // Navigation & filter state
  const [activeTab, setActiveTab] = useState<string>('all');
  const [filterProduct, setFilterProduct] = useState('All Products');
  const [filterCycle, setFilterCycle] = useState('All Cycles');
  const [filterMode, setFilterMode] = useState('All Modes');
  const [filterRenewalStatus, setFilterRenewalStatus] = useState('All Status');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState('All Status');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('renewal_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection & detail panel tabs
  const [selectedId, setSelectedId] = useState<number>(0);
  const [tableView, setTableView] = useState<'compact' | 'full'>('compact');
  const [detailTab, setDetailTab] = useState<
    'overview' | 'pricing' | 'orders' | 'reminders' | 'history'
  >(requestedTab === 'reminders' ? 'reminders' : 'overview');

  // Checkout Modal State (Preview -> Initiate PO & Invoice -> Payment Link)
  const [checkoutSub, setCheckoutSub] = useState<any>(null);
  const [checkoutCoupon, setCheckoutCoupon] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [checkoutPreview, setCheckoutPreview] = useState<any>(null);
  const [initiatedOrder, setInitiatedOrder] = useState<any>(null);
  const [paymentLinkResult, setPaymentLinkResult] = useState<any>(null);

  // Grace Period Extension Modal
  const [graceModalSub, setGraceModalSub] = useState<any>(null);
  const [graceDays, setGraceDays] = useState('7');
  const [graceReason, setGraceReason] = useState('');

  // Reminder form state
  const [reminderType, setReminderType] = useState('manual');
  const [reminderEmail, setReminderEmail] = useState('');
  const [reminderSubject, setReminderSubject] = useState('');
  const [reminderMessage, setReminderMessage] = useState('');

  // Lookups
  const { data: productLookups = [] } = useGetProductMasterLookupsQuery();

  // Shared filter payload (keeps KPI & table consistent!)
  const sharedFilters = useMemo(
    () => ({
      Product: filterProduct !== 'All Products' ? filterProduct : undefined,
      Billing_Cycle: filterCycle !== 'All Cycles' ? filterCycle : undefined,
      Renewal_Mode: filterMode !== 'All Modes' ? filterMode : undefined,
      search: searchQuery.trim() || undefined,
    }),
    [filterProduct, filterCycle, filterMode, searchQuery]
  );

  const listParams = useMemo(
    () => ({
      ...sharedFilters,
      tab: activeTab,
      Renewal_Status:
        activeTab === 'all' && filterRenewalStatus !== 'All Status'
          ? filterRenewalStatus
          : undefined,
      Payment_Status:
        filterPaymentStatus !== 'All Status' ? filterPaymentStatus.toLowerCase() : undefined,
      sort_by: sortBy,
      sort_dir: sortDir,
      page,
      page_size: pageSize,
    }),
    [sharedFilters, activeTab, filterRenewalStatus, filterPaymentStatus, sortBy, sortDir, page, pageSize]
  );

  const {
    data: listRes,
    isLoading: isListLoading,
    isFetching: isListFetching,
    refetch: refetchList,
  } = useFilterRenewalsQuery(listParams);

  const {
    data: kpiRes,
    isLoading: isKpiLoading,
    refetch: refetchKpi,
  } = useGetRenewalKPIQuery(sharedFilters);

  const rows: any[] = useMemo(
    () => (Array.isArray(listRes?.results) ? listRes.results : []),
    [listRes]
  );
  const totalCount = Number(listRes?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  useEffect(() => {
    if (rows.length > 0 && !rows.some((r) => Number(r.id) === selectedId)) {
      setSelectedId(Number(rows[0].id));
    } else if (rows.length === 0 && selectedId !== 0) {
      setSelectedId(0);
    }
  }, [rows, selectedId]);

  const selectedRow = useMemo(
    () => rows.find((r) => Number(r.id) === selectedId) || rows[0] || null,
    [rows, selectedId]
  );

  const {
    data: detail,
    isLoading: isDetailLoading,
    isFetching: isDetailFetching,
    refetch: refetchDetail,
  } = useGetRenewalDetailQuery({ id: selectedId }, { skip: !selectedId });

  useEffect(() => {
    const email =
      detail?.reminders?.billing_email ||
      selectedRow?.Customer_Email ||
      '';
    setReminderEmail(email);
  }, [selectedId, detail?.reminders?.billing_email, selectedRow?.Customer_Email]);

  // Mutations
  const [previewRenewal, { isLoading: isPreviewing }] = usePreviewRenewalMutation();
  const [initiateRenewal, { isLoading: isInitiating }] = useInitiateRenewalMutation();
  const [sendPaymentLink, { isLoading: isSendingLink }] = useSendRenewalPaymentLinkMutation();
  const [extendGrace, { isLoading: isExtendingGrace }] = useExtendGracePeriodMutation();
  const [sendReminder, { isLoading: isSendingReminder }] = useSendRenewalReminderMutation();
  const [updateAutoRenew, { isLoading: isUpdatingAutoRenew }] = useUpdateSubscriptionAutoRenewalMutation();

  const refreshAll = () => {
    refetchList();
    refetchKpi();
    if (selectedId) refetchDetail();
  };

  const handleSort = (field: string) => {
    setSortDir((prev) => (sortBy === field ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'));
    setSortBy(field);
    setPage(1);
  };

  const handleReset = () => {
    setFilterProduct('All Products');
    setFilterCycle('All Cycles');
    setFilterMode('All Modes');
    setFilterRenewalStatus('All Status');
    setFilterPaymentStatus('All Status');
    setSearchQuery('');
    setActiveTab('all');
    setPage(1);
  };

  const handleExport = async () => {
    const ok = await downloadRenewalExportCsv(listParams);
    if (ok) toast.success('Renewal schedule exported to CSV');
  };

  const handleToggleAutoRenew = async (row: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res: any = await updateAutoRenew({
        Subscription_Id: Number(row.id),
        Auto_Renewal_Flag: !row.Auto_Renewal_Flag,
      }).unwrap();
      toast.success(res?.Message || `Auto-renewal updated for ${row.Subscription_Id}`);
      refreshAll();
    } catch (err: any) {
      toast.error(apiError(err, 'Failed to update auto-renewal'));
    }
  };

  const openCheckout = async (row: any) => {
    setCheckoutSub(row);
    setCheckoutCoupon('');
    setAppliedCouponCode('');
    setInitiatedOrder(null);
    setPaymentLinkResult(null);
    setCheckoutPreview(null);
    try {
      const res: any = await previewRenewal({ Subscription_Id: Number(row.id) }).unwrap();
      setCheckoutPreview(res?.Data?.calculation ?? null);
    } catch (err: any) {
      toast.error(apiError(err, 'Failed to load renewal pricing'));
    }
  };

  const handleApplyCoupon = async () => {
    if (!checkoutSub) return;
    try {
      const res: any = await previewRenewal({
        Subscription_Id: Number(checkoutSub.id),
        Coupon_Code: checkoutCoupon.trim() || undefined,
      }).unwrap();
      setCheckoutPreview(res?.Data?.calculation ?? null);
      setAppliedCouponCode(checkoutCoupon.trim());
      toast.success(
        checkoutCoupon.trim()
          ? `Coupon ${checkoutCoupon.trim().toUpperCase()} applied!`
          : 'Coupon cleared'
      );
    } catch (err: any) {
      toast.error(apiError(err, 'Coupon is not valid for this renewal'));
    }
  };

  const handleProceedToPayment = async () => {
    if (!checkoutSub) return;
    try {
      const res: any = await initiateRenewal({
        Subscription_Id: Number(checkoutSub.id),
        Coupon_Code: appliedCouponCode || undefined,
        Renewal_Mode: checkoutSub.Auto_Renewal_Flag ? 'automatic' : 'manual',
      }).unwrap();
      setInitiatedOrder(res?.Data ?? null);
      toast.success(res?.Message || 'Renewal order & invoice ready for payment');
      refreshAll();
    } catch (err: any) {
      toast.error(apiError(err, 'Failed to create renewal order'));
    }
  };

  const handleSendCheckoutLink = async (subId: number, sendEmailFlag = true) => {
    try {
      const res: any = await sendPaymentLink({
        Subscription_Id: subId,
        Coupon_Code: appliedCouponCode || undefined,
        Send_Email: sendEmailFlag,
      }).unwrap();
      setPaymentLinkResult(res?.Data ?? null);
      if (sendEmailFlag && res?.Data?.email_sent === false) {
        toast.warning(res?.Message || 'Payment link generated, but email delivery failed.');
      } else {
        toast.success(res?.Message || 'Secure payment link generated');
      }
      refreshAll();
    } catch (err: any) {
      toast.error(apiError(err, 'Failed to generate payment link'));
    }
  };

  const handleConfirmGraceExtend = async () => {
    if (!graceModalSub) return;
    if (!graceReason.trim()) {
      toast.error('Reason is required to extend the grace period');
      return;
    }
    try {
      const res: any = await extendGrace({
        Subscription_Id: Number(graceModalSub.id),
        Extension_Days: Number(graceDays) || 7,
        Reason: graceReason.trim(),
      }).unwrap();
      toast.success(res?.Message || 'Grace period extended');
      setGraceModalSub(null);
      setGraceReason('');
      refreshAll();
    } catch (err: any) {
      toast.error(apiError(err, 'Failed to extend grace period'));
    }
  };

  const handleSendReminder = async (customType?: string, customSubject?: string) => {
    if (!selectedRow) return;
    try {
      const res: any = await sendReminder({
        Subscription_Id: Number(selectedRow.id),
        Channel: 'email',
        Reminder_Type: customType || reminderType,
        Recipient_Email: reminderEmail.trim() || undefined,
        Subject: customSubject || reminderSubject.trim() || undefined,
        Message: reminderMessage.trim() || undefined,
        Include_Payment_Link: true,
      }).unwrap();
      const statusVal = res?.Data?.Status;
      const errMsg = res?.Data?.Error_Message;
      if (statusVal === 'sent') {
        toast.success(`Reminder sent for ${selectedRow.Subscription_Id}`);
        setReminderSubject('');
        setReminderMessage('');
      } else if (statusVal === 'partial') {
        toast.warning(errMsg ? `Partial delivery: ${errMsg}` : 'Reminder delivered on one channel only.');
      } else {
        toast.error(errMsg ? `Reminder failed: ${errMsg}` : 'Reminder failed to send.');
      }
      refetchDetail();
    } catch (err: any) {
      toast.error(apiError(err, 'Failed to send reminder'));
    }
  };

  const kpiCards = [
    {
      label: 'Active Subscriptions',
      value: kpiRes?.active_subscriptions ?? 0,
      icon: Activity,
      tone: 'bg-emerald-50 text-emerald-600 border-emerald-100/70',
      onClick: () => { setActiveTab('all'); setFilterRenewalStatus('All Status'); setFilterPaymentStatus('All Status'); setPage(1); },
    },
    {
      label: 'Due in Next 7 Days',
      value: kpiRes?.due_next_7_days ?? 0,
      icon: Clock,
      tone: 'bg-amber-50 text-amber-600 border-amber-100/70',
      onClick: () => { setActiveTab('all'); setFilterRenewalStatus('due_next_7_days'); setPage(1); },
    },
    {
      label: 'Payment Pending',
      value: kpiRes?.payment_pending ?? 0,
      icon: Wallet,
      tone: 'bg-blue-50 text-blue-600 border-blue-100/70',
      onClick: () => { setActiveTab('payment_pending'); setFilterRenewalStatus('All Status'); setPage(1); },
    },
    {
      label: 'Grace Period',
      value: kpiRes?.grace_period ?? 0,
      icon: ShieldAlert,
      tone: 'bg-orange-50 text-orange-600 border-orange-100/70',
      onClick: () => { setActiveTab('grace_period'); setFilterRenewalStatus('All Status'); setPage(1); },
    },
    {
      label: 'Expired',
      value: kpiRes?.expired ?? 0,
      icon: AlertTriangle,
      tone: 'bg-rose-50 text-rose-600 border-rose-100/70',
      onClick: () => { setActiveTab('expired'); setFilterRenewalStatus('All Status'); setPage(1); },
    },
    {
      label: 'Renewed This Month',
      value: kpiRes?.renewed_this_month ?? 0,
      icon: CheckCircle2,
      tone: 'bg-purple-50 text-purple-600 border-purple-100/70',
      onClick: () => { setActiveTab('renewed'); setFilterRenewalStatus('All Status'); setPage(1); },
    },
  ];

  const allowedActions: string[] = Array.isArray(selectedRow?.allowed_actions)
    ? selectedRow.allowed_actions
    : ['view_details'];

  const pricing = detail?.pricing || detail?.calculation || {};
  const orders: any[] = Array.isArray(detail?.orders_payments?.orders)
    ? detail.orders_payments.orders
    : [];
  const legacyInvoices: any[] = Array.isArray(detail?.orders_payments?.legacy_invoices)
    ? detail.orders_payments.legacy_invoices
    : [];
  const reminderLogs: any[] = Array.isArray(detail?.reminders?.logs)
    ? detail.reminders.logs
    : [];
  const renewalHistory: any[] = Array.isArray(detail?.renewal_history)
    ? detail.renewal_history
    : [];

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="hover:text-slate-800 cursor-pointer" onClick={() => router.push('/subscriptions/lifecycle')}>
          Subscriptions
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">Renewals &amp; Expiry</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Renewals &amp; Expiry</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Monitor subscription renewals, upcoming expirations, outstanding payments and grace periods.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshAll}
            className="h-9 gap-1.5 text-xs font-semibold border-slate-200 text-slate-700 cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isListFetching && 'animate-spin')} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="h-9 gap-1.5 text-xs font-semibold border-slate-200 text-slate-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export Schedule
          </Button>
        </div>
      </div>

      {/* 6 Dynamic Clickable KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="text-left bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-3.5 shadow-2xs hover:border-slate-300 hover:shadow-xs transition-all cursor-pointer"
            >
              <div className={cn('p-2.5 rounded-xl border shrink-0', card.tone)}>
                <Icon className="h-5 w-5 stroke-[1.9]" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-slate-500 leading-snug">
                  {card.label}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 tabular-nums">
                  {isKpiLoading && !kpiRes ? '...' : card.value.toLocaleString()}
                </h3>
              </div>
            </button>
          );
        })}
      </div>

      {/* 7 Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex items-center gap-5 overflow-x-auto">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setActiveTab(tab.id); setPage(1); }}
                className={cn(
                  'pb-3 text-xs sm:text-sm font-medium whitespace-nowrap relative cursor-pointer transition-colors',
                  active ? 'text-[#6222cc] font-semibold' : 'text-slate-500 hover:text-slate-800'
                )}
              >
                {tab.label}
                {active && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6222cc] rounded-full" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* 1. Product */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Product</label>
            <div className="relative">
              <select
                value={filterProduct}
                onChange={(e) => { setFilterProduct(e.target.value); setPage(1); }}
                className="w-full h-9 appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
              >
                <option value="All Products">All Products</option>
                {(Array.isArray(productLookups) ? productLookups : []).map((p: any) => (
                  <option key={p.id} value={p.Product_Name}>{p.Product_Name}</option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 2. Billing Cycle */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Billing Cycle</label>
            <div className="relative">
              <select
                value={filterCycle}
                onChange={(e) => { setFilterCycle(e.target.value); setPage(1); }}
                className="w-full h-9 appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
              >
                <option value="All Cycles">All Cycles</option>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Half-Yearly">Half-Yearly</option>
                <option value="Yearly">Yearly</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 3. Renewal Mode */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Renewal Mode</label>
            <div className="relative">
              <select
                value={filterMode}
                onChange={(e) => { setFilterMode(e.target.value); setPage(1); }}
                className="w-full h-9 appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
              >
                <option value="All Modes">All Modes</option>
                <option value="automatic">Automatic</option>
                <option value="manual">Manual</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 4. Payment Status */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Payment Status</label>
            <div className="relative">
              <select
                value={filterPaymentStatus}
                onChange={(e) => { setFilterPaymentStatus(e.target.value); setPage(1); }}
                className="w-full h-9 appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
              >
                <option value="All Status">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Failed">Failed</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                placeholder="Search subscription ID, customer, tenant code, product, plan..."
                className="h-9 pl-8 text-xs bg-slate-50/70 border-slate-200 rounded-lg"
              />
            </div>
            {activeTab === 'all' && filterRenewalStatus !== 'All Status' && (
              <button
                type="button"
                onClick={() => { setFilterRenewalStatus('All Status'); setPage(1); }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <span>Due in Next 7 Days</span>
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setTableView('compact')}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                  tableView === 'compact' ? 'bg-white text-[#6222cc] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                )}
              >
                Compact
              </button>
              <button
                type="button"
                onClick={() => setTableView('full')}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                  tableView === 'full' ? 'bg-white text-[#6222cc] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                )}
              >
                All Columns
              </button>
            </div>
            <Button variant="ghost" size="sm" onClick={handleReset} className="h-9 text-xs text-slate-500 hover:text-slate-800 cursor-pointer">
              Reset
            </Button>
            <Button size="sm" onClick={() => { setPage(1); refreshAll(); }} className="h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold px-4 rounded-lg cursor-pointer">
              Apply
            </Button>
          </div>
        </div>
      </div>

      {/* Main Split Layout — matches Subscription Lifecycle (7 / 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: TABLE (7 COLS) */}
        <div className="lg:col-span-7 min-w-0 bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            {tableView === 'compact' ? (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-50 to-purple-50/40 border-b border-slate-200 text-slate-600 font-semibold">
                    <th onClick={() => handleSort('subscription_no')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Subscription</th>
                    <th onClick={() => handleSort('customer')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Customer</th>
                    <th onClick={() => handleSort('product')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Product &amp; Plan</th>
                    <th onClick={() => handleSort('renewal_date')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Renewal</th>
                    <th onClick={() => handleSort('amount')} className="py-3 px-3 whitespace-nowrap text-right cursor-pointer hover:text-[#6222cc]">Amount</th>
                    <th className="py-3 px-3 whitespace-nowrap">Status</th>
                    <th className="py-3 px-3 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isListLoading && rows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-16 text-center text-slate-500">
                        <span className="inline-flex items-center gap-2 text-xs font-medium">
                          <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                          Loading renewals...
                        </span>
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-16 text-center text-slate-400 text-xs">
                        No renewal records match your current filters.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => {
                      const selected = Number(row.id) === selectedId;
                      const rowActions: string[] = Array.isArray(row.allowed_actions) ? row.allowed_actions : [];
                      const days = typeof row.Days_Remaining === 'number' ? row.Days_Remaining : null;
                      const cycleLabel = normalizeCycleLabel(row.SubscriptionPeriod);
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedId(Number(row.id))}
                          className={cn(
                            'cursor-pointer transition-colors text-slate-700',
                            selected ? 'bg-purple-50/80 ring-1 ring-inset ring-[#6222cc]/20' : 'hover:bg-slate-50/80'
                          )}
                        >
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-semibold text-[#6222cc] tabular-nums tracking-tight">
                              {row.Subscription_Id}
                            </div>
                            <span
                              className={cn(
                                'mt-1 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold',
                                row.Auto_Renewal_Flag ? 'bg-purple-100/80 text-[#6222cc]' : 'bg-slate-100 text-slate-600'
                              )}
                            >
                              {row.Renewal_Mode_Label || (row.Auto_Renewal_Flag ? 'Automatic' : 'Manual')}
                            </span>
                          </td>
                          <td className="py-3 px-3 max-w-[165px]">
                            <div className="font-semibold text-slate-900 truncate" title={row.Customer_Name}>
                              {row.Customer_Name}
                            </div>
                            <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                              {row.Tenant_Code}
                            </div>
                          </td>
                          <td className="py-3 px-3 max-w-[180px]">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-purple-50 text-[#6222cc] border border-purple-100 font-semibold text-[11px]">
                              {row.Product_Name}
                            </span>
                            <div className="text-[11px] text-slate-500 truncate mt-1" title={row.Plan_Name}>
                              {row.Plan_Name}
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-medium text-slate-900 tabular-nums">
                              {row.Effective_Renewal_Date || '—'}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[11px]">
                              <span className="text-slate-500">{cycleLabel}</span>
                              <span className="text-slate-300">·</span>
                              <span
                                className={cn(
                                  'font-semibold tabular-nums',
                                  days !== null && days < 0 ? 'text-rose-600' : days !== null && days <= 7 ? 'text-amber-600' : 'text-emerald-600'
                                )}
                              >
                                {days === null ? '—' : days < 0 ? `${Math.abs(days)}d ago` : `${days}d left`}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-slate-900 whitespace-nowrap tabular-nums">
                            {fmtMoney(row.Renewal_Amount, row.Currency_Code)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', renewalBadgeClass(row.Renewal_Status))}>
                                {row.Renewal_Status_Label}
                              </span>
                              <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize', paymentBadgeClass(row.Payment_Status))}>
                                Pay: {row.Payment_Status_Label || row.Payment_Status}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              {(rowActions.includes('renew_now') || rowActions.includes('renew_reactivate') || rowActions.includes('complete_payment') || rowActions.includes('retry_payment')) && (
                                <button
                                  type="button"
                                  title={rowActions.includes('renew_reactivate') ? 'Renew & Reactivate' : 'Renew Now'}
                                  onClick={() => openCheckout(row)}
                                  className="p-1.5 rounded-lg text-[#6222cc] bg-purple-50 hover:bg-purple-100 cursor-pointer transition-colors"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {rowActions.includes('send_payment_link') && (
                                <button
                                  type="button"
                                  title="Send Payment Link"
                                  onClick={() => handleSendCheckoutLink(Number(row.id), true)}
                                  className="p-1.5 rounded-lg text-blue-600 bg-blue-50 hover:bg-blue-100 cursor-pointer transition-colors"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {rowActions.includes('send_reminder') && (
                                <button
                                  type="button"
                                  title="Send Reminder"
                                  onClick={() => { setSelectedId(Number(row.id)); setDetailTab('reminders'); }}
                                  className="p-1.5 rounded-lg text-amber-600 bg-amber-50 hover:bg-amber-100 cursor-pointer transition-colors"
                                >
                                  <Bell className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-50 to-purple-50/40 border-b border-slate-200 text-slate-600 font-semibold">
                    <th onClick={() => handleSort('subscription_no')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Subscription ID</th>
                    <th onClick={() => handleSort('customer')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Customer</th>
                    <th className="py-3 px-3 whitespace-nowrap">Tenant Code</th>
                    <th onClick={() => handleSort('product')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Product</th>
                    <th onClick={() => handleSort('plan')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Plan</th>
                    <th className="py-3 px-3 whitespace-nowrap">Cycle</th>
                    <th onClick={() => handleSort('renewal_date')} className="py-3 px-3 whitespace-nowrap cursor-pointer hover:text-[#6222cc]">Renewal Date</th>
                    <th className="py-3 px-3 whitespace-nowrap text-right">Days Left</th>
                    <th onClick={() => handleSort('amount')} className="py-3 px-3 whitespace-nowrap text-right cursor-pointer hover:text-[#6222cc]">Amount</th>
                    <th className="py-3 px-3 whitespace-nowrap">Mode</th>
                    <th className="py-3 px-3 whitespace-nowrap">Payment</th>
                    <th className="py-3 px-3 whitespace-nowrap">Renewal Status</th>
                    <th className="py-3 px-3 whitespace-nowrap text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isListLoading && rows.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="py-16 text-center text-slate-500">
                        <span className="inline-flex items-center gap-2 text-xs font-medium">
                          <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                          Loading renewals...
                        </span>
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan={13} className="py-16 text-center text-slate-400 text-xs">
                        No renewal records match your current filters.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => {
                      const selected = Number(row.id) === selectedId;
                      const rowActions: string[] = Array.isArray(row.allowed_actions) ? row.allowed_actions : [];
                      const days = typeof row.Days_Remaining === 'number' ? row.Days_Remaining : null;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedId(Number(row.id))}
                          className={cn(
                            'cursor-pointer transition-colors text-slate-700',
                            selected ? 'bg-purple-50/80' : 'hover:bg-slate-50/80'
                          )}
                        >
                          <td className="py-2.5 px-3 font-semibold text-[#6222cc] whitespace-nowrap tabular-nums">
                            {row.Subscription_Id}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                            {row.Customer_Name}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                            {row.Tenant_Code}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md bg-purple-50 text-[#6222cc] border border-purple-100 font-semibold text-[11px]">
                              {row.Product_Name}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                            {row.Plan_Name}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap font-medium text-slate-700">
                            {normalizeCycleLabel(row.SubscriptionPeriod)}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                            {row.Effective_Renewal_Date || '—'}
                          </td>
                          <td className={cn('py-2.5 px-3 text-right font-semibold whitespace-nowrap tabular-nums', days !== null && days < 0 ? 'text-rose-600' : days !== null && days <= 7 ? 'text-amber-600' : 'text-emerald-600')}>
                            {days === null ? '—' : days < 0 ? `${Math.abs(days)}d ago` : `${days}d`}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap tabular-nums">
                            {fmtMoney(row.Renewal_Amount, row.Currency_Code)}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold', row.Auto_Renewal_Flag ? 'bg-purple-100/80 text-[#6222cc]' : 'bg-slate-100 text-slate-600')}>
                              {row.Renewal_Mode_Label || (row.Auto_Renewal_Flag ? 'Automatic' : 'Manual')}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize', paymentBadgeClass(row.Payment_Status))}>
                              {row.Payment_Status_Label || row.Payment_Status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', renewalBadgeClass(row.Renewal_Status))}>
                              {row.Renewal_Status_Label}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              {(rowActions.includes('renew_now') || rowActions.includes('renew_reactivate') || rowActions.includes('complete_payment') || rowActions.includes('retry_payment')) && (
                                <button
                                  type="button"
                                  title={rowActions.includes('renew_reactivate') ? 'Renew & Reactivate' : 'Renew Now'}
                                  onClick={() => openCheckout(row)}
                                  className="p-1.5 rounded-lg text-[#6222cc] bg-purple-50 hover:bg-purple-100 cursor-pointer"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {rowActions.includes('send_payment_link') && (
                                <button
                                  type="button"
                                  title="Send Payment Link"
                                  onClick={() => handleSendCheckoutLink(Number(row.id), true)}
                                  className="p-1.5 rounded-lg text-blue-600 bg-blue-50 hover:bg-blue-100 cursor-pointer"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {rowActions.includes('send_reminder') && (
                                <button
                                  type="button"
                                  title="Send Reminder"
                                  onClick={() => { setSelectedId(Number(row.id)); setDetailTab('reminders'); }}
                                  className="p-1.5 rounded-lg text-amber-600 bg-amber-50 hover:bg-amber-100 cursor-pointer"
                                >
                                  <Bell className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          <div className="bg-slate-50/75 border-t border-slate-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span>Showing <strong className="text-slate-700">{rows.length}</strong> of <strong className="text-slate-700">{totalCount}</strong> records</span>
              {isListFetching && rows.length > 0 && <Loader2 className="h-3 w-3 animate-spin text-[#6222cc]" />}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span>Rows:</span>
                <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} className="border border-slate-200 rounded-md px-1.5 py-0.5 bg-white text-slate-700 font-semibold">
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
              <div className="flex items-center gap-1">
                <button disabled={page <= 1} onClick={() => setPage(1)} className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer">«</button>
                <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer">&lt;</button>
                <span className="h-6 px-2.5 rounded-md bg-[#6222cc] text-white font-semibold text-xs flex items-center tabular-nums">{page} / {totalPages}</span>
                <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer">&gt;</button>
                <button disabled={page >= totalPages} onClick={() => setPage(totalPages)} className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer">»</button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: 5-TAB DETAILS PANEL (5 COLS — matches Create Subscription width!) */}
        <div className="lg:col-span-5 min-w-0 bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
          {!selectedRow ? (
            <div className="py-16 px-5 text-center text-sm text-slate-500">
              Select a subscription to inspect renewal details, orders, reminders, and history.
            </div>
          ) : (
            <>
              {/* Tinted Identity Header */}
              <div className="bg-gradient-to-r from-[#f5f0ff] via-white to-purple-50/50 border-b border-purple-100/80 px-5 py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-md bg-[#6222cc]/10 text-[#6222cc] font-bold text-xs tabular-nums">
                      {selectedRow.Subscription_Id}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {selectedRow.Tenant_Code}
                    </span>
                  </div>
                  <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0', renewalBadgeClass(selectedRow.Renewal_Status))}>
                    {selectedRow.Renewal_Status_Label}
                  </span>
                </div>
                <div className="text-lg font-bold text-slate-900 truncate tracking-tight">
                  {selectedRow.Customer_Name}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                  <span className="font-semibold text-[#6222cc]">{selectedRow.Product_Name}</span>
                  <span className="text-slate-300">&gt;</span>
                  <span className="font-medium text-slate-700">{selectedRow.Plan_Name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium text-[11px]">
                    {normalizeCycleLabel(selectedRow.SubscriptionPeriod)}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4">
              {/* 5 Sub-Tabs — clean labels that fit comfortably without clipping */}
              <div className="grid grid-cols-5 gap-1 rounded-xl bg-slate-100/90 p-1 text-xs">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'pricing', label: 'Pricing' },
                  { id: 'orders', label: 'Orders' },
                  { id: 'reminders', label: 'Reminders' },
                  { id: 'history', label: 'History' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDetailTab(t.id as any)}
                    className={cn(
                      'py-2 px-1.5 rounded-lg text-center font-medium whitespace-nowrap cursor-pointer transition-all',
                      detailTab === t.id
                        ? 'bg-white text-[#6222cc] font-semibold shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {isDetailLoading && !detail ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                  Loading details...
                </div>
              ) : (
                <>
                  {/* TAB 1: OVERVIEW */}
                  {detailTab === 'overview' && (
                    <div className="space-y-3.5 text-xs">
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl bg-purple-50/70 border border-purple-100 p-3">
                          <span className="text-[11px] font-medium text-purple-600 block">Renewal Amount</span>
                          <span className="text-sm font-bold text-[#6222cc] tabular-nums mt-0.5 block">
                            {fmtMoney(selectedRow.Renewal_Amount, selectedRow.Currency_Code)}
                          </span>
                        </div>
                        <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3">
                          <span className="text-[11px] font-medium text-blue-600 block">Next Renewal</span>
                          <span className="text-sm font-bold text-blue-900 tabular-nums mt-0.5 block">
                            {selectedRow.Effective_Renewal_Date || '—'}
                          </span>
                        </div>
                        <div className={cn('rounded-xl border p-3', typeof selectedRow.Days_Remaining === 'number' && selectedRow.Days_Remaining <= 7 ? 'bg-amber-50/80 border-amber-200' : 'bg-emerald-50/70 border-emerald-100')}>
                          <span className={cn('text-[11px] font-medium block', typeof selectedRow.Days_Remaining === 'number' && selectedRow.Days_Remaining <= 7 ? 'text-amber-700' : 'text-emerald-700')}>Days Left</span>
                          <span className={cn('text-sm font-bold tabular-nums mt-0.5 block', typeof selectedRow.Days_Remaining === 'number' && selectedRow.Days_Remaining <= 7 ? 'text-amber-900' : 'text-emerald-900')}>
                            {selectedRow.Days_Remaining ?? '—'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-3 bg-slate-50/90 p-4 rounded-xl border border-slate-200/80">
                        <div><span className="text-[11px] text-slate-400 block">Subscription Name</span><span className="font-semibold text-slate-900 truncate block mt-0.5">{selectedRow.Subscription_Name || '—'}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Tenant Code</span><span className="font-semibold text-slate-900 tabular-nums mt-0.5 block">{selectedRow.Tenant_Code}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Product</span><span className="font-semibold text-[#6222cc] mt-0.5 block">{selectedRow.Product_Name}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Plan</span><span className="font-semibold text-slate-900 mt-0.5 block">{selectedRow.Plan_Name}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Billing Cycle</span><span className="font-semibold text-slate-900 mt-0.5 block">{normalizeCycleLabel(selectedRow.SubscriptionPeriod)}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Payment Status</span><span className={cn('inline-flex mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize', paymentBadgeClass(selectedRow.Payment_Status))}>{selectedRow.Payment_Status_Label || selectedRow.Payment_Status}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Current Start</span><span className="font-medium text-slate-800 tabular-nums mt-0.5 block">{selectedRow.start_date || '—'}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Current Expiry</span><span className="font-medium text-slate-800 tabular-nums mt-0.5 block">{selectedRow.end_date || '—'}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Grace Period End</span><span className="font-medium text-slate-800 tabular-nums mt-0.5 block">{selectedRow.Grace_Period_End_Date || '—'}</span></div>
                        <div><span className="text-[11px] text-slate-400 block">Subscription Status</span><span className="font-semibold capitalize text-emerald-700 mt-0.5 block">{selectedRow.Subscription_Status_Label}</span></div>
                      </div>

                      <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-purple-100 bg-purple-50/40">
                        <div>
                          <span className="font-semibold text-slate-900 block">Auto Renewal</span>
                          <span className="text-[11px] text-slate-500">
                            {selectedRow.Auto_Renewal_Flag
                              ? selectedRow.Recurring_Mandate_Authorized
                                ? 'Automatic Debit (mandate authorized)'
                                : 'Auto-Invoice + Payment Link (no debit mandate)'
                              : 'Manual Renewal'}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isUpdatingAutoRenew}
                          onClick={() => handleToggleAutoRenew(selectedRow)}
                          className={cn(
                            'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                            selectedRow.Auto_Renewal_Flag ? 'bg-[#6222cc]' : 'bg-slate-300'
                          )}
                        >
                          <span className={cn('pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition', selectedRow.Auto_Renewal_Flag ? 'translate-x-4' : 'translate-x-0')} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: RENEWAL PRICING */}
                  {detailTab === 'pricing' && (
                    <div className="space-y-2.5 text-xs bg-slate-50/90 p-4 rounded-xl border border-slate-200/80">
                      <div className="flex justify-between"><span className="text-slate-500">Plan Amount</span><span className="font-semibold tabular-nums">{fmtMoney(pricing.plan_base_amount, pricing.currency_code)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Recurring Add-ons</span><span className="font-semibold tabular-nums">{fmtMoney(pricing.recurring_addon_amount, pricing.currency_code)}</span></div>
                      {Array.isArray(pricing.excluded_one_time_addons) && pricing.excluded_one_time_addons.length > 0 && (
                        <div className="text-[11px] text-slate-400">
                          Excluded one-time: {pricing.excluded_one_time_addons.join(', ')}
                        </div>
                      )}
                      <div className="flex justify-between border-t border-slate-200 pt-2.5"><span className="text-slate-700 font-medium">Subtotal</span><span className="font-semibold tabular-nums">{fmtMoney(pricing.subtotal, pricing.currency_code)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Discount</span><span className="text-emerald-700 font-semibold tabular-nums">−{fmtMoney(pricing.discount_amount, pricing.currency_code)}</span></div>
                      {pricing.coupon_code && (
                        <div className="flex justify-between"><span className="text-slate-500">Coupon ({pricing.coupon_code})</span><span className="text-emerald-700 font-semibold tabular-nums">−{fmtMoney(pricing.coupon_discount, pricing.currency_code)}</span></div>
                      )}
                      <div className="flex justify-between"><span className="text-slate-500">Taxable Amount</span><span className="font-semibold tabular-nums">{fmtMoney(pricing.taxable_amount, pricing.currency_code)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Tax ({pricing.tax_percentage ?? 0}%)</span><span className="font-semibold tabular-nums">{fmtMoney(pricing.tax_amount, pricing.currency_code)}</span></div>
                      <div className="flex justify-between items-center rounded-lg bg-purple-100/70 px-3 py-2.5 mt-2 text-sm font-bold">
                        <span className="text-[#4c1d95]">Total Payable ({pricing.currency_code || 'INR'})</span>
                        <span className="text-[#6222cc] tabular-nums">{fmtMoney(pricing.net_amount, pricing.currency_code)}</span>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: ORDERS & PAYMENTS */}
                  {detailTab === 'orders' && (
                    <div className="space-y-3 text-xs">
                      {orders.length === 0 ? (
                        <div className="py-8 px-4 text-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200/70">
                          No renewal purchase orders yet. Use <strong>Overview → Renew Now</strong> to generate a PO &amp; Invoice.
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
                          {orders.map((ord) => (
                            <div key={ord.purchase_order_id} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/80 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[#6222cc] tabular-nums">{ord.Purchase_Order_No}</span>
                                <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize', paymentBadgeClass(ord.Payment_Status))}>
                                  {ord.Payment_Status || 'Pending'}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                                <div><span className="text-slate-400">Invoice:</span> <span className="font-semibold tabular-nums">{ord.Invoice_No || '—'}</span></div>
                                <div><span className="text-slate-400">Order Date:</span> <span className="tabular-nums">{ord.Order_Date || '—'}</span></div>
                                <div><span className="text-slate-400">Amount:</span> <strong className="tabular-nums">{fmtMoney(ord.Invoice_Amount, ord.Currency)}</strong></div>
                                <div><span className="text-slate-400">Balance:</span> <strong className={cn('tabular-nums', ord.Outstanding_Amount > 0 ? 'text-amber-700' : 'text-emerald-700')}>{fmtMoney(ord.Outstanding_Amount, ord.Currency)}</strong></div>
                                <div><span className="text-slate-400">Method:</span> {ord.Payment_Method || '—'}</div>
                                <div className="truncate"><span className="text-slate-400">TXN:</span> {ord.Transaction_Id || '—'}</div>
                              </div>
                              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70">
                                <Button variant="outline" size="sm" onClick={() => router.push('/purchase-activation/purchases')} className="h-7 text-[11px] px-2.5 cursor-pointer">View PO</Button>
                                <Button variant="outline" size="sm" onClick={() => router.push('/purchase-activation/invoices')} className="h-7 text-[11px] px-2.5 cursor-pointer">View Invoice</Button>
                                {ord.Outstanding_Amount > 0 && (
                                  <Button variant="outline" size="sm" disabled={isSendingLink} onClick={() => handleSendCheckoutLink(Number(selectedRow.id), true)} className="h-7 text-[11px] px-2.5 text-blue-700 border-blue-200 hover:bg-blue-50 cursor-pointer">
                                    Send Payment Link
                                  </Button>
                                )}
                                <Button variant="outline" size="sm" onClick={() => router.push('/purchase-activation/payment-transactions')} className="h-7 text-[11px] px-2.5 cursor-pointer">Payment Details</Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {legacyInvoices.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 space-y-1.5">
                          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Legacy Invoices (Read-Only)</div>
                          {legacyInvoices.map((li) => (
                            <div key={li.id} className="flex items-center justify-between text-[11px] px-3 py-2 rounded-lg bg-slate-50 border border-slate-100">
                              <span className="font-semibold text-slate-700 tabular-nums">{li.Invoice_No}</span>
                              <span className="tabular-nums">{fmtMoney(li.Total_Amount)} · {li.Payment_Status}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: REMINDERS */}
                  {detailTab === 'reminders' && (
                    <div className="space-y-3 text-xs">
                      <div className="p-3.5 rounded-xl border border-purple-100 bg-purple-50/30 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                            <Bell className="h-3.5 w-3.5 text-[#6222cc]" />
                            Send Reminder
                          </div>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-100/80 text-[#6222cc] text-[10px] font-semibold">
                            <Mail className="h-3 w-3" />
                            Email
                          </span>
                        </div>
                        <select value={reminderType} onChange={(e) => setReminderType(e.target.value)} className="w-full h-8 px-2.5 bg-white border border-slate-200 rounded-lg text-xs">
                          {REMINDER_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        <Input type="email" value={reminderEmail} onChange={(e) => setReminderEmail(e.target.value)} placeholder="recipient@company.com" className="h-8 text-xs bg-white" />
                        <Input value={reminderSubject} onChange={(e) => setReminderSubject(e.target.value)} placeholder={`Renewal Reminder: ${selectedRow.Subscription_Id}`} className="h-8 text-xs bg-white" />
                        <textarea
                          rows={4}
                          value={reminderMessage}
                          onChange={(e) => setReminderMessage(e.target.value)}
                          placeholder="Optional message for the customer (payment link is attached automatically)..."
                          className="w-full min-h-[96px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#6222cc] resize-y"
                        />
                        <Button type="button" disabled={isSendingReminder} onClick={() => handleSendReminder()} className="w-full h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold gap-1.5 cursor-pointer">
                          <Send className="h-3.5 w-3.5" />
                          {isSendingReminder ? 'Sending...' : 'Send Reminder'}
                        </Button>
                      </div>

                      <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                        {reminderLogs.length === 0 ? (
                          <div className="py-5 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                            No reminders sent yet.
                          </div>
                        ) : (
                          reminderLogs.map((log) => (
                            <div key={log.id} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/80 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-800">{REMINDER_LABELS[log.Reminder_Type] || log.Reminder_Type}</span>
                                <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize', log.Status === 'sent' ? 'bg-emerald-50 text-emerald-700' : log.Status === 'partial' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700')}>
                                  {log.Status}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-600">{log.Channel?.toUpperCase()} · {log.Recipient_Email || '—'}</div>
                              {log.Next_Reminder_Date && <div className="text-[11px] text-slate-400">Next reminder: {log.Next_Reminder_Date}</div>}
                              {log.Error_Message && (
                                <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2 py-1">{log.Error_Message}</div>
                              )}
                              <div className="flex items-center justify-between pt-0.5 text-[11px] text-slate-400 tabular-nums">
                                <span>{log.Reminder_Date ? String(log.Reminder_Date).slice(0, 19).replace('T', ' ') : '—'}</span>
                                {log.Status !== 'sent' && (
                                  <button type="button" onClick={() => handleSendReminder(log.Reminder_Type, log.Subject)} className="text-[#6222cc] font-semibold hover:underline cursor-pointer">
                                    Resend Failed Reminder
                                  </button>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 5: RENEWAL HISTORY */}
                  {detailTab === 'history' && (
                    <div className="space-y-2.5 max-h-96 overflow-y-auto pr-0.5 text-xs">
                      {renewalHistory.length === 0 ? (
                        <div className="py-10 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                          No renewal cycles recorded yet.
                        </div>
                      ) : (
                        renewalHistory.map((h) => (
                          <div key={h.id} className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/25 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[#6222cc] tabular-nums">{h.Renewal_Id}</span>
                              <span className={cn('px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize', renewalBadgeClass(h.Renewal_Status))}>
                                {h.Renewal_Status}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-700">
                              <div className="tabular-nums"><span className="text-slate-400">Prev:</span> {h.Previous_Start_Date || '—'} → {h.Previous_End_Date || '—'}</div>
                              <div className="tabular-nums"><span className="text-slate-400">New:</span> {h.Renewal_Start_Date || '—'} → {h.Renewal_End_Date || '—'}</div>
                              <div><span className="text-slate-400">Amount:</span> <strong className="tabular-nums">{fmtMoney(h.Renewal_Amount, h.Currency)}</strong></div>
                              <div className="capitalize"><span className="text-slate-400">Mode:</span> {h.Renewal_Mode}</div>
                              <div><span className="text-slate-400">PO:</span> <span className="font-semibold tabular-nums">{h.Order_No || '—'}</span></div>
                              <div><span className="text-slate-400">Inv:</span> <span className="font-semibold tabular-nums">{h.Invoice_No || '—'}</span></div>
                              <div className="capitalize"><span className="text-slate-400">Pay:</span> {h.Payment_Status || '—'}</div>
                              <div><span className="text-slate-400">By:</span> {h.Renewed_By || '—'}</div>
                            </div>
                            <div className="text-[11px] text-slate-400 tabular-nums">
                              {h.Renewed_Date ? String(h.Renewed_Date).slice(0, 19).replace('T', ' ') : '—'}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Dynamic Backend-Driven Action Bar (Overview tab only) */}
              {detailTab === 'overview' && (
                <div className="pt-3.5 border-t border-slate-200 flex flex-wrap gap-2">
                  {(allowedActions.includes('renew_now') || allowedActions.includes('renew_reactivate') || allowedActions.includes('complete_payment') || allowedActions.includes('retry_payment')) && (
                    <Button
                      type="button"
                      onClick={() => openCheckout(selectedRow)}
                      className="flex-1 h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold cursor-pointer shadow-xs"
                    >
                      <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                      {allowedActions.includes('renew_reactivate')
                        ? 'Renew & Reactivate'
                        : allowedActions.includes('complete_payment')
                          ? 'Complete Payment'
                          : allowedActions.includes('retry_payment')
                            ? 'Retry Payment'
                            : 'Renew Now'}
                    </Button>
                  )}
                  {allowedActions.includes('send_payment_link') && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSendingLink}
                      onClick={() => handleSendCheckoutLink(Number(selectedRow.id), true)}
                      className="h-9 text-xs font-semibold border-blue-200 text-blue-700 hover:bg-blue-50 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5 mr-1" />
                      Send Payment Link
                    </Button>
                  )}
                  {allowedActions.includes('extend_grace_period') && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => { setGraceModalSub(selectedRow); setGraceDays('7'); setGraceReason(''); }}
                      className="h-9 text-xs font-semibold border-amber-200 text-amber-800 hover:bg-amber-50 cursor-pointer"
                    >
                      <Clock className="h-3.5 w-3.5 mr-1" />
                      Extend Grace Period
                    </Button>
                  )}
                  {allowedActions.includes('send_reminder') && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDetailTab('reminders')}
                      className="h-9 text-xs font-semibold border-purple-200 text-[#6222cc] hover:bg-purple-50 cursor-pointer"
                    >
                      <Mail className="h-3.5 w-3.5 mr-1" />
                      Send Reminder
                    </Button>
                  )}
                  {allowedActions.includes('view_invoice') && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.push('/purchase-activation/invoices')}
                      className="h-9 text-xs font-semibold cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5 mr-1" />
                      View Invoice
                    </Button>
                  )}
                  {allowedActions.includes('view_renewal_history') && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDetailTab('history')}
                      className="h-9 text-xs font-semibold cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5 mr-1" />
                      View History
                    </Button>
                  )}
                </div>
              )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* RENEWAL CHECKOUT MODAL (Split Checkout Receipt + PO/Invoice Initiation + Payment Link) */}
      <Dialog open={Boolean(checkoutSub)} onOpenChange={(o) => !o && setCheckoutSub(null)}>
        <DialogContent className="sm:max-w-2xl p-0 overflow-hidden rounded-2xl border-0 shadow-2xl [&>button]:text-white/80 [&>button]:hover:text-white">
          {/* Branded Top Banner */}
          <div className="bg-gradient-to-r from-[#1a0b38] via-[#2f1463] to-[#6222cc] px-6 py-4 text-white">
            <DialogHeader className="space-y-1 text-left">
              <div className="flex items-center justify-between pr-6">
                <DialogTitle className="text-base font-bold text-white tracking-tight">
                  Renewal Checkout
                </DialogTitle>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 border border-white/15">
                  {!initiatedOrder ? 'Step 1 of 2 · Review' : 'Step 2 of 2 · Order Ready'}
                </span>
              </div>
              {checkoutSub && (
                <DialogDescription className="flex items-center gap-2 text-xs text-purple-100/90">
                  <span className="font-mono font-semibold bg-white/15 text-white px-2 py-0.5 rounded-md">
                    {checkoutSub.Subscription_Id}
                  </span>
                  <span className="truncate font-medium text-white/95">
                    {checkoutSub.Customer_Name}
                  </span>
                </DialogDescription>
              )}
            </DialogHeader>
          </div>

          {!initiatedOrder ? (
            <div className="grid grid-cols-1 md:grid-cols-12 text-xs">
              {/* Left Column: Plan, Renewal Timeline & Coupon */}
              <div className="md:col-span-7 p-5 space-y-4 bg-white">
                {/* Plan Card */}
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Subscription Plan
                    </div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5 truncate">
                      {checkoutSub?.Product_Name}
                    </div>
                    <div className="text-slate-600 font-medium truncate">
                      {checkoutSub?.Plan_Name}
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200/70 text-[11px] font-bold text-[#6222cc]">
                    {checkoutPreview?.billing_cycle || checkoutSub?.SubscriptionPeriod || '—'}
                  </span>
                </div>

                {/* Renewal Cycle Timeline */}
                <div className="space-y-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Renewal Cycle Window
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xl border border-slate-200/80 bg-white">
                      <div className="text-[11px] text-slate-400">Current Expiry</div>
                      <div className="font-mono font-semibold text-slate-700 mt-0.5 tabular-nums">
                        {checkoutSub?.end_date || '—'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-purple-200/80 bg-purple-50/50">
                      <div className="text-[11px] text-[#6222cc] font-medium">Renewal Start</div>
                      <div className="font-mono font-bold text-[#6222cc] mt-0.5 tabular-nums">
                        {checkoutPreview?.proposed_start_date || '—'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-slate-200/80 bg-white">
                      <div className="text-[11px] text-slate-400">Renewal End</div>
                      <div className="font-mono font-semibold text-slate-700 mt-0.5 tabular-nums">
                        {checkoutPreview?.proposed_end_date || '—'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl border border-slate-200/80 bg-white">
                      <div className="text-[11px] text-slate-400">Next Renewal</div>
                      <div className="font-mono font-semibold text-slate-700 mt-0.5 tabular-nums">
                        {checkoutPreview?.proposed_next_renewal_date || '—'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Coupon Input */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Promo / Renewal Coupon
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={checkoutCoupon}
                        onChange={(e) => setCheckoutCoupon(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="h-9 pl-8 text-xs font-mono bg-slate-50/70 border-slate-200 rounded-lg"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isPreviewing}
                      onClick={handleApplyCoupon}
                      className="h-9 px-3.5 text-xs font-semibold border-slate-200 rounded-lg cursor-pointer"
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              </div>

              {/* Right Column: Order Summary Receipt & CTA */}
              <div className="md:col-span-5 p-5 bg-slate-50/90 border-t md:border-t-0 md:border-l border-slate-200/80 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Order Summary
                  </div>

                  {isPreviewing && !checkoutPreview ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-500">
                      <Loader2 className="h-5 w-5 animate-spin text-[#6222cc]" />
                      <span>Calculating pricing...</span>
                    </div>
                  ) : checkoutPreview && (
                    <div className="space-y-2 tabular-nums">
                      <div className="flex justify-between text-slate-600">
                        <span>Plan Amount</span>
                        <span className="font-semibold text-slate-900">
                          {fmtMoney(checkoutPreview.plan_base_amount, checkoutPreview.currency_code)}
                        </span>
                      </div>
                      {Number(checkoutPreview.recurring_addon_amount) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>Recurring Add-on</span>
                          <span className="font-semibold text-slate-900">
                            {fmtMoney(checkoutPreview.recurring_addon_amount, checkoutPreview.currency_code)}
                          </span>
                        </div>
                      )}
                      {Number(checkoutPreview.discount_amount) > 0 && (
                        <div className="flex justify-between text-emerald-700">
                          <span>Discount</span>
                          <span className="font-semibold">
                            −{fmtMoney(checkoutPreview.discount_amount, checkoutPreview.currency_code)}
                          </span>
                        </div>
                      )}
                      {Number(checkoutPreview.coupon_discount) > 0 && (
                        <div className="flex justify-between text-emerald-700">
                          <span>Coupon ({checkoutPreview.coupon_code})</span>
                          <span className="font-semibold">
                            −{fmtMoney(checkoutPreview.coupon_discount, checkoutPreview.currency_code)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>Tax ({checkoutPreview.tax_percentage ?? 0}%)</span>
                        <span className="font-semibold text-slate-900">
                          {fmtMoney(checkoutPreview.tax_amount, checkoutPreview.currency_code)}
                        </span>
                      </div>

                      <div className="mt-3 p-3.5 rounded-xl bg-white border border-purple-200/80 shadow-2xs flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Total Payable</span>
                        <span className="text-lg font-extrabold text-[#6222cc]">
                          {fmtMoney(checkoutPreview.net_amount, checkoutPreview.currency_code)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    disabled={isInitiating || !checkoutPreview}
                    onClick={handleProceedToPayment}
                    className="w-full h-10 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold rounded-xl gap-1.5 shadow-sm cursor-pointer"
                  >
                    {isInitiating ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                    {isInitiating ? 'Creating Order...' : 'Proceed to Payment'}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setCheckoutSub(null)}
                    className="w-full h-8 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-5 space-y-4 text-xs bg-white">
              <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold text-xs">Renewal Order &amp; Invoice Ready</div>
                  <p className="text-[11px] text-emerald-800/90 leading-relaxed">
                    Subscription dates will extend automatically once payment is verified.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 tabular-nums">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">Purchase Order</div>
                  <div className="font-mono font-bold text-[#6222cc] mt-0.5 truncate">
                    {initiatedOrder.purchase_order?.Purchase_Id}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-slate-400">Invoice Number</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5 truncate">
                    {initiatedOrder.purchase_invoice?.Invoice_No}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200/70">
                  <div className="text-[11px] text-[#6222cc] font-medium">Amount Payable</div>
                  <div className="font-bold text-[#6222cc] text-sm mt-0.5">
                    {fmtMoney(initiatedOrder.purchase_invoice?.Total_Amount)}
                  </div>
                </div>
              </div>

              {paymentLinkResult?.payment_url && (
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                  <div className="font-semibold text-slate-700 text-[11px]">
                    Customer Payment Link
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Input readOnly value={paymentLinkResult.payment_url} className="h-9 text-[11px] font-mono bg-white" />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { navigator.clipboard.writeText(paymentLinkResult.payment_url); toast.success('Link copied'); }}
                      className="h-9 px-3 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <a
                      href={paymentLinkResult.payment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center px-3 rounded-md bg-[#6222cc] text-white text-xs font-semibold hover:bg-[#521cb0]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  variant="outline"
                  onClick={() => setCheckoutSub(null)}
                  className="h-9 text-xs font-semibold border-slate-200 rounded-lg cursor-pointer"
                >
                  Close
                </Button>
                <Button
                  disabled={isSendingLink}
                  onClick={() => handleSendCheckoutLink(Number(checkoutSub.id), true)}
                  className="h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
                >
                  {isSendingLink ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  {isSendingLink ? 'Generating...' : 'Generate & Email Link'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* GRACE PERIOD EXTENSION MODAL */}
      <Dialog open={Boolean(graceModalSub)} onOpenChange={(o) => !o && setGraceModalSub(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Extend Grace Period</DialogTitle>
            <DialogDescription>
              {graceModalSub ? `${graceModalSub.Subscription_Id} — ${graceModalSub.Customer_Name}` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Extension Duration (1–30 days) *</label>
              <Input type="number" min={1} max={30} value={graceDays} onChange={(e) => setGraceDays(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Reason (Required for Audit History) *</label>
              <textarea
                rows={3}
                value={graceReason}
                onChange={(e) => setGraceReason(e.target.value)}
                placeholder="Explain why grace period is being extended..."
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGraceModalSub(null)} className="h-8 text-xs cursor-pointer">Cancel</Button>
            <Button disabled={isExtendingGrace} onClick={handleConfirmGraceExtend} className="h-8 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold cursor-pointer">
              {isExtendingGrace ? 'Saving...' : 'Extend Grace Period'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
