'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Eye,
  FilePlus2,
  HardDrive,
  Link2,
  Loader2,
  Mail,
  PackagePlus,
  Paperclip,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useCreateInvoiceMutation,
  useGetAdditionalLicenseListQuery,
  useGetAdditionalStorageListQuery,
  useGetAddonSubscriptionListQuery,
  useGetInvoiceFullListQuery,
  useGetUserMailConfigurationQuery,
  usePatchAdditionalStorageRequestMutation,
  useSendAddonApprovalMailMutation,
  useSendRequestRazorpayFeeMailMutation,
  useUpdateAdditionalLicenseMutation,
  useUpdateAddonSubscriptionRequestMutation,
  useUpdateRequestPaymentMutation,
  type InvoiceRecord,
} from '@/service/api/superAdminService';
import { cn } from '@/lib/utils';
import {
  requestCardClass,
  RequestModuleHeader,
  RequestPagination,
  requestTableClass,
} from './RequestModuleShared';

export type BillingRequestType = 'license' | 'storage' | 'addon';
type PanelMode = 'view' | 'invoice' | 'print' | 'mail' | 'apply' | null;

const CONFIG = {
  license: {
    title: 'Additional Licence Requests',
    subtitle: 'Review user seat requests, generate invoices, send Razorpay payment links, and apply paid licences.',
    breadcrumb: 'Additional Licence',
    label: 'Additional Licence',
    invoiceFor: 'Additional Licence',
    icon: FilePlus2,
    codeField: 'Licensereqid',
    qtyField: 'Requestedusers',
    unitField: 'UserPerAmount',
    totalField: 'UserTotalAmount',
    qtyLabel: 'Users',
    emptyText: 'No additional licence requests found.',
    searchPlaceholder: 'Search by customer, licence ID, or plan...',
  },
  storage: {
    title: 'Additional Storage Requests',
    subtitle: 'Review storage expansion requests, generate invoices, send Razorpay payment links, and apply paid quotas.',
    breadcrumb: 'Additional Storage',
    label: 'Additional Storage',
    invoiceFor: 'Additional Storage',
    icon: HardDrive,
    codeField: 'AddStorageRequestKey',
    qtyField: 'Requestedstorage',
    unitField: 'storagePerAmount',
    totalField: 'storageTotalAmount',
    qtyLabel: 'GB',
    emptyText: 'No additional storage requests found.',
    searchPlaceholder: 'Search by customer, storage ID, or plan...',
  },
  addon: {
    title: 'Additional Subscriptions',
    subtitle: 'Review add-on subscription requests, generate invoices, send Razorpay payment links, and apply paid add-ons.',
    breadcrumb: 'Additional Subscription',
    label: 'Additional Subscription',
    invoiceFor: 'Additional Subscription',
    icon: PackagePlus,
    codeField: 'Addonsubscriptionid',
    qtyField: 'Requestedaddon',
    unitField: 'addonPerAmount',
    totalField: 'addonTotalAmount',
    qtyLabel: 'Add-ons',
    emptyText: 'No additional subscription requests found.',
    searchPlaceholder: 'Search by customer, add-on name, or plan...',
  },
} as const;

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
    // ignore
  }
  return '';
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount: number, currency = 'INR'): string {
  const sym = String(currency || 'INR').toUpperCase() === 'USD' ? '$' : '₹';
  return `${sym}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateLabel(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr).slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getObj(val: any): Record<string, any> | null {
  return val && typeof val === 'object' ? val : null;
}

function getNumId(val: any): string {
  const obj = getObj(val);
  if (obj?.id != null) return String(obj.id);
  if (val != null && /^\d+$/.test(String(val))) return String(val);
  return '';
}

export function RequestBillingScreen({ requestType }: { requestType: BillingRequestType }) {
  const cfg = CONFIG[requestType];
  const Icon = cfg.icon;

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'due'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [activePanel, setActivePanel] = useState<PanelMode>(null);
  const [panelRecordId, setPanelRecordId] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<Record<string, any> | null>(null);

  // Mail panel state
  const [mailUserId, setMailUserId] = useState('');
  const [mailInvoiceId, setMailInvoiceId] = useState('');
  const [mailWebsiteUrl, setMailWebsiteUrl] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [mailMode, setMailMode] = useState<'compose' | 'preview'>('compose');
  const [mailAttachment, setMailAttachment] = useState<File | null>(null);
  const [mailError, setMailError] = useState('');
  const [mailPaymentLink, setMailPaymentLink] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mailBodyRef = useRef<HTMLTextAreaElement | null>(null);

  // Fetch only the active request type's list, with 15s auto-polling
  const pollOpts = {
    refetchOnMountOrArgChange: true,
    pollingInterval: 15000,
    skipPollingIfUnfocused: true,
  };
  const licenseQ = useGetAdditionalLicenseListQuery(undefined, { ...pollOpts, skip: requestType !== 'license' });
  const storageQ = useGetAdditionalStorageListQuery(undefined, { ...pollOpts, skip: requestType !== 'storage' });
  const addonQ = useGetAddonSubscriptionListQuery(undefined, { ...pollOpts, skip: requestType !== 'addon' });

  const activeQ = requestType === 'license' ? licenseQ : requestType === 'storage' ? storageQ : addonQ;
  const records: Array<Record<string, any>> = activeQ.data ?? [];
  const { isLoading, isFetching, isError, refetch } = activeQ;

  const [createInvoice, { isLoading: isGeneratingInvoice }] = useCreateInvoiceMutation();
  const [patchLicense, { isLoading: isPatchingLicense }] = useUpdateAdditionalLicenseMutation();
  const [patchStorage, { isLoading: isPatchingStorage }] = usePatchAdditionalStorageRequestMutation();
  const [patchAddon, { isLoading: isPatchingAddon }] = useUpdateAddonSubscriptionRequestMutation();
  const [sendRequestMail, { isLoading: isSendingMail }] = useSendRequestRazorpayFeeMailMutation();
  const [updateRequestPayment, { isLoading: isApplying }] = useUpdateRequestPaymentMutation();
  const [sendApprovalMail, { isLoading: isSendingApprovalMail }] = useSendAddonApprovalMailMutation();

  const isPatching = isPatchingLicense || isPatchingStorage || isPatchingAddon;

  // Record accessors
  const getCode = (rec: Record<string, any>) => String(rec[cfg.codeField] || `REQ-${rec.id}`);
  const getCustomerObj = (rec: Record<string, any>) =>
    getObj(rec.Customer_Id) || getObj(getObj(rec.Subscription_Id)?.Customer_Id);
  const getCustomerId = (rec: Record<string, any>) =>
    getNumId(rec.Customer_Id) || getNumId(getObj(rec.Subscription_Id)?.Customer_Id);
  const getCustomerName = (rec: Record<string, any>) =>
    rec.Customername ||
    getCustomerObj(rec)?.Organization_Name ||
    getCustomerObj(rec)?.Contact_Name ||
    '—';
  const getCustomerEmail = (rec: Record<string, any>) =>
    String(getCustomerObj(rec)?.Mail || '').trim();
  const getSubObj = (rec: Record<string, any>) => getObj(rec.Subscription_Id);
  const getSubCode = (rec: Record<string, any>) =>
    String(getSubObj(rec)?.Subscription_Id || getSubObj(rec)?.Subscription_Name || '—');
  const getPlanName = (rec: Record<string, any>) =>
    String(rec.Planname || getObj(rec.Plan_Id)?.Plan_Name || getSubObj(rec)?.Plan_Name || '—');
  const getItemDetail = (rec: Record<string, any>) => {
    if (requestType === 'addon') {
      return (
        rec.Addonsubscriptionname ||
        getObj(rec.addonMasterid)?.Addon_Name ||
        `${rec[cfg.qtyField] ?? 1} ${cfg.qtyLabel}`
      );
    }
    const qty = rec[cfg.qtyField];
    return qty != null ? `${qty} ${cfg.qtyLabel}` : '—';
  };
  const getInvoiceObj = (rec: Record<string, any>) => getObj(rec.Invoice_Id);
  const getInvoiceId = (rec: Record<string, any>) => getNumId(rec.Invoice_Id);
  const getInvoiceCode = (rec: Record<string, any>) => {
    const obj = getInvoiceObj(rec);
    if (obj?.Invoice_Id) return String(obj.Invoice_Id);
    if (obj?.id != null) return `#${obj.id}`;
    return '';
  };
  const getGrossAmount = (rec: Record<string, any>) => {
    const direct = Number(rec[cfg.totalField] ?? 0);
    if (Number.isFinite(direct) && direct > 0) return direct;
    const qty = Number(rec[cfg.qtyField] ?? 0);
    const unit = Number(rec[cfg.unitField] ?? 0);
    return qty > 0 && unit > 0 ? qty * unit : 0;
  };
  const getTaxAmount = (rec: Record<string, any>) => {
    const t = Number(rec.TaxAmount ?? 0);
    return Number.isFinite(t) && t > 0 ? t : 0;
  };
  const getNetAmount = (rec: Record<string, any>) => {
    const inv = getInvoiceObj(rec);
    if (inv?.NetAmount != null && Number(inv.NetAmount) > 0) return Number(inv.NetAmount);
    return getGrossAmount(rec) + getTaxAmount(rec);
  };
  const isPaid = (rec: Record<string, any>) => {
    const invStatus = String(getInvoiceObj(rec)?.Payment_Status || '').trim().toLowerCase();
    const syncStatus = String(rec.sync_status || '').trim().toLowerCase();
    return Boolean(rec.Paymentsflg) || invStatus === 'paid' || syncStatus === 'paid' || syncStatus === 'synced';
  };
  const isSynced = (rec: Record<string, any>) =>
    String(rec.sync_status || '').trim().toLowerCase() === 'synced';

  // Auto-polling toast alert when any row flips DUE -> PAID
  const paidIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (isLoading || records.length === 0) return;
    const current = new Set<string>();
    const newlyPaid: Array<Record<string, any>> = [];
    for (const rec of records) {
      const key = String(rec.id);
      if (isPaid(rec)) {
        current.add(key);
        if (paidIdsRef.current && !paidIdsRef.current.has(key)) {
          newlyPaid.push(rec);
        }
      }
    }
    paidIdsRef.current = current;
    newlyPaid.slice(0, 3).forEach((rec) => {
      toast.success(`Payment received for ${getCode(rec)} (${getCustomerName(rec)}) — ready to Apply.`);
    });
  }, [records, isLoading]);

  const activeRecord = useMemo(
    () =>
      panelRecordId
        ? records.find((r) => String(r.id) === panelRecordId) ?? selectedRecord
        : null,
    [panelRecordId, records, selectedRecord]
  );

  const mailCustomerId = activePanel === 'mail' && activeRecord ? getCustomerId(activeRecord) : '';
  const mailCustomerEmail = activePanel === 'mail' && activeRecord ? getCustomerEmail(activeRecord) : '';

  const { data: customerInvoices = [], isLoading: isInvoicesLoading } = useGetInvoiceFullListQuery(
    { customerId: mailCustomerId },
    { skip: activePanel !== 'mail' || !mailCustomerId, refetchOnMountOrArgChange: true }
  );
  const { data: mailConfig, isFetching: isMailConfigLoading } = useGetUserMailConfigurationQuery(
    { userId: mailUserId },
    { skip: activePanel !== 'mail' || !mailUserId }
  );

  const availableInvoices = useMemo(() => {
    const map = new Map<string, InvoiceRecord | Record<string, any>>();
    const linked = activeRecord ? getInvoiceObj(activeRecord) : null;
    if (linked?.id != null) map.set(String(linked.id), linked);
    customerInvoices.forEach((inv: any) => {
      if (inv?.id != null && !map.has(String(inv.id))) map.set(String(inv.id), inv);
    });
    return Array.from(map.values());
  }, [activeRecord, customerInvoices]);

  const selectedInvoiceDetails = useMemo(
    () => availableInvoices.find((inv: any) => String(inv.id) === String(mailInvoiceId)) || null,
    [availableInvoices, mailInvoiceId]
  );

  const buildDefaultMailBody = (rec: Record<string, any>) => {
    const invCode = getInvoiceCode(rec);
    return [
      `Dear ${getCustomerName(rec) !== '—' ? getCustomerName(rec) : 'Customer'},`,
      '',
      `An invoice${invCode ? ` (${invCode})` : ''} has been generated for your ${cfg.label.toLowerCase()} request (${getCode(rec)} — ${getItemDetail(rec)}).`,
      `Please review the summary below and complete your payment to activate it promptly.`,
      '',
      `Pay securely here: {{PAYMENT_LINK}}`,
      '',
      `If you have already completed this payment, please disregard this email.`,
    ].join('\n');
  };

  const openPanel = (mode: Exclude<PanelMode, null>, rec: Record<string, any>) => {
    setSelectedRecord(rec);
    setPanelRecordId(String(rec.id));
    setActivePanel(mode);
    if (mode === 'mail') {
      const uid = getCurrentUserId();
      const invId = getInvoiceId(rec);
      const invCode = getInvoiceCode(rec);
      setMailUserId(uid);
      setMailInvoiceId(invId);
      setMailWebsiteUrl('');
      setMailSubject(`${cfg.label} Payment Link - ${getCode(rec)}${invCode ? ` (${invCode})` : ''}`);
      setMailBody(buildDefaultMailBody(rec));
      setMailMode('compose');
      setMailAttachment(null);
      setMailError('');
      setMailPaymentLink('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const closePanel = () => {
    setActivePanel(null);
  };

  const handleInsertPaymentLink = () => {
    const token = '{{PAYMENT_LINK}}';
    const el = mailBodyRef.current;
    if (!el) {
      setMailBody(mailBody.includes(token) ? mailBody : `${mailBody.trimEnd()}\n\nPay securely here: ${token}`);
      return;
    }
    const start = el.selectionStart ?? mailBody.length;
    const end = el.selectionEnd ?? mailBody.length;
    setMailBody(mailBody.slice(0, start) + token + mailBody.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const handleGenerateInvoice = async () => {
    if (!activeRecord) return;
    const rec = activeRecord;
    const customerId = Number(getCustomerId(rec));
    if (!customerId) {
      toast.error('This request is not linked to a valid customer account.');
      return;
    }
    const subObj = getSubObj(rec);
    const orgId = Number(
      getObj(subObj?.Organization_Id)?.id ??
        subObj?.Organization_Id ??
        getObj(getCustomerObj(rec)?.Organization_Id)?.id ??
        getCustomerObj(rec)?.Organization_Id ??
        1
    );
    const userId = Number(getCurrentUserId() || 1);
    const gross = getGrossAmount(rec);
    const tax = getTaxAmount(rec);
    const net = gross + tax;
    const productId = Number(getObj(rec.Product_Id)?.id ?? rec.Product_Id ?? getObj(subObj?.Product_Id)?.id ?? subObj?.Product_Id ?? 0);

    const invoicePayload: Record<string, any> = {
      Organization_Id: orgId,
      Customer_Id: customerId,
      InvoiceFor: cfg.invoiceFor,
      Invoice_Date: new Date().toISOString(),
      InvoiceAmount: gross,
      TaxAmount: tax,
      NetAmount: net,
      Payment_Status: 'Unpaid',
      Created_By: userId,
      Updated_By: userId,
    };
    if (subObj?.id) invoicePayload.Subscription_Id = Number(subObj.id);
    if (productId > 0) invoicePayload.Product_Id = productId;

    try {
      const created = await createInvoice(invoicePayload as any).unwrap();
      const createdId = created?.id ?? created?.data?.id;
      if (!createdId) {
        toast.error('Invoice was created, but its ID could not be read.');
        return;
      }
      const patchBody = { id: rec.id, Invoice_Id: Number(createdId), Invoiceflg: true };
      if (requestType === 'license') await patchLicense(patchBody as any).unwrap();
      else if (requestType === 'storage') await patchStorage(patchBody).unwrap();
      else await patchAddon(patchBody).unwrap();

      toast.success(`Invoice ${created?.Invoice_Id || `#${createdId}`} generated and linked.`);
      setActivePanel('print');
      refetch();
    } catch {
      toast.error('Failed to generate invoice. Please check the request details.');
    }
  };

  const handlePrintInvoice = () => {
    if (!activeRecord) return;
    const rec = activeRecord;
    const invObj = getInvoiceObj(rec);
    const invoiceCode = getInvoiceCode(rec) || '—';
    const invoiceDate = formatDateLabel(invObj?.Invoice_Date ? String(invObj.Invoice_Date).slice(0, 10) : '');
    const customerName = getCustomerName(rec);
    const customerEmail = getCustomerEmail(rec) || '—';
    const requestCode = getCode(rec);
    const subCode = getSubCode(rec);
    const planName = getPlanName(rec);
    const itemDetail = getItemDetail(rec);
    const currency = String(rec.Currency_code || 'INR');
    const subtotal = Number(invObj?.InvoiceAmount ?? getGrossAmount(rec));
    const tax = Number(invObj?.TaxAmount ?? getTaxAmount(rec));
    const net = Number(invObj?.NetAmount ?? subtotal + tax);
    const statusLabel = String(invObj?.Payment_Status || (isPaid(rec) ? 'Paid' : 'Unpaid')).toUpperCase();
    const isPaidStatus = statusLabel === 'PAID' || statusLabel === 'SUCCESS';

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${escapeHtml(invoiceCode)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin: 0; padding: 0; background: #fff; color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; line-height: 1.5; }
    .sheet { width: 100%; max-width: 720px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
    .band { background: #6222cc; color: #fff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .brand-title { font-size: 20px; font-weight: 800; }
    .brand-sub { font-size: 11px; color: #e9d5ff; margin-top: 3px; text-transform: uppercase; letter-spacing: 0.8px; }
    .inv-meta { text-align: right; }
    .inv-no { font-size: 16px; font-weight: 800; }
    .status-pill { display: inline-block; margin-top: 8px; padding: 4px 12px; border-radius: 999px; font-size: 10px; font-weight: 700; letter-spacing: 0.6px; background: ${isPaidStatus ? '#dcfce7' : '#fef3c7'}; color: ${isPaidStatus ? '#15803d' : '#b45309'}; }
    .body { padding: 28px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding-bottom: 20px; border-bottom: 1px solid #e2e8f0; }
    .section-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #64748b; margin-bottom: 6px; }
    .cust-name { font-size: 15px; font-weight: 700; }
    .muted { color: #475569; font-size: 12px; }
    .meta-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .meta-table td { padding: 3px 0; }
    .meta-table td:first-child { color: #64748b; }
    .meta-table td:last-child { text-align: right; font-weight: 600; }
    .items { width: 100%; border-collapse: collapse; margin-top: 22px; border: 1px solid #e2e8f0; }
    .items th { background: #f8fafc; border-bottom: 1px solid #e2e8f0; padding: 10px 14px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; text-align: left; }
    .items th:last-child, .items td:last-child { text-align: right; }
    .items td { padding: 12px 14px; border-bottom: 1px solid #eef2f7; }
    .summary { width: 280px; margin: 18px 0 0 auto; border-collapse: collapse; }
    .summary td { padding: 6px 0; font-size: 13px; }
    .summary td:first-child { color: #64748b; }
    .summary td:last-child { text-align: right; font-weight: 600; }
    .summary .total td { padding-top: 10px; border-top: 2px solid #e2e8f0; font-size: 16px; font-weight: 800; }
    .summary .total td:last-child { color: #6222cc; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 28px; text-align: center; font-size: 11px; color: #64748b; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="band">
      <div>
        <div class="brand-title">${escapeHtml(cfg.label)} Invoice</div>
        <div class="brand-sub">Billing Statement</div>
      </div>
      <div class="inv-meta">
        <div class="inv-no">${escapeHtml(invoiceCode)}</div>
        <div style="font-size:12px;color:#e9d5ff;margin-top:2px;">Issued: ${escapeHtml(invoiceDate)}</div>
        <span class="status-pill">${escapeHtml(statusLabel)}</span>
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div>
          <div class="section-label">Billed To</div>
          <div class="cust-name">${escapeHtml(customerName)}</div>
          <div class="muted">${escapeHtml(customerEmail)}</div>
        </div>
        <div>
          <div class="section-label">Request Details</div>
          <table class="meta-table">
            <tr><td>Request ID</td><td>${escapeHtml(requestCode)}</td></tr>
            <tr><td>Subscription</td><td>${escapeHtml(subCode)}</td></tr>
            <tr><td>Plan</td><td>${escapeHtml(planName)}</td></tr>
            <tr><td>Quantity / Item</td><td>${escapeHtml(itemDetail)}</td></tr>
          </table>
        </div>
      </div>
      <table class="items">
        <thead><tr><th>Description</th><th style="width:140px;">Amount</th></tr></thead>
        <tbody><tr><td>${escapeHtml(cfg.label)} — ${escapeHtml(itemDetail)}</td><td>${escapeHtml(formatMoney(subtotal, currency))}</td></tr></tbody>
      </table>
      <table class="summary">
        <tr><td>Subtotal</td><td>${escapeHtml(formatMoney(subtotal, currency))}</td></tr>
        <tr><td>Tax</td><td>${escapeHtml(formatMoney(tax, currency))}</td></tr>
        <tr class="total"><td>Net Total</td><td>${escapeHtml(formatMoney(net, currency))}</td></tr>
      </table>
    </div>
    <div class="footer">This is a system-generated invoice. For billing questions, please contact support.</div>
  </div>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const frameWin = iframe.contentWindow;
    const frameDoc = frameWin?.document;
    if (!frameWin || !frameDoc) {
      iframe.remove();
      toast.error('Could not open print preview.');
      return;
    }
    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();
    const cleanup = () => setTimeout(() => iframe.remove(), 500);
    frameWin.onafterprint = cleanup;
    setTimeout(() => {
      frameWin.focus();
      frameWin.print();
      cleanup();
    }, 150);
  };

  const handleSendMail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecord) return;
    setMailError('');
    setMailPaymentLink('');

    const accountId = getCustomerId(activeRecord);
    if (!accountId) return setMailError('This request is not linked to a valid customer account.');
    if (!mailCustomerEmail) return setMailError('Customer account has no email address.');
    if (!mailUserId) return setMailError('Could not detect your logged-in User ID.');
    if (!mailInvoiceId) return setMailError('Please select an invoice.');
    const trimmedUrl = mailWebsiteUrl.trim();
    if (trimmedUrl) {
      try {
        const parsed = new URL(trimmedUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          return setMailError('Website URL must start with http:// or https://');
        }
      } catch {
        return setMailError('Please enter a valid Website URL (e.g. https://example.com).');
      }
    }
    if (!mailSubject.trim()) return setMailError('Email subject is required.');
    if (!mailBody.trim()) return setMailError('Email message body is required.');

    const payload = new FormData();
    payload.append('request_type', requestType);
    payload.append('request_id', String(activeRecord.id));
    payload.append('Account_Id', accountId);
    payload.append('Invoice_Id', mailInvoiceId);
    payload.append('User_Id', mailUserId);
    if (trimmedUrl) payload.append('website_url', trimmedUrl);
    payload.append('subject', mailSubject.trim());
    payload.append('message', mailBody.trim());
    if (mailAttachment) payload.append('attachment', mailAttachment);

    try {
      const res = await sendRequestMail(payload).unwrap();
      if (res?.error) {
        setMailError(res.error);
        toast.error(res.error);
        return;
      }
      if (res?.sent > 0) {
        const link = res.success?.[0]?.payment_link;
        if (link) {
          setMailPaymentLink(link);
          setMailMode('preview');
        }
        toast.success(`${cfg.label} payment link email sent.`);
        refetch();
      } else {
        const reason = res?.failed?.[0]?.error || 'Failed to send payment link email.';
        setMailError(reason);
        toast.error(reason);
      }
    } catch (err: any) {
      const msg = err?.data?.error || 'Failed to send payment link email. Check mail settings.';
      setMailError(msg);
      toast.error(msg);
    }
  };

  const handleApply = async () => {
    if (!activeRecord) return;
    const rec = activeRecord;
    if (!isPaid(rec)) {
      toast.error('Payment must be completed before applying this request.');
      return;
    }
    const invoiceId = getInvoiceId(rec);
    if (!invoiceId) {
      toast.error('No invoice is linked to this request.');
      return;
    }
    const userIdNum = Number(getCurrentUserId());
    try {
      const res = await updateRequestPayment({
        request_type: requestType,
        request_id: rec.id,
        invoice_id: Number(invoiceId),
        mark_applied: true,
        ...(Number.isFinite(userIdNum) && userIdNum > 0 ? { approved_by: userIdNum } : {}),
      }).unwrap();

      const tSync = res?.data?.tenant_sync;
      const rSync = res?.data?.user_request_sync;
      const parts: string[] = [];
      if (tSync === 'SUCCESS') parts.push('tenant synced');
      if (rSync === 'SUCCESS') parts.push('user request synced');
      if (tSync === 'FAILED') parts.push('tenant sync failed');
      if (rSync === 'FAILED') parts.push('user request sync failed');
      const syncNote = parts.length ? ` (${parts.join(', ')})` : '';

      const email = getCustomerEmail(rec);
      if (email) {
        try {
          await sendApprovalMail({
            subject: `${cfg.label} Approved — ${getCode(rec)}`,
            To: email,
            Body: `<p>Dear ${escapeHtml(getCustomerName(rec))},</p><p>Your ${escapeHtml(cfg.label.toLowerCase())} request (<strong>${escapeHtml(getCode(rec))}</strong> — ${escapeHtml(getItemDetail(rec))}) has been approved and activated.</p><p>Thank you for continuing with us.</p>`,
          }).unwrap();
        } catch {
          toast.warning(`${cfg.label} applied${syncNote}, but the approval email failed to send.`);
        }
      }
      toast.success(`${cfg.label} applied${syncNote}.`);
      setActivePanel('view');
      refetch();
    } catch (err: any) {
      toast.error(String(err?.data?.message || err?.data?.error || `Failed to apply ${cfg.label.toLowerCase()}.`));
    }
  };

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records.filter((rec) => {
      const paid = isPaid(rec);
      if (statusFilter === 'paid' && !paid) return false;
      if (statusFilter === 'due' && paid) return false;
      if (!q) return true;
      return (
        getCode(rec).toLowerCase().includes(q) ||
        getCustomerName(rec).toLowerCase().includes(q) ||
        getPlanName(rec).toLowerCase().includes(q) ||
        getItemDetail(rec).toLowerCase().includes(q)
      );
    });
  }, [records, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / itemsPerPage));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRecords.slice(start, start + itemsPerPage);
  }, [filteredRecords, currentPage]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const panelTitle =
    activePanel === 'invoice'
      ? 'Invoice Generator'
      : activePanel === 'print'
        ? 'Print Invoice'
        : activePanel === 'mail'
          ? 'Payment Mail'
          : activePanel === 'apply'
            ? `Apply ${cfg.label}`
            : activeRecord
              ? getCode(activeRecord)
              : cfg.label;

  return (
    <div className="space-y-5 pb-10">
      <RequestModuleHeader
        title={cfg.title}
        subtitle={cfg.subtitle}
        breadcrumb={cfg.breadcrumb}
        icon={Icon}
        actions={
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
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={cn(requestCardClass, activePanel && activeRecord ? 'lg:col-span-7' : 'lg:col-span-12')}>
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#6222cc]" />
              <Input
                placeholder={cfg.searchPlaceholder}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-8 text-xs h-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | 'paid' | 'due');
                setCurrentPage(1);
              }}
              aria-label="Filter by status"
              className="h-9 px-3 rounded-md border border-input bg-background text-xs"
            >
              <option value="all">All Status</option>
              <option value="paid">Paid</option>
              <option value="due">Due</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className={requestTableClass}>
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Customer</th>
                  <th>{requestType === 'addon' ? 'Add-on' : 'Requested'}</th>
                  <th>Invoice</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                      Loading requests...
                    </td>
                  </tr>
                ) : isError ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-rose-600">
                      Could not load requests. Please refresh.
                    </td>
                  </tr>
                ) : paginatedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-500">
                      {cfg.emptyText}
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((rec) => {
                    const paid = isPaid(rec);
                    const synced = isSynced(rec);
                    const hasInvoice = Boolean(getInvoiceId(rec));
                    const isSelected = activePanel && activeRecord && String(activeRecord.id) === String(rec.id);
                    return (
                      <tr
                        key={rec.id}
                        className={cn(
                          'hover:bg-purple-50/30 transition-colors cursor-pointer',
                          isSelected && 'bg-purple-50/50'
                        )}
                        onClick={() => openPanel('view', rec)}
                      >
                        <td className="font-semibold text-[#6222cc]">{getCode(rec)}</td>
                        <td>
                          <div className="font-semibold text-slate-900">{getCustomerName(rec)}</div>
                          <div className="text-[11px] text-slate-500">{getSubCode(rec)}</div>
                        </td>
                        <td className="text-slate-700">{getItemDetail(rec)}</td>
                        <td className="text-slate-700">{getInvoiceCode(rec) || '—'}</td>
                        <td className="font-semibold text-slate-900 whitespace-nowrap">
                          {formatMoney(getNetAmount(rec), rec.Currency_code)}
                        </td>
                        <td>
                          <div className="flex flex-col items-start gap-1">
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-[10px] font-semibold',
                                paid
                                  ? 'bg-[#dcfce7] text-[#15803d] border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              )}
                            >
                              {paid ? 'PAID' : 'DUE'}
                            </Badge>
                            {synced && (
                              <span className="text-[10px] uppercase text-emerald-700 font-semibold">
                                Synced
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
                              disabled={!paid}
                              onClick={() => openPanel('apply', rec)}
                              className="h-8 w-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                              aria-label="Apply"
                              title={paid ? 'Apply & Sync' : 'Complete payment first to apply'}
                            >
                              <ClipboardCheck className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openPanel('mail', rec)}
                              className="h-8 w-8 text-[#6222cc] hover:text-[#511bae] hover:bg-purple-50"
                              aria-label="Send Payment Mail"
                              title="Send Razorpay Payment Mail"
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

        {/* Focused right-side action panel (no pill tab bar) */}
        {activePanel && activeRecord && (
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-[#6222cc] shrink-0">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{panelTitle}</h3>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0',
                        isPaid(activeRecord) ? 'bg-[#dcfce7] text-[#15803d]' : 'bg-amber-100 text-amber-800'
                      )}
                    >
                      {isPaid(activeRecord) ? 'Paid' : 'Due'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {getCustomerName(activeRecord)} · {getCode(activeRecord)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePanel}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer"
                aria-label="Close panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activePanel === 'view' && (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Customer</span><span className="font-semibold">{getCustomerName(activeRecord)}</span></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Email</span><span className="truncate max-w-[210px]">{getCustomerEmail(activeRecord) || '—'}</span></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Subscription</span><span className="font-medium">{getSubCode(activeRecord)}</span></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Plan</span><span>{getPlanName(activeRecord)}</span></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Requested</span><span className="font-semibold">{getItemDetail(activeRecord)}</span></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Invoice</span><span className="font-semibold text-[#6222cc]">{getInvoiceCode(activeRecord) || '—'}</span></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Sync Status</span><span className="font-semibold">{activeRecord.sync_status || 'Pending'}</span></div>
                  <div className="flex justify-between px-3.5 py-2.5 bg-purple-50/50"><span className="font-semibold">Amount</span><span className="font-bold text-[#6222cc]">{formatMoney(getNetAmount(activeRecord), activeRecord.Currency_code)}</span></div>
                </div>
                <div className="flex gap-2">
                  {!getInvoiceId(activeRecord) ? (
                    <Button size="sm" className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5" onClick={() => openPanel('invoice', activeRecord)}>
                      <FilePlus2 className="h-3.5 w-3.5" /> Generate Invoice
                    </Button>
                  ) : (
                    <Button size="sm" className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5" onClick={() => openPanel('mail', activeRecord)}>
                      <Mail className="h-3.5 w-3.5" /> Send Payment Mail
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={closePanel}>Close</Button>
                </div>
              </div>
            )}

            {activePanel === 'invoice' && (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-3 text-slate-700">
                  Generate an invoice for this {cfg.label.toLowerCase()} request. It will be linked automatically.
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Prefetched Billing Summary</div>
                  <div className="flex justify-between"><span className="text-slate-600">Invoice Amount</span><span className="font-medium">{formatMoney(getGrossAmount(activeRecord), activeRecord.Currency_code)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-600">Tax Amount</span><span className="font-medium">{formatMoney(getTaxAmount(activeRecord), activeRecord.Currency_code)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold">
                    <span>Net Payable</span>
                    <span className="text-[#6222cc]">{formatMoney(getGrossAmount(activeRecord) + getTaxAmount(activeRecord), activeRecord.Currency_code)}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5" disabled={isGeneratingInvoice || isPatching} onClick={handleGenerateInvoice}>
                    {(isGeneratingInvoice || isPatching) && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Yes, Generate Invoice
                  </Button>
                  <Button variant="outline" size="sm" onClick={closePanel}>Cancel</Button>
                </div>
              </div>
            )}

            {activePanel === 'print' && (
              <div className="space-y-4 text-xs">
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                  <div className="bg-[#6222cc] text-white px-4 py-3.5 flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] uppercase text-purple-100 font-semibold">{cfg.label} Invoice</div>
                      <div className="text-sm font-bold mt-0.5">{getCustomerName(activeRecord)}</div>
                      <div className="text-[11px] text-purple-100">{getCustomerEmail(activeRecord) || '—'}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{getInvoiceCode(activeRecord) || '—'}</div>
                      <span className={cn('inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold', isPaid(activeRecord) ? 'bg-[#dcfce7] text-[#15803d]' : 'bg-amber-100 text-amber-800')}>
                        {isPaid(activeRecord) ? 'PAID' : 'UNPAID'}
                      </span>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div><span className="text-slate-500 block">Request ID</span><strong>{getCode(activeRecord)}</strong></div>
                      <div><span className="text-slate-500 block">Subscription</span><strong>{getSubCode(activeRecord)}</strong></div>
                      <div><span className="text-slate-500 block">Plan</span><strong>{getPlanName(activeRecord)}</strong></div>
                      <div><span className="text-slate-500 block">Quantity</span><strong>{getItemDetail(activeRecord)}</strong></div>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-200 font-bold text-sm">
                      <span>Net Total</span>
                      <span className="text-[#6222cc]">{formatMoney(getNetAmount(activeRecord), activeRecord.Currency_code)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5" onClick={handlePrintInvoice}>
                    <Printer className="h-3.5 w-3.5" /> Print Invoice
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openPanel('mail', activeRecord)}>
                    <Mail className="h-3.5 w-3.5 mr-1" /> Send Mail
                  </Button>
                  <Button variant="outline" size="sm" onClick={closePanel}>Close</Button>
                </div>
              </div>
            )}

            {activePanel === 'mail' && (
              <form onSubmit={handleSendMail} className="space-y-3.5 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Recipient Email</span>
                    <span className={mailCustomerEmail ? 'font-medium text-slate-900' : 'text-rose-600 font-semibold'}>
                      {mailCustomerEmail || 'Missing email on account'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Sender SMTP</span>
                    {isMailConfigLoading ? (
                      <span className="text-slate-500 inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Checking...</span>
                    ) : mailConfig?.MailId ? (
                      <span className="font-medium text-emerald-700">{mailConfig.MailId}</span>
                    ) : (
                      <span className="text-amber-700 font-medium">Not configured</span>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Invoice <span className="text-rose-500">*</span></Label>
                  {isInvoicesLoading ? (
                    <div className="h-9 px-3 rounded-md border border-slate-200 bg-slate-50 flex items-center gap-2 text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading invoices...</div>
                  ) : (
                    <select
                      value={mailInvoiceId}
                      onChange={(e) => setMailInvoiceId(e.target.value)}
                      className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                      required
                    >
                      <option value="">Select Invoice...</option>
                      {availableInvoices.map((inv: any) => (
                        <option key={inv.id} value={String(inv.id)}>
                          {inv.Invoice_Id || `Invoice #${inv.id}`} — ₹{Number(inv.NetAmount || 0).toLocaleString('en-IN')}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Website URL <span className="text-slate-400 font-normal">(optional)</span></Label>
                  <Input type="url" value={mailWebsiteUrl} onChange={(e) => setMailWebsiteUrl(e.target.value)} placeholder="https://example.com" className="text-xs h-9" />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Subject <span className="text-rose-500">*</span></Label>
                  <Input value={mailSubject} onChange={(e) => setMailSubject(e.target.value)} className="text-xs h-9" required />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Email Message <span className="text-rose-500">*</span></Label>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      <button type="button" onClick={() => setMailMode('compose')} className={cn('px-2 py-0.5 rounded text-[11px] font-semibold', mailMode === 'compose' ? 'bg-[#6222cc] text-white' : 'text-slate-600')}>Compose</button>
                      <button type="button" onClick={() => setMailMode('preview')} className={cn('px-2 py-0.5 rounded text-[11px] font-semibold', mailMode === 'preview' ? 'bg-[#6222cc] text-white' : 'text-slate-600')}>Preview</button>
                    </div>
                  </div>
                  {mailMode === 'compose' ? (
                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                      <div className="flex justify-between px-2.5 py-1.5 bg-slate-50 border-b border-slate-200">
                        <button type="button" onClick={handleInsertPaymentLink} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-50 border border-purple-200 text-[#6222cc] text-[11px] font-semibold"><Link2 className="h-3 w-3" /> Insert Payment Link</button>
                        <button type="button" onClick={() => setMailBody(buildDefaultMailBody(activeRecord))} className="inline-flex items-center gap-1 px-2 py-0.5 text-slate-600 text-[11px]"><RotateCcw className="h-3 w-3" /> Reset</button>
                      </div>
                      <textarea ref={mailBodyRef} value={mailBody} onChange={(e) => setMailBody(e.target.value)} rows={6} required className="w-full px-3 py-2 text-xs focus:outline-none" />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 overflow-hidden bg-[#f4f3f9] p-2.5">
                      <div className="rounded-lg border border-purple-100 bg-white overflow-hidden">
                        <div className="bg-[#6222cc] px-3 py-2.5 text-white">
                          <div className="text-xs font-bold">{cfg.label} Billing</div>
                        </div>
                        <div className="p-3 space-y-2.5 text-[11px]">
                          <div className="whitespace-pre-wrap">{mailBody}</div>
                          <div className="text-center pt-1">
                            <span className="inline-block bg-[#6222cc] text-white font-semibold text-[11px] px-3.5 py-1.5 rounded-md">
                              Pay {formatMoney(Number(selectedInvoiceDetails?.NetAmount ?? getNetAmount(activeRecord)), activeRecord.Currency_code)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Attachment <span className="text-slate-400 font-normal">(optional)</span></Label>
                  <div className="flex items-center gap-2">
                    <Input ref={fileInputRef} type="file" onChange={(e) => setMailAttachment(e.target.files?.[0] || null)} className="text-xs h-9" />
                    {mailAttachment && (
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setMailAttachment(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}><X className="h-4 w-4" /></Button>
                    )}
                  </div>
                  {mailAttachment && <p className="text-[11px] text-slate-500 inline-flex items-center gap-1"><Paperclip className="h-3 w-3" /> {mailAttachment.name}</p>}
                </div>

                {mailError && <div className="rounded-lg border border-rose-200 bg-rose-50 text-rose-700 p-2.5 flex items-start gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{mailError}</span></div>}

                {mailPaymentLink && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 p-2.5 space-y-2">
                    <div className="flex items-center gap-1.5 font-semibold"><CheckCircle2 className="h-4 w-4" /> Email sent with Razorpay link</div>
                    <div className="flex items-center gap-1.5">
                      <Input readOnly value={mailPaymentLink} className="text-[11px] h-8 bg-white font-mono" />
                      <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => { navigator.clipboard?.writeText(mailPaymentLink); toast.success('Copied.'); }}><Copy className="h-3.5 w-3.5" /></Button>
                      <a href={mailPaymentLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border bg-background hover:bg-muted"><ExternalLink className="h-3.5 w-3.5" /></a>
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={isSendingMail || !mailCustomerEmail || !mailInvoiceId} className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5">
                    {isSendingMail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Send Payment Mail
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={closePanel}>Cancel</Button>
                </div>
              </form>
            )}

            {activePanel === 'apply' && (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Request ID</span><strong className="text-[#6222cc]">{getCode(activeRecord)}</strong></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Customer</span><strong>{getCustomerName(activeRecord)}</strong></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Quantity / Item</span><strong>{getItemDetail(activeRecord)}</strong></div>
                  <div className="flex justify-between px-3.5 py-2.5"><span className="text-slate-500">Invoice</span><strong>{getInvoiceCode(activeRecord) || '—'}</strong></div>
                  <div className="flex justify-between px-3.5 py-2.5 bg-purple-50/40"><span className="font-medium">Amount</span><strong className="text-[#6222cc]">{formatMoney(getNetAmount(activeRecord), activeRecord.Currency_code)}</strong></div>
                </div>
                <p className="text-slate-600">
                  This will update the Subscription, sync the customer&apos;s TenantSubscription and {cfg.label} request table, and send an approval email.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5" disabled={isApplying || isSendingApprovalMail} onClick={handleApply}>
                    {(isApplying || isSendingApprovalMail) && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Apply &amp; Sync
                  </Button>
                  <Button variant="outline" size="sm" onClick={closePanel}>Cancel</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
