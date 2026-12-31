'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  Loader2,
  Mail,
  Paperclip,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useCreateInvoiceMutation,
  useCreateRenewalMutation,
  useDeleteRenewalMutation,
  useGetAccountFullListQuery,
  useGetInvoiceFullListQuery,
  useGetPlansListQuery,
  useGetRenewalDueListQuery,
  useGetUserMailConfigurationQuery,
  usePatchRenewalMutation,
  useSendAddonApprovalMailMutation,
  useSendCRMRazorpayFeeMailMutation,
  useUpdateRenewalPaymentMutation,
  useUpdateRenewalMutation,
  type InvoiceRecord,
  type RenewalDueRecord,
} from '@/service/api/superAdminService';
import { cn } from '@/lib/utils';
import {
  requestCardClass,
  RequestModuleHeader,
  RequestPagination,
  requestTableClass,
} from './RequestModuleShared';
import { RenewalActionsPanel } from './RenewalActionsPanel';

function getCurrentUserId(): string {
  if (typeof window === 'undefined') return '';
  const direct = localStorage.getItem('UserId') || localStorage.getItem('userId');
  if (direct && direct !== 'null' && direct !== 'undefined') return direct;
  try {
    const raw = localStorage.getItem('UserDetails') || localStorage.getItem('userData');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.id) return String(parsed.id);
    }
  } catch {
    // ignore invalid JSON
  }
  return '';
}

function getCustomerNumericId(rec: RenewalDueRecord): string {
  const raw = rec.Customer_Id;
  if (raw && typeof raw === 'object') {
    return raw.id != null ? String(raw.id) : '';
  }
  if (raw != null && /^\d+$/.test(String(raw))) {
    return String(raw);
  }
  return '';
}

function getCustomerName(rec: RenewalDueRecord): string {
  if (rec.Customer_Name && String(rec.Customer_Name).trim()) {
    return String(rec.Customer_Name).trim();
  }
  if (rec.Customer_Id && typeof rec.Customer_Id === 'object') {
    return (
      rec.Customer_Id.Organization_Name ||
      rec.Customer_Id.Contact_Name ||
      rec.Customer_Id.Account_Name ||
      '—'
    );
  }
  return '—';
}

function getCustomerContactName(rec: RenewalDueRecord): string {
  if (rec.Customer_Id && typeof rec.Customer_Id === 'object') {
    return rec.Customer_Id.Contact_Name || rec.Customer_Id.Organization_Name || getCustomerName(rec);
  }
  return getCustomerName(rec);
}

function getCustomerEmail(rec: RenewalDueRecord): string {
  if (rec.Customer_Id && typeof rec.Customer_Id === 'object') {
    return String(rec.Customer_Id.Mail || rec.Customer_Id.email || rec.Customer_Id.Email || '').trim();
  }
  return '';
}

function getPlanNumericId(rec: RenewalDueRecord): string {
  const raw = rec.RequestedPlan_Id;
  if (raw && typeof raw === 'object') {
    return raw.id != null ? String(raw.id) : '';
  }
  if (raw != null && /^\d+$/.test(String(raw))) {
    return String(raw);
  }
  return '';
}

function getPlanName(rec: RenewalDueRecord): string {
  if (rec.Plan_Name && String(rec.Plan_Name).trim()) return String(rec.Plan_Name).trim();
  if (rec.RequestedPlan_Id && typeof rec.RequestedPlan_Id === 'object') {
    return rec.RequestedPlan_Id.Plan_Name || '—';
  }
  if (rec.Customer_Id && typeof rec.Customer_Id === 'object' && rec.Customer_Id.Subscribed_Plan) {
    return String(rec.Customer_Id.Subscribed_Plan);
  }
  return '—';
}

function getInvoiceObject(rec: RenewalDueRecord): Record<string, any> | null {
  return rec.Invoice_id && typeof rec.Invoice_id === 'object' ? rec.Invoice_id : null;
}

function getInvoiceNumericId(rec: RenewalDueRecord): string {
  const obj = getInvoiceObject(rec);
  if (obj?.id != null) return String(obj.id);
  if (rec.Invoice_id != null && /^\d+$/.test(String(rec.Invoice_id))) {
    return String(rec.Invoice_id);
  }
  return '';
}

function getInvoiceCode(rec: RenewalDueRecord): string {
  const obj = getInvoiceObject(rec);
  if (obj?.Invoice_Id) return String(obj.Invoice_Id);
  if (obj?.id != null) return `#${obj.id}`;
  return '';
}

function getSubscriptionObject(rec: RenewalDueRecord): Record<string, any> | null {
  return (
    (rec.new_Subscription_id && typeof rec.new_Subscription_id === 'object' && rec.new_Subscription_id) ||
    (rec.old_Subscription_id && typeof rec.old_Subscription_id === 'object' && rec.old_Subscription_id) ||
    null
  );
}

function getSubscriptionCode(rec: RenewalDueRecord): string {
  const sub = getSubscriptionObject(rec);
  if (sub?.Subscription_Id) return String(sub.Subscription_Id);
  if (sub?.Subscription_Name) return String(sub.Subscription_Name);
  return '—';
}

function getOrganizationNumericId(rec: RenewalDueRecord): number {
  const invObj = getInvoiceObject(rec);
  const subObj = getSubscriptionObject(rec);
  const accObj = rec.Customer_Id && typeof rec.Customer_Id === 'object' ? rec.Customer_Id : null;
  const raw =
    invObj?.Organization_Id?.id ??
    invObj?.Organization_Id ??
    subObj?.Organization_Id?.id ??
    subObj?.Organization_Id ??
    accObj?.Organization_Id?.id ??
    accObj?.Organization_Id ??
    (typeof window !== 'undefined' ? localStorage.getItem('OrganizationId') : null) ??
    1;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : 1;
}

