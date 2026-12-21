'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useFilterRenewalsQuery,
  useGetRenewalKPIQuery,
  downloadRenewalExportCsv,
  useGetProductMasterLookupsQuery,
  useFilterPlansQuery,
  useUpdateSubscriptionAutoRenewalMutation,
  useStartTenantTrialMutation,
  useExtendTenantTrialMutation,
  useConvertTenantTrialMutation,
  useGetRenewalDetailQuery,
  useProcessRenewalMutation,
  useScheduleSubscriptionRenewalMutation,
  useBatchProcessRenewalsMutation,
  useModifyRenewalTermsMutation,
  useGenerateRenewalQuoteMutation,
  useRecordRenewalPaymentMutation,
  useSendRenewalReminderMutation,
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
  Send,
  Bell,
  User,
  CalendarCheck,
  Sliders,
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
  previousSubscription?: string | null;
  tenantName: string;
  tenantCode: string;
  product: string;
  productColor: string;
  plan: string;
  planId?: string | number;
  cycle: 'Monthly' | 'Quarterly' | 'Half Yearly' | 'Annual';
  expiryDate: string;
  daysRemaining: number;
  amountValue: number;
  amount: string;
  noOfUsers?: number;
  storageSize?: number;
  autoRenew: boolean;
  isTrial: boolean;
  rawStatus: string;
  renewalStatusCode: string;
  status:
  | 'Upcoming'
  | 'Due Soon'
  | 'Due This Week'
  | 'Overdue'
  | 'Processing'
  | 'Grace Period'
  | 'Expired'
  | 'Trial'
  | 'Pending Payment'
  | 'Suspended';
  paymentMethod: string;
  billingEmail: string;
  lastReminderSent?: string;
}

const PAYMENT_MODE_OPTIONS = [
  'Dummy / Test Paid',
  'Bank Transfer',
  'UPI',
  'Card',
  'Cheque',
  'Cash',
  'Online',
  'Auto-Debit',
];

const REMINDER_TYPE_OPTIONS = [
  { value: 'manual', label: 'Manual Reminder' },
  { value: '30_days', label: '30 Days Before Expiry' },
  { value: '15_days', label: '15 Days Before Expiry' },
  { value: '7_days', label: '7 Days Before Expiry' },
  { value: '3_days', label: '3 Days Before Expiry' },
  { value: '1_day', label: '1 Day Before Expiry' },
  { value: 'overdue', label: 'Overdue / Grace Period' },
];

