'use client';

import React, { useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { X, CreditCard, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { formatPurchaseAmount } from './PurchaseSubscriptionFields';
import {
  useCreatePurchasePaymentTransactionMutation,
  useGetAccountFullListQuery,
  useGetPurchaseInvoiceCRUDQuery,
  useGetPurchaseInvoiceListWithoutPaginationQuery,
} from '@/service/api/superAdminService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (createdRow?: any) => void;
  inline?: boolean;
}

export function CreatePaymentTransactionModal({
  isOpen,
  onClose,
  onSuccess,
  inline = false,
}: Props) {
  const [createPaymentTxn, { isLoading: isSaving }] = useCreatePurchasePaymentTransactionMutation();

  const [customerId, setCustomerId] = useState('');
  const [invoiceId, setInvoiceId] = useState('');
  const [requestKey, setRequestKey] = useState('');
  const [amountOverride, setAmountOverride] = useState<string | null>(null);
  const [transactionType, setTransactionType] = useState('Purchase');
  const [paymentMethod, setPaymentMethod] = useState('Razorpay (UPI)');
  const [status, setStatus] = useState<'Success' | 'Pending' | 'Failed'>('Success');
  const [orderId, setOrderId] = useState('');
  const [paymentRefNo, setPaymentRefNo] = useState('');
  const [notes, setNotes] = useState('');

  const customers = useGetAccountFullListQuery(undefined, { skip: !isOpen });
  const invoices = useGetPurchaseInvoiceListWithoutPaginationQuery(
    isOpen && customerId ? { Customer_Id: customerId } : skipToken,
    { refetchOnMountOrArgChange: true }
  );
  const invoiceDetails = useGetPurchaseInvoiceCRUDQuery(
    isOpen && invoiceId ? { id: invoiceId } : skipToken,
    { refetchOnMountOrArgChange: true }
  );

  const customer = customers.currentData?.find((account) => String(account.id) === customerId);
  const customerInvoices = invoices.currentData?.filter((row) => String(row.Customer_Id) === customerId) ?? [];
  const row = invoiceDetails.currentData;
  const invoice = row && String(row.id) === invoiceId && String(row.Customer_Id) === customerId && !row.Is_Deleted
    ? row
    : undefined;
  const customerName = invoice?.customer_name || invoice?.Customer_Name ||
    customer?.Organization_Name || customer?.Contact_Name || customer?.Account_Id;
  const productName = invoice?.product_name || invoice?.Product_Name;
  const planName = invoice?.plan_edition_display || invoice?.Plan_Edition_Name || invoice?.plan_name;
  const invoiceTotal = invoice?.Total_Amount == null || invoice.Total_Amount === '' ? NaN : Number(invoice.Total_Amount);
  const outstanding = Number(invoice?.Outstanding_Amount);
  const isPayable = invoice && !invoice.Billing_Block_Reason && !['Paid', 'Draft', 'Cancelled'].includes(invoice.Status) &&
    Number.isFinite(outstanding) && outstanding > 0;
  const amount = amountOverride ?? (isPayable ? outstanding.toFixed(2) : '');
  const currency = String(invoice?.Currency || 'INR').toUpperCase();
  const failedQuery = [customers, invoices, invoiceDetails].find((query) => query.isError);
  const invoiceReady = Boolean(customer && invoice && Number.isFinite(invoiceTotal) && invoiceTotal >= 0 &&
    /^[A-Z]{3}$/.test(currency) && !failedQuery && !invoices.isFetching && !invoiceDetails.isFetching);
  const canSubmit = invoiceReady && isPayable && Number(amount) > 0 && Number(amount) <= outstanding && /^\d{1,10}(?:\.\d{1,2})?$/.test(amount);

  function selectInvoice(id: string) {
    setInvoiceId(id);
    setRequestKey(id ? crypto.randomUUID() : '');
    setAmountOverride(null);
  }

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !invoice || isSaving) return;

    try {
      const currencySymbol = new Intl.NumberFormat('en-IN', { style: 'currency', currency })
        .formatToParts(0).find((part) => part.type === 'currency')?.value;
      const res = await createPaymentTxn({
        Invoice_Id: invoice.id,
        Request_Key: requestKey || undefined,
        Purchase_Id: invoice.Purchase_Id || undefined,
        Customer_Id: Number(customerId),
        Customer_Name: customerName,
        Product_Id: invoice.Product_Id || undefined,
        Product_Name: productName,
        Plan_Id: invoice.Plan_Id || undefined,
        Edition_Id: invoice.Edition_Id || undefined,
        Plan_Edition_Name: planName,
        Transaction_Type: transactionType,
        Payment_Method: paymentMethod,
        Amount: Number(amount).toFixed(2),
        Currency: currency,
        Currency_Symbol: currencySymbol,
        Status: status,
        Order_Id: orderId.trim() || undefined,
        Payment_Ref_No: paymentRefNo.trim() || undefined,
        Notes: notes.trim() || undefined,
      }).unwrap();

      const created = res?.data || res;
      toast.success(`Payment ${created?.Transaction_Id || ''} recorded successfully`);
      onSuccess(created);
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to create payment transaction');
    }
  };

  const cardContent = (
    <div
      className={
        inline
          ? 'bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200/90 dark:border-slate-800 w-full overflow-hidden'
          : 'bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150'
      }
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#f3e8ff] text-[#6222cc] flex items-center justify-center">
            <CreditCard className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Create Payment</h2>
            <p className="text-[11px] text-slate-500">Record a new payment transaction</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Customer / Tenant
          <select
            required
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              selectInvoice('');
            }}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="">{customers.isFetching ? 'Loading customers...' : 'Select a customer'}</option>
            {customers.currentData?.map((account) => (
              <option key={account.id} value={account.id}>
                {account.Organization_Name || account.Contact_Name || account.Account_Id}
                {account.Account_Id && (account.Organization_Name || account.Contact_Name) ? ` (${account.Account_Id})` : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Invoice
          <select
            required
            value={invoiceId}
            disabled={!customerId || invoices.isFetching}
            onChange={(e) => selectInvoice(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="">{invoices.isFetching ? 'Loading invoices...' : 'Select an invoice'}</option>
            {customerInvoices.map((item) => (
              <option key={item.id} value={item.id}>
                {[item.Invoice_No || item.Invoice_Code || item.id, item.Invoice_Date, item.product_name || item.Product_Name]
                  .filter(Boolean).join(' / ')}
              </option>
            ))}
          </select>
        </label>
        {failedQuery ? (
          <div role="alert" className="flex items-center gap-2 text-xs text-rose-600">
            Could not load payment details.
            <Button type="button" variant="outline" size="sm" onClick={() => failedQuery.refetch()}>Retry</Button>
          </div>
        ) : customerId && invoices.currentData && !invoices.isFetching && customerInvoices.length === 0 ? (
          <p role="status" className="text-xs text-slate-500">No invoices found for this customer.</p>
        ) : invoiceId && invoiceDetails.isFetching ? (
          <p role="status" className="text-xs text-slate-500">Loading invoice details...</p>
        ) : invoiceId && !invoiceReady && !invoices.isFetching ? (
          <p role="status" className="text-xs text-slate-500">This invoice is missing valid payment details.</p>
        ) : null}
        {invoiceReady && invoice && (
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
            <div><dt>Invoice date</dt><dd className="font-semibold">{invoice.Invoice_Date || '-'}</dd></div>
            <div><dt>Due date</dt><dd className="font-semibold">{invoice.Due_Date || '-'}</dd></div>
            <div><dt>Invoice status</dt><dd className="font-semibold">{invoice.Status || '-'}</dd></div>
            <div><dt>Purchase</dt><dd className="font-semibold">{invoice.purchase_code || '-'}</dd></div>
            <div><dt>Product</dt><dd className="font-semibold">{productName || '-'}</dd></div>
            <div><dt>Plan / Edition</dt><dd className="font-semibold">{[invoice.plan_name, planName].filter((name, index, all) => name && all.indexOf(name) === index).join(' / ') || '-'}</dd></div>
            <div><dt>Invoice total</dt><dd className="font-semibold">{formatPurchaseAmount(invoiceTotal, currency)}</dd></div>
            <div><dt>Outstanding balance</dt><dd className="font-semibold">{Number.isFinite(outstanding) ? formatPurchaseAmount(outstanding, currency) : '-'}</dd></div>
          </dl>
        )}
        {invoiceReady && !isPayable && (
          <p role="status" className="text-xs text-slate-500">{invoice?.Billing_Block_Reason || 'This invoice has no payable balance or has not been issued.'}</p>
        )}
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Payment amount{invoiceReady ? ` (${currency})` : ''}
          <Input
            type="number"
            min="0.01"
            max={isPayable ? outstanding : undefined}
            step="0.01"
            value={invoiceReady ? amount : ''}
            onChange={(e) => setAmountOverride(e.target.value)}
            disabled={!invoiceReady || !isPayable}
            className="mt-1 text-xs h-9"
            required
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Transaction Type
            </label>
            <select
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            >
              <option value="Purchase">Purchase</option>
              <option value="Renewal">Renewal</option>
              <option value="Add-on">Add-on</option>
              <option value="Upgrade">Upgrade</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            >
              <option value="Razorpay (UPI)">Razorpay (UPI)</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Net Banking">Net Banking</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            >
              <option value="Success">Success</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Payment Ref No.
            </label>
            <Input
              value={paymentRefNo}
              onChange={(e) => setPaymentRefNo(e.target.value)}
              placeholder="e.g. RZP8FZ7K9A2"
              className="text-xs h-9"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Order ID
            </label>
            <Input
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Auto-generated if blank"
              className="text-xs h-9"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notes
            </label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
              className="text-xs h-9"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={onClose} className="text-xs h-9 cursor-pointer">
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving || !canSubmit}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs h-9 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Saving...
              </>
            ) : (
              'Create Payment'
            )}
          </Button>
        </div>
      </form>
    </div>
  );

  if (inline) return cardContent;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      {cardContent}
    </div>
  );
}