function getRenewalDueDate(rec: RenewalDueRecord): string {
  const raw = rec.RenewalDate || rec.Renewal_Due_Date || '';
  if (!raw) return '';
  return String(raw).slice(0, 10);
}

function getRenewalAmount(rec: RenewalDueRecord): number {
  const val = rec.RenewalAmount ?? rec.PlanNetAmount ?? rec.Total_Amount ?? rec.PlangrossAmount ?? 0;
  const num = Number(val);
  return Number.isFinite(num) ? num : 0;
}

function getCurrencySymbol(rec: RenewalDueRecord): string {
  return String(rec.Currency || 'INR').toUpperCase() === 'USD' ? '$' : '₹';
}

function formatMoney(amount: number, currencySymbol = '₹'): string {
  return `${currencySymbol}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateLabel(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isRenewalPaid(rec: RenewalDueRecord): boolean {
  const invObj = getInvoiceObject(rec);
  const payStatus = String(rec.Payment_Status || '').trim().toLowerCase();
  const invStatus = String(invObj?.Payment_Status || '').trim().toLowerCase();
  return payStatus === 'paid' || payStatus === 'success' || invStatus === 'paid';
}

function getProformaNumericId(rec: RenewalDueRecord): string {
  const raw = rec.proformaInvoice_id;
  if (raw && typeof raw === 'object') {
    return raw.id != null ? String(raw.id) : '';
  }
  if (raw != null && /^\d+$/.test(String(raw))) {
    return String(raw);
  }
  return '';
}

function getPaymentObject(rec: RenewalDueRecord): Record<string, any> | null {
  return rec.Payment_id && typeof rec.Payment_id === 'object' ? rec.Payment_id : null;
}

interface RenewalFormState {
  Renewal_Id: string;
  Customer_Id: string;
  Customer_Name: string;
  RequestedPlan_Id: string;
  Producttype: string;
  Renewal_Due_Date: string;
  Billing_Cycle: string;
  PlangrossAmount: string;
  PlanTaxAmount: string;
  PlanNetAmount: string;
  Payment_Status: string;
  Renewal_Status: string;
}

const initialFormState: RenewalFormState = {
  Renewal_Id: '',
  Customer_Id: '',
  Customer_Name: '',
  RequestedPlan_Id: '',
  Producttype: '',
  Renewal_Due_Date: '',
  Billing_Cycle: 'Yearly',
  PlangrossAmount: '',
  PlanTaxAmount: '0',
  PlanNetAmount: '',
  Payment_Status: 'pending',
  Renewal_Status: 'pending',
};

export function RenewalScreen() {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'edit'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'due' | 'paid'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<RenewalDueRecord | null>(null);
  const [formData, setFormData] = useState<RenewalFormState>(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Razorpay Payment Mail Panel State
  const [mailRecord, setMailRecord] = useState<RenewalDueRecord | null>(null);
  const [mailUserId, setMailUserId] = useState('');
  const [mailInvoiceId, setMailInvoiceId] = useState('');
  const [mailWebsiteUrl, setMailWebsiteUrl] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [mailAttachment, setMailAttachment] = useState<File | null>(null);
  const [mailError, setMailError] = useState('');
  const [mailPaymentLink, setMailPaymentLink] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const {
    data: renewalsData = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetRenewalDueListQuery(
    {
      search: debouncedSearch || undefined,
      pageSize: 500,
    },
    {
      refetchOnMountOrArgChange: true,
      pollingInterval: 15000,
      skipPollingIfUnfocused: true,
    }
  );

  // Track paid renewal IDs so auto-polling alerts the team the moment a DUE row turns PAID
  const paidIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (isLoading || renewalsData.length === 0) return;
    const currentPaid = new Set<string>();
    const newlyPaid: RenewalDueRecord[] = [];
    for (const rec of renewalsData) {
      const key = String(rec.id);
      if (isRenewalPaid(rec)) {
        currentPaid.add(key);
        if (paidIdsRef.current && !paidIdsRef.current.has(key)) {
          newlyPaid.push(rec);
        }
      }
    }
    paidIdsRef.current = currentPaid;
    if (newlyPaid.length > 0) {
      newlyPaid.slice(0, 3).forEach((rec) => {
        const label = rec.Renewal_Id || `REN-${rec.id}`;
        const customer = getCustomerName(rec);
        toast.success(`Payment received for ${label} (${customer}) — ready to Apply.`);
      });
      if (newlyPaid.length > 3) {
        toast.success(`${newlyPaid.length - 3} more renewal payments received.`);
      }
    }
  }, [renewalsData, isLoading]);

  const [createRenewal, { isLoading: isCreating }] = useCreateRenewalMutation();
  const [updateRenewal, { isLoading: isUpdating }] = useUpdateRenewalMutation();
  const [patchRenewal, { isLoading: isPatching }] = usePatchRenewalMutation();
  const [deleteRenewal, { isLoading: isDeleting }] = useDeleteRenewalMutation();
  const [createInvoice, { isLoading: isGeneratingInvoice }] = useCreateInvoiceMutation();
  const [sendAddonApprovalMail, { isLoading: isSendingApprovalMail }] =
    useSendAddonApprovalMailMutation();
  const [sendRazorpayFeeMail, { isLoading: isSendingMail }] = useSendCRMRazorpayFeeMailMutation();
  const [updateRenewalPayment, { isLoading: isUpdatingRenewalPayment }] =
    useUpdateRenewalPaymentMutation();

  // Docked right-side Actions Overview panel state (matches ProductCategoryScreen split layout)
  const [activePanel, setActivePanel] = useState<'view' | 'invoice' | 'print' | 'mail' | 'apply' | null>(null);
  const [panelRecordId, setPanelRecordId] = useState<string | null>(null);
  const [isApplyCancelConfirmOpen, setIsApplyCancelConfirmOpen] = useState(false);

  const isMailOpen = activePanel === 'mail';
  const activePanelRecord = useMemo(
    () =>
      panelRecordId
        ? renewalsData.find((r) => String(r.id) === panelRecordId) ?? selectedRecord
        : null,
    [panelRecordId, renewalsData, selectedRecord]
  );
  const genInvoiceRecord = activePanel === 'invoice' ? activePanelRecord : null;
  const printInvoiceRecord = activePanel === 'print' ? activePanelRecord : null;
  const applyRecord = activePanel === 'apply' ? activePanelRecord : null;

  const openPanel = (tab: 'view' | 'invoice' | 'print' | 'mail' | 'apply', rec: RenewalDueRecord) => {
    setSelectedRecord(rec);
    setPanelRecordId(String(rec.id));
    setIsApplyCancelConfirmOpen(false);
    setActivePanel(tab);
    if (tab === 'mail') {
      const uid = getCurrentUserId();
      const linkedInvId = getInvoiceNumericId(rec);
      const invCode = getInvoiceCode(rec);
      const customerName = getCustomerName(rec);
      const planName = getPlanName(rec);
      const dueLabel = formatDateLabel(getRenewalDueDate(rec));
      const renCode = rec.Renewal_Id || `REN-${rec.id}`;
      setMailRecord(rec);
      setMailUserId(uid);
      setMailInvoiceId(linkedInvId);
      setMailWebsiteUrl('');
      setMailSubject(`Renewal Payment Link - ${renCode}${invCode ? ` (${invCode})` : ''}`);
      setMailBody(
        [
          `Dear ${customerName || 'Customer'},`,
          '',
          `An invoice${invCode ? ` (${invCode})` : ''} has been generated for your ${planName !== '—' ? `${planName} ` : ''}subscription renewal (${renCode}).`,
          `Please review the invoice summary below and complete your payment${dueLabel !== '—' ? ` on or before ${dueLabel}` : ''} to ensure uninterrupted service.`,
          '',
          `Pay securely here: {{PAYMENT_LINK}}`,
          '',
          `If you have already completed this payment, please disregard this email.`,
        ].join('\n')
      );
      setMailAttachment(null);
      setMailError('');
      setMailPaymentLink('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const closePanel = () => {
    setActivePanel(null);
    setIsApplyCancelConfirmOpen(false);
  };

  // Lookups loaded only when create/edit form is opened
  const { data: accountsList = [] } = useGetAccountFullListQuery(undefined, {
    skip: viewMode === 'list',
  });
  const { data: plansList = [] } = useGetPlansListQuery(undefined, {
    skip: viewMode === 'list',
  });

  // Mail modal lookups
  const mailCustomerId = mailRecord ? getCustomerNumericId(mailRecord) : '';
  const mailCustomerEmail = mailRecord ? getCustomerEmail(mailRecord) : '';

  const {
    data: customerInvoices = [],
    isLoading: isInvoicesLoading,
    isError: isInvoicesError,
  } = useGetInvoiceFullListQuery(
    { customerId: mailCustomerId },
    { skip: !isMailOpen || !mailCustomerId, refetchOnMountOrArgChange: true }
  );

  const { data: mailConfig, isFetching: isMailConfigLoading } = useGetUserMailConfigurationQuery(
    { userId: mailUserId },
    { skip: !isMailOpen || !mailUserId }
  );

  // Merge linked invoice on the renewal (if present) with customer invoices for dropdown
  const availableInvoices = useMemo(() => {
    const map = new Map<string, InvoiceRecord | Record<string, any>>();
    const linked = mailRecord ? getInvoiceObject(mailRecord) : null;
    if (linked?.id != null) {
      map.set(String(linked.id), linked);
    }
    customerInvoices.forEach((inv: any) => {
      if (inv?.id != null && !map.has(String(inv.id))) {
        map.set(String(inv.id), inv);
      }
    });
    return Array.from(map.values());
  }, [mailRecord, customerInvoices]);

  useEffect(() => {
    if (!isMailOpen || !mailRecord) return;
    if (mailInvoiceId) return;
    const linkedId = getInvoiceNumericId(mailRecord);
    if (linkedId) {
      setMailInvoiceId(linkedId);
    } else if (availableInvoices.length > 0 && availableInvoices[0]?.id != null) {
      setMailInvoiceId(String(availableInvoices[0].id));
    }
  }, [isMailOpen, mailRecord, availableInvoices, mailInvoiceId]);

  const handleOpenMail = (rec: RenewalDueRecord) => {
    openPanel('mail', rec);
  };

  const handleSendMail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mailRecord) return;
    setMailError('');
    setMailPaymentLink('');

    const accountId = getCustomerNumericId(mailRecord);
    if (!accountId) {
      setMailError('This renewal is not linked to a valid customer account.');
      return;
    }
    if (!mailCustomerEmail) {
      setMailError('This customer account does not have an email address.');
      return;
    }
    if (!mailUserId) {
      setMailError('Could not detect your logged-in User ID. Please sign in again.');
      return;
    }
    if (!mailInvoiceId) {
      setMailError('Please select an invoice to generate the Razorpay payment link.');
      return;
    }
    const trimmedWebsiteUrl = mailWebsiteUrl.trim();
    if (trimmedWebsiteUrl) {
      try {
        const parsedUrl = new URL(trimmedWebsiteUrl);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          setMailError('Website URL must start with http:// or https://');
          return;
        }
      } catch {
        setMailError('Please enter a valid Website URL (e.g. https://example.com).');
        return;
      }
    }
    if (!mailSubject.trim()) {
      setMailError('Email subject is required.');
      return;
    }
    if (!mailBody.trim()) {
      setMailError('Email message body is required.');
      return;
    }

    const payload = new FormData();
    payload.append('Account_Id', accountId);
    payload.append('Invoice_Id', mailInvoiceId);
    payload.append('User_Id', mailUserId);
    if (trimmedWebsiteUrl) {
      payload.append('website_url', trimmedWebsiteUrl);
    }
    payload.append('subject', mailSubject.trim());
    payload.append('message', mailBody.trim());
    if (mailRecord.id != null && /^\d+$/.test(String(mailRecord.id))) {
      payload.append('Renewal_Id', String(mailRecord.id));
    }
    if (mailAttachment) {
      payload.append('attachment', mailAttachment);
    }

    try {
      const res = await sendRazorpayFeeMail(payload).unwrap();
      if (res?.error) {
        setMailError(res.error);
        toast.error(res.error);
        return;
      }

      if (res?.sent > 0) {
        const firstSuccess = res.success?.[0];
        if (firstSuccess?.payment_link) {
          setMailPaymentLink(firstSuccess.payment_link);
        }
        toast.success('Razorpay payment link email sent successfully.');
        refetch();
      } else {
        const reason =
          res?.failed?.[0]?.error || 'Failed to send payment link email. Check mail configuration and invoice.';
        setMailError(reason);
        toast.error(reason);
      }
    } catch {
      const message = 'Failed to send Razorpay payment link email. Please check your mail settings and try again.';
      setMailError(message);
      toast.error(message);
    }
  };

  const handleConfirmGenerateInvoice = async () => {
    if (!genInvoiceRecord) return;
    const rec = genInvoiceRecord;
    const customerId = Number(getCustomerNumericId(rec));
    if (!customerId) {
      toast.error('This renewal is not linked to a valid customer account.');
      return;
    }
    const subObj = getSubscriptionObject(rec);
    const orgId = getOrganizationNumericId(rec);
    const userId = Number(getCurrentUserId() || 1);
    const amountCandidates = [
      subObj?.SuscriptionAmount,
      subObj?.UnitPrice,
      rec.PlangrossAmount,
      rec.PlanNetAmount,
      rec.Total_Amount,
      rec.RenewalAmount,
    ];
    const rawGross =
      amountCandidates
        .map((v) => Number(v))
        .find((n) => Number.isFinite(n) && n > 0) ?? 0;
    const taxCandidates = [subObj?.TaxAmount, rec.PlanTaxAmount, rec.TaxAmount];
    const rawTax =
      taxCandidates
        .map((v) => Number(v))
        .find((n) => Number.isFinite(n) && n > 0) ?? 0;
    const netAmount = rawGross + rawTax;
    const productObj =
      rec.Product_Id && typeof rec.Product_Id === 'object' ? rec.Product_Id : null;
    const productId = Number(
      productObj?.id ?? rec.Product_Id ?? subObj?.Product_Id?.id ?? subObj?.Product_Id ?? 0
    );

    const invoicePayload: Record<string, any> = {
      Organization_Id: orgId,
      Customer_Id: customerId,
      InvoiceFor: 'Subscription Renewal',
      Invoice_Date: new Date().toISOString(),
      InvoiceAmount: rawGross,
      TaxAmount: rawTax,
      NetAmount: netAmount,
      Payment_Status: 'Unpaid',
      Created_By: userId,
      Updated_By: userId,
    };
    if (subObj?.id) {
      invoicePayload.Subscription_Id = Number(subObj.id);
    }
    if (productId > 0) {
      invoicePayload.Product_Id = productId;
    }

    try {
      const created = await createInvoice(invoicePayload as any).unwrap();
      const createdId = created?.id ?? created?.data?.id;
      if (!createdId) {
        toast.error('Invoice was created, but its ID could not be read.');
        return;
      }

      const patchPayload: Record<string, any> = {
        id: rec.id,
        Invoice_id: Number(createdId),
      };
      if (Number(rec.PlangrossAmount || 0) <= 0 && rawGross > 0) {
        patchPayload.PlangrossAmount = rawGross;
        patchPayload.PlanTaxAmount = rawTax;
        patchPayload.PlanNetAmount = netAmount;
      }
      await patchRenewal(patchPayload as any).unwrap();

      toast.success(`Invoice ${created?.Invoice_Id || `#${createdId}`} generated and linked.`);
      setActivePanel('print');
      refetch();
    } catch {
      toast.error('Failed to generate invoice. Please check the renewal and subscription details.');
    }
  };

  const handleConfirmApply = async () => {
    if (!applyRecord) return;
    const rec = applyRecord;
    const paid = isRenewalPaid(rec);
    const hasPaymentFlag = Boolean(rec.InvoicegenFlag);
    if (!paid && !hasPaymentFlag) {
      toast.error('Payment must be verified before applying this renewal.');
      return;
    }

    const paymentObj = getPaymentObject(rec);
    const userIdNum = Number(getCurrentUserId());
    const hasValidUser = Number.isFinite(userIdNum) && userIdNum > 0;

    const invoiceId = getInvoiceNumericId(rec);
    const proformaId = getProformaNumericId(rec);
    if (!invoiceId && !proformaId) {
      toast.error('No invoice or proforma invoice is linked to this renewal.');
      return;
    }

    try {
      const payRes = await updateRenewalPayment({
        renewal_id: rec.id,
        ...(proformaId ? { proforma_invoice_id: Number(proformaId) } : {}),
        ...(!proformaId && invoiceId ? { invoice_id: Number(invoiceId) } : {}),
        ...(paymentObj?.Transaction_No ? { payment_id: String(paymentObj.Transaction_No) } : {}),
        ...(paymentObj?.razorpay_order_id
          ? { payment_link_id: String(paymentObj.razorpay_order_id) }
          : {}),
        mark_approved: true,
        ...(hasValidUser ? { approved_by: userIdNum } : {}),
      }).unwrap();

      const tenantSyncStatus = payRes?.data?.tenant_sync;
      const userRenewalSyncStatus = payRes?.data?.user_renewal_sync;
      const subEndDate = payRes?.data?.subscription_end_date;

      let mailSentOk = false;
      const customerEmail = getCustomerEmail(rec);
      if (customerEmail) {
        try {
          const custName = getCustomerContactName(rec);
          const planName = getPlanName(rec);
          const dueDate = formatDateLabel(subEndDate || getRenewalDueDate(rec));
          const amount = formatMoney(getRenewalAmount(rec), getCurrencySymbol(rec));
          await sendAddonApprovalMail({
            subject: `Renewal Approved — ${rec.Renewal_Id || `REN-${rec.id}`}`,
            To: customerEmail,
            Body: `<p>Dear ${custName},</p><p>Your subscription renewal request (<strong>${rec.Renewal_Id || `REN-${rec.id}`}</strong>) for <strong>${planName}</strong> has been approved.</p><p><strong>Valid Until / Renewal Date:</strong> ${dueDate}<br/><strong>Amount:</strong> ${amount}</p><p>Thank you for continuing with us.</p>`,
          }).unwrap();
          mailSentOk = true;
        } catch {
          toast.warning('Renewal applied, but the approval email failed to send.');
        }
      }

      const syncParts: string[] = [];
      if (tenantSyncStatus === 'SUCCESS') syncParts.push('tenant synced');
      if (userRenewalSyncStatus === 'SUCCESS') syncParts.push('user renewal synced');
      const failParts: string[] = [];
      if (tenantSyncStatus === 'FAILED') failParts.push('tenant sync failed');
      if (userRenewalSyncStatus === 'FAILED') failParts.push('user renewal sync failed');
      const syncNote =
        syncParts.length || failParts.length
          ? ` (${[...syncParts, ...failParts].join(', ')})`
          : '';
      if (mailSentOk) {
        toast.success(`Renewal applied${syncNote}, and approval email sent.`);
      } else if (!customerEmail) {
        toast.success(`Renewal applied${syncNote} (no email address found on customer account).`);
      }
      setActivePanel('view');
      setIsApplyCancelConfirmOpen(false);
      refetch();
    } catch (err: any) {
      const msg =
        err?.data?.message ||
        err?.data?.error ||
        err?.data?.Error ||
        'Failed to apply renewal. Please try again.';
      toast.error(String(msg));
    }
  };

  const handleOpenCreate = () => {
    setSelectedRecord(null);
    setFormData(initialFormState);
    setFormErrors({});
    setViewMode('create');
  };

  const handleOpenEdit = (rec: RenewalDueRecord) => {
    const gross = rec.PlangrossAmount ?? rec.PlanNetAmount ?? rec.RenewalAmount ?? '';
    const tax = rec.PlanTaxAmount ?? rec.TaxAmount ?? 0;
    const net = rec.PlanNetAmount ?? rec.RenewalAmount ?? rec.Total_Amount ?? '';
    setSelectedRecord(rec);
    setFormData({
      Renewal_Id: rec.Renewal_Id || '',
      Customer_Id: getCustomerNumericId(rec),
      Customer_Name: getCustomerName(rec) === '—' ? '' : getCustomerName(rec),
      RequestedPlan_Id: getPlanNumericId(rec),
      Producttype: rec.Producttype || '',
      Renewal_Due_Date: getRenewalDueDate(rec),
      Billing_Cycle: rec.Billing_Cycle || rec.RenewalPeriod || 'Yearly',
      PlangrossAmount: String(gross ?? ''),
      PlanTaxAmount: String(tax ?? '0'),
      PlanNetAmount: String(net ?? ''),
      Payment_Status: String(rec.Payment_Status || 'pending').toLowerCase(),
      Renewal_Status: String(rec.Renewal_Status || 'pending').toLowerCase(),
    });
    setFormErrors({});
    setViewMode('edit');
  };

  const handleBackToList = () => {
    setViewMode('list');
    setFormErrors({});
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!formData.Customer_Name.trim()) errors.Customer_Name = 'Customer name is required';
    if (!formData.PlanNetAmount || Number(formData.PlanNetAmount) < 0) {
      errors.PlanNetAmount = 'Valid renewal amount is required';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const netAmount = Number(formData.PlanNetAmount || 0);
    const taxAmount = Number(formData.PlanTaxAmount || 0);
    const grossAmount = formData.PlangrossAmount ? Number(formData.PlangrossAmount) : Math.max(netAmount - taxAmount, 0);

    const payload: Record<string, any> = {
      Customer_Name: formData.Customer_Name.trim(),
      Producttype: formData.Producttype.trim() || null,
      Renewal_Due_Date: formData.Renewal_Due_Date || null,
      Billing_Cycle: formData.Billing_Cycle || null,
      PlangrossAmount: grossAmount,
      PlanTaxAmount: taxAmount,
      TaxAmount: taxAmount,
      PlanNetAmount: netAmount,
      Total_Amount: netAmount,
      Payment_Status: formData.Payment_Status,
      Renewal_Status: formData.Renewal_Status,
    };

    if (formData.Customer_Id) payload.Customer_Id = Number(formData.Customer_Id);
    if (formData.RequestedPlan_Id) payload.RequestedPlan_Id = Number(formData.RequestedPlan_Id);

    try {
      if (viewMode === 'edit' && selectedRecord) {
        await updateRenewal({
          ...payload,
          id: selectedRecord.id,
          Renewal_Id: formData.Renewal_Id || selectedRecord.Renewal_Id,
        }).unwrap();
        toast.success('Renewal updated successfully.');
      } else {
        await createRenewal(payload).unwrap();
        toast.success('Renewal created successfully.');
      }
      handleBackToList();
      refetch();
    } catch (err: any) {
      const msg =
        err?.data?.Error || err?.data?.error || err?.data?.detail || err?.message || 'Failed to save renewal.';
      toast.error(String(msg));
    }
  };

  const handleDelete = async () => {
    if (!selectedRecord) return;
    try {
      await deleteRenewal({ id: selectedRecord.id }).unwrap();
      setIsDeleteOpen(false);
      toast.success('Renewal record deleted.');
      refetch();
    } catch (err: any) {
      const msg = err?.data?.Error || err?.data?.error || err?.message || 'Failed to delete renewal.';
      toast.error(String(msg));
    }
  };

  const filteredRecords = useMemo(() => {
    return renewalsData.filter((rec) => {
      const paid = isRenewalPaid(rec);
      if (statusFilter === 'paid' && !paid) return false;
      if (statusFilter === 'due' && paid) return false;
      return true;
    });
  }, [renewalsData, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / itemsPerPage));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRecords.slice(start, start + itemsPerPage);
  }, [filteredRecords, currentPage]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const selectedInvoiceDetails = useMemo(
    () => availableInvoices.find((inv: any) => String(inv.id) === String(mailInvoiceId)) || null,
    [availableInvoices, mailInvoiceId]
  );

  if (viewMode === 'create' || viewMode === 'edit') {
    const isEdit = viewMode === 'edit';
    const isSaving = isCreating || isUpdating;
    return (
      <form onSubmit={handleSubmit} className="space-y-5 pb-10">
        <RequestModuleHeader
          title={
            isEdit
              ? `Edit Renewal: ${formData.Renewal_Id || 'Selected Renewal'}`
              : 'Schedule Subscription Renewal'
          }
          subtitle="Create or update renewal records stored in the SuperAdmin backend."
          breadcrumb={isEdit ? 'Edit Renewal' : 'New Renewal'}
          icon={CalendarClock}
          onBack={handleBackToList}
          actions={
            <>
              <Button type="button" variant="outline" size="sm" onClick={handleBackToList}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isEdit ? 'Save Changes' : 'Save Renewal'}
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Customer &amp; Plan Details
                </h2>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="Customer_Id" className="text-xs font-semibold">
                    Link Customer Account
                  </Label>
                  <select
                    id="Customer_Id"
                    value={formData.Customer_Id}
                    onChange={(e) => {
                      const id = e.target.value;
                      const acc = accountsList.find((a: any) => String(a.id) === id);
                      setFormData((prev) => ({
                        ...prev,
                        Customer_Id: id,
                        Customer_Name: acc
                          ? acc.Organization_Name || acc.Contact_Name || prev.Customer_Name
                          : prev.Customer_Name,
                      }));
                    }}
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="">Select Customer (optional)</option>
                    {accountsList.map((acc: any) => (
                      <option key={acc.id} value={String(acc.id)}>
                        {acc.Organization_Name || acc.Contact_Name || `Account #${acc.id}`}
                        {acc.Mail ? ` (${acc.Mail})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="Customer_Name" className="text-xs font-semibold">
                    Customer / Tenant Name <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="Customer_Name"
                    placeholder="Enter Customer Name"
                    value={formData.Customer_Name}
                    onChange={(e) => setFormData({ ...formData, Customer_Name: e.target.value })}
                    className={formErrors.Customer_Name ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.Customer_Name && (
                    <p className="text-[11px] text-rose-500">{formErrors.Customer_Name}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="RequestedPlan_Id" className="text-xs font-semibold">
                    Requested Plan
                  </Label>
                  <select
                    id="RequestedPlan_Id"
                    value={formData.RequestedPlan_Id}
                    onChange={(e) => setFormData({ ...formData, RequestedPlan_Id: e.target.value })}
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="">Select Plan (optional)</option>
                    {plansList.map((plan: any) => (
                      <option key={plan.id} value={String(plan.id)}>
                        {plan.Plan_Name || plan.name || `Plan #${plan.id}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="Producttype" className="text-xs font-semibold">
                    Product / Type
                  </Label>
                  <Input
                    id="Producttype"
                    placeholder="e.g. CRM Farm"
                    value={formData.Producttype}
                    onChange={(e) => setFormData({ ...formData, Producttype: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Renewal Terms &amp; Amounts
                </h2>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="Renewal_Due_Date" className="text-xs font-semibold">
                    Renewal Due Date
                  </Label>
                  <Input
                    id="Renewal_Due_Date"
                    type="date"
                    value={formData.Renewal_Due_Date}
                    onChange={(e) => setFormData({ ...formData, Renewal_Due_Date: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Billing_Cycle" className="text-xs font-semibold">
                    Billing Cycle
                  </Label>
                  <select
                    id="Billing_Cycle"
                    value={formData.Billing_Cycle}
                    onChange={(e) => setFormData({ ...formData, Billing_Cycle: e.target.value })}
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Half Yearly">Half Yearly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="PlangrossAmount" className="text-xs font-semibold">
                    Gross Amount (₹)
                  </Label>
                  <Input
                    id="PlangrossAmount"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={formData.PlangrossAmount}
                    onChange={(e) => setFormData({ ...formData, PlangrossAmount: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="PlanTaxAmount" className="text-xs font-semibold">
                    Tax Amount (₹)
                  </Label>
                  <Input
                    id="PlanTaxAmount"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={formData.PlanTaxAmount}
                    onChange={(e) => setFormData({ ...formData, PlanTaxAmount: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="PlanNetAmount" className="text-xs font-semibold">
                    Net Amount (₹) <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="PlanNetAmount"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={formData.PlanNetAmount}
                    onChange={(e) => setFormData({ ...formData, PlanNetAmount: e.target.value })}
                    className={formErrors.PlanNetAmount ? 'border-rose-500' : ''}
                    required
                  />
                  {formErrors.PlanNetAmount && (
                    <p className="text-[11px] text-rose-500">{formErrors.PlanNetAmount}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Payment_Status" className="text-xs font-semibold">
                    Payment Status
                  </Label>
                  <select
                    id="Payment_Status"
                    value={formData.Payment_Status}
                    onChange={(e) => setFormData({ ...formData, Payment_Status: e.target.value })}
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="Renewal_Status" className="text-xs font-semibold">
                    Renewal Status
                  </Label>
                  <select
                    id="Renewal_Status"
                    value={formData.Renewal_Status}
                    onChange={(e) => setFormData({ ...formData, Renewal_Status: e.target.value })}
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="completed">Completed</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <Card className="border-slate-200/90 shadow-xs rounded-2xl">
              <CardHeader className="py-3.5 px-5 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Renewal Summary
                </h2>
              </CardHeader>
              <CardContent className="p-5 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-semibold text-slate-900 truncate max-w-[160px]">
                    {formData.Customer_Name || 'None'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Cycle:</span>
                  <span className="font-semibold text-slate-900">{formData.Billing_Cycle}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Due Date:</span>
                  <span className="font-semibold text-slate-900">
                    {formData.Renewal_Due_Date || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Net Total:</span>
                  <span className="font-bold text-[#6222cc] text-sm">
                    {formatMoney(Number(formData.PlanNetAmount || 0))}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      <RequestModuleHeader
        title="Renewals Management"
        subtitle="Track upcoming subscription renewals, inspect linked invoices, and send Razorpay payment link emails."
        breadcrumb="Renewal"
        icon={CalendarClock}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
              onClick={handleOpenCreate}
            >
              <Plus className="h-4 w-4" />
              Schedule Renewal
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={cn(requestCardClass, activePanel && activePanelRecord ? 'lg:col-span-7' : 'lg:col-span-12')}>
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6222cc]" />
              <Input
                placeholder="Search by customer, renewal ID, or product..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-8 text-xs h-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'all' | 'due' | 'paid');
                  setCurrentPage(1);
                }}
                className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="due">Renewal Due / Pending</option>
                <option value="paid">Renewed / Paid</option>
              </select>
            </div>
          </div>

          {isError && (
            <div className="m-4 p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Unable to load renewals right now. Please try again.
              </span>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className={requestTableClass}>
              <thead>
                <tr>
                  <th>Renewal ID</th>
                  <th>Customer Tenant</th>
                  <th>Plan</th>
                  <th>Invoice</th>
                  <th>Due Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                        Loading renewal list...
                      </span>
                    </td>
                  </tr>
                ) : paginatedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-500">
                      No renewal records found.
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((rec) => {
                    const paid = isRenewalPaid(rec);
                    const custName = getCustomerName(rec);
                    const custEmail = getCustomerEmail(rec);
                    const invCode = getInvoiceCode(rec);
                    const dueDate = getRenewalDueDate(rec);
                    const amt = getRenewalAmount(rec);
                    const symbol = getCurrencySymbol(rec);
                    const invId = getInvoiceNumericId(rec);
                    const hasInvoice = Boolean(invId);
                    const hasPaymentFlag = Boolean(rec.InvoicegenFlag);
                    const mailSent = Boolean(rec.Invoiceemail_Sent_Flag);

                    const isRowSelected = Boolean(activePanel && activePanelRecord?.id === rec.id);
                    return (
                      <tr
                        key={rec.id}
                        onClick={() => openPanel('view', rec)}
                        className={cn(
                          'hover:bg-purple-50/30 transition-colors cursor-pointer',
                          isRowSelected && 'bg-purple-50/70'
                        )}
                      >
                        <td>
                          <div className="font-mono font-semibold text-[#6222cc]">
                            {rec.Renewal_Id || `REN-${rec.id}`}
                          </div>
                          {rec.Producttype && (
                            <div className="text-[11px] text-slate-500">{rec.Producttype}</div>
                          )}
                        </td>
                        <td>
                          <div className="font-semibold text-slate-900">{custName}</div>
                          {custEmail && (
                            <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                              {custEmail}
                            </div>
                          )}
                        </td>
                        <td>
                          <Badge variant="outline" className="text-[11px]">
                            {getPlanName(rec)}
                          </Badge>
                        </td>
                        <td>
                          <div className="flex flex-col gap-1 items-start">
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-700">
                              {invCode ? (
                                <>
                                  <FileText className="h-3 w-3 text-slate-400" />
                                  {invCode}
                                </>
                              ) : (
                                '—'
                              )}
                            </span>
                            {mailSent && (
                              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] px-1.5 py-0">
                                Mail Sent
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {formatDateLabel(dueDate)}
                          </span>
                        </td>
                        <td className="font-semibold text-slate-900">{formatMoney(amt, symbol)}</td>
                        <td>
                          <div className="flex flex-col gap-1 items-start">
                            <Badge
                              className={
                                paid
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]'
                                  : 'bg-amber-50 text-amber-700 border-amber-200 text-[11px]'
                              }
                            >
                              {paid ? 'PAID' : 'DUE'}
                            </Badge>
                            {rec.Renewal_Status &&
                              rec.Renewal_Status.toLowerCase() !== (paid ? 'paid' : 'due') && (
                                <span className="text-[10px] uppercase tracking-wide text-slate-500">
                                  {rec.Renewal_Status}
                                </span>
                              )}
                          </div>
                        </td>
                        <td className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            {!hasInvoice ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openPanel('invoice', rec)}
                                className="h-8 w-8 text-[#6222cc] hover:text-[#511bae] hover:bg-purple-50"
                                aria-label="Invoice Generator"
                                title="Invoice Generator"
                              >
                                <FilePlus2 className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openPanel('print', rec)}
                                className="h-8 w-8 text-[#6222cc] hover:text-[#511bae] hover:bg-purple-50"
                                aria-label="Print Invoice"
                                title="Print Invoice"
                              >
                                <Printer className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={!hasPaymentFlag && !paid}
                              onClick={() => openPanel('apply', rec)}
                              className="h-8 w-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                              aria-label="Apply"
                              title={
                                hasPaymentFlag || paid
                                  ? 'Apply'
                                  : 'Complete payment first to apply renewal'
                              }
                            >
                              <ClipboardCheck className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openPanel('mail', rec)}
                              className={`h-8 w-8 ${mailSent
                                ? 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                                : 'text-[#6222cc] hover:text-[#511bae] hover:bg-purple-50'
                                }`}
                              aria-label="Send Payment Mail"
                              title={
                                mailSent
                                  ? 'Resend Razorpay Payment Mail'
                                  : 'Send Razorpay Payment Mail'
                              }
                            >
                              <Mail className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openPanel('view', rec)}
                              className="h-8 w-8 text-slate-500 hover:text-[#6222cc]"
                              aria-label="View Details"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setSelectedRecord(rec);
                                setIsDeleteOpen(true);
                              }}
                              className="h-8 w-8 text-slate-500 hover:text-rose-600"
                              aria-label="Delete Renewal"
                              title="Delete Renewal"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <RequestPagination
            totalRecords={filteredRecords.length}
            currentPage={currentPage}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
          />
        </div>

        {/* Docked Inline Actions Overview Panel (matches ProductCategoryScreen split layout) */}
        {activePanel && activePanelRecord && (
          <RenewalActionsPanel
            activePanel={activePanel}
            record={activePanelRecord}
            onChangeTab={openPanel}
            onClose={closePanel}
            getCustomerName={getCustomerName}
            getCustomerEmail={getCustomerEmail}
            getPlanName={getPlanName}
            getSubscriptionCode={getSubscriptionCode}
            getSubscriptionObject={getSubscriptionObject}
            getInvoiceCode={getInvoiceCode}
            getInvoiceNumericId={getInvoiceNumericId}
            getInvoiceObject={getInvoiceObject}
            getRenewalDueDate={getRenewalDueDate}
            getRenewalAmount={getRenewalAmount}
            getCurrencySymbol={getCurrencySymbol}
            formatMoney={formatMoney}
            formatDateLabel={formatDateLabel}
            isRenewalPaid={isRenewalPaid}
            isGeneratingInvoice={isGeneratingInvoice}
            isPatching={isPatching || isUpdatingRenewalPayment}
            onGenerateInvoice={handleConfirmGenerateInvoice}
            mailUserId={mailUserId}
            mailCustomerEmail={mailCustomerEmail}
            mailConfig={mailConfig}
            isMailConfigLoading={isMailConfigLoading}
            availableInvoices={availableInvoices}
            isInvoicesLoading={isInvoicesLoading}
            isInvoicesError={isInvoicesError}
            mailInvoiceId={mailInvoiceId}
            setMailInvoiceId={setMailInvoiceId}
            mailWebsiteUrl={mailWebsiteUrl}
            setMailWebsiteUrl={setMailWebsiteUrl}
            selectedInvoiceDetails={selectedInvoiceDetails}
            mailSubject={mailSubject}
            setMailSubject={setMailSubject}
            mailBody={mailBody}
            setMailBody={setMailBody}
            mailAttachment={mailAttachment}
            setMailAttachment={setMailAttachment}
            fileInputRef={fileInputRef}
            mailError={mailError}
            mailPaymentLink={mailPaymentLink}
            isSendingMail={isSendingMail}
            onSendMail={handleSendMail}
            isSendingApprovalMail={isSendingApprovalMail}
            isApplyCancelConfirmOpen={isApplyCancelConfirmOpen}
            setIsApplyCancelConfirmOpen={setIsApplyCancelConfirmOpen}
            onConfirmApply={handleConfirmApply}
          />
        )}
      </div>

      <ConfirmDeleteDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleDelete}
        title="Delete Renewal Schedule"
        description={
          isDeleting
            ? 'Deleting renewal record...'
            : 'Are you sure you want to delete this renewal record?'
        }
      />
    </div>
  );
}
