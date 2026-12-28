'use client';

import React from 'react';
import { CompanyDetailsRecord } from '@/service/api/superAdminService';

export interface InvoiceLineItem {
  sno?: number;
  productName: string;
  sku?: string;
  qty: number;
  unitPrice: number;
  discount: number;
  taxPct: number;
  taxAmount: number;
  totalAmount: number;
}

export interface StandardInvoiceData {
  Invoice_No?: string;
  Invoice_Code?: string;
  id?: string | number;
  Invoice_Date?: string;
  invoiceDate?: string;
  Due_Date?: string;
  dueDate?: string;
  Status?: string;
  status?: string;
  Payment_Method?: string;
  Payment_Date?: string;
  Payment_Ref_No?: string;
  transaction_ref_no?: string;
  transaction_code?: string;
  Customer_Name?: string;
  customer_name?: string;
  customerTenant?: string;
  customer_address?: string;
  customer_phone?: string;
  customer_email?: string;
  customer_gstin?: string;
  Sent_To_Email?: string;
  organization_name?: string;
  Product_Name?: string;
  product_name?: string;
  product_code?: string;
  product_plan_display?: string;
  productPlan?: string;
  Amount_Excl_Tax?: string | number;
  amountExclTax?: number;
  Tax_Percentage?: string | number;
  taxPercentage?: number;
  Tax_Amount?: string | number;
  gst18?: number;
  Total_Amount?: string | number;
  amount?: number;
  Currency_Symbol?: string;
  Notes?: string;
  // Optional client-side extensions for preview / multi-item
  line_items?: InvoiceLineItem[];
  discount_total?: number;
  additional_charges?: number;
  amount_paid?: number;
  tax_mode?: 'CGST_SGST' | 'IGST';
  paymentInfo?: {
    status?: string;
    date?: string;
    method?: string;
    transactionId?: string;
  };
}

interface StandardInvoiceTemplateProps {
  invoice: StandardInvoiceData;
  companyDetails?: CompanyDetailsRecord | null;
}

