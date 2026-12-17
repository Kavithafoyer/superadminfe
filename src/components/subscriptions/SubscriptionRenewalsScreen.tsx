'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useGetSubscriptionsListQuery,
  useGetRenewalDueListQuery,
  useGetRenewalDashboardAnalyticsQuery,
  useGetProductMasterLookupsQuery,
  useFilterPlansQuery,
  useUpdateSubscriptionAutoRenewalMutation,
  useGetSubscriptionUsageOverviewQuery,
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
  cycle: 'Monthly' | 'Annual';
  expiryDate: string;
  daysRemaining: number;
  amountValue: number;
  amount: string;
  noOfUsers?: number;
  storageSize?: number;
  autoRenew: boolean;
  isTrial: boolean;
  rawStatus: string;
  status: 'Upcoming' | 'Due Soon' | 'Overdue' | 'Processing' | 'Grace Period';
  paymentMethod: string;
  billingEmail: string;
  lastReminderSent?: string;
}

const PAYMENT_MODE_OPTIONS = [
  'Online',
  'Auto-Debit',
  'Razorpay (UPI)',
  'Bank Transfer',
  'Card',
  'Cheque',
  'Cash',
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

  // Manual / Scheduled Renewal Modal State
  const [renewModalItem, setRenewModalItem] = useState<RenewalItem | null>(null);
  const [renewPaymentMode, setRenewPaymentMode] = useState('Online');
  const [renewRemarks, setRenewRemarks] = useState('');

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
  const [quoteDiscount, setQuoteDiscount] = useState('0');
  const [quoteTax, setQuoteTax] = useState('0');
  const [quoteValidDays, setQuoteValidDays] = useState('15');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteSendEmail, setQuoteSendEmail] = useState(false);
  const [lastGeneratedQuote, setLastGeneratedQuote] = useState<any>(null);

  // Payment Sub-Tab State
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Online');
  const [paymentTxnNo, setPaymentTxnNo] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentNotes, setPaymentNotes] = useState('');

  // Reminders Sub-Tab State
  const [reminderChannel, setReminderChannel] = useState<'both' | 'email' | 'in_app'>('both');
  const [reminderSubject, setReminderSubject] = useState('');
  const [reminderMessage, setReminderMessage] = useState('');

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
  const { refetch: refetchRenewalAnalytics } = useGetRenewalDashboardAnalyticsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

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
      const prevSub = row.previous_subscription ?? row.Previous_Subscription ?? null;
      const prevSubLabel =
        prevSub && typeof prevSub === 'object'
          ? prevSub.Subscription_Id || (prevSub.id ? `SUB-${prevSub.id}` : null)
          : prevSub
            ? String(prevSub)
            : null;

      return {
        id: String(row.id ?? idx),
        subscriptionNo: row.Subscription_Id || `SUB-${row.id}`,
        previousSubscription: prevSubLabel,
        tenantName: row.Customer_Name || 'Valued Customer',
        tenantCode: `TEN-${row.Customer_Id || row.id}`,
        product: row.Product_Name || 'Global',
        productColor: 'bg-purple-100 text-purple-800',
        plan: row.Plan_Name || 'Standard',
        planId: typeof row.Plan_Id === 'object' ? row.Plan_Id?.id : row.Plan_Id,
        cycle,
        expiryDate: endDate,
        daysRemaining,
        amountValue: amountNum,
        amount: `₹${amountNum.toLocaleString('en-IN')}`,
        noOfUsers: Number(row.No_Of_Users ?? row.Base_Users ?? 0) || undefined,
        storageSize: Number(row.Basestorage_Size ?? row.Storage_Limit_GB ?? 0) || undefined,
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
    refetch: refetchUsageOverview,
  } = useGetSubscriptionUsageOverviewQuery(
    { Subscription_Id: selectedNumericId },
    { skip: !selectedNumericId, refetchOnMountOrArgChange: true }
  );

  const {
    data: renewalDetail,
    isLoading: isDetailLoading,
    isFetching: isDetailFetching,
    refetch: refetchRenewalDetail,
  } = useGetRenewalDetailQuery(
    { id: selectedNumericId },
    { skip: !selectedNumericId, refetchOnMountOrArgChange: true }
  );

  useEffect(() => {
    setLastGeneratedQuote(null);
    if (selectedRenewal) {
      setPaymentAmount(String(selectedRenewal.amountValue || ''));
    }
  }, [selectedRenewal?.id]);

  const reminderLogs: any[] = useMemo(() => {
    const raw =
      renewalDetail?.reminders?.logs ??
      renewalDetail?.Data?.reminders?.logs ??
      renewalDetail?.reminder_logs;
    return Array.isArray(raw) ? raw : [];
  }, [renewalDetail]);

  const activeQuote = useMemo(() => {
    return (
      lastGeneratedQuote ||
      renewalDetail?.quote ||
      renewalDetail?.Data?.quote ||
      renewalDetail?.invoice ||
      null
    );
  }, [lastGeneratedQuote, renewalDetail]);

  const usageSummary = useMemo(() => {
    const root = usageOverviewData?.Data ?? usageOverviewData?.data ?? usageOverviewData ?? {};
    const detailUsage = renewalDetail?.usage ?? renewalDetail?.Data?.usage ?? {};
    const userUsage = root?.User_Usage ?? detailUsage?.User_Usage ?? {};
    const storageUsage = root?.Storage_Usage ?? detailUsage?.Storage_Usage ?? {};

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
  }, [usageOverviewData, renewalDetail]);

  const paymentRecords: any[] = useMemo(() => {
    const raw =
      renewalDetail?.payments ??
      renewalDetail?.Data?.payments ??
      renewalDetail?.payment_history ??
      (renewalDetail?.payment ? [renewalDetail.payment] : []);
    return Array.isArray(raw) ? raw : [];
  }, [renewalDetail]);

  const refreshAllRenewalData = () => {
    refetchSubscriptions();
    refetchRenewalDues();
    refetchRenewalAnalytics();
    if (selectedNumericId) {
      refetchRenewalDetail();
      refetchUsageOverview();
    }
  };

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

  const openRenewModal = (item: RenewalItem) => {
    setSelectedRenewalId(item.id);
    setRenewPaymentMode(
      item.paymentMethod && item.paymentMethod !== 'Configured Gateway'
        ? item.paymentMethod
        : 'Online'
    );
    setRenewRemarks('');
    setRenewModalItem(item);
  };

  const handleConfirmRenewNow = async () => {
    if (!renewModalItem) return;
    const numericId = /^\d+$/.test(renewModalItem.id) ? Number(renewModalItem.id) : 0;
    if (!numericId) return;
    try {
      const res: any = await processRenewal({
        Subscription_Id: numericId,
        id: numericId,
        Payment_Mode: renewPaymentMode,
        Remarks: renewRemarks.trim() || undefined,
      }).unwrap();
      const payload = res?.Data ?? res?.data ?? res;
      const newSub = payload?.new_subscription ?? payload?.subscription ?? payload;
      const newSubNo = newSub?.Subscription_Id || newSub?.subscription_no || '';
      const newSubId = newSub?.id ? String(newSub.id) : '';
      toast.success(
        newSubNo
          ? `Renewed ${renewModalItem.subscriptionNo} → ${newSubNo}`
          : res?.Message || res?.message || `Renewal processed for ${renewModalItem.subscriptionNo}`
      );
      setRenewModalItem(null);
      setRenewRemarks('');
      if (newSubId) {
        setSelectedRenewalId(newSubId);
      }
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
    try {
      const res: any = await generateRenewalQuote({
        Subscription_Id: selectedNumericId,
        id: selectedNumericId,
        Discount_Amount: Number(quoteDiscount) || 0,
        Tax_Amount: Number(quoteTax) || 0,
        Valid_Days: Math.max(1, Number(quoteValidDays) || 15),
        Remarks: quoteNotes.trim() || undefined,
        Send_Email: quoteSendEmail,
      }).unwrap();
      const payload = res?.Data ?? res?.data ?? res;
      setLastGeneratedQuote(payload?.quote ?? payload);
      toast.success(
        res?.Message || res?.message || `Renewal quote generated for ${selectedRenewal.subscriptionNo}`
      );
      refreshAllRenewalData();
    } catch (err: any) {
      toast.error(extractApiError(err, 'Failed to generate renewal quote'));
    }
  };

  const handleRecordPayment = async () => {
    if (!selectedNumericId || !selectedRenewal) return;
    const amt = Number(paymentAmount);
    if (!amt || amt <= 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }
    try {
      const res: any = await recordRenewalPayment({
        Subscription_Id: selectedNumericId,
        id: selectedNumericId,
        Amount: amt,
        Payment_Mode: paymentMode,
        Transaction_No: paymentTxnNo.trim() || undefined,
        Payment_Date: paymentDate || undefined,
        Remarks: paymentNotes.trim() || undefined,
      }).unwrap();
      toast.success(
        res?.Message || res?.message || `Renewal payment recorded for ${selectedRenewal.subscriptionNo}`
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
        Subject: reminderSubject.trim() || undefined,
        Message: reminderMessage.trim() || undefined,
      }).unwrap();
      const delivery = res?.Data?.Status;
      if (delivery !== 'sent') {
        toast.error(delivery === 'partial'
          ? 'Reminder delivered on one channel only. Check the reminder log.'
          : 'Reminder delivery could not be confirmed. Check the reminder log.');
        refetchRenewalDetail();
        return;
      }
      toast.success('Reminder sent for ' + selectedRenewal.subscriptionNo);
      setReminderSubject('');
      setReminderMessage('');
      refetchRenewalDetail();
      refetchSubscriptions();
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

            <div className="bg-slate-50/75 border-t border-slate-200 px-4 py-2.5 flex items-center justify-between text-xs text-slate-500">
              <div>Showing {filteredRenewals.length} of {renewals.length} renewal records</div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: RENEWAL, USAGE & TRIAL DETAILS PANEL */}
        <div className="w-full lg:w-[400px] xl:w-[440px] bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5 shrink-0">
          {!selectedRenewal ? (
            <div className="py-12 text-center text-sm text-slate-500">
              {isBusy ? 'Loading renewal details...' : 'Select a subscription to inspect renewal, usage, and trial controls.'}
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
                        selectedRenewal.status === 'Due Soon' && 'bg-amber-50 text-amber-700',
                        selectedRenewal.status === 'Processing' && 'bg-blue-50 text-[#6222cc]',
                        selectedRenewal.status === 'Overdue' && 'bg-rose-50 text-rose-700'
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
                  { id: 'invoice', label: 'Quote' },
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
                        {renewalDetail?.overview?.end_date ||
                          renewalDetail?.subscription?.end_date ||
                          selectedRenewal.expiryDate}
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
                    {(selectedRenewal.previousSubscription || renewalDetail?.overview?.previous_subscription) && (
                      <div className="col-span-2 pt-2.5 border-t border-slate-200/80 flex items-center justify-between text-xs">
                        <span className="text-slate-500">Previous Subscription</span>
                        <span className="font-semibold text-[#6222cc]">
                          {selectedRenewal.previousSubscription ||
                            String(renewalDetail?.overview?.previous_subscription)}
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
                  {isUsageLoading || isUsageFetching ? (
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

              {detailTab === 'invoice' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2 text-sm">
                    {activeQuote && (
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                        <span className="font-semibold text-slate-800 text-xs">
                          {activeQuote.quote_no || activeQuote.Quote_No || activeQuote.Invoice_Id || 'Latest Quote'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-[#6222cc] text-[11px] font-semibold">
                          {activeQuote.status || activeQuote.Status || 'Generated'}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Base Plan Fee ({selectedRenewal.plan})</span>
                      <span className="font-semibold text-slate-900">
                        {activeQuote?.base_amount !== undefined
                          ? `₹${Number(activeQuote.base_amount).toLocaleString('en-IN')}`
                          : selectedRenewal.amount}
                      </span>
                    </div>
                    {Number(activeQuote?.discount_amount ?? activeQuote?.Discount_Amount ?? 0) > 0 && (
                      <div className="flex justify-between text-xs text-emerald-600">
                        <span>Discount</span>
                        <span>-₹{Number(activeQuote?.discount_amount ?? activeQuote?.Discount_Amount).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    {Number(activeQuote?.tax_amount ?? activeQuote?.Tax_Amount ?? 0) > 0 && (
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>Tax</span>
                        <span>₹{Number(activeQuote?.tax_amount ?? activeQuote?.Tax_Amount).toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900">
                      <span>Total Renewal</span>
                      <span className="text-[#6222cc]">
                        {activeQuote?.total_amount !== undefined || activeQuote?.NetAmount !== undefined
                          ? `₹${Number(activeQuote.total_amount ?? activeQuote.NetAmount).toLocaleString('en-IN')}`
                          : selectedRenewal.amount}
                      </span>
                    </div>
                    {(activeQuote?.valid_until || activeQuote?.Valid_Until) && (
                      <div className="text-xs text-slate-500">
                        Valid until: {activeQuote.valid_until || activeQuote.Valid_Until}
                      </div>
                    )}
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
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600 block">Tax (₹)</label>
                        <Input
                          type="number"
                          min={0}
                          value={quoteTax}
                          onChange={(e) => setQuoteTax(e.target.value)}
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
                    <Button
                      type="button"
                      disabled={isGeneratingQuote}
                      onClick={handleGenerateQuote}
                      className="w-full h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {isGeneratingQuote ? 'Generating Quote...' : 'Generate Quote'}
                    </Button>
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

                  {/* Record Renewal Payment Form */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                      <CreditCard className="h-4 w-4 text-[#6222cc]" />
                      Record Renewal Payment
                    </div>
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
                      className="w-full h-9 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs font-semibold gap-1.5 cursor-pointer"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {isRecordingPayment ? 'Recording...' : 'Record Payment'}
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
                      <Input
                        value={reminderMessage}
                        onChange={(e) => setReminderMessage(e.target.value)}
                        placeholder="Optional message for the customer"
                        className="h-9 text-xs"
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
                      {(isDetailLoading || isDetailFetching) && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                      )}
                    </div>
                    {reminderLogs.length === 0 ? (
                      <div className="py-5 px-3 rounded-xl bg-slate-50 border border-slate-200/70 text-center text-xs text-slate-500">
                        No reminders sent yet for {selectedRenewal.subscriptionNo}.
                      </div>
                    ) : (
                      <div className="max-h-56 overflow-y-auto space-y-2 pr-0.5">
                        {reminderLogs.map((log: any, idx: number) => {
                          const sourceStr = String(
                            log.source || log.trigger_type || log.reminder_type || ''
                          ).toLowerCase();
                          const isAuto =
                            Boolean(log.is_automated) ||
                            sourceStr.includes('celery') ||
                            sourceStr.includes('auto') ||
                            sourceStr.includes('scheduled') ||
                            (log.days_before !== undefined && log.days_before !== null);
                          const channel = String(log.channel || log.Channel || 'email');
                          const statusText = String(log.status || log.Status || 'sent');
                          const timestamp =
                            log.sent_at || log.created_at || log.Created_Date || log.timestamp || '';
                          const daysBadge =
                            log.days_before !== undefined && log.days_before !== null
                              ? Number(log.days_before) < 0
                                ? `${Math.abs(Number(log.days_before))}d overdue`
                                : `${log.days_before}d before`
                              : null;

                          return (
                            <div
                              key={log.id ?? idx}
                              className="p-3 rounded-xl border border-slate-200/70 bg-slate-50 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold',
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
                                  {isAuto ? 'Scheduled' : 'Manual'}
                                  {daysBadge ? ` • ${daysBadge}` : ''}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold capitalize">
                                  {statusText}
                                </span>
                              </div>
                              {(log.subject || log.message || log.Subject || log.Message) && (
                                <div className="text-xs font-medium text-slate-800 line-clamp-2">
                                  {log.subject || log.Subject || log.message || log.Message}
                                </div>
                              )}
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span className="uppercase font-medium">{channel}</span>
                                <span>{timestamp ? String(timestamp).slice(0, 19).replace('T', ' ') : '—'}</span>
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

      {/* PROCESS / SCHEDULE RENEWAL DIALOG (RenewalProcess / ScheduleSubscriptionRenewal) */}
      <Dialog open={Boolean(renewModalItem)} onOpenChange={(open) => !open && setRenewModalItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Process Subscription Renewal</DialogTitle>
            <DialogDescription>
              {renewModalItem
                ? `${renewModalItem.subscriptionNo} — ${renewModalItem.tenantName} (${renewModalItem.amount})`
                : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            {renewModalItem && (
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-400 block">Plan / Cycle</span>
                  <span className="font-semibold text-slate-800">
                    {renewModalItem.plan} ({renewModalItem.cycle})
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Current Expiry</span>
                  <span className="font-semibold text-slate-800">{renewModalItem.expiryDate}</span>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Payment Mode</label>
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

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Remarks (Optional)</label>
              <Input
                value={renewRemarks}
                onChange={(e) => setRenewRemarks(e.target.value)}
                placeholder="Manual renewal notes or payment reference..."
                className="h-8 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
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
              disabled={isProcessingRenewal || isSchedulingRenewal}
              onClick={handleConfirmRenewNow}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8 gap-1 cursor-pointer"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isProcessingRenewal && 'animate-spin')} />
              {isProcessingRenewal ? 'Renewing...' : `Renew Now (${renewModalItem?.amount ?? ''})`}
            </Button>
          </DialogFooter>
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