function extractApiError(err: any, fallback: string): string {
  return (
    err?.data?.Error ||
    err?.data?.error ||
    err?.data?.detail ||
    err?.data?.Message ||
    err?.data?.message ||
    fallback
  );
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
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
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
  const requestedTab = useSearchParams().get('tab');
  const [detailTab, setDetailTab] = useState<'overview' | 'usage' | 'invoice' | 'payment' | 'reminders'>(requestedTab === 'reminders' ? 'reminders' : 'overview');

  // Trial Action Modal State
  const [trialModal, setTrialModal] = useState<null | 'extend' | 'convert'>(null);
  const [extensionDays, setExtensionDays] = useState('7');
  const [extensionRemarks, setExtensionRemarks] = useState('');
  const [convertPaymentId, setConvertPaymentId] = useState('');

  // Manual / Scheduled Renewal Modal State (Review -> Temporary Mark as Paid -> Completed)
  const [renewModalItem, setRenewModalItem] = useState<RenewalItem | null>(null);
  const [renewStep, setRenewStep] = useState<'review' | 'payment' | 'completed'>('review');
  const [renewPaymentMode, setRenewPaymentMode] = useState('Dummy / Test Paid');
  const [renewPaidAmount, setRenewPaidAmount] = useState('');
  const [renewTxnNo, setRenewTxnNo] = useState('');
  const [renewPayDate, setRenewPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [renewRemarks, setRenewRemarks] = useState('');
  const [renewCompletedResult, setRenewCompletedResult] = useState<any>(null);

  // Batch Renewal Modal State
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchPaymentMode, setBatchPaymentMode] = useState('Online');
  const [batchRemarks, setBatchRemarks] = useState('');

  // Modify Terms Modal State
  const [modifyTermsOpen, setModifyTermsOpen] = useState(false);
  const [termsPlanId, setTermsPlanId] = useState('');
  const [termsCycle, setTermsCycle] = useState<'Monthly' | 'Yearly'>('Yearly');
  const [termsUsers, setTermsUsers] = useState('');
  const [termsStorage, setTermsStorage] = useState('');
  const [termsAmount, setTermsAmount] = useState('');
  const [termsAutoRenew, setTermsAutoRenew] = useState(true);
  const [termsRemarks, setTermsRemarks] = useState('');

  // Quote Sub-Tab State
  const [quoteDiscount, setQuoteDiscount] = useState('');
  const [quoteTax, setQuoteTax] = useState('');
  const [quoteTaxTouched, setQuoteTaxTouched] = useState(false);
  const [quoteValidDays, setQuoteValidDays] = useState('15');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteSendEmail, setQuoteSendEmail] = useState(false);
  const [quoteRecipientEmail, setQuoteRecipientEmail] = useState('');
  const [lastGeneratedQuote, setLastGeneratedQuote] = useState<any>(null);

  // Payment Sub-Tab State
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Online');
  const [paymentTxnNo, setPaymentTxnNo] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentNotes, setPaymentNotes] = useState('');

  // Reminders Sub-Tab State
  const [reminderChannel, setReminderChannel] = useState<'both' | 'email' | 'in_app'>('both');
  const [reminderType, setReminderType] = useState<string>('manual');
  const [reminderRecipientEmail, setReminderRecipientEmail] = useState('');
  const [reminderSubject, setReminderSubject] = useState('');
  const [reminderMessage, setReminderMessage] = useState('');

  // Live APIs (fast dedicated RenewalFilter & RenewalKPI endpoints)
  const tabParamMap: Record<string, string> = {
    all: 'all',
    upcoming: 'upcoming',
    'due-soon': 'due_this_week',
    'auto-renew': 'auto_renew',
    manual: 'manual',
    overdue: 'grace_overdue',
  };

  const renewalFilterParams = useMemo(
    () => ({
      tab: tabParamMap[activeTab] || 'all',
      Product: filterProduct !== 'All Products' ? filterProduct : undefined,
      Plan: filterPlan !== 'All Plans' ? filterPlan : undefined,
      Cycle: filterCycle !== 'All Cycles' ? filterCycle : undefined,
      Renewal_Status:
        activeTab === 'all' && filterStatus !== 'All Status' ? filterStatus : undefined,
      search: searchQuery.trim() || undefined,
      page: currentPage,
      page_size: rowsPerPage,
    }),
    [activeTab, filterProduct, filterPlan, filterCycle, filterStatus, searchQuery, currentPage, rowsPerPage]
  );

  const renewalKpiParams = useMemo(
    () => ({
      Product: filterProduct !== 'All Products' ? filterProduct : undefined,
      Plan: filterPlan !== 'All Plans' ? filterPlan : undefined,
      Cycle: filterCycle !== 'All Cycles' ? filterCycle : undefined,
      search: searchQuery.trim() || undefined,
    }),
    [filterProduct, filterPlan, filterCycle, searchQuery]
  );

  const {
    data: renewalsRes,
    isLoading: isListLoading,
    isFetching: isListFetching,
    refetch: refetchRenewals,
  } = useFilterRenewalsQuery(renewalFilterParams);

  const {
    data: renewalKpiRes,
    isLoading: isKpiLoading,
    refetch: refetchRenewalKpi,
  } = useGetRenewalKPIQuery(renewalKpiParams);

  const { data: productLookups = [] } = useGetProductMasterLookupsQuery();
  const { data: plansRaw } = useFilterPlansQuery({});
  const planOptions = useMemo(() => {
    const raw = Array.isArray(plansRaw)
      ? plansRaw
      : (plansRaw as any)?.results || (plansRaw as any)?.data || [];
    return Array.isArray(raw) ? raw : [];
  }, [plansRaw]);
  const planNameOptions = useMemo(() => {
    return Array.from(
      new Set(
        planOptions
          .map((p: any) => String(p.Plan_Name || p.name || '').trim())
          .filter(Boolean)
      )
    );
  }, [planOptions]);

  const [updateAutoRenewal, { isLoading: isUpdatingAutoRenewal }] = useUpdateSubscriptionAutoRenewalMutation();
  const [processRenewal, { isLoading: isProcessingRenewal }] = useProcessRenewalMutation();
  const [scheduleSubscriptionRenewal, { isLoading: isSchedulingRenewal }] = useScheduleSubscriptionRenewalMutation();
  const [batchProcessRenewals, { isLoading: isBatchProcessing }] = useBatchProcessRenewalsMutation();
  const [modifyRenewalTerms, { isLoading: isModifyingTerms }] = useModifyRenewalTermsMutation();
  const [generateRenewalQuote, { isLoading: isGeneratingQuote }] = useGenerateRenewalQuoteMutation();
  const [recordRenewalPayment, { isLoading: isRecordingPayment }] = useRecordRenewalPaymentMutation();
  const [sendRenewalReminder, { isLoading: isSendingReminder }] = useSendRenewalReminderMutation();
  const [startTenantTrial, { isLoading: isStartingTrial }] = useStartTenantTrialMutation();
  const [extendTenantTrial, { isLoading: isExtendingTrial }] = useExtendTenantTrialMutation();
  const [convertTenantTrial, { isLoading: isConvertingTrial }] = useConvertTenantTrialMutation();

  const renewals: RenewalItem[] = useMemo(() => {
    const rawList = Array.isArray(renewalsRes?.results)
      ? renewalsRes.results
      : Array.isArray(renewalsRes)
        ? renewalsRes
        : [];
    return rawList.map((row: any, idx: number) => {
      const endDate =
        row.Effective_Renewal_Date ||
        row.Next_Renewal_Date ||
        row.End_Date ||
        row.end_date ||
        '-';
      const daysRemaining =
        typeof row.Days_Remaining === 'number'
          ? row.Days_Remaining
          : computeDaysRemaining(endDate);
      const rawStatus = String(row.Status || row.status || '').toLowerCase();
      const renCode = String(row.Renewal_Status || '').toLowerCase();
      const isTrial = Boolean(row.is_trial) || rawStatus === 'trial' || renCode === 'trial';

      let statusNorm: RenewalItem['status'] = 'Upcoming';
      if (renCode === 'grace_period') statusNorm = 'Grace Period';
      else if (renCode === 'overdue') statusNorm = 'Overdue';
      else if (renCode === 'expired' || rawStatus === 'expired') statusNorm = 'Expired';
      else if (renCode === 'due_this_week') statusNorm = 'Due This Week';
      else if (renCode === 'pending_payment' || rawStatus === 'pending_payment') statusNorm = 'Pending Payment';
      else if (renCode === 'suspended' || rawStatus === 'suspended') statusNorm = 'Suspended';
      else if (renCode === 'trial') statusNorm = 'Trial';
      else if (daysRemaining < 0) statusNorm = 'Overdue';
      else if (daysRemaining <= 7) statusNorm = 'Due This Week';

      const amountNum = Number(row.Renewal_Amount ?? row.SuscriptionAmount ?? row.Amount ?? row.UnitPrice ?? 0);
      const rawCycle = String(row.SubscriptionPeriod || row.Plantype || '').toLowerCase();
      const cycle: RenewalItem['cycle'] = rawCycle.includes('month')
        ? 'Monthly'
        : rawCycle.includes('quarter')
          ? 'Quarterly'
          : rawCycle.includes('half') || rawCycle.includes('semi')
            ? 'Half Yearly'
            : 'Annual';

      const prevSubNo =
        row.previous_subscription_no ||
        (typeof row.previous_subscription === 'object'
          ? row.previous_subscription?.Subscription_Id
          : null);
      const prevSubFallback =
        row.previous_subscription_id && /^\d+$/.test(String(row.previous_subscription_id))
          ? `SUB-${row.previous_subscription_id}`
          : row.previous_subscription_id
            ? String(row.previous_subscription_id)
            : null;
      const prevSubLabel = prevSubNo || prevSubFallback || null;

      return {
        id: String(row.id ?? idx),
        subscriptionNo: row.Subscription_Id || `SUB-${row.id}`,
        previousSubscription: prevSubLabel,
        tenantName: row.Customer_Name || 'Valued Customer',
        tenantCode: row.Tenant_Code || `TEN-${row.Customer_Id || row.id}`,
        product: row.Product_Name || '—',
        productColor: 'bg-purple-100 text-purple-800',
        plan: row.Plan_Name || 'Standard',
        planId: typeof row.Plan_Id === 'object' ? row.Plan_Id?.id : row.Plan_Id,
        cycle,
        expiryDate: endDate,
        daysRemaining,
        amountValue: amountNum,
        amount: `₹${amountNum.toLocaleString('en-IN')}`,
        noOfUsers: Number(row.Total_Licensed_Users ?? row.No_Of_Users ?? row.Base_Users ?? 0) || undefined,
        storageSize: Number(row.Total_Storage_GB ?? row.Basestorage_Size ?? row.Storage_Limit_GB ?? 0) || undefined,
        autoRenew:
          row.Auto_Renewal_Flag !== undefined
            ? Boolean(row.Auto_Renewal_Flag)
            : row.auto_renew !== false,
        isTrial,
        rawStatus,
        renewalStatusCode: renCode,
        status: statusNorm,
        paymentMethod: row.Payment_Method || 'Configured Gateway',
        billingEmail: row.Customer_Email || row.Mail || '—',
        lastReminderSent: row.Last_Reminder_Date || 'Not Sent',
      };
    });
  }, [renewalsRes]);

  // Server-side filtered list directly from RenewalFilterAPI
  const filteredRenewals = renewals;
  const totalRenewalsCount = Number(renewalsRes?.count ?? renewals.length);
  const totalPages = Math.max(1, Math.ceil(totalRenewalsCount / rowsPerPage));

  const selectedRenewal =
    filteredRenewals.find((r) => r.id === selectedRenewalId) ||
    filteredRenewals[0] ||
    renewals[0];

  const selectedNumericId =
    selectedRenewal?.id && /^\d+$/.test(selectedRenewal.id) ? Number(selectedRenewal.id) : 0;

  const {
    data: renewalDetail,
    isLoading: isDetailLoading,
    isFetching: isDetailFetching,
    refetch: refetchRenewalDetail,
  } = useGetRenewalDetailQuery(
    { id: selectedNumericId },
    { skip: !selectedNumericId }
  );

  useEffect(() => {
    setLastGeneratedQuote(null);
    setQuoteDiscount('');
    setQuoteTax('');
    setQuoteTaxTouched(false);
    setQuoteNotes('');
    if (selectedRenewal) {
      const matchesDetail =
        renewalDetail?.subscription?.id &&
        String(renewalDetail.subscription.id) === selectedRenewal.id;
      const calcNet = matchesDetail ? renewalDetail?.calculation?.net_amount : undefined;
      setPaymentAmount(String(calcNet ?? selectedRenewal.amountValue ?? ''));
      const defaultEmail =
        (matchesDetail ? renewalDetail?.reminders?.billing_email : '') ||
        (selectedRenewal.billingEmail !== '—' ? selectedRenewal.billingEmail : '') ||
        '';
      setQuoteRecipientEmail(defaultEmail);
      setReminderRecipientEmail(defaultEmail);
    }
  }, [
    selectedRenewal?.id,
    renewalDetail?.subscription?.id,
    renewalDetail?.calculation?.net_amount,
    renewalDetail?.reminders?.billing_email,
  ]);

  const reminderLogs: any[] = useMemo(() => {
    const raw =
      renewalDetail?.reminders?.logs ??
      renewalDetail?.Data?.reminders?.logs ??
      renewalDetail?.reminder_logs;
    return Array.isArray(raw) ? raw : [];
  }, [renewalDetail]);

  const quotePreview = useMemo(() => {
    const matchesDetail =
      selectedRenewal &&
      renewalDetail?.subscription?.id &&
      String(renewalDetail.subscription.id) === selectedRenewal.id;
    const calc = matchesDetail
      ? renewalDetail?.quote?.preview || renewalDetail?.calculation || {}
      : {};
    const planBase = Number(calc.plan_base_amount ?? selectedRenewal?.amountValue ?? 0);
    const addons = Number(calc.addons_amount ?? 0);
    const users = Number(calc.users_amount ?? 0);
    const storage = Number(calc.storage_amount ?? 0);
    const serverCost = Number(calc.server_cost ?? 0);
    const operationCost = Number(calc.operation_cost ?? 0);
    const subtotal =
      calc.subtotal !== undefined
        ? Number(calc.subtotal)
        : planBase + addons + users + storage + serverCost + operationCost;
    const discountAmt =
      quoteDiscount.trim() !== ''
        ? Math.min(subtotal, Math.max(0, Number(quoteDiscount) || 0))
        : Number(calc.discount_amount ?? 0);
    const taxable = Math.max(0, subtotal - discountAmt);
    const taxPct = Number(calc.tax_percentage ?? 0);
    const taxAmt = quoteTaxTouched
      ? Math.max(0, Number(quoteTax) || 0)
      : calc.tax_amount !== undefined && quoteDiscount.trim() === ''
        ? Number(calc.tax_amount)
        : Math.round(((taxable * taxPct) / 100 + Number.EPSILON) * 100) / 100;
    const totalAmt = Math.round((Math.max(0, taxable + taxAmt) + Number.EPSILON) * 100) / 100;
    const vDays = Math.max(1, Number(quoteValidDays) || 15);
    const validDt = new Date();
    validDt.setDate(validDt.getDate() + vDays);
    return {
      planName: calc.target_plan_name || selectedRenewal?.plan || '',
      billingCycle: calc.billing_cycle || selectedRenewal?.cycle || '',
      proposedStart: calc.proposed_start_date || '',
      proposedEnd: calc.proposed_end_date || '',
      planBase,
      addons,
      users,
      storage,
      serverCost,
      operationCost,
      subtotal,
      discountAmt,
      taxable,
      taxPct,
      taxAmt,
      totalAmt,
      validUntil: validDt.toISOString().slice(0, 10),
    };
  }, [renewalDetail, selectedRenewal, quoteDiscount, quoteTax, quoteTaxTouched, quoteValidDays]);

  const quoteHistory: any[] = useMemo(() => {
    const matchesDetail =
      selectedRenewal &&
      renewalDetail?.subscription?.id &&
      String(renewalDetail.subscription.id) === selectedRenewal.id;
    const hist = matchesDetail ? renewalDetail?.quote?.history : [];
    return Array.isArray(hist) ? hist : [];
  }, [renewalDetail, selectedRenewal]);

  const activeQuote = useMemo(() => {
    if (lastGeneratedQuote) return lastGeneratedQuote;
    return quoteHistory[0] || null;
  }, [lastGeneratedQuote, quoteHistory]);

  const usageSummary = useMemo(() => {
    const detailUsage = renewalDetail?.usage ?? renewalDetail?.Data?.usage ?? {};
    const root = detailUsage;
    const userUsage = detailUsage?.User_Usage ?? {};
    const storageUsage = detailUsage?.Storage_Usage ?? {};

    const hasUserData =
      Object.keys(userUsage).length > 0 ||
      root?.Total_Users !== undefined ||
      root?.total_users !== undefined ||
      detailUsage?.total_users !== undefined;

    const hasStorageData =
      Object.keys(storageUsage).length > 0 ||
      root?.Total_Storage !== undefined ||
      root?.total_storage !== undefined ||
      detailUsage?.total_storage !== undefined;

    const baseUsers = userUsage?.Base_Users ?? root?.Base_Users ?? detailUsage?.base_users ?? 0;
    const addUsers =
      userUsage?.Additional_Users ?? root?.Additional_Users ?? detailUsage?.additional_users ?? 0;
    const totalAllocatedUsers =
      userUsage?.Total_Allocated_Users ??
      root?.Total_Users ??
      root?.total_users ??
      detailUsage?.total_users ??
      (hasUserData ? Number(baseUsers) + Number(addUsers) : null);
    const usedUsers = userUsage?.Used_Users ?? root?.Used_Users ?? detailUsage?.used_users ?? null;
    const availableUsers =
      userUsage?.Available_Users ?? root?.Available_Users ?? detailUsage?.available_users ?? null;
    const userUsagePct =
      userUsage?.Usage_Percentage ?? root?.Usage_Percentage ?? detailUsage?.usage_percentage ?? null;

    const baseStorage =
      storageUsage?.Base_Storage ?? root?.Base_Storage ?? detailUsage?.base_storage ?? 0;
    const addStorage =
      storageUsage?.Additional_Storage ??
      root?.Additional_Storage ??
      detailUsage?.additional_storage ??
      0;
    const totalAllocatedStorage =
      storageUsage?.Total_Allocated_Storage ??
      root?.Total_Storage ??
      root?.total_storage ??
      detailUsage?.total_storage ??
      (hasStorageData ? Number(baseStorage) + Number(addStorage) : null);
    const usedStorage =
      storageUsage?.Used_Storage ?? root?.Used_Storage ?? detailUsage?.used_storage ?? null;
    const availableStorage =
      storageUsage?.Available_Storage ??
      root?.Available_Storage ??
      detailUsage?.available_storage ??
      null;
    const storageUsagePct =
      storageUsage?.Usage_Percentage ??
      detailUsage?.storage_usage_percentage ??
      null;

    return {
      hasAny: hasUserData || hasStorageData,
      baseUsers,
      addUsers,
      totalAllocatedUsers,
      usedUsers,
      availableUsers,
      userUsagePct,
      baseStorage,
      addStorage,
      totalAllocatedStorage,
      usedStorage,
      availableStorage,
      storageUsagePct,
    };
  }, [renewalDetail]);

  const paymentRecords: any[] = useMemo(() => {
    const raw =
      renewalDetail?.payments ??
      renewalDetail?.Data?.payments ??
      renewalDetail?.payment_history ??
      (renewalDetail?.payment ? [renewalDetail.payment] : []);
    return Array.isArray(raw) ? raw : [];
  }, [renewalDetail]);

  const refreshAllRenewalData = () => {
    refetchRenewals();
    refetchRenewalKpi();
    if (selectedNumericId) {
      refetchRenewalDetail();
    }
  };

  const kpi = useMemo(() => {
    if (renewalKpiRes && typeof renewalKpiRes.tracked_subscriptions === 'number') {
      return {
        total: renewalKpiRes.tracked_subscriptions,
        pipeline: Number(renewalKpiRes.pipeline_amount ?? 0),
        autoCount: Number(renewalKpiRes.auto_renew_enabled_count ?? 0),
        autoPct: String(renewalKpiRes.auto_renew_pct ?? '0.0'),
        dueSoon: Number(renewalKpiRes.due_in_7_days_count ?? 0),
        overdue: Number(renewalKpiRes.overdue_expired_count ?? 0),
      };
    }
    const total = renewals.length;
    const pipeline = renewals.reduce((acc, r) => acc + r.amountValue, 0);
    const autoCount = renewals.filter((r) => r.autoRenew).length;
    const autoPct = total > 0 ? ((autoCount / total) * 100).toFixed(1) : '0.0';
    const dueSoon = renewals.filter((r) => r.daysRemaining >= 0 && r.daysRemaining <= 7).length;
    const overdue = renewals.filter((r) =>
      ['Overdue', 'Grace Period', 'Expired'].includes(r.status)
    ).length;
    return { total, pipeline, autoCount, autoPct, dueSoon, overdue };
  }, [renewalKpiRes, renewals]);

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
      refetchRenewals();
      refetchRenewalKpi();
    } catch (err: any) {
      toast.error(err?.data?.detail || err?.data?.Error || 'Failed to update auto-renewal');
    }
  };

  const openRenewModal = (item: RenewalItem) => {
    setSelectedRenewalId(item.id);
    setRenewStep('review');
    setRenewCompletedResult(null);
    const matchesCurrentDetail =
      renewalDetail?.subscription?.id && String(renewalDetail.subscription.id) === item.id;
    const calcNet = matchesCurrentDetail
      ? renewalDetail?.calculation?.net_amount
      : undefined;
    setRenewPaidAmount(String(calcNet ?? item.amountValue ?? ''));
    setRenewPaymentMode('Dummy / Test Paid');
    setRenewTxnNo(`DEMO-PAY-${item.subscriptionNo}-${Date.now().toString().slice(-4)}`);
    setRenewPayDate(new Date().toISOString().slice(0, 10));
    setRenewRemarks('');
    setRenewModalItem(item);
  };

  const handleConfirmRenewNow = async () => {
    if (!renewModalItem) return;
    const numericId = /^\d+$/.test(renewModalItem.id) ? Number(renewModalItem.id) : 0;
    if (!numericId) return;
    const paidAmt = Number(renewPaidAmount);
    if (Number.isNaN(paidAmt) || paidAmt < 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }
    const txRef =
      renewTxnNo.trim() || `DEMO-PAY-${renewModalItem.subscriptionNo}-${Date.now().toString().slice(-4)}`;
    try {
      const res: any = await processRenewal({
        Subscription_Id: numericId,
        id: numericId,
        Paid_Amount: paidAmt,
        Amount: paidAmt,
        Payment_Mode: renewPaymentMode,
        Transaction_No: txRef,
        Payment_Date: renewPayDate || undefined,
        Remarks:
          renewRemarks.trim() ||
          `Manual renewal marked as Paid (${renewPaymentMode}) — Ref: ${txRef}`,
      }).unwrap();
      const payload = res?.Data ?? res?.data ?? res;
      const newSub = payload?.new_subscription ?? payload?.subscription ?? payload;
      const newSubNo = newSub?.Subscription_Id || newSub?.subscription_no || '';
      toast.success(
        newSubNo
          ? `Payment marked Paid! Renewed ${renewModalItem.subscriptionNo} → ${newSubNo}`
          : res?.Message || res?.message || `Renewal processed for ${renewModalItem.subscriptionNo}`
      );
      setRenewCompletedResult({
        oldSubNo: renewModalItem.subscriptionNo,
        newSubId: newSub?.id ? String(newSub.id) : '',
        newSubNo,
        startDate: newSub?.start_date || payload?.calculation?.proposed_start_date || '',
        endDate: newSub?.end_date || payload?.calculation?.proposed_end_date || '',
        nextRenewal: newSub?.Next_Renewal_Date || payload?.calculation?.proposed_next_renewal_date || '',
        invoiceNo: payload?.invoice?.Invoice_Id || '',
        paymentId: payload?.payment?.Payment_Id || '',
        txRef,
        amountPaid: paidAmt,
        paymentMode: renewPaymentMode,
      });
      setRenewStep('completed');
      refreshAllRenewalData();
    } catch (err: any) {
      toast.error(extractApiError(err, 'Failed to process renewal'));
    }
  };

  const handleScheduleRenewal = async (item: RenewalItem) => {
    const numericId = /^\d+$/.test(item.id) ? Number(item.id) : 0;
    if (!numericId) return;
    try {
      const res: any = await scheduleSubscriptionRenewal({ id: numericId }).unwrap();
      toast.success(
        res?.Message ||
        res?.message ||
        `Renewal scheduled for ${item.subscriptionNo} on ${item.expiryDate}`
      );
      setRenewModalItem(null);
      refreshAllRenewalData();
    } catch (err: any) {
      toast.error(extractApiError(err, 'Failed to schedule subscription renewal'));
    }
  };

  const handleBatchRenewals = () => {
    const ids = selectedRowIds.filter((id) => /^\d+$/.test(id)).map(Number);
    if (ids.length === 0) {
      toast.info('Select at least one subscription to process batch renewals');
      return;
    }
    setBatchPaymentMode('Online');
    setBatchRemarks('');
    setBatchModalOpen(true);
  };

  const handleConfirmBatchRenewals = async () => {
    const ids = selectedRowIds.filter((id) => /^\d+$/.test(id)).map(Number);
    if (ids.length === 0) return;
    try {
      const res: any = await batchProcessRenewals({
        Subscription_Ids: ids,
        Payment_Mode: batchPaymentMode,
        Remarks: batchRemarks.trim() || undefined,
      }).unwrap();
      const payload = res?.Data ?? res?.data ?? res;
      const okCount =
        payload?.processed_count ??
        payload?.renewed_count ??
        (Array.isArray(payload?.renewed) ? payload.renewed.length : ids.length);
      toast.success(
        res?.Message ||
        res?.message ||
        `Processed batch renewal for ${okCount} of ${ids.length} subscription(s)`
      );
      setBatchModalOpen(false);
      setBatchRemarks('');
      setSelectedRowIds([]);
      refreshAllRenewalData();
    } catch (err: any) {
      toast.error(extractApiError(err, 'Failed to process batch renewals'));
    }
  };

  const openModifyTermsModal = (item: RenewalItem) => {
    const detailSub = renewalDetail?.overview || renewalDetail?.subscription || {};
    const matchedPlan: any = planOptions.find(
      (p: any) =>
        (item.planId && String(p.id) === String(item.planId)) ||
        String(p.Plan_Name || p.name || '').toLowerCase() === item.plan.toLowerCase()
    );
    setTermsPlanId(String(detailSub?.Plan_Id ?? item.planId ?? matchedPlan?.id ?? ''));
    setTermsCycle(item.cycle === 'Monthly' ? 'Monthly' : 'Yearly');
    setTermsUsers(
      String(usageSummary.totalAllocatedUsers ?? usageSummary.baseUsers ?? item.noOfUsers ?? '')
    );
    setTermsStorage(
      String(usageSummary.totalAllocatedStorage ?? usageSummary.baseStorage ?? item.storageSize ?? '')
    );
    setTermsAmount(String(detailSub?.SuscriptionAmount ?? item.amountValue ?? ''));
    setTermsAutoRenew(item.autoRenew);
    setTermsRemarks('');
    setModifyTermsOpen(true);
  };

  const handleConfirmModifyTerms = async () => {
    if (!selectedNumericId || !selectedRenewal) return;
    try {
      const res: any = await modifyRenewalTerms({
        Subscription_Id: selectedNumericId,
        id: selectedNumericId,
        Plan_Id: termsPlanId ? Number(termsPlanId) : undefined,
        Billing_Cycle: termsCycle,
        SubscriptionPeriod: termsCycle,
        No_Of_Users: termsUsers ? Number(termsUsers) : undefined,
        Base_Users: termsUsers ? Number(termsUsers) : undefined,
        Storage_Limit_GB: termsStorage ? Number(termsStorage) : undefined,
        Basestorage_Size: termsStorage ? Number(termsStorage) : undefined,
        Renewal_Amount: termsAmount ? Number(termsAmount) : undefined,
        SuscriptionAmount: termsAmount ? Number(termsAmount) : undefined,
        Auto_Renewal_Flag: termsAutoRenew,
        Remarks: termsRemarks.trim() || undefined,
      }).unwrap();
      toast.success(
        res?.Message || res?.message || `Renewal terms updated for ${selectedRenewal.subscriptionNo}`
      );
      setModifyTermsOpen(false);
      refreshAllRenewalData();
    } catch (err: any) {
      toast.error(extractApiError(err, 'Failed to modify renewal terms'));
    }
  };

  const handleGenerateQuote = async () => {
    if (!selectedNumericId || !selectedRenewal) return;
    if (quoteSendEmail && !quoteRecipientEmail.trim()) {
      toast.error('Please enter a recipient email address to email the quote');
      return;
    }
    try {
      const res: any = await generateRenewalQuote({
        Subscription_Id: selectedNumericId,
        id: selectedNumericId,
        Discount_Amount: quoteDiscount.trim() !== '' ? Math.max(0, Number(quoteDiscount) || 0) : undefined,
        Tax_Amount: quoteTaxTouched && quoteTax.trim() !== '' ? Math.max(0, Number(quoteTax) || 0) : undefined,
        Valid_Days: Math.max(1, Number(quoteValidDays) || 15),
        Remarks: quoteNotes.trim() || undefined,
        Send_Email: quoteSendEmail,
        Recipient_Email: quoteSendEmail ? quoteRecipientEmail.trim() : undefined,
      }).unwrap();
      const payload = res?.Data ?? res?.data ?? res;
      setLastGeneratedQuote(payload?.quote ?? payload);
      if (quoteSendEmail && payload?.Email_Sent === false) {
        toast.warning(
          payload?.Email_Error
            ? `Quote ${payload?.Quote_No || ''} saved, but email failed: ${payload.Email_Error}`
            : `Quote ${payload?.Quote_No || ''} saved, but email delivery failed.`
        );
      } else {
        toast.success(
          payload?.Email_Sent
            ? `Quote ${payload?.Quote_No || ''} generated & emailed!`
            : `Quote ${payload?.Quote_No || ''} generated for ${selectedRenewal.subscriptionNo}`
        );
      }
      refreshAllRenewalData();
    } catch (err: any) {
      toast.error(extractApiError(err, 'Failed to generate renewal quote'));
    }
  };

  const handleRecordPayment = async () => {
    if (!selectedNumericId || !selectedRenewal) return;
    const amt = Number(paymentAmount);
    if (Number.isNaN(amt) || amt < 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }
    const txRef =
      paymentTxnNo.trim() || `DEMO-PAY-${selectedRenewal.subscriptionNo}-${Date.now().toString().slice(-4)}`;
    try {
      const res: any = await recordRenewalPayment({
        Subscription_Id: selectedNumericId,
        id: selectedNumericId,
        Paid_Amount: amt,
        Amount: amt,
        Payment_Mode: paymentMode,
        Transaction_No: txRef,
        Payment_Date: paymentDate || undefined,
        Remarks:
          paymentNotes.trim() ||
          `Temporary manual payment marked Paid (${paymentMode}) — Ref: ${txRef}`,
      }).unwrap();
      const payload = res?.Data ?? res?.data ?? res;
      const newSub = payload?.new_subscription;
      if (newSub?.id) {
        setSelectedRenewalId(String(newSub.id));
      }
      toast.success(
        newSub?.Subscription_Id
          ? `Marked Paid! Renewed ${selectedRenewal.subscriptionNo} → ${newSub.Subscription_Id}`
          : res?.Message || res?.message || `Renewal payment recorded for ${selectedRenewal.subscriptionNo}`
      );
      setPaymentTxnNo('');
      setPaymentNotes('');
      refreshAllRenewalData();
    } catch (err: any) {
      toast.error(extractApiError(err, 'Failed to record renewal payment'));
    }
  };

  const handleSendReminder = async () => {
    if (!selectedNumericId || !selectedRenewal) return;
    try {
      const res: any = await sendRenewalReminder({
        Subscription_Id: selectedNumericId,
        id: selectedNumericId,
        Channel: reminderChannel,
        Reminder_Type: reminderType,
        Recipient_Email: reminderRecipientEmail.trim() || undefined,
        Subject: reminderSubject.trim() || undefined,
        Message: reminderMessage.trim() || undefined,
      }).unwrap();
      const delivery = res?.Data?.Status;
      const errDetail = res?.Data?.Error_Message;
      if (delivery === 'sent') {
        toast.success(`Reminder sent for ${selectedRenewal.subscriptionNo}`);
        setReminderSubject('');
        setReminderMessage('');
      } else if (delivery === 'partial') {
        toast.warning(
          errDetail
            ? `Partial delivery (in-app sent, email issue: ${errDetail})`
            : 'Reminder delivered on one channel only. Check the reminder log.'
        );
        setReminderSubject('');
        setReminderMessage('');
      } else {
        toast.error(
          errDetail
            ? `Reminder failed: ${errDetail}`
            : 'Reminder delivery could not be confirmed. Check the reminder log.'
        );
      }
      refetchRenewalDetail();
      refetchRenewals();
    } catch (err: any) {
      toast.error(extractApiError(err, 'Failed to send renewal reminder'));
    }
  };

  const handleStartTrial = async (item: RenewalItem) => {
    const numericId = /^\d+$/.test(item.id) ? Number(item.id) : 0;
    if (!numericId) return;
    try {
      const res: any = await startTenantTrial({ Subscription_Id: numericId }).unwrap();
      toast.success(res?.Message || `Trial started for ${item.subscriptionNo}`);
      refreshAllRenewalData();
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
      refreshAllRenewalData();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Trial action failed');
    }
  };

  const handleExportSchedule = async () => {
    const ok = await downloadRenewalExportCsv({
      tab: tabParamMap[activeTab] || 'all',
      Product: filterProduct !== 'All Products' ? filterProduct : undefined,
      Plan: filterPlan !== 'All Plans' ? filterPlan : undefined,
      Cycle: filterCycle !== 'All Cycles' ? filterCycle : undefined,
      Renewal_Status:
        activeTab === 'all' && filterStatus !== 'All Status' ? filterStatus : undefined,
      search: searchQuery.trim() || undefined,
    });
    if (ok) toast.success('Renewal schedule exported to CSV');
  };

  const handleResetFilters = () => {
    setFilterProduct('All Products');
    setFilterPlan('All Plans');
    setFilterCycle('All Cycles');
    setFilterStatus('All Status');
    setSearchQuery('');
    setCurrentPage(1);
    setActiveTab('all');
  };

  // Show blocking spinner ONLY on initial load with no data (keep cached data visible on background refetch)
  const isInitialLoading = isListLoading && renewals.length === 0;
  const isKpiInitialLoading = isKpiLoading && !renewalKpiRes;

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
            disabled={isBatchProcessing}
            className="h-9 gap-1.5 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isBatchProcessing && 'animate-spin')} />
            {isBatchProcessing
              ? 'Processing Batch...'
              : selectedRowIds.length > 0
                ? `Process Batch Renewals (${selectedRowIds.length})`
                : 'Process Batch Renewals'}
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
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isKpiInitialLoading ? '...' : kpi.total}</div>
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
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isKpiInitialLoading ? '...' : `${kpi.autoPct}%`}</div>
            <div className="text-[11px] font-medium text-emerald-600 mt-0.5">{kpi.autoCount} Subscriptions</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Due in &lt; 7 Days</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isKpiInitialLoading ? '...' : kpi.dueSoon}</div>
            <div className="text-[11px] font-medium text-amber-600 mt-0.5">Expiring soon</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 p-4 flex items-center gap-3.5 shadow-xs">
          <div className="h-11 w-11 rounded-lg bg-rose-50 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Overdue / Expired</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{isKpiInitialLoading ? '...' : kpi.overdue}</div>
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
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setCurrentPage(1);
                }}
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
                onChange={(e) => {
                  setFilterProduct(e.target.value);
                  setCurrentPage(1);
                }}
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
                onChange={(e) => {
                  setFilterPlan(e.target.value);
                  setCurrentPage(1);
                }}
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
                onChange={(e) => {
                  setFilterCycle(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-8 pl-2.5 pr-7 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 appearance-none focus:outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
              >
                <option>All Cycles</option>
                <option>Monthly</option>
                <option>Quarterly</option>
                <option>Half Yearly</option>
                <option>Yearly</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-col gap-1 min-w-[110px]">
            <span className="text-[11px] font-medium text-slate-500">Renewal Status</span>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-8 pl-2.5 pr-7 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 appearance-none focus:outline-none focus:ring-1 focus:ring-[#6222cc] cursor-pointer"
              >
                <option>All Status</option>
                <option>Upcoming</option>
                <option>Due This Week</option>
                <option>Grace Period</option>
                <option>Overdue</option>
                <option>Expired</option>
                <option>Pending Payment</option>
                <option>Trial</option>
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
              setCurrentPage(1);
              refetchRenewals();
              refetchRenewalKpi();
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
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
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
                  {isInitialLoading ? (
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
                              onChange={() => { }}
                              className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 font-semibold text-[#6222cc] whitespace-nowrap">
                            <div>{item.subscriptionNo}</div>
                            {item.previousSubscription && (
                              <div className="text-[10px] font-normal text-slate-400">
                                from {item.previousSubscription}
                              </div>
                            )}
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
                                  (item.status === 'Due Soon' || item.status === 'Due This Week') && 'bg-amber-50 text-amber-700',
                                  (item.status === 'Processing' || item.status === 'Pending Payment') && 'bg-blue-50 text-[#6222cc]',
                                  item.status === 'Grace Period' && 'bg-orange-50 text-orange-700',
                                  item.status === 'Trial' && 'bg-purple-50 text-purple-700',
                                  item.status === 'Suspended' && 'bg-slate-200 text-slate-700',
                                  (item.status === 'Overdue' || item.status === 'Expired') && 'bg-rose-50 text-rose-700'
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
                                onClick={() => openRenewModal(item)}
                                title="Renew Now / Schedule Renewal"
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

            <div className="bg-slate-50/75 border-t border-slate-200 px-4 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span>Showing {filteredRenewals.length} of {totalRenewalsCount} renewal records</span>
                {isListFetching && !isInitialLoading && (
                  <Loader2 className="h-3 w-3 animate-spin text-[#6222cc]" />
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span>Rows:</span>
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
                    className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer"
                  >
                    «
                  </button>
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer"
                  >
                    &lt;
                  </button>
                  <span className="h-5 px-2 rounded bg-[#6222cc] text-white font-semibold text-[11px] flex items-center justify-center">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer"
                  >
                    &gt;
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage(totalPages)}
                    className="px-1.5 py-0.5 rounded hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer"
                  >
                    »
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: RENEWAL, USAGE & TRIAL DETAILS PANEL */}
        <div className="w-full lg:w-[400px] xl:w-[440px] bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5 shrink-0">
          {!selectedRenewal ? (
            <div className="py-12 text-center text-sm text-slate-500">
              {isInitialLoading ? 'Loading renewal details...' : 'Select a subscription to inspect renewal, usage, and trial controls.'}
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                    <span className="text-slate-900 font-bold normal-case text-sm">
                      Renewal: {selectedRenewal.subscriptionNo}
                    </span>
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[11px] font-semibold normal-case',
                        selectedRenewal.status === 'Upcoming' && 'bg-emerald-50 text-emerald-700',
                        (selectedRenewal.status === 'Due Soon' || selectedRenewal.status === 'Due This Week') && 'bg-amber-50 text-amber-700',
                        (selectedRenewal.status === 'Processing' || selectedRenewal.status === 'Pending Payment') && 'bg-blue-50 text-[#6222cc]',
                        selectedRenewal.status === 'Grace Period' && 'bg-orange-50 text-orange-700',
                        selectedRenewal.status === 'Trial' && 'bg-purple-50 text-purple-700',
                        selectedRenewal.status === 'Suspended' && 'bg-slate-200 text-slate-700',
                        (selectedRenewal.status === 'Overdue' || selectedRenewal.status === 'Expired') && 'bg-rose-50 text-rose-700'
                      )}
                    >
                      {selectedRenewal.status}
                    </span>
                  </div>
                  <div className="text-base font-bold text-slate-900 mt-1.5 truncate">
                    {selectedRenewal.tenantName}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {selectedRenewal.product} &gt; {selectedRenewal.plan} ({selectedRenewal.cycle})
                  </div>
                </div>
              </div>

              {/* Sub-tabs */}
              <div className="flex items-center gap-5 border-b border-slate-200 text-xs font-medium text-slate-500 overflow-x-auto">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'usage', label: 'Usage' },
                  // { id: 'invoice', label: 'Quote' },
                  { id: 'payment', label: 'Payment' },
                  { id: 'reminders', label: 'Reminders' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setDetailTab(tab.id as any)}
                    className={cn(
                      'cursor-pointer pb-2.5 -mb-px border-b-2 transition-colors whitespace-nowrap text-[13px]',
                      detailTab === tab.id
                        ? 'text-[#6222cc] font-semibold border-[#6222cc]'
                        : 'border-transparent hover:text-slate-800'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {detailTab === 'overview' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3.5 bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                    <div>
                      <span className="text-slate-500 block text-xs">Tenant Code</span>
                      <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
                        {selectedRenewal.tenantCode}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-xs">Renewal Date</span>
                      <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
                        {selectedRenewal.expiryDate}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-xs">Renewal Amount</span>
                      <span className="font-bold text-[#6222cc] text-base mt-0.5 block">
                        {selectedRenewal.amount}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-xs">Days Remaining</span>
                      <span
                        className={cn(
                          'font-semibold text-sm mt-0.5 block',
                          selectedRenewal.daysRemaining <= 7 ? 'text-amber-600' : 'text-slate-900'
                        )}
                      >
                        {selectedRenewal.daysRemaining >= 0 ? `${selectedRenewal.daysRemaining} Days` : 'Overdue'}
                      </span>
                    </div>
                    {selectedRenewal.previousSubscription && (
                      <div className="col-span-2 pt-2.5 border-t border-slate-200/80 flex items-center justify-between text-xs">
                        <span className="text-slate-500">Previous Subscription</span>
                        <span className="font-semibold text-[#6222cc]">
                          {selectedRenewal.previousSubscription}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white">
                    <div>
                      <span className="font-semibold text-slate-900 block text-sm">Auto-Renewal</span>
                      <span className="text-xs text-slate-500 mt-0.5 block">
                        Automatically renew at the end of each billing cycle
                      </span>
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
                  <div className="p-3.5 rounded-xl border border-purple-200/80 bg-purple-50/40 space-y-2.5">
                    <span className="font-semibold text-slate-900 flex items-center gap-1.5 text-xs">
                      <Hourglass className="h-3.5 w-3.5 text-[#6222cc]" />
                      Trial Controls
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isStartingTrial}
                        onClick={() => handleStartTrial(selectedRenewal)}
                        className="h-8 text-xs px-2 cursor-pointer bg-white"
                      >
                        <PlayCircle className="h-3.5 w-3.5 mr-1 text-[#6222cc]" />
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
                        className="h-8 text-xs px-2 cursor-pointer bg-white"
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
                        className="h-8 text-xs px-2 cursor-pointer bg-white"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                        Convert
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Usage Tab Content */}
              {detailTab === 'usage' && (
                <div className="space-y-3">
                  {isDetailLoading && !renewalDetail ? (
                    <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                      <span>Loading usage overview...</span>
                    </div>
                  ) : !usageSummary.hasAny ? (
                    <p className="py-10 text-center text-sm text-slate-500">No usage data available for this subscription.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-xs text-slate-500 block">Total Users</span>
                        <span className="font-bold text-slate-900 text-base mt-0.5 block">
                          {usageSummary.totalAllocatedUsers ?? '—'}
                        </span>
                        {usageSummary.usedUsers !== null && usageSummary.availableUsers !== null && (
                          <span className="text-[11px] text-slate-500 mt-1 block">
                            Used: {usageSummary.usedUsers} • Available: {usageSummary.availableUsers}
                            {usageSummary.userUsagePct !== null ? ` (${usageSummary.userUsagePct}%)` : ''}
                          </span>
                        )}
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-xs text-slate-500 block">Total Storage</span>
                        <span className="font-bold text-slate-900 text-base mt-0.5 block">
                          {usageSummary.totalAllocatedStorage !== null ? `${usageSummary.totalAllocatedStorage} GB` : '— GB'}
                        </span>
                        {usageSummary.usedStorage !== null && usageSummary.availableStorage !== null && (
                          <span className="text-[11px] text-slate-500 mt-1 block">
                            Used: {usageSummary.usedStorage} GB • Available: {usageSummary.availableStorage} GB
                            {usageSummary.storageUsagePct !== null ? ` (${usageSummary.storageUsagePct}%)` : ''}
                          </span>
                        )}
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-xs text-slate-500 block">Base + Add-on Users</span>
                        <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
                          {usageSummary.baseUsers} + {usageSummary.addUsers}
                        </span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                        <span className="text-xs text-slate-500 block">Base + Add-on Storage</span>
                        <span className="font-semibold text-slate-900 text-sm mt-0.5 block">
                          {usageSummary.baseStorage} + {usageSummary.addStorage} GB
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Quote tab hidden — email quote moved to Subscription Lifecycle */}
              {false && detailTab === 'invoice' && (
                <div className="space-y-4">
                  {/* Live Real-Time Quote Preview */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2 text-xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <span className="font-semibold text-slate-800">
                        {activeQuote?.Quote_No || 'Live Quote Preview'}
                      </span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize',
                          activeQuote?.Status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-purple-100 text-[#6222cc]'
                        )}
                      >
                        {activeQuote?.Status || 'Preview'}
                      </span>
                    </div>

                    {quotePreview.proposedStart && (
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Proposed Period</span>
                        <span className="font-mono text-slate-700">
                          {quotePreview.proposedStart} → {quotePreview.proposedEnd}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-slate-600">
                      <span>Plan Base ({quotePreview.planName})</span>
                      <span className="font-semibold text-slate-900">
                        ₹{quotePreview.planBase.toLocaleString('en-IN')}
                      </span>
                    </div>
                    {quotePreview.addons > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>+ Add-ons</span>
                        <span>₹{quotePreview.addons.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {quotePreview.users > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>+ Extra Users</span>
                        <span>₹{quotePreview.users.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {quotePreview.storage > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>+ Extra Storage</span>
                        <span>₹{quotePreview.storage.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {quotePreview.serverCost > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>+ Server Cost</span>
                        <span>₹{quotePreview.serverCost.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {quotePreview.operationCost > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>+ Operation Cost</span>
                        <span>₹{quotePreview.operationCost.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {quotePreview.discountAmt > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>− Discount</span>
                        <span>−₹{quotePreview.discountAmt.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>
                        + Tax{!quoteTaxTouched && quotePreview.taxPct > 0 ? ` (${quotePreview.taxPct}%)` : ''}
                      </span>
                      <span>₹{quotePreview.taxAmt.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900 text-sm">
                      <span>Total Renewal</span>
                      <span className="text-[#6222cc]">
                        ₹{quotePreview.totalAmt.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Valid until: <span className="font-mono">{activeQuote?.Valid_Until || quotePreview.validUntil}</span>
                    </div>
                  </div>

                  {/* Generate Quote Form */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div className="font-semibold text-slate-900 text-sm">Generate Renewal Quote</div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Discount (₹)</label>
                        <Input
                          type="number"
                          min={0}
                          value={quoteDiscount}
                          onChange={(e) => setQuoteDiscount(e.target.value)}
                          placeholder="0"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Tax (₹)</label>
                        <Input
                          type="number"
                          min={0}
                          value={quoteTaxTouched ? quoteTax : (quotePreview.taxAmt > 0 ? String(quotePreview.taxAmt) : '')}
                          onChange={(e) => {
                            setQuoteTax(e.target.value);
                            setQuoteTaxTouched(true);
                          }}
                          placeholder="Auto"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Valid Days</label>
                        <Input
                          type="number"
                          min={1}
                          value={quoteValidDays}
                          onChange={(e) => setQuoteValidDays(e.target.value)}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 block">Notes</label>
                      <Input
                        value={quoteNotes}
                        onChange={(e) => setQuoteNotes(e.target.value)}
                        placeholder="Optional quote remarks"
                        className="h-9 text-xs"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        checked={quoteSendEmail}
                        onChange={(e) => setQuoteSendEmail(e.target.checked)}
                        className="rounded border-slate-300 accent-[#6222cc] h-4 w-4"
                      />
                      <span>Email quote to billing contact</span>
                    </label>
                    {quoteSendEmail && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Recipient Email *</label>
                        <Input
                          type="email"
                          value={quoteRecipientEmail}
                          onChange={(e) => setQuoteRecipientEmail(e.target.value)}
                          placeholder="customer@company.com"
                          className="h-9 text-xs"
                        />
                      </div>
                    )}
                    <Button
                      type="button"
                      disabled={isGeneratingQuote}
                      onClick={handleGenerateQuote}
                      className="w-full h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {isGeneratingQuote ? 'Generating Quote...' : `Generate Quote (₹${quotePreview.totalAmt.toLocaleString('en-IN')})`}
                    </Button>
                  </div>

                  {/* Real-Time Saved Quote History */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 text-xs">
                        Quote History ({quoteHistory.length})
                      </span>
                      {(isDetailLoading || isDetailFetching) && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                      )}
                    </div>
                    {quoteHistory.length === 0 ? (
                      <div className="py-4 px-3 rounded-xl bg-slate-50 border border-slate-200/70 text-center text-xs text-slate-500">
                        No quotes generated yet for {selectedRenewal.subscriptionNo}.
                      </div>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-2 pr-0.5">
                        {quoteHistory.map((q: any, idx: number) => (
                          <div
                            key={q.id ?? idx}
                            className="p-3 rounded-xl border border-slate-200/70 bg-slate-50 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-bold text-[#6222cc]">{q.Quote_No}</span>
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize',
                                  q.Status === 'sent'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-purple-100 text-[#6222cc]'
                                )}
                              >
                                {q.Status || 'generated'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">
                                ₹{Number(q.NetAmount ?? 0).toLocaleString('en-IN')}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {q.Date ? String(q.Date).slice(0, 10) : '—'}
                                {q.Valid_Until ? ` · exp ${q.Valid_Until}` : ''}
                              </span>
                            </div>
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[10px] text-slate-500">
                                {q.Email_Sent ? 'Emailed to customer' : 'Saved (not emailed)'}
                              </span>
                              <button
                                type="button"
                                onClick={() => openRenewModal(selectedRenewal)}
                                className="text-[11px] font-semibold text-[#6222cc] hover:underline cursor-pointer"
                              >
                                Proceed to Renew →
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => router.push('/purchase-activation/invoices')}
                    className="w-full h-9 text-xs font-semibold gap-1.5 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Open Invoices
                  </Button>
                </div>
              )}

              {detailTab === 'payment' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-500 block">Primary Payment Method</span>
                      <span className="font-semibold text-slate-900 block text-sm mt-0.5">
                        {selectedRenewal.paymentMethod}
                      </span>
                    </div>
                    <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full flex items-center gap-1 font-medium">
                      <Check className="h-3 w-3" /> Active
                    </span>
                  </div>

                  {/* Record Renewal Payment Form (Temporary Manual Paid Flow) */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                        <CreditCard className="h-4 w-4 text-[#6222cc]" />
                        Mark Renewal as Paid
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-semibold">
                        Temp / Manual
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 -mt-1.5">
                      Payment gateway integration is on hold. Recording here marks the renewal as Paid and activates the next subscription period.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Amount (₹) *</label>
                        <Input
                          type="number"
                          min={1}
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          placeholder="0.00"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Payment Mode *</label>
                        <select
                          value={paymentMode}
                          onChange={(e) => setPaymentMode(e.target.value)}
                          className="w-full h-9 px-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-800"
                        >
                          {PAYMENT_MODE_OPTIONS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Transaction / Ref No.</label>
                        <Input
                          value={paymentTxnNo}
                          onChange={(e) => setPaymentTxnNo(e.target.value)}
                          placeholder="UTR / TXN ID"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Payment Date</label>
                        <Input
                          type="date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 block">Notes</label>
                      <Input
                        value={paymentNotes}
                        onChange={(e) => setPaymentNotes(e.target.value)}
                        placeholder="Optional payment remarks"
                        className="h-9 text-xs"
                      />
                    </div>
                    <Button
                      type="button"
                      disabled={isRecordingPayment}
                      onClick={handleRecordPayment}
                      className="w-full h-9 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isRecordingPayment ? 'Completing Renewal...' : 'Mark as Paid & Complete Renewal'}
                    </Button>
                  </div>

                  {paymentRecords.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-slate-700 block">Recent Renewal Payments</span>
                      <div className="max-h-40 overflow-y-auto space-y-2">
                        {paymentRecords.map((p: any, idx: number) => (
                          <div
                            key={p.id ?? idx}
                            className="p-3 rounded-xl border border-slate-200/70 bg-slate-50 flex items-center justify-between text-xs"
                          >
                            <div>
                              <div className="font-semibold text-slate-900">
                                ₹{Number(p.Amount ?? p.amount ?? p.paid_amount ?? 0).toLocaleString('en-IN')} •{' '}
                                {p.Payment_Mode || p.payment_mode || 'Online'}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {p.Transaction_No || p.transaction_no || p.Payment_Date || p.payment_date || 'Recorded'}
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                              {p.Status || p.status || 'Paid'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button
                    variant="outline"
                    onClick={() => router.push('/purchase-activation/payment-transactions')}
                    className="w-full h-9 text-xs font-semibold cursor-pointer"
                  >
                    View Payment Transactions
                  </Button>
                </div>
              )}

              {detailTab === 'reminders' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-medium text-slate-500 block">Billing Contact</span>
                      <span className="text-sm font-semibold text-slate-900 truncate block mt-0.5">
                        {renewalDetail?.reminders?.billing_email && renewalDetail.reminders.billing_email !== '—'
                          ? renewalDetail.reminders.billing_email
                          : selectedRenewal.billingEmail !== '—'
                            ? selectedRenewal.billingEmail
                            : 'No billing email on file'}
                      </span>
                    </div>
                    <div className="h-8 w-8 rounded-lg bg-purple-50 text-[#6222cc] flex items-center justify-center shrink-0">
                      <Mail className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Send Manual Reminder */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                      <Bell className="h-4 w-4 text-[#6222cc]" />
                      Send Reminder
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 block">Channel</label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'both', label: 'Email & In-App' },
                          { id: 'email', label: 'Email' },
                          { id: 'in_app', label: 'In-App' },
                        ].map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => setReminderChannel(ch.id as any)}
                            className={cn(
                              'h-8 rounded-lg text-xs font-semibold border transition-colors cursor-pointer',
                              reminderChannel === ch.id
                                ? 'bg-[#6222cc] text-white border-[#6222cc]'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            )}
                          >
                            {ch.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 block">Reminder Type</label>
                      <select
                        value={reminderType}
                        onChange={(e) => setReminderType(e.target.value)}
                        className="w-full h-9 px-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-800"
                      >
                        {REMINDER_TYPE_OPTIONS.map((rt) => (
                          <option key={rt.value} value={rt.value}>
                            {rt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {reminderChannel !== 'in_app' && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Recipient Email</label>
                        <Input
                          type="email"
                          value={reminderRecipientEmail}
                          onChange={(e) => setReminderRecipientEmail(e.target.value)}
                          placeholder="customer@company.com"
                          className="h-9 text-xs"
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 block">Subject</label>
                      <Input
                        value={reminderSubject}
                        onChange={(e) => setReminderSubject(e.target.value)}
                        placeholder={`Renewal Reminder: ${selectedRenewal.subscriptionNo}`}
                        className="h-9 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 block">Message</label>
                      <textarea
                        rows={4}
                        value={reminderMessage}
                        onChange={(e) => setReminderMessage(e.target.value)}
                        placeholder="Optional message for the customer"
                        className="w-full min-h-[96px] rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#6222cc] resize-y"
                      />
                    </div>

                    <Button
                      type="button"
                      disabled={isSendingReminder}
                      onClick={handleSendReminder}
                      className="w-full h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {isSendingReminder ? 'Sending Reminder...' : 'Send Reminder'}
                    </Button>
                  </div>

                  {/* Reminder History */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 text-xs">
                        Reminder History ({reminderLogs.length})
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400">Milestones: 30d, 15d, 7d, 3d, 1d</span>
                        {(isDetailLoading || isDetailFetching) && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                        )}
                      </div>
                    </div>
                    {reminderLogs.length === 0 ? (
                      <div className="py-5 px-3 rounded-xl bg-slate-50 border border-slate-200/70 text-center text-xs text-slate-500">
                        No reminders sent yet for {selectedRenewal.subscriptionNo}.
                      </div>
                    ) : (
                      <div className="max-h-56 overflow-y-auto space-y-2 pr-0.5">
                        {reminderLogs.map((log: any, idx: number) => {
                          const rType = String(
                            log.Reminder_Type || log.reminder_type || log.trigger_type || 'manual'
                          ).toLowerCase();
                          const rTypeLabelMap: Record<string, string> = {
                            manual: 'Manual',
                            '30_days': '30d Before',
                            '15_days': '15d Before',
                            '7_days': '7d Before',
                            '3_days': '3d Before',
                            '1_day': '1d Before',
                            overdue: 'Overdue',
                          };
                          const rTypeLabel = rTypeLabelMap[rType] || rType.replace(/_/g, ' ');
                          const isAuto = rType !== 'manual';
                          const channel = String(log.Channel || log.channel || 'email');
                          const recipient = String(log.Recipient_Email || log.recipient_email || '');
                          const statusText = String(log.Status || log.status || 'sent');
                          const timestamp =
                            log.Sent_At || log.sent_at || log.created_at || log.Created_Date || log.timestamp || '';

                          return (
                            <div
                              key={log.id ?? idx}
                              className="p-3 rounded-xl border border-slate-200/70 bg-slate-50 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize',
                                    isAuto
                                      ? 'bg-purple-100 text-[#6222cc]'
                                      : 'bg-blue-50 text-blue-700'
                                  )}
                                >
                                  {isAuto ? (
                                    <Clock className="h-3 w-3" />
                                  ) : (
                                    <User className="h-3 w-3" />
                                  )}
                                  {rTypeLabel}
                                </span>
                                <span
                                  className={cn(
                                    'px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize',
                                    statusText.toLowerCase() === 'sent' && 'bg-emerald-50 text-emerald-700',
                                    statusText.toLowerCase() === 'partial' && 'bg-amber-50 text-amber-700',
                                    statusText.toLowerCase() === 'failed' && 'bg-rose-50 text-rose-700',
                                    !['sent', 'partial', 'failed'].includes(statusText.toLowerCase()) && 'bg-slate-100 text-slate-700'
                                  )}
                                >
                                  {statusText}
                                </span>
                              </div>
                              {(log.subject || log.message || log.Subject || log.Message) && (
                                <div className="text-xs font-medium text-slate-800 line-clamp-2">
                                  {log.subject || log.Subject || log.message || log.Message}
                                </div>
                              )}
                              {(log.Error_Message || log.error_message) && (
                                <div className="text-[11px] text-amber-700 bg-amber-50/80 border border-amber-200/70 rounded px-2 py-1">
                                  {log.Error_Message || log.error_message}
                                </div>
                              )}
                              <div className="flex items-center justify-between text-[11px] text-slate-500 gap-2">
                                <span className="truncate">
                                  <span className="uppercase font-medium">{channel}</span>
                                  {recipient ? ` · ${recipient}` : ''}
                                </span>
                                <span className="shrink-0">{timestamp ? String(timestamp).slice(0, 19).replace('T', ' ') : '—'}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {detailTab === 'overview' && (
                <div className="pt-3 border-t border-slate-200 flex flex-col gap-2.5">
                  <Button
                    onClick={() => openRenewModal(selectedRenewal)}
                    disabled={isProcessingRenewal}
                    className="w-full h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isProcessingRenewal && 'animate-spin')} />
                    {isProcessingRenewal ? 'Processing...' : `Renew Now (${selectedRenewal.amount})`}
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      disabled={isSchedulingRenewal}
                      onClick={() => handleScheduleRenewal(selectedRenewal)}
                      className="h-9 text-xs font-semibold border-slate-200 hover:bg-slate-50 gap-1.5 cursor-pointer"
                    >
                      <CalendarCheck className="h-3.5 w-3.5 text-[#6222cc]" />
                      {isSchedulingRenewal ? 'Scheduling...' : 'Schedule Expiry'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => openModifyTermsModal(selectedRenewal)}
                      className="h-9 text-xs font-semibold border-slate-200 hover:bg-slate-50 gap-1.5 cursor-pointer"
                    >
                      <Sliders className="h-3.5 w-3.5 text-slate-600" />
                      Modify Terms
                    </Button>
                  </div>
                </div>
              )}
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

      {/* PROCESS / SCHEDULE RENEWAL DIALOG (Step 1: Review -> Step 2: Dummy Mark as Paid -> Step 3: Done) */}
      <Dialog
        open={Boolean(renewModalItem)}
        onOpenChange={(open) => {
          if (!open) {
            setRenewModalItem(null);
            setRenewStep('review');
            setRenewCompletedResult(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          {(() => {
            const calcMatches =
              renewModalItem &&
              renewalDetail?.subscription?.id &&
              String(renewalDetail.subscription.id) === renewModalItem.id;
            const calc = calcMatches ? renewalDetail?.calculation : null;
            const displayPayable = Number(calc?.net_amount ?? renewModalItem?.amountValue ?? 0);

            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <span>
                      {renewStep === 'review'
                        ? 'Manual Renewal — Review'
                        : renewStep === 'payment'
                          ? 'Temporary Payment Confirmation'
                          : 'Renewal Completed'}
                    </span>
                    {renewStep === 'payment' && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-semibold border border-amber-200">
                        Dummy / Paid
                      </span>
                    )}
                  </DialogTitle>
                  <DialogDescription>
                    {renewModalItem
                      ? `${renewModalItem.subscriptionNo} — ${renewModalItem.tenantName}`
                      : ''}
                  </DialogDescription>
                </DialogHeader>

                {/* Stepper indicator */}
                <div className="flex items-center gap-2 text-[11px] font-semibold pt-0.5">
                  {[
                    { id: 'review', label: '1. Review' },
                    { id: 'payment', label: '2. Mark Paid' },
                    { id: 'completed', label: '3. Done' },
                  ].map((s, idx) => {
                    const order = ['review', 'payment', 'completed'];
                    const activeIdx = order.indexOf(renewStep);
                    const done = idx < activeIdx;
                    const active = idx === activeIdx;
                    return (
                      <React.Fragment key={s.id}>
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full',
                            active && 'bg-[#6222cc] text-white',
                            done && 'bg-emerald-100 text-emerald-700',
                            !active && !done && 'bg-slate-100 text-slate-500'
                          )}
                        >
                          {s.label}
                        </span>
                        {idx < 2 && <span className="text-slate-300">→</span>}
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* STEP 1: REVIEW SUMMARY & BREAKDOWN */}
                {renewStep === 'review' && renewModalItem && (
                  <div className="space-y-3 py-2 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70 grid grid-cols-2 gap-2.5">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Plan / Cycle</span>
                        <span className="font-semibold text-slate-800">
                          {calc?.target_plan_name || renewModalItem.plan} ({calc?.billing_cycle || renewModalItem.cycle})
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Current Renewal Date</span>
                        <span className="font-semibold text-slate-800">{renewModalItem.expiryDate}</span>
                      </div>
                      {calc?.proposed_start_date && (
                        <>
                          <div>
                            <span className="text-[10px] text-slate-400 block">New Start Date</span>
                            <span className="font-mono font-semibold text-slate-800">
                              {calc.proposed_start_date}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">New End Date</span>
                            <span className="font-mono font-semibold text-slate-800">
                              {calc.proposed_end_date || '—'}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="p-3 rounded-lg border border-slate-200/80 bg-white space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-700 pb-1 border-b border-slate-100">
                        Renewal Amount Breakdown
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Plan Base</span>
                        <span>₹{Number(calc?.plan_base_amount ?? renewModalItem.amountValue).toLocaleString('en-IN')}</span>
                      </div>
                      {Number(calc?.addons_amount ?? 0) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>+ Add-ons</span>
                          <span>₹{Number(calc.addons_amount).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      {Number(calc?.users_amount ?? 0) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>+ Extra Users</span>
                          <span>₹{Number(calc.users_amount).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      {Number(calc?.storage_amount ?? 0) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>+ Extra Storage</span>
                          <span>₹{Number(calc.storage_amount).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      {Number(calc?.server_cost ?? 0) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>+ Server Cost</span>
                          <span>₹{Number(calc.server_cost).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      {Number(calc?.operation_cost ?? 0) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>+ Operation Cost</span>
                          <span>₹{Number(calc.operation_cost).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      {Number(calc?.discount_amount ?? 0) > 0 && (
                        <div className="flex justify-between text-emerald-700">
                          <span>− Discount</span>
                          <span>−₹{Number(calc.discount_amount).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      {Number(calc?.tax_amount ?? 0) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>+ Tax ({calc?.tax_percentage ?? 0}%)</span>
                          <span>₹{Number(calc.tax_amount).toLocaleString('en-IN')}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                        <span>Total Payable</span>
                        <span className="text-[#6222cc] text-sm">
                          ₹{displayPayable.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: TEMPORARY PAYMENT CONFIRMATION (DUMMY MARK AS PAID) */}
                {renewStep === 'payment' && renewModalItem && (
                  <div className="space-y-3 py-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                      <strong>Temporary manual flow:</strong> Payment gateway integration is currently on hold. Confirm below to mark this renewal as <strong>Paid</strong> and activate the next subscription period.
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">Amount Paid (₹) *</label>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={renewPaidAmount}
                          onChange={(e) => setRenewPaidAmount(e.target.value)}
                          className="h-8 text-xs font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">Payment Mode *</label>
                        <select
                          value={renewPaymentMode}
                          onChange={(e) => setRenewPaymentMode(e.target.value)}
                          className="w-full h-8 px-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-700"
                        >
                          {PAYMENT_MODE_OPTIONS.map((mode) => (
                            <option key={mode} value={mode}>
                              {mode}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">Reference / TXN No.</label>
                        <Input
                          value={renewTxnNo}
                          onChange={(e) => setRenewTxnNo(e.target.value)}
                          placeholder="DEMO-PAY-..."
                          className="h-8 text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">Payment Date</label>
                        <Input
                          type="date"
                          value={renewPayDate}
                          onChange={(e) => setRenewPayDate(e.target.value)}
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Remarks (Optional)</label>
                      <Input
                        value={renewRemarks}
                        onChange={(e) => setRenewRemarks(e.target.value)}
                        placeholder="Manual renewal notes..."
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                )}

                {/* STEP 3: COMPLETED CONFIRMATION */}
                {renewStep === 'completed' && renewCompletedResult && (
                  <div className="space-y-3 py-2 text-xs">
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-emerald-900 text-sm">
                          Payment Marked as Paid!
                        </div>
                        <div className="text-emerald-800 mt-0.5">
                          {renewCompletedResult.oldSubNo} has been renewed to{' '}
                          <span className="font-mono font-bold">{renewCompletedResult.newSubNo || 'new subscription'}</span>.
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70 space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-500">New Subscription</span>
                        <span className="font-mono font-bold text-[#6222cc]">
                          {renewCompletedResult.newSubNo || '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Invoice No.</span>
                        <span className="font-mono font-semibold text-slate-800">
                          {renewCompletedResult.invoiceNo || '—'} (Paid)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Payment Ref</span>
                        <span className="font-mono font-semibold text-slate-800">
                          {renewCompletedResult.txRef}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Amount Paid</span>
                        <span className="font-bold text-emerald-700">
                          ₹{Number(renewCompletedResult.amountPaid || 0).toLocaleString('en-IN')} ({renewCompletedResult.paymentMode})
                        </span>
                      </div>
                      {renewCompletedResult.startDate && (
                        <div className="flex justify-between">
                          <span className="text-slate-500">New Validity</span>
                          <span className="font-mono font-semibold text-slate-800">
                            {renewCompletedResult.startDate} → {renewCompletedResult.endDate || '—'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <DialogFooter className="flex-col sm:flex-row gap-2">
                  {renewStep === 'review' && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isSchedulingRenewal || isProcessingRenewal || !renewModalItem}
                        onClick={() => renewModalItem && handleScheduleRenewal(renewModalItem)}
                        className="text-xs h-8 gap-1 cursor-pointer"
                      >
                        <CalendarCheck className="h-3.5 w-3.5 text-[#6222cc]" />
                        {isSchedulingRenewal ? 'Scheduling...' : 'Schedule for Expiry Date'}
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          setRenewPaidAmount(String(displayPayable));
                          setRenewStep('payment');
                        }}
                        className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8 gap-1 cursor-pointer"
                      >
                        Proceed to Payment →
                      </Button>
                    </>
                  )}
                  {renewStep === 'payment' && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isProcessingRenewal}
                        onClick={() => setRenewStep('review')}
                        className="text-xs h-8 cursor-pointer"
                      >
                        ← Back
                      </Button>
                      <Button
                        type="button"
                        disabled={isProcessingRenewal}
                        onClick={handleConfirmRenewNow}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isProcessingRenewal
                          ? 'Processing...'
                          : `Mark as Paid & Complete (₹${Number(renewPaidAmount || 0).toLocaleString('en-IN')})`}
                      </Button>
                    </>
                  )}
                  {renewStep === 'completed' && (
                    <Button
                      type="button"
                      onClick={() => {
                        if (renewCompletedResult?.newSubId) {
                          setSelectedRenewalId(renewCompletedResult.newSubId);
                        }
                        setRenewModalItem(null);
                        setRenewStep('review');
                        setRenewCompletedResult(null);
                      }}
                      className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8 cursor-pointer"
                    >
                      Done &amp; View New Subscription
                    </Button>
                  )}
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* BATCH RENEWAL DIALOG (RenewalBatchProcess) */}
      <Dialog open={batchModalOpen} onOpenChange={(open) => !open && setBatchModalOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Process Batch Renewals</DialogTitle>
            <DialogDescription>
              Renew {selectedRowIds.length} selected subscription(s) in a single batch.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="max-h-28 overflow-y-auto p-2 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
              {renewals
                .filter((r) => selectedRowIds.includes(r.id))
                .map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#6222cc]">
                      {r.subscriptionNo} <span className="text-slate-600 font-normal">— {r.tenantName}</span>
                    </span>
                    <span className="font-semibold text-slate-800">{r.amount}</span>
                  </div>
                ))}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Payment Mode *</label>
              <select
                value={batchPaymentMode}
                onChange={(e) => setBatchPaymentMode(e.target.value)}
                className="w-full h-8 px-2.5 bg-white border border-slate-200 rounded-md text-xs text-slate-700"
              >
                {PAYMENT_MODE_OPTIONS.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Batch Remarks (Optional)</label>
              <Input
                value={batchRemarks}
                onChange={(e) => setBatchRemarks(e.target.value)}
                placeholder="Batch renewal notes..."
                className="h-8 text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBatchModalOpen(false)} className="text-xs h-8">
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isBatchProcessing}
              onClick={handleConfirmBatchRenewals}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8 cursor-pointer"
            >
              {isBatchProcessing ? 'Processing...' : `Confirm Batch (${selectedRowIds.length})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODIFY RENEWAL TERMS DIALOG (RenewalModifyTerms) */}
      <Dialog open={modifyTermsOpen} onOpenChange={(open) => !open && setModifyTermsOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Modify Renewal Terms</DialogTitle>
            <DialogDescription>
              {selectedRenewal
                ? `${selectedRenewal.subscriptionNo} — ${selectedRenewal.tenantName}`
                : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Plan</label>
                <select
                  value={termsPlanId}
                  onChange={(e) => setTermsPlanId(e.target.value)}
                  className="w-full h-8 px-2 bg-white border border-slate-200 rounded-md text-xs text-slate-700"
                >
                  <option value="">Keep Current ({selectedRenewal?.plan})</option>
                  {planOptions.map((p: any) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.Plan_Name || p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Billing Cycle</label>
                <select
                  value={termsCycle}
                  onChange={(e) => setTermsCycle(e.target.value as 'Monthly' | 'Yearly')}
                  className="w-full h-8 px-2 bg-white border border-slate-200 rounded-md text-xs text-slate-700"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Yearly">Annual / Yearly</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Users</label>
                <Input
                  type="number"
                  min={1}
                  value={termsUsers}
                  onChange={(e) => setTermsUsers(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Storage (GB)</label>
                <Input
                  type="number"
                  min={1}
                  value={termsStorage}
                  onChange={(e) => setTermsStorage(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Amount (₹)</label>
                <Input
                  type="number"
                  min={0}
                  value={termsAmount}
                  onChange={(e) => setTermsAmount(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={termsAutoRenew}
                onChange={(e) => setTermsAutoRenew(e.target.checked)}
                className="rounded border-slate-300 accent-[#6222cc] h-3.5 w-3.5"
              />
              <span className="font-medium">Enable Auto-Renewal on updated terms</span>
            </label>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Remarks</label>
              <Input
                value={termsRemarks}
                onChange={(e) => setTermsRemarks(e.target.value)}
                placeholder="Reason for modifying renewal terms..."
                className="h-8 text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setModifyTermsOpen(false)} className="text-xs h-8">
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isModifyingTerms}
              onClick={handleConfirmModifyTerms}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8 cursor-pointer"
            >
              {isModifyingTerms ? 'Saving...' : 'Save Terms'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
