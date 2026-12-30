'use client';

import React from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  FilePlus2,
  Loader2,
  Mail,
  Paperclip,
  Printer,
  Send,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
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
  selectedInvoiceDetails: Record<string, any> | null;
  mailSubject: string;
  setMailSubject: (v: string) => void;
  mailWebsiteUrl: string;
  setMailWebsiteUrl: (v: string) => void;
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
  selectedInvoiceDetails,
  mailSubject,
  setMailSubject,
  mailWebsiteUrl,
  setMailWebsiteUrl,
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
  const paid = isRenewalPaid(record);
  const hasInvoice = Boolean(getInvoiceNumericId(record));
  const hasPaymentFlag = Boolean(record.InvoicegenFlag);
  const symbol = getCurrencySymbol(record);
  const invObj = getInvoiceObject(record);
  const subObj = getSubscriptionObject(record);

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

      {/* Pill Tab Bar matching ProductCategoryScreen */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs print:hidden">
        <button
          type="button"
          onClick={() => onChangeTab('view', record)}
          className={cn(
            'px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors',
            activePanel === 'view'
              ? 'bg-[#6222cc] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-[#6222cc]'
          )}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => onChangeTab(hasInvoice ? 'print' : 'invoice', record)}
          className={cn(
            'px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors',
            activePanel === 'invoice' || activePanel === 'print'
              ? 'bg-[#6222cc] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-[#6222cc]'
          )}
        >
          {hasInvoice ? 'Print Invoice' : 'Invoice Generator'}
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('mail', record)}
          className={cn(
            'px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors',
            activePanel === 'mail'
              ? 'bg-[#6222cc] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-[#6222cc]'
          )}
        >
          Payment Mail
        </button>
        <button
          type="button"
          disabled={!hasPaymentFlag && !paid}
          onClick={() => onChangeTab('apply', record)}
          className={cn(
            'px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors',
            activePanel === 'apply'
              ? 'bg-[#6222cc] text-white shadow-xs cursor-pointer'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-[#6222cc] cursor-pointer',
            !hasPaymentFlag && !paid && 'opacity-45 cursor-not-allowed hover:bg-slate-100 hover:text-slate-700'
          )}
        >
          Apply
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
      {activePanel === 'print' && (
        <div className="space-y-4 text-xs">
          <div
            id="renewal-print-invoice"
            className="space-y-4 text-xs border border-slate-200 rounded-xl p-4 bg-white print:border-0 print:rounded-none print:p-8"
          >
            <style>{`
              @media print {
                body * { visibility: hidden !important; }
                #renewal-print-invoice, #renewal-print-invoice * { visibility: visible !important; }
                #renewal-print-invoice {
                  position: fixed !important;
                  inset: 0 !important;
                  width: 100% !important;
                  background: #ffffff !important;
                  z-index: 99999 !important;
                  padding: 32px !important;
                }
              }
            `}</style>
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">
                  Subscription Renewal Invoice
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">{getCustomerName(record)}</div>
                <div className="text-slate-500">{getCustomerEmail(record) || '—'}</div>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-[#6222cc]">{getInvoiceCode(record) || '—'}</div>
                <div className="text-slate-500 mt-0.5">
                  {formatDateLabel(invObj?.Invoice_Date ? String(invObj.Invoice_Date).slice(0, 10) : '')}
                </div>
                <div className="mt-1">
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {invObj?.Payment_Status || record.Payment_Status || 'Unpaid'}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] uppercase text-slate-500">Renewal ID</div>
                <div className="font-mono font-semibold text-slate-800">
                  {record.Renewal_Id || `REN-${record.id}`}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-500">Subscription</div>
                <div className="font-mono font-semibold text-slate-800">{getSubscriptionCode(record)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-500">Plan</div>
                <div className="font-medium text-slate-800">{getPlanName(record)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-500">Due Date</div>
                <div className="font-medium text-slate-800">{formatDateLabel(getRenewalDueDate(record))}</div>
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
                    <td className="px-3 py-2 text-right font-medium text-slate-900">
                      {formatMoney(invAmount, symbol)}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="px-3 py-2 text-slate-600">Tax</td>
                    <td className="px-3 py-2 text-right text-slate-800">{formatMoney(taxAmount, symbol)}</td>
                  </tr>
                  <tr className="bg-purple-50/50">
                    <td className="px-3 py-2.5 font-bold text-slate-900">Net Total</td>
                    <td className="px-3 py-2.5 text-right font-bold text-sm text-[#6222cc]">
                      {formatMoney(netAmount, symbol)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1 print:hidden">
            <Button
              type="button"
              size="sm"
              className="bg-[#6222cc] hover:bg-[#511bae] text-white gap-1.5"
              onClick={() => window.print()}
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
      )}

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
            <Label htmlFor="mail-website" className="text-xs font-semibold">
              Website URL <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="mail-website"
              type="url"
              value={mailWebsiteUrl}
              onChange={(e) => setMailWebsiteUrl(e.target.value)}
              placeholder="https://crmfarm.app"
              className="text-xs h-9"
              required
            />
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
