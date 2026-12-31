'use client';

import React from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Eye,
  FilePlus2,
  Link2,
  Loader2,
  Mail,
  Paperclip,
  Printer,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { InvoiceRecord, RenewalDueRecord } from '@/service/api/superAdminService';

export type RenewalPanelTab = 'view' | 'invoice' | 'print' | 'mail' | 'apply';

interface RenewalActionsPanelProps {
  activePanel: RenewalPanelTab;
  record: RenewalDueRecord;
  onChangeTab: (tab: RenewalPanelTab, rec: RenewalDueRecord) => void;
  onClose: () => void;
  // Helpers
  getCustomerName: (rec: RenewalDueRecord) => string;
  getCustomerEmail: (rec: RenewalDueRecord) => string;
  getPlanName: (rec: RenewalDueRecord) => string;
  getSubscriptionCode: (rec: RenewalDueRecord) => string;
  getSubscriptionObject: (rec: RenewalDueRecord) => Record<string, any> | null;
  getInvoiceCode: (rec: RenewalDueRecord) => string;
  getInvoiceNumericId: (rec: RenewalDueRecord) => string;
  getInvoiceObject: (rec: RenewalDueRecord) => Record<string, any> | null;
  getRenewalDueDate: (rec: RenewalDueRecord) => string;
  getRenewalAmount: (rec: RenewalDueRecord) => number;
  getCurrencySymbol: (rec: RenewalDueRecord) => string;
  formatMoney: (amount: number, symbol?: string) => string;
  formatDateLabel: (dateStr: string) => string;
  isRenewalPaid: (rec: RenewalDueRecord) => boolean;
  // Invoice generator
  isGeneratingInvoice: boolean;
  isPatching: boolean;
  onGenerateInvoice: () => void;
  // Mail form
  mailUserId: string;
  mailCustomerEmail: string;
  mailConfig: { MailId?: string } | null | undefined;
  isMailConfigLoading: boolean;
  availableInvoices: Array<InvoiceRecord | Record<string, any>>;
  isInvoicesLoading: boolean;
  isInvoicesError: boolean;
  mailInvoiceId: string;
  setMailInvoiceId: (id: string) => void;
  mailWebsiteUrl: string;
  setMailWebsiteUrl: (v: string) => void;
  selectedInvoiceDetails: Record<string, any> | null;
  mailSubject: string;
  setMailSubject: (v: string) => void;
  mailBody: string;
  setMailBody: (v: string) => void;
  mailAttachment: File | null;
  setMailAttachment: (f: File | null) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  mailError: string;
  mailPaymentLink: string;
  isSendingMail: boolean;
  onSendMail: (e: React.FormEvent) => void;
  // Apply
  isSendingApprovalMail: boolean;
  isApplyCancelConfirmOpen: boolean;
  setIsApplyCancelConfirmOpen: (open: boolean) => void;
  onConfirmApply: () => void;
}