function formatMoney(val: number, symbol = '₹'): string {
  return `${symbol}${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompanyAddress(addr?: CompanyDetailsRecord['address']): string {
  if (!addr) return '';
  return [
    addr.building_door_no,
    addr.street_name,
    addr.area_name,
    addr.city,
    addr.state,
    addr.pincode,
    addr.country,
  ]
    .filter(Boolean)
    .join(', ');
}

function formatDateDisplay(raw?: string): string {
  if (!raw || raw === '-') return '-';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function normalizeInvoiceView(invoice: StandardInvoiceData, companyDetails?: CompanyDetailsRecord | null) {
  const sym = invoice.Currency_Symbol || '₹';
  const invNo = String(invoice.Invoice_No || invoice.Invoice_Code || invoice.id || 'INV-DRAFT');
  const invDate = formatDateDisplay(invoice.Invoice_Date || invoice.invoiceDate);
  const dueDate = formatDateDisplay(invoice.Due_Date || invoice.dueDate);
  const status = invoice.Status || invoice.status || 'Pending';
  const paymentMethod = invoice.Payment_Method || invoice.paymentInfo?.method || 'Online Gateway';
  const paymentDate = formatDateDisplay(invoice.Payment_Date || invoice.paymentInfo?.date);
  const paymentRef =
    invoice.Payment_Ref_No ||
    invoice.transaction_ref_no ||
    invoice.transaction_code ||
    invoice.paymentInfo?.transactionId ||
    '-';

  const companyName = companyDetails?.company_name || invoice.organization_name || 'Pegatto Retail';
  const companyAddress =
    formatCompanyAddress(companyDetails?.address) || 'Business Park, Tower A, Bengaluru, Karnataka - 560001';
  const companyPhone = companyDetails?.phone_number || '-';
  const companyEmail = companyDetails?.email || '-';
  const companyGstin = companyDetails?.registration_no || '-';
  const companyLogo = companyDetails?.company_logo || '';

  const customerName =
    invoice.Customer_Name || invoice.customer_name || invoice.customerTenant || 'Customer';
  const customerAddress = invoice.customer_address || '';
  const customerPhone = invoice.customer_phone || '';
  const customerEmail = invoice.customer_email || invoice.Sent_To_Email || '';
  const customerGstin = invoice.customer_gstin || '';

  const taxPct = Number(invoice.Tax_Percentage ?? invoice.taxPercentage ?? 0);
  const exclTax = Number(invoice.Amount_Excl_Tax ?? invoice.amountExclTax ?? 0);
  const taxAmt = Number(invoice.Tax_Amount ?? invoice.gst18 ?? 0);
  const grandTotal = Number(invoice.Total_Amount ?? invoice.amount ?? 0);
  const discountTotal = Number(invoice.discount_total ?? 0);
  const additionalCharges = Number(invoice.additional_charges ?? 0);
  const subtotal = exclTax + discountTotal;

  const lineItems: InvoiceLineItem[] =
    Array.isArray(invoice.line_items) && invoice.line_items.length > 0
      ? invoice.line_items
      : [
          {
            sno: 1,
            productName:
              invoice.product_plan_display ||
              invoice.Product_Name ||
              invoice.product_name ||
              invoice.productPlan ||
              'Subscription Plan',
            sku: invoice.product_code || '-',
            qty: 1,
            unitPrice: exclTax,
            discount: discountTotal,
            taxPct,
            taxAmount: taxAmt,
            totalAmount: grandTotal,
          },
        ];

  const isPaid = status.toLowerCase() === 'paid';
  const amountPaid =
    invoice.amount_paid !== undefined ? Number(invoice.amount_paid) : isPaid ? grandTotal : 0;
  const balanceDue = Math.max(0, grandTotal - amountPaid);
  const taxMode = invoice.tax_mode;
  const halfTax = Number((taxAmt / 2).toFixed(2));

  return {
    sym,
    invNo,
    invDate,
    dueDate,
    status,
    paymentMethod,
    paymentDate,
    paymentRef,
    companyName,
    companyAddress,
    companyPhone,
    companyEmail,
    companyGstin,
    companyLogo,
    customerName,
    customerAddress,
    customerPhone,
    customerEmail,
    customerGstin,
    taxPct,
    subtotal,
    discountTotal,
    taxableAmount: exclTax,
    taxAmt,
    halfTax,
    taxMode,
    additionalCharges,
    grandTotal,
    amountPaid,
    balanceDue,
    lineItems,
    notes: invoice.Notes || '',
  };
}

export function StandardInvoiceTemplate({ invoice, companyDetails }: StandardInvoiceTemplateProps) {
  const v = normalizeInvoiceView(invoice, companyDetails);
  const statusLower = v.status.toLowerCase();
  const statusBadgeClass =
    statusLower === 'paid'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : statusLower === 'overdue' || statusLower === 'cancelled'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <div className="bg-white text-slate-800 border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 max-w-[820px] mx-auto font-sans text-xs leading-relaxed">
      {/* A. Company Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b-2 border-[#6222cc]">
        <div className="flex items-start gap-3.5">
          {v.companyLogo ? (
            <img
              src={v.companyLogo}
              alt={v.companyName}
              className="h-12 w-12 rounded-lg object-contain border border-slate-200 bg-white p-1"
            />
          ) : (
            <div className="h-12 w-12 rounded-lg bg-[#6222cc] text-white flex items-center justify-center font-bold text-lg shrink-0">
              {v.companyName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="space-y-0.5">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">{v.companyName}</h2>
            <p className="text-slate-600 max-w-sm">{v.companyAddress}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-slate-500 pt-0.5">
              <span>Phone: {v.companyPhone}</span>
              <span>Email: {v.companyEmail}</span>
              <span>GSTIN: {v.companyGstin}</span>
            </div>
          </div>
        </div>

        <div className="sm:text-right shrink-0">
          <p className="text-xl font-extrabold tracking-wide text-[#6222cc] uppercase">Tax Invoice</p>
          <p className="text-xs font-semibold text-slate-900 mt-1">{v.invNo}</p>
          <span
            className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadgeClass}`}
          >
            {v.status}
          </span>
        </div>
      </div>

      {/* B. Invoice Information & C. Customer Information */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-b border-slate-200">
        {/* C. Customer Information */}
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Billed To (Customer)</p>
          <p className="text-sm font-bold text-slate-900">{v.customerName}</p>
          {v.customerAddress && <p className="text-slate-600">{v.customerAddress}</p>}
          {v.customerPhone && <p className="text-slate-600">Phone: {v.customerPhone}</p>}
          {v.customerEmail && <p className="text-slate-600">Email: {v.customerEmail}</p>}
          {v.customerGstin && <p className="text-slate-600">GSTIN: {v.customerGstin}</p>}
        </div>

        {/* B. Invoice Information */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Invoice Details</p>
          <div className="flex justify-between">
            <span className="text-slate-500">Invoice Number</span>
            <span className="font-semibold text-slate-900">{v.invNo}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Invoice Date</span>
            <span className="font-semibold text-slate-900">{v.invDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Due Date</span>
            <span className="font-semibold text-slate-900">{v.dueDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Status</span>
            <span className="font-semibold text-slate-900">{v.status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Method</span>
            <span className="font-semibold text-slate-900">{v.paymentMethod}</span>
          </div>
        </div>
      </div>

      {/* D. Product Details Table */}
      <div className="py-5">
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase">
                <th className="py-2.5 px-3 w-12">S.No</th>
                <th className="py-2.5 px-3">Product Name</th>
                <th className="py-2.5 px-3">SKU / Code</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit Price</th>
                <th className="py-2.5 px-3 text-right">Discount</th>
                <th className="py-2.5 px-3 text-right">Tax ({v.taxPct}%)</th>
                <th className="py-2.5 px-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {v.lineItems.map((item, idx) => (
                <tr key={idx} className="text-slate-700">
                  <td className="py-2.5 px-3 tabular-nums">{item.sno ?? idx + 1}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{item.productName}</td>
                  <td className="py-2.5 px-3 text-slate-500">{item.sku || '-'}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{item.qty}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatMoney(item.unitPrice, v.sym)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatMoney(item.discount, v.sym)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{formatMoney(item.taxAmount, v.sym)}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-slate-900 tabular-nums">
                    {formatMoney(item.totalAmount, v.sym)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* E. Invoice Summary & F. Payment Information */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-200">
        {/* F. Payment Information */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 h-fit">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Payment Information</p>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Method</span>
            <span className="font-medium text-slate-900">{v.paymentMethod}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Transaction ID / Ref</span>
            <span className="font-medium text-slate-900">{v.paymentRef}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Date</span>
            <span className="font-medium text-slate-900">{v.paymentDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Status</span>
            <span className="font-semibold text-slate-900">{v.status}</span>
          </div>
          {v.notes && (
            <div className="pt-2 border-t border-slate-200 text-slate-600">
              <span className="font-semibold text-slate-700">Notes: </span>
              {v.notes}
            </div>
          )}
        </div>

        {/* E. Invoice Summary */}
        <div className="border border-slate-200 rounded-lg p-4 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Invoice Summary</p>
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatMoney(v.subtotal, v.sym)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Total Discount</span>
            <span className="tabular-nums">-{formatMoney(v.discountTotal, v.sym)}</span>
          </div>
          <div className="flex justify-between text-slate-700 font-medium">
            <span>Taxable Amount</span>
            <span className="tabular-nums">{formatMoney(v.taxableAmount, v.sym)}</span>
          </div>
          {v.taxMode !== 'CGST_SGST' ? (
            <div className="flex justify-between text-slate-600">
              <span>{v.taxMode === 'IGST' ? 'IGST' : 'Tax'} ({v.taxPct}%)</span>
              <span className="tabular-nums">{formatMoney(v.taxAmt, v.sym)}</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between text-slate-600">
                <span>CGST ({v.taxPct / 2}%)</span>
                <span className="tabular-nums">{formatMoney(v.halfTax, v.sym)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST ({v.taxPct / 2}%)</span>
                <span className="tabular-nums">{formatMoney(v.taxAmt - v.halfTax, v.sym)}</span>
              </div>
            </>
          )}
          {v.additionalCharges > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Additional Charges</span>
              <span className="tabular-nums">{formatMoney(v.additionalCharges, v.sym)}</span>
            </div>
          )}
          <div className="flex justify-between items-center pt-2.5 mt-1 border-t-2 border-[#6222cc] text-sm font-bold text-[#6222cc]">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatMoney(v.grandTotal, v.sym)}</span>
          </div>
          <div className="flex justify-between text-emerald-700 font-medium pt-1">
            <span>Amount Paid</span>
            <span className="tabular-nums">{formatMoney(v.amountPaid, v.sym)}</span>
          </div>
          <div className="flex justify-between text-slate-900 font-bold">
            <span>Balance Due</span>
            <span className="tabular-nums">{formatMoney(v.balanceDue, v.sym)}</span>
          </div>
        </div>
      </div>

      {/* G. Footer */}
      <div className="pt-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-[11px] text-slate-600">
          <div>
            <p className="font-bold text-slate-800 uppercase text-[10px] mb-1">Terms & Conditions</p>
            <p>1. Payment is due on or before the due date mentioned above.</p>
            <p>2. Please quote the Invoice Number in all payment communications.</p>
          </div>
          <div>
            <p className="font-bold text-slate-800 uppercase text-[10px] mb-1">Return & Refund Policy</p>
            <p>Subscription and digital license charges are governed by the active service agreement.</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4 border-t border-slate-200">
          <div>
            <p className="font-semibold text-slate-800">Thank you for your business!</p>
            <p className="text-[11px] text-slate-500">
              {v.companyName} • {v.companyEmail}
            </p>
          </div>
          <div className="sm:text-right">
            <div className="h-8 border-b border-slate-300 w-44 sm:ml-auto mb-1" />
            <p className="text-[11px] font-semibold text-slate-700">Authorized Signature</p>
            <p className="text-[10px] text-slate-400">For {v.companyName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function printStandardInvoice(invoice: StandardInvoiceData, companyDetails?: CompanyDetailsRecord | null) {
  const win = window.open('', '_blank', 'width=900,height=1000');
  if (!win) {
    window.print();
    return;
  }

  win.document.write(invoicePrintHtml(invoice, companyDetails));
  win.document.close();
  win.focus();
  win.print();
}

export function invoicePrintHtml(invoice: StandardInvoiceData, companyDetails?: CompanyDetailsRecord | null) {
  const v = normalizeInvoiceView(invoice, companyDetails);
  const escapeText = (value: unknown) => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const rowsHtml = v.lineItems
    .map(
      (item, idx) => `
      <tr>
        <td>${item.sno ?? idx + 1}</td>
        <td><strong>${escapeText(item.productName)}</strong></td>
        <td>${escapeText(item.sku || '-')}</td>
        <td class="num">${item.qty}</td>
        <td class="num">${formatMoney(item.unitPrice, v.sym)}</td>
        <td class="num">${formatMoney(item.discount, v.sym)}</td>
        <td class="num">${formatMoney(item.taxAmount, v.sym)}</td>
        <td class="num"><strong>${formatMoney(item.totalAmount, v.sym)}</strong></td>
      </tr>`
    )
    .join('');

  const taxRowsHtml =
    v.taxMode !== 'CGST_SGST'
      ? `<div><span>${v.taxMode === 'IGST' ? 'IGST' : 'Tax'} (${escapeText(v.taxPct)}%)</span><span>${formatMoney(v.taxAmt, v.sym)}</span></div>`
      : `<div><span>CGST (${v.taxPct / 2}%)</span><span>${formatMoney(v.halfTax, v.sym)}</span></div>
         <div><span>SGST (${v.taxPct / 2}%)</span><span>${formatMoney(v.taxAmt - v.halfTax, v.sym)}</span></div>`;

  return (`
    <!doctype html>
    <html>
      <head>
        <title>Invoice ${escapeText(v.invNo)}</title>
        <style>
          @page { size: A4; margin: 14mm; }
          body { font-family: Arial, Helvetica, sans-serif; color: #1e293b; font-size: 12px; line-height: 1.5; margin: 0; }
          .wrap { max-width: 780px; margin: 0 auto; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #6222cc; padding-bottom: 14px; margin-bottom: 18px; }
          .brand { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; }
          .inv-title { font-size: 20px; font-weight: 800; color: #6222cc; margin: 0; text-transform: uppercase; }
          .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 18px; }
          .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; }
          .box-title { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 6px; }
          .kv { display: flex; justify-content: space-between; margin-bottom: 4px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 11px; }
          th { background: #f8fafc; font-weight: 700; text-transform: uppercase; color: #334155; }
          .num { text-align: right; font-variant-numeric: tabular-nums; }
          .grand { border-top: 2px solid #6222cc; padding-top: 8px; margin-top: 6px; font-size: 14px; font-weight: 700; color: #6222cc; }
          .footer { border-top: 1px solid #e2e8f0; padding-top: 14px; margin-top: 18px; font-size: 11px; color: #475569; }
          .sig { text-align: right; margin-top: 24px; }
          .sig-line { display: inline-block; width: 180px; border-bottom: 1px solid #94a3b8; margin-bottom: 4px; }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="header">
            <div>
              <div class="brand">${escapeText(v.companyName)}</div>
              <div>${escapeText(v.companyAddress)}</div>
              <div>Phone: ${escapeText(v.companyPhone)} | Email: ${escapeText(v.companyEmail)} | GSTIN: ${escapeText(v.companyGstin)}</div>
            </div>
            <div style="text-align:right">
              <div class="inv-title">Tax Invoice</div>
              <div><strong>${escapeText(v.invNo)}</strong></div>
              <div>Status: <strong>${escapeText(v.status)}</strong></div>
            </div>
          </div>

          <div class="grid2">
            <div>
              <div class="box-title">Billed To (Customer)</div>
              <div style="font-size:13px;font-weight:700;color:#0f172a">${escapeText(v.customerName)}</div>
              ${v.customerAddress ? `<div>${escapeText(v.customerAddress)}</div>` : ''}
              ${v.customerPhone ? `<div>Phone: ${escapeText(v.customerPhone)}</div>` : ''}
              ${v.customerEmail ? `<div>Email: ${escapeText(v.customerEmail)}</div>` : ''}
              ${v.customerGstin ? `<div>GSTIN: ${escapeText(v.customerGstin)}</div>` : ''}
            </div>
            <div class="box">
              <div class="box-title">Invoice Details</div>
              <div class="kv"><span>Invoice Number</span><strong>${escapeText(v.invNo)}</strong></div>
              <div class="kv"><span>Invoice Date</span><strong>${escapeText(v.invDate)}</strong></div>
              <div class="kv"><span>Due Date</span><strong>${escapeText(v.dueDate)}</strong></div>
              <div class="kv"><span>Payment Status</span><strong>${escapeText(v.status)}</strong></div>
              <div class="kv"><span>Payment Method</span><strong>${escapeText(v.paymentMethod)}</strong></div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Product Name</th>
                <th>SKU / Code</th>
                <th class="num">Qty</th>
                <th class="num">Unit Price</th>
                <th class="num">Discount</th>
                <th class="num">Tax (${escapeText(v.taxPct)}%)</th>
                <th class="num">Total</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>

          <div class="grid2">
            <div class="box">
              <div class="box-title">Payment Information</div>
              <div class="kv"><span>Payment Method</span><span>${escapeText(v.paymentMethod)}</span></div>
              <div class="kv"><span>Transaction ID / Ref</span><span>${escapeText(v.paymentRef)}</span></div>
              <div class="kv"><span>Payment Date</span><span>${escapeText(v.paymentDate)}</span></div>
              <div class="kv"><span>Payment Status</span><strong>${escapeText(v.status)}</strong></div>
              ${v.notes ? `<div style="margin-top:8px;border-top:1px solid #e2e8f0;padding-top:6px;"><strong>Notes:</strong> ${escapeText(v.notes)}</div>` : ''}
            </div>
            <div class="box">
              <div class="box-title">Invoice Summary</div>
              <div class="kv"><span>Subtotal</span><span>${formatMoney(v.subtotal, v.sym)}</span></div>
              <div class="kv"><span>Total Discount</span><span>-${formatMoney(v.discountTotal, v.sym)}</span></div>
              <div class="kv"><span>Taxable Amount</span><span>${formatMoney(v.taxableAmount, v.sym)}</span></div>
              ${taxRowsHtml}
              ${v.additionalCharges > 0 ? `<div class="kv"><span>Additional Charges</span><span>${formatMoney(v.additionalCharges, v.sym)}</span></div>` : ''}
              <div class="kv grand"><span>Grand Total</span><span>${formatMoney(v.grandTotal, v.sym)}</span></div>
              <div class="kv" style="color:#047857;"><span>Amount Paid</span><span>${formatMoney(v.amountPaid, v.sym)}</span></div>
              <div class="kv"><span><strong>Balance Due</strong></span><strong>${formatMoney(v.balanceDue, v.sym)}</strong></div>
            </div>
          </div>

          <div class="footer">
            <div class="grid2" style="margin-bottom:8px;">
              <div>
                <strong>Terms & Conditions</strong><br/>
                1. Payment is due on or before the due date.<br/>
                2. Please quote the Invoice Number in all communications.
              </div>
              <div>
                <strong>Return & Refund Policy</strong><br/>
                Subscription and digital license charges are governed by the active service agreement.
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:flex-end;">
              <div><strong>Thank you for your business!</strong><br/>${escapeText(v.companyName)} • ${escapeText(v.companyEmail)}</div>
              <div class="sig">
                <div class="sig-line"></div><br/>
                <strong>Authorized Signature</strong><br/>
                <span style="font-size:10px;">For ${escapeText(v.companyName)}</span>
              </div>
            </div>
          </div>
        </div>
      </body>
    </html>
  `);
}