export function RenewalActionsPanel({
  activePanel,
  record,
  onChangeTab,
  onClose,
  getCustomerName,
  getCustomerEmail,
  getPlanName,
  getSubscriptionCode,
  getSubscriptionObject,
  getInvoiceCode,
  getInvoiceNumericId,
  getInvoiceObject,
  getRenewalDueDate,
  getRenewalAmount,
  getCurrencySymbol,
  formatMoney,
  formatDateLabel,
  isRenewalPaid,
  isGeneratingInvoice,
  isPatching,
  onGenerateInvoice,
  mailUserId,
  mailCustomerEmail,
  mailConfig,
  isMailConfigLoading,
  availableInvoices,
  isInvoicesLoading,
  isInvoicesError,
  mailInvoiceId,
  setMailInvoiceId,
  mailWebsiteUrl,
  setMailWebsiteUrl,
  selectedInvoiceDetails,
  mailSubject,
  setMailSubject,
  mailBody,
  setMailBody,
  mailAttachment,
  setMailAttachment,
  fileInputRef,
  mailError,
  mailPaymentLink,
  isSendingMail,
  onSendMail,
  isSendingApprovalMail,
  isApplyCancelConfirmOpen,
  setIsApplyCancelConfirmOpen,
  onConfirmApply,
}: RenewalActionsPanelProps) {
  const [mailMode, setMailMode] = React.useState<'compose' | 'preview'>('compose');
  const mailBodyRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    if (mailPaymentLink) {
      setMailMode('preview');
    }
  }, [mailPaymentLink]);

  React.useEffect(() => {
    setMailMode('compose');
  }, [record.id]);

  const buildDefaultMailBody = () => {
    const customerName = getCustomerName(record);
    const planName = getPlanName(record);
    const invCode =
      selectedInvoiceDetails?.Invoice_Id || getInvoiceCode(record) || '';
    const dueLabel = formatDateLabel(getRenewalDueDate(record));
    const renCode = record.Renewal_Id || `REN-${record.id}`;
    return [
      `Dear ${customerName || 'Customer'},`,
      '',
      `An invoice${invCode ? ` (${invCode})` : ''} has been generated for your ${planName !== '—' ? `${planName} ` : ''}subscription renewal (${renCode}).`,
      `Please review the invoice summary below and complete your payment${dueLabel !== '—' ? ` on or before ${dueLabel}` : ''} to ensure uninterrupted service.`,
      '',
      `Pay securely here: {{PAYMENT_LINK}}`,
      '',
      `If you have already completed this payment, please disregard this email.`,
    ].join('\n');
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
    const next = mailBody.slice(0, start) + token + mailBody.slice(end);
    setMailBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const paid = isRenewalPaid(record);
  const hasInvoice = Boolean(getInvoiceNumericId(record));
  const symbol = getCurrencySymbol(record);
  const invObj = getInvoiceObject(record);
  const subObj = getSubscriptionObject(record);

  const escapeHtml = (value: unknown) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const handlePrintInvoice = () => {
    const invoiceCode = getInvoiceCode(record) || '—';
    const invoiceDate = formatDateLabel(
      invObj?.Invoice_Date ? String(invObj.Invoice_Date).slice(0, 10) : ''
    );
    const dueDate = formatDateLabel(getRenewalDueDate(record));
    const customerName = getCustomerName(record);
    const customerEmail = getCustomerEmail(record) || '—';
    const renewalCode = record.Renewal_Id || `REN-${record.id}`;
    const subscriptionCode = getSubscriptionCode(record);
    const planName = getPlanName(record);
    const billingCycle = record.Billing_Cycle || record.RenewalPeriod || '—';
    const description = `${invObj?.InvoiceFor || 'Subscription Renewal'} — ${planName}`;
    const statusLabel = String(invObj?.Payment_Status || record.Payment_Status || 'Unpaid').toUpperCase();
    const isPaidStatus = statusLabel === 'PAID' || statusLabel === 'SUCCESS';
    const paymentObj = record.Payment_id && typeof record.Payment_id === 'object' ? record.Payment_id : null;
    const paymentRef = paymentObj?.Transaction_No || paymentObj?.Payment_Id || '';

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${escapeHtml(invoiceCode)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
      font-size: 13px;
      line-height: 1.5;
    }
    .sheet {
      width: 100%;
      max-width: 720px;
      margin: 0 auto;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      overflow: hidden;
    }
    .band {
      background: #6222cc;
      color: #ffffff;
      padding: 24px 28px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand-title { font-size: 20px; font-weight: 800; letter-spacing: -0.2px; }
    .brand-sub { font-size: 11px; color: #e9d5ff; margin-top: 3px; text-transform: uppercase; letter-spacing: 0.8px; }
    .inv-meta { text-align: right; }
    .inv-no { font-size: 16px; font-weight: 800; letter-spacing: 0.3px; }
    .status-pill {
      display: inline-block;
      margin-top: 8px;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.6px;
      background: ${isPaidStatus ? '#dcfce7' : '#fef3c7'};
      color: ${isPaidStatus ? '#15803d' : '#b45309'};
    }
    .body { padding: 28px; }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e2e8f0;
    }
    .section-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.7px;
      color: #64748b;
      margin-bottom: 6px;
    }
    .cust-name { font-size: 15px; font-weight: 700; color: #0f172a; }
    .muted { color: #475569; font-size: 12px; margin-top: 2px; }
    .meta-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .meta-table td { padding: 3px 0; }
    .meta-table td:first-child { color: #64748b; }
    .meta-table td:last-child { text-align: right; font-weight: 600; color: #0f172a; }
    .items {
      width: 100%;
      border-collapse: collapse;
      margin-top: 22px;
      border: 1px solid #e2e8f0;
    }
    .items th {
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      padding: 10px 14px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #475569;
      text-align: left;
    }
    .items th:last-child, .items td:last-child { text-align: right; }
    .items td {
      padding: 12px 14px;
      border-bottom: 1px solid #eef2f7;
      font-size: 13px;
    }
    .summary {
      width: 280px;
      margin: 18px 0 0 auto;
      border-collapse: collapse;
    }
    .summary td { padding: 6px 0; font-size: 13px; }
    .summary td:first-child { color: #64748b; }
    .summary td:last-child { text-align: right; font-weight: 600; }
    .summary .total td {
      padding-top: 10px;
      margin-top: 6px;
      border-top: 2px solid #e2e8f0;
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
    }
    .summary .total td:last-child { color: #6222cc; }
    .note {
      margin-top: 24px;
      padding: 12px 14px;
      border-radius: 8px;
      background: ${isPaidStatus ? '#f0fdf4' : '#f8fafc'};
      border: 1px solid ${isPaidStatus ? '#bbf7d0' : '#e2e8f0'};
      font-size: 12px;
      color: ${isPaidStatus ? '#166534' : '#475569'};
    }
    .footer {
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      padding: 14px 28px;
      text-align: center;
      font-size: 11px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="band">
      <div>
        <div class="brand-title">Subscription Renewal Invoice</div>
        <div class="brand-sub">Tax Invoice &amp; Billing Statement</div>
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
          <div class="section-label">Renewal &amp; Subscription Details</div>
          <table class="meta-table">
            <tr><td>Renewal ID</td><td>${escapeHtml(renewalCode)}</td></tr>
            <tr><td>Subscription ID</td><td>${escapeHtml(subscriptionCode)}</td></tr>
            <tr><td>Plan</td><td>${escapeHtml(planName)}</td></tr>
            <tr><td>Billing Cycle</td><td>${escapeHtml(billingCycle)}</td></tr>
            <tr><td>Due Date</td><td>${escapeHtml(dueDate)}</td></tr>
          </table>
        </div>
      </div>

      <table class="items">
        <thead>
          <tr>
            <th>Description</th>
            <th style="width:140px;">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${escapeHtml(description)}</td>
            <td>${escapeHtml(formatMoney(invAmount, symbol))}</td>
          </tr>
        </tbody>
      </table>

      <table class="summary">
        <tr><td>Subtotal</td><td>${escapeHtml(formatMoney(invAmount, symbol))}</td></tr>
        <tr><td>Tax</td><td>${escapeHtml(formatMoney(taxAmount, symbol))}</td></tr>
        <tr class="total"><td>Net Total</td><td>${escapeHtml(formatMoney(netAmount, symbol))}</td></tr>
      </table>

      <div class="note">
        ${isPaidStatus
          ? `<strong>Payment Received:</strong> Thank you! This invoice has been marked as paid${paymentRef ? ` (Reference: ${escapeHtml(paymentRef)})` : ''}.`
          : `<strong>Payment Due:</strong> Please complete the payment of ${escapeHtml(formatMoney(netAmount, symbol))} on or before ${escapeHtml(dueDate)} to ensure uninterrupted service.`
        }
      </div>
    </div>

    <div class="footer">
      This is a system-generated invoice. For any billing questions, please contact our support team.
    </div>
  </div>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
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

    const cleanup = () => {
      setTimeout(() => iframe.remove(), 500);
    };
    frameWin.onafterprint = cleanup;
    setTimeout(() => {
      frameWin.focus();
      frameWin.print();
      cleanup();
    }, 150);
  };

  const title =
    activePanel === 'invoice'
      ? 'Invoice Generator'
      : activePanel === 'print'
        ? 'Print Invoice'
        : activePanel === 'mail'
          ? 'Payment Mail'
          : activePanel === 'apply'
            ? 'Apply Renewal'
            : record.Renewal_Id || `REN-${record.id}`;

  const rawGross =
    [
      subObj?.SuscriptionAmount,
      subObj?.UnitPrice,
      record.PlangrossAmount,
      record.PlanNetAmount,
      record.Total_Amount,
      record.RenewalAmount,
    ]
      .map((v) => Number(v))
      .find((n) => Number.isFinite(n) && n > 0) ?? 0;
  const rawTax =
    [subObj?.TaxAmount, record.PlanTaxAmount, record.TaxAmount]
      .map((v) => Number(v))
      .find((n) => Number.isFinite(n) && n > 0) ?? 0;
  const invAmount = Number(invObj?.InvoiceAmount ?? getRenewalAmount(record));
  const taxAmount = Number(invObj?.TaxAmount ?? record.PlanTaxAmount ?? 0);
  const netAmount = Number(invObj?.NetAmount ?? invAmount + taxAmount);

  return (
    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4 print:col-span-12 print:border-0 print:shadow-none print:p-0">
      {/* Header matching ProductCategoryScreen */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 print:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-[#6222cc] shrink-0">
            {activePanel === 'invoice' ? (
              <FilePlus2 className="h-4 w-4" />
            ) : activePanel === 'print' ? (
              <Printer className="h-4 w-4" />
            ) : activePanel === 'mail' ? (
              <Mail className="h-4 w-4" />
            ) : activePanel === 'apply' ? (
              <ClipboardCheck className="h-4 w-4" />
            ) : (
              <CalendarClock className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 truncate">{title}</h3>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0',
                  paid ? 'bg-[#dcfce7] text-[#15803d]' : 'bg-amber-100 text-amber-800'
                )}
              >
                {paid ? 'Paid' : 'Due'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {getCustomerName(record)} ·{' '}
              <span className="font-mono">{record.Renewal_Id || `REN-${record.id}`}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          title="Close panel"
          aria-label="Close panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* OVERVIEW */}
      {activePanel === 'view' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Customer</span>
              <span className="font-semibold text-slate-900 text-right">{getCustomerName(record)}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Customer Email</span>
              <span className="text-slate-800 truncate max-w-[220px]">{getCustomerEmail(record) || '—'}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Plan</span>
              <span className="font-medium text-slate-800">{getPlanName(record)}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Subscription</span>
              <span className="font-mono text-slate-800">{getSubscriptionCode(record)}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Invoice</span>
              <span className="font-mono font-semibold text-[#6222cc]">{getInvoiceCode(record) || '—'}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Mail Sent</span>
              <span className={record.Invoiceemail_Sent_Flag ? 'text-emerald-700 font-semibold' : 'text-slate-600'}>
                {record.Invoiceemail_Sent_Flag ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Due Date</span>
              <span className="font-medium text-slate-800">{formatDateLabel(getRenewalDueDate(record))}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Billing Cycle</span>
              <span>{record.Billing_Cycle || record.RenewalPeriod || '—'}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Payment Status</span>
              <span className="uppercase font-semibold">{record.Payment_Status || 'pending'}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Renewal Status</span>
              <span className="uppercase font-semibold">{record.Renewal_Status || 'pending'}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5 bg-purple-50/50">
              <span className="font-semibold text-slate-800">Renewal Amount</span>
              <span className="font-bold text-[#6222cc] text-sm">
                {formatMoney(getRenewalAmount(record), symbol)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!hasInvoice ? (
              <Button
                type="button"
                size="sm"
                className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
                onClick={() => onChangeTab('invoice', record)}
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                Generate Invoice
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
                onClick={() => onChangeTab('mail', record)}
              >
                <Mail className="h-3.5 w-3.5" />
                Send Payment Mail
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* INVOICE GENERATOR */}
      {activePanel === 'invoice' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-3 text-slate-700 leading-relaxed">
            Do you want to generate an invoice for this subscription renewal? The invoice will
            automatically be linked to this renewal record.
          </div>
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Renewal ID</span>
              <span className="font-mono font-semibold text-[#6222cc]">
                {record.Renewal_Id || `REN-${record.id}`}
              </span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Customer</span>
              <span className="font-semibold text-slate-900">{getCustomerName(record)}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Subscription</span>
              <span className="font-mono text-slate-800">{getSubscriptionCode(record)}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Plan</span>
              <span className="font-medium text-slate-800">{getPlanName(record)}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Due Date</span>
              <span>{formatDateLabel(getRenewalDueDate(record))}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Prefetched Billing Summary
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Invoice Amount</span>
              <span className="font-medium text-slate-900">{formatMoney(rawGross, symbol)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Tax Amount</span>
              <span className="font-medium text-slate-900">{formatMoney(rawTax, symbol)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold">
              <span className="text-slate-900">Net Payable</span>
              <span className="text-[#6222cc]">{formatMoney(rawGross + rawTax, symbol)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
              disabled={isGeneratingInvoice || isPatching}
              onClick={onGenerateInvoice}
            >
              {(isGeneratingInvoice || isPatching) && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Yes, Generate Invoice
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isGeneratingInvoice || isPatching}
              onClick={onClose}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* PRINT INVOICE */}
      {activePanel === 'print' && (() => {
        const statusLabel = String(invObj?.Payment_Status || record.Payment_Status || 'Unpaid').toUpperCase();
        const isPaidStatus = statusLabel === 'PAID' || statusLabel === 'SUCCESS';
        return (
        <div className="space-y-4 text-xs">
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            {/* Branded Invoice Header */}
            <div className="bg-[#6222cc] text-white px-4 py-3.5 flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-purple-100 font-semibold">
                  Subscription Renewal Invoice
                </div>
                <div className="text-sm font-bold mt-0.5">{getCustomerName(record)}</div>
                <div className="text-[11px] text-purple-100">{getCustomerEmail(record) || '—'}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold text-sm tracking-wide">{getInvoiceCode(record) || '—'}</div>
                <div className="text-[11px] text-purple-100 mt-0.5">
                  {formatDateLabel(invObj?.Invoice_Date ? String(invObj.Invoice_Date).slice(0, 10) : '')}
                </div>
                <span
                  className={cn(
                    'inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide',
                    isPaidStatus ? 'bg-[#dcfce7] text-[#15803d]' : 'bg-amber-100 text-amber-800'
                  )}
                >
                  {statusLabel}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-500">Renewal ID</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {record.Renewal_Id || `REN-${record.id}`}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-500">Subscription</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{getSubscriptionCode(record)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-500">Plan</div>
                  <div className="font-medium text-slate-800 mt-0.5">{getPlanName(record)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-500">Due Date</div>
                  <div className="font-medium text-slate-800 mt-0.5">{formatDateLabel(getRenewalDueDate(record))}</div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 font-semibold text-slate-700">Description</th>
                      <th className="px-3 py-2 font-semibold text-slate-700 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="px-3 py-2 text-slate-800">
                        {invObj?.InvoiceFor || 'Subscription Renewal'} — {getPlanName(record)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-slate-900 whitespace-nowrap">
                        {formatMoney(invAmount, symbol)}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="px-3 py-2 text-slate-600">Tax</td>
                      <td className="px-3 py-2 text-right text-slate-800 whitespace-nowrap">
                        {formatMoney(taxAmount, symbol)}
                      </td>
                    </tr>
                    <tr className="bg-purple-50/60">
                      <td className="px-3 py-2.5 font-bold text-slate-900">Net Total</td>
                      <td className="px-3 py-2.5 text-right font-bold text-sm text-[#6222cc] whitespace-nowrap">
                        {formatMoney(netAmount, symbol)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
              onClick={handlePrintInvoice}
            >
              <Printer className="h-3.5 w-3.5" />
              Print Invoice
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChangeTab('mail', record)}
            >
              <Mail className="h-3.5 w-3.5 mr-1" />
              Send Mail
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
        );
      })()}

      {/* SEND RAZORPAY PAYMENT MAIL */}
      {activePanel === 'mail' && (
        <form onSubmit={onSendMail} className="space-y-3.5 text-xs">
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
                <span className="text-slate-500 inline-flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" /> Checking...
                </span>
              ) : mailConfig?.MailId ? (
                <span className="font-medium text-emerald-700">{mailConfig.MailId}</span>
              ) : (
                <span className="text-amber-700 font-medium">Not configured</span>
              )}
            </div>
          </div>

          {!mailCustomerEmail && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 text-rose-700 p-2.5 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                This customer account has no email address. Add an email on the customer profile before sending the payment mail.
              </span>
            </div>
          )}

          {!isMailConfigLoading && mailUserId && !mailConfig?.MailId && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 text-amber-800 p-2.5 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                No SMTP mail configuration was found for your account. Please configure your sender email settings before sending payment links.
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="mail-invoice" className="text-xs font-semibold">
              Invoice <span className="text-rose-500">*</span>
            </Label>
            {isInvoicesLoading ? (
              <div className="h-9 px-3 rounded-md border border-slate-200 bg-slate-50 flex items-center gap-2 text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading customer invoices...
              </div>
            ) : availableInvoices.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 text-amber-800 p-2.5 space-y-2">
                <p>
                  {isInvoicesError
                    ? 'Could not load invoices for this customer.'
                    : 'No invoice found for this customer. Generate an invoice first to create a Razorpay payment link.'}
                </p>
                {!isInvoicesError && (
                  <Button
                    type="button"
                    size="sm"
                    className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5 h-7 text-[11px]"
                    onClick={() => onChangeTab('invoice', record)}
                  >
                    <FilePlus2 className="h-3 w-3" />
                    Generate Invoice First
                  </Button>
                )}
              </div>
            ) : (
              <select
                id="mail-invoice"
                value={mailInvoiceId}
                onChange={(e) => setMailInvoiceId(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                required
              >
                <option value="">Select Invoice...</option>
                {availableInvoices.map((inv: any) => (
                  <option key={inv.id} value={String(inv.id)}>
                    {inv.Invoice_Id || `Invoice #${inv.id}`} — ₹
                    {Number(inv.NetAmount || 0).toLocaleString('en-IN')}
                    {inv.Invoice_Date ? ` — ${String(inv.Invoice_Date).slice(0, 10)}` : ''}
                    {inv.Payment_Status ? ` (${inv.Payment_Status})` : ''}
                  </option>
                ))}
              </select>
            )}
            {selectedInvoiceDetails && (
              <p className="text-[11px] text-slate-500">
                Amount to charge via Razorpay:{' '}
                <span className="font-semibold text-slate-900">
                  ₹{Number(selectedInvoiceDetails.NetAmount || 0).toLocaleString('en-IN')}
                </span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mail-website-url" className="text-xs font-semibold">
              Website URL <span className="text-slate-400 font-normal">(optional)</span>
            </Label>
            <Input
              id="mail-website-url"
              type="url"
              value={mailWebsiteUrl}
              onChange={(e) => setMailWebsiteUrl(e.target.value)}
              placeholder="https://example.com"
              className="text-xs h-9"
            />
            <p className="text-[11px] text-slate-500">
              Optional. If provided, shown as the footer link in the payment email (http:// or https://).
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mail-subject" className="text-xs font-semibold">
              Subject <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="mail-subject"
              value={mailSubject}
              onChange={(e) => setMailSubject(e.target.value)}
              placeholder="Renewal Payment Link"
              className="text-xs h-9"
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="mail-body" className="text-xs font-semibold">
                Email Message <span className="text-rose-500">*</span>
              </Label>
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setMailMode('compose')}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center gap-1',
                    mailMode === 'compose'
                      ? 'bg-[#6222cc] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <Mail className="h-3 w-3" />
                  Compose
                </button>
                <button
                  type="button"
                  onClick={() => setMailMode('preview')}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center gap-1',
                    mailMode === 'preview'
                      ? 'bg-[#6222cc] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  <Eye className="h-3 w-3" />
                  Preview
                </button>
              </div>
            </div>

            {mailMode === 'compose' ? (
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden focus-within:border-[#6222cc] focus-within:ring-2 focus-within:ring-purple-100 transition-all">
                {/* Compose toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 bg-slate-50/90 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={handleInsertPaymentLink}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-purple-50 hover:bg-purple-100 border border-purple-200 text-[#6222cc] text-[11px] font-semibold transition-colors"
                  >
                    <Link2 className="h-3 w-3" />
                    Insert Payment Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setMailBody(buildDefaultMailBody())}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-200/70 text-slate-600 text-[11px] font-medium transition-colors"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Template
                  </button>
                </div>

                {/* Editable mail body */}
                <textarea
                  ref={mailBodyRef}
                  id="mail-body"
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                  rows={8}
                  required
                  placeholder="Write your renewal payment message here..."
                  className="w-full px-3 py-2.5 text-xs text-slate-800 leading-relaxed bg-white focus:outline-none resize-y min-h-[168px]"
                />

                {/* Inline Razorpay link block attached to the mail */}
                <div className="px-3 py-2.5 bg-purple-50/60 border-t border-purple-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#6222cc] flex items-center gap-1.5">
                      <Link2 className="h-3.5 w-3.5 shrink-0" />
                      {mailPaymentLink ? 'Razorpay Payment Link Ready' : 'Razorpay Payment Link (auto-attached)'}
                    </div>
                    <p className="text-[11px] text-slate-600 truncate mt-0.5 font-mono">
                      {mailPaymentLink
                        ? mailPaymentLink
                        : selectedInvoiceDetails
                          ? `Pay ${formatMoney(Number(selectedInvoiceDetails.NetAmount || 0), symbol)} securely — generated when you click Send`
                          : 'Select an invoice above to attach the payment link'}
                    </p>
                  </div>
                  {mailBody.includes('{{PAYMENT_LINK}}') && (
                    <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-purple-200 text-[#6222cc]">
                      Inline linked
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* Branded Email Preview matching the sent email layout */
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-[#f4f3f9] p-2.5">
                <div className="rounded-xl border border-purple-100 bg-white overflow-hidden shadow-2xs">
                  <div className="bg-gradient-to-r from-[#6222cc] to-[#4a16a1] px-4 py-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-white">Renewal Billing</div>
                      <div className="text-[10px] text-purple-100">Subscription Billing &amp; Renewal Notice</div>
                    </div>
                    <span className="text-[9px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30">
                      INVOICE DUE
                    </span>
                  </div>
                  <div className="p-4 space-y-3 text-[11px] text-slate-700 leading-relaxed">
                    <div className="whitespace-pre-wrap break-words">
                      {mailBody.split('{{PAYMENT_LINK}}').map((part, idx, arr) => (
                        <React.Fragment key={idx}>
                          {part}
                          {idx < arr.length - 1 && (
                            mailPaymentLink ? (
                              <a
                                href={mailPaymentLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#6222cc] font-semibold underline break-all"
                              >
                                {mailPaymentLink}
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-50 border border-purple-200 text-[#6222cc] font-mono text-[10px]">
                                <Link2 className="h-2.5 w-2.5" />
                                razorpay payment link
                              </span>
                            )
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    <div className="rounded-lg border border-slate-200 overflow-hidden text-[11px]">
                      <div className="bg-[#f8f7fc] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6222cc] border-b border-slate-200">
                        Invoice Summary
                      </div>
                      <div className="divide-y divide-slate-100">
                        <div className="flex justify-between gap-2 px-3 py-1.5">
                          <span className="text-slate-500">Invoice Number</span>
                          <span className="font-semibold text-slate-900">
                            {selectedInvoiceDetails?.Invoice_Id || getInvoiceCode(record) || '—'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 px-3 py-1.5">
                          <span className="text-slate-500">Renewal Reference</span>
                          <span className="font-semibold text-[#6222cc]">
                            {record.Renewal_Id || `REN-${record.id}`}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 px-3 py-1.5">
                          <span className="text-slate-500">Plan</span>
                          <span className="font-medium text-slate-900 text-right">{getPlanName(record)}</span>
                        </div>
                        <div className="flex justify-between gap-2 px-3 py-2 bg-[#f5f3ff]">
                          <span className="font-bold text-slate-900">Total Amount Due</span>
                          <span className="font-bold text-[#6222cc]">
                            {formatMoney(
                              Number(selectedInvoiceDetails?.NetAmount ?? getRenewalAmount(record)),
                              symbol
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-center pt-1">
                      <span className="inline-block bg-[#6222cc] text-white font-semibold text-[11px] px-3.5 py-1.5 rounded-md">
                        Pay{' '}
                        {formatMoney(
                          Number(selectedInvoiceDetails?.NetAmount ?? getRenewalAmount(record)),
                          symbol
                        )}
                      </span>
                      <p className="text-[10px] text-slate-500 mt-1.5 break-all">
                        {mailPaymentLink
                          ? mailPaymentLink
                          : 'Secure Razorpay payment link will appear here once sent'}
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 text-center text-[10px] text-slate-500 break-all">
                    {mailWebsiteUrl.trim() ? (
                      /^https?:\/\//i.test(mailWebsiteUrl.trim()) ? (
                        <>
                          Visit us at{' '}
                          <a
                            href={mailWebsiteUrl.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#6222cc] font-semibold underline"
                          >
                            {mailWebsiteUrl.trim()}
                          </a>
                        </>
                      ) : (
                        <>Visit us at {mailWebsiteUrl.trim()}</>
                      )
                    ) : (
                      '© Subscription Billing Team'
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mail-attachment" className="text-xs font-semibold">
              Attachment <span className="text-slate-400 font-normal">(optional)</span>
            </Label>
            <div className="flex items-center gap-2">
              <Input
                ref={fileInputRef}
                id="mail-attachment"
                type="file"
                onChange={(e) => setMailAttachment(e.target.files?.[0] || null)}
                className="text-xs h-9 file:text-xs"
              />
              {mailAttachment && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={() => {
                    setMailAttachment(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  aria-label="Remove attachment"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            {mailAttachment && (
              <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                <Paperclip className="h-3 w-3" /> {mailAttachment.name}
              </p>
            )}
          </div>

          {mailError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 text-rose-700 p-2.5 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{mailError}</span>
            </div>
          )}

          {mailPaymentLink && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 p-3 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                Email sent with Razorpay payment link
              </div>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={mailPaymentLink}
                  className="text-[11px] h-8 bg-white border-emerald-200 font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={() => {
                    navigator.clipboard?.writeText(mailPaymentLink);
                    toast.success('Payment link copied.');
                  }}
                  title="Copy payment link"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <a
                  href={mailPaymentLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open payment link"
                  aria-label="Open payment link"
                  className="inline-flex items-center justify-center h-8 w-8 shrink-0 rounded-lg border border-border bg-background hover:bg-muted hover:text-foreground transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="submit"
              size="sm"
              disabled={
                isSendingMail ||
                !mailCustomerEmail ||
                !mailInvoiceId ||
                availableInvoices.length === 0
              }
              className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
            >
              {isSendingMail ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Send Payment Mail
                </>
              )}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* APPLY RENEWAL */}
      {activePanel === 'apply' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Renewal ID</span>
              <span className="font-mono font-semibold text-[#6222cc]">
                {record.Renewal_Id || `REN-${record.id}`}
              </span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Customer Name</span>
              <span className="font-semibold text-slate-900">{getCustomerName(record)}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Plan Name</span>
              <span>{getPlanName(record)}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5">
              <span className="text-slate-500">Renewal Date</span>
              <span>{formatDateLabel(getRenewalDueDate(record))}</span>
            </div>
            <div className="flex justify-between gap-2 px-3.5 py-2.5 bg-purple-50/40">
              <span className="text-slate-600 font-medium">Renewal Amount</span>
              <span className="font-bold text-[#6222cc] text-sm">
                {formatMoney(getRenewalAmount(record), symbol)}
              </span>
            </div>
          </div>

          {isApplyCancelConfirmOpen && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 space-y-2.5">
              <div className="font-semibold text-rose-800">Discard Apply Action?</div>
              <p className="text-rose-700">Are you sure you want to cancel applying this renewal?</p>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsApplyCancelConfirmOpen(false)}
                >
                  No, Keep Open
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={onClose}
                >
                  Yes, Cancel
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
              disabled={isPatching || isSendingApprovalMail}
              onClick={onConfirmApply}
            >
              {(isPatching || isSendingApprovalMail) && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Apply
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPatching || isSendingApprovalMail}
              onClick={() => setIsApplyCancelConfirmOpen(true)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
