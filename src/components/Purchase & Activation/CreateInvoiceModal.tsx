'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useState } from 'react';
import { usePurchaseTaxPreviewQuery } from '@/service/api/taxMastersApi';
import { skipToken } from '@reduxjs/toolkit/query';
import { X, Receipt, Loader2, Eye, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { formatPurchaseAmount } from './PurchaseSubscriptionFields';
import { InvoiceRecord } from './purchaseActivationTypes';
import { StandardInvoiceTemplate, printStandardInvoice } from './StandardInvoiceTemplate';
import {
  useCreatePurchaseInvoiceMutation,
  useUpdatePurchaseInvoiceMutation,
  useGetAccountFullListQuery,
  useGetPurchaseActivationCRUDQuery,
  useGetPurchaseActivationListWithoutPaginationQuery,
  useGetSubscriptionByIdQuery,
  useGetCompanyDetailsQuery,
} from '@/service/api/superAdminService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newInvoice: InvoiceRecord) => void;
  inline?: boolean;
  canClose?: boolean;
  editInvoice?: InvoiceRecord;
}

export function CreateInvoiceModal({
  isOpen,
  onClose,
  onSuccess,
  inline = false,
  canClose = true,
  editInvoice,
}: Props) {
  const { data: companyDetails } = useGetCompanyDetailsQuery();
  const [createPurchaseInvoice, { isLoading: isCreating }] = useCreatePurchaseInvoiceMutation();
  const [updatePurchaseInvoice, { isLoading: isUpdating }] = useUpdatePurchaseInvoiceMutation();
  const isSaving = isCreating || isUpdating;
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const [customerId, setCustomerId] = useState(() => editInvoice?.customerId ? String(editInvoice.customerId) : '');
  const [purchaseId, setPurchaseId] = useState(() => editInvoice?.purchaseId ? String(editInvoice.purchaseId) : '');
  const [invoiceDate, setInvoiceDate] = useState(() => editInvoice?.invoiceDate || new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => editInvoice?.dueDate || new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState(editInvoice?.paymentInfo?.method || 'Online Gateway');
  const [paymentRefNo, setPaymentRefNo] = useState(editInvoice?.paymentInfo?.transactionId === '-' ? '' : editInvoice?.paymentInfo?.transactionId || '');
  const [notes, setNotes] = useState(editInvoice?.notes || '');
  const [status, setStatus] = useState<InvoiceRecord['status']>(editInvoice?.status ?? 'Pending');

  const canChangePurchase = !editInvoice || editInvoice.status === 'Draft';
  const purchaseChanged = Boolean(editInvoice && (
    purchaseId !== String(editInvoice.purchaseId ?? '') || customerId !== String(editInvoice.customerId ?? '')
  ));
  const savedBilling = editInvoice && !purchaseChanged && editInvoice.status !== 'Draft' ? editInvoice : undefined;
  const settlementLocked = Boolean(editInvoice && !['Draft', 'Pending', 'Overdue'].includes(editInvoice.status));

  const customers = useGetAccountFullListQuery(undefined, { skip: !isOpen });
  const purchases = useGetPurchaseActivationListWithoutPaginationQuery(
    isOpen && canChangePurchase && customerId ? { Customer_Id: customerId } : skipToken,
    { refetchOnMountOrArgChange: true }
  );
  const customerPurchases = purchases.currentData?.filter((row) => String(row.Customer_Id) === customerId) ?? [];
  const purchaseDetails = useGetPurchaseActivationCRUDQuery(
    isOpen && purchaseId ? { id: purchaseId } : skipToken,
    { refetchOnMountOrArgChange: true }
  );
  const row = purchaseDetails.currentData;
  const purchase = row && String(row.id) === purchaseId && String(row.Customer_Id) === customerId && !row.Is_Deleted
    ? row
    : undefined;
  const subscriptionId = purchase?.Subscription_Id;
  const subscriptionDetails = useGetSubscriptionByIdQuery(
    isOpen && subscriptionId ? subscriptionId : skipToken
  );
  const subscription = subscriptionId && String(subscriptionDetails.currentData?.id) === String(subscriptionId)
    ? subscriptionDetails.currentData
    : undefined;
  const customer = customers.currentData?.find((account) => String(account.id) === customerId);
  const customerTenant = purchase?.customer_name || purchase?.Customer_Name ||
    customer?.Organization_Name || customer?.Contact_Name || customer?.Account_Id || editInvoice?.customerTenant;
  const productName = purchase?.product_name || purchase?.Product_Name;
  const planName = purchase?.plan_edition_display || purchase?.Plan_Edition_Name || purchase?.plan_name;
  const addons: { id: number; Addon_Name?: string; Addon_Code?: string }[] = purchase?.allocated_addons_details ?? [];
  const addonNames = addons.map((addon) => addon.Addon_Name || addon.Addon_Code || `#${addon.id}`);
  const needsQuote = Boolean(isOpen && purchase && !savedBilling);
  const preview = usePurchaseTaxPreviewQuery(
    needsQuote ? { tax_preview: purchaseId, Invoice_Date: invoiceDate } : skipToken,
    { refetchOnMountOrArgChange: true }
  );
  const quote = needsQuote ? preview.currentData?.billing : null;
  const totalAmt = savedBilling?.amount ?? quote?.Total_Amount ?? (purchase?.Amount == null || purchase.Amount === '' ? NaN : Number(purchase.Amount));
  const currency = String(savedBilling?.currency || purchase?.Currency || 'INR').toUpperCase();
  const currencySymbol = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: /^[A-Z]{3}$/.test(currency) ? currency : 'INR',
  }).formatToParts(0).find((part) => part.type === 'currency')?.value;
  const taxRate = Number(savedBilling?.taxPercentage ?? quote?.Tax_Percentage ?? subscription?.TaxPercentage ?? 0);
  const exclTax = savedBilling?.amountExclTax ?? quote?.Amount_Excl_Tax ?? Number((totalAmt / (1 + taxRate / 100)).toFixed(2));
  const gstAmt = savedBilling?.gst18 ?? quote?.Tax_Amount ?? Number((totalAmt - exclTax).toFixed(2));
  const failedQuery = [customers, purchases, purchaseDetails, subscriptionDetails, preview].find((query) => query.isError);
  const isLoadingDetails = purchaseDetails.isFetching || subscriptionDetails.isFetching || (needsQuote && (preview.isFetching || !preview.currentData));
  const canInvoice = Boolean(purchase && customer && customerTenant && Number.isFinite(totalAmt) && totalAmt >= 0 &&
    Number.isFinite(taxRate) && taxRate >= 0 && taxRate < 1000 && /^[A-Z]{3}$/.test(currency) &&
    (!subscriptionId || subscription) &&
    !failedQuery && !isLoadingDetails && !purchases.isFetching);

  const canSave = (!needsQuote || canInvoice) && (editInvoice ? Boolean(editInvoice.backendId && (!purchaseChanged || (canChangePurchase && canInvoice))) : canInvoice);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave || isSaving || (!editInvoice && !purchase)) return;

    try {
      const payload = {
        Purchase_Id: purchase?.id,
        Customer_Id: Number(customerId),
        Customer_Name: customerTenant,
        Product_Id: purchase?.Product_Id || undefined,
        Product_Name: productName,
        Plan_Id: purchase?.Plan_Id || undefined,
        Edition_Id: purchase?.Edition_Id || undefined,
        Plan_Edition_Name: planName,
        Invoice_Date: invoiceDate || undefined,
        Due_Date: dueDate || undefined,
        Currency: currency,
        Currency_Symbol: currencySymbol,
        Amount_Excl_Tax: exclTax,
        Tax_Percentage: taxRate,
        Tax_Amount: gstAmt,
        Total_Amount: totalAmt,
        Check_Tax_Preview: true,
        Status: status,
        Payment_Method: paymentMethod || undefined,
        Payment_Ref_No: paymentRefNo.trim() || null,
        Notes: notes.trim() || null,
      };
      const res = await (editInvoice?.backendId
        ? updatePurchaseInvoice({
            id: editInvoice.backendId,
            ...(purchaseChanged ? payload : {}),
            ...(needsQuote ? { Check_Tax_Preview: true, Preview_Total: totalAmt, Preview_Tax: gstAmt } : {}),
            Notes: payload.Notes,
            ...(!settlementLocked ? {
              Invoice_Date: payload.Invoice_Date,
              Due_Date: payload.Due_Date,
              Payment_Method: payload.Payment_Method,
              Payment_Ref_No: payload.Payment_Ref_No,
            } : {}),
            ...(editInvoice.status === 'Draft' && status === 'Pending' ? { Status: 'Pending' } : {}),
          })
        : createPurchaseInvoice(payload)).unwrap();

      const created = res?.data || res;
      const newInvoice: InvoiceRecord = {
        backendId: Number(created?.id),
        id: created?.Invoice_No || created?.Invoice_Code || `INV-${created?.id || 'NEW'}`,
        customerTenant: created?.Customer_Name || customerTenant || 'Unknown',
        productPlan: `${created?.Product_Name || productName} – ${created?.Plan_Edition_Name || planName}`,
        invoiceDate: created?.Invoice_Date || invoiceDate,
        dueDate: created?.Due_Date || dueDate,
        amount: Number(created?.Total_Amount ?? totalAmt),
        currency: created?.Currency || currency,
        customerId: Number(created?.Customer_Id || customerId),
        notes: created?.Notes || undefined,
        purchaseId: Number(created?.Purchase_Id || purchase?.id) || undefined,
        outstandingAmount: Number(created?.Outstanding_Amount ?? totalAmt),
        purchaseCode: created?.purchase_code || purchase?.Purchase_Id || purchase?.Purchase_Code || editInvoice?.purchaseCode,
        taxPercentage: Number(created?.Tax_Percentage ?? taxRate),
        status: created?.Status || status,
        amountExclTax: Number(created?.Amount_Excl_Tax ?? exclTax),
        gst18: Number(created?.Tax_Amount ?? gstAmt),
        paymentInfo: {
          status: created?.Status || status,
          date: created?.Payment_Date || 'Pending',
          method: created?.Payment_Method || paymentMethod,
          transactionId: created?.Payment_Ref_No || paymentRefNo || '-',
        },
        timeline: [
          { title: 'Invoice Created', date: 'Just now', completed: true },
          { title: 'Payment Received', date: created?.Payment_Date || 'Pending', completed: created?.Status === 'Paid' },
        ],
      };

      toast.success(`Invoice ${newInvoice.id} is ready.`);
      onSuccess(newInvoice);
      onClose();
    } catch (err: any) {
      if (needsQuote) preview.refetch();
      toast.error(err?.data?.Error || err?.data?.detail || (editInvoice ? 'Failed to update invoice' : 'Failed to create invoice'));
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
          <div className="p-2 bg-[#f3e8ff] dark:bg-purple-950/50 text-[#6222cc] rounded-lg">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">{editInvoice ? 'Edit Invoice' : 'Create Invoice'}</h3>
            <p className="text-xs text-slate-500">{editInvoice?.id || 'Generate an invoice from a customer purchase'}</p>
          </div>
        </div>
        {canClose && (
          <button aria-label="Close"
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Customer / Tenant
          <CustomerSelect
            required
            value={customerId}
            disabled={!canChangePurchase}
            onChange={(e) => {
              setCustomerId(e.target.value);
              setPurchaseId('');
            }}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="">{customers.isFetching ? 'Loading customers...' : 'Select a customer'}</option>
            {editInvoice && customerId && !customer && <option value={customerId}>{editInvoice.customerTenant}</option>}
            {customers.currentData?.map((account) => (
              <option key={account.id} value={account.id}>
                {account.Organization_Name || account.Contact_Name || account.Account_Id}
                {account.Account_Id && (account.Organization_Name || account.Contact_Name) ? ` (${account.Account_Id})` : ''}
              </option>
            ))}
          </CustomerSelect>
        </label>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Purchase
          <CustomerSelect
            required
            value={purchaseId}
            onChange={(e) => setPurchaseId(e.target.value)}
            disabled={!canChangePurchase || !customerId || purchases.isFetching}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
          >
            <option value="">{purchases.isFetching ? 'Loading purchases...' : 'Select a purchase'}</option>
            {editInvoice && purchaseId && !customerPurchases.some((item) => String(item.id) === purchaseId) && (
              <option value={purchaseId}>{editInvoice.purchaseCode || purchase?.Purchase_Id || purchaseId}</option>
            )}
            {customerPurchases.map((item) => (
              <option key={item.id} value={item.id}>
                {item.Purchase_Id || item.Purchase_Code || item.id}
                {item.Purchase_Date ? ` · ${item.Purchase_Date}` : ''}
                {item.product_name || item.Product_Name ? ` · ${item.product_name || item.Product_Name}` : ''}
              </option>
            ))}
          </CustomerSelect>
        </label>
        {editInvoice && !canChangePurchase && (
          <p className="text-xs text-slate-500">Customer and purchase are locked after the invoice is issued.</p>
        )}
        {failedQuery ? (
          <div role="alert" className="flex items-center gap-2 text-xs text-rose-600">
            Could not load invoice details.
            <Button type="button" variant="outline" size="sm" onClick={() => failedQuery.refetch()}>Retry</Button>
          </div>
        ) : customerId && !purchases.isFetching && purchases.currentData && customerPurchases.length === 0 ? (
          <p role="status" className="text-xs text-slate-500">No purchases found for this customer.</p>
        ) : purchaseId && isLoadingDetails ? (
          <p role="status" className="text-xs text-slate-500">Loading purchase and subscription details...</p>
        ) : purchaseId && !canInvoice ? (
          <p role="status" className="text-xs text-slate-500">This purchase is missing valid invoice details.</p>
        ) : null}
        {(canInvoice || editInvoice) && purchase && (
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
            <div><dt>Purchase date</dt><dd className="font-semibold">{purchase.Purchase_Date || '—'}</dd></div>
            <div><dt>Purchase payment status</dt><dd className="font-semibold">{purchase.Payment_Status || '—'}</dd></div>
            <div><dt>Product</dt><dd className="font-semibold">{productName || '—'}</dd></div>
            <div><dt>Plan / Edition</dt><dd className="font-semibold">{[purchase.plan_name, planName].filter((name, index, all) => name && all.indexOf(name) === index).join(' / ') || '—'}</dd></div>
            <div><dt>Subscription</dt><dd className="font-semibold">{[purchase.subscription_code || subscription?.Subscription_Id, subscription?.Subscription_Name].filter(Boolean).join(' – ') || '—'}</dd></div>
            <div><dt>Billing period</dt><dd className="font-semibold">{subscription?.SubscriptionPeriod || '—'}</dd></div>
            <div><dt>Valid from</dt><dd className="font-semibold">{purchase.License_Valid_From || subscription?.start_date || '—'}</dd></div>
            <div><dt>Valid to</dt><dd className="font-semibold">{purchase.License_Valid_To || subscription?.end_date || '—'}</dd></div>
            <div className="col-span-2">
              <dt>Add-ons on this purchase</dt>
              <dd className="font-semibold">{addonNames.join(', ') || 'None'}</dd>
            </div>
            <div><dt>Taxable amount</dt><dd className="font-semibold">{formatPurchaseAmount(exclTax, currency)}</dd></div>
            <div><dt>Tax amount</dt><dd className="font-semibold">{formatPurchaseAmount(gstAmt, currency)}</dd></div>
            <div><dt>Tax rate</dt><dd className="font-semibold">{taxRate}%</dd></div>
            <div><dt>Invoice total</dt><dd className="font-semibold">{formatPurchaseAmount(totalAmt, currency)}</dd></div>
          </dl>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Invoice Date
            </label>
            <Input
              type="date"
              disabled={settlementLocked || Boolean(savedBilling)}
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="text-xs h-9"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Due Date
            </label>
            <Input
              type="date"
              disabled={settlementLocked}
              min={invoiceDate || undefined}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="text-xs h-9"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Invoice Status
            </label>
            <CustomerSelect
              disabled={Boolean(editInvoice && editInvoice.status !== 'Draft')}
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc] h-9"
            >
              {editInvoice && !['Draft', 'Pending'].includes(editInvoice.status) && (
                <option value={editInvoice.status}>{editInvoice.status}</option>
              )}
              <option value="Pending">Issue invoice (Pending payment)</option>
              <option value="Draft">Draft</option>
            </CustomerSelect>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Payment Method
            </label>
            <CustomerSelect
              disabled={settlementLocked}
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc] h-9"
            >
              {!['Online Gateway', 'UPI', 'Bank Transfer', 'Credit Card'].includes(paymentMethod) && (
                <option value={paymentMethod}>{paymentMethod}</option>
              )}
              <option value="Online Gateway">Online Gateway</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Credit Card">Credit Card</option>
            </CustomerSelect>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Payment Ref No.
          </label>
          <Input
            disabled={settlementLocked}
            maxLength={150}
            value={paymentRefNo}
            onChange={(e) => setPaymentRefNo(e.target.value)}
            placeholder="e.g. RZP8FZ7K9A2"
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
            placeholder="Optional invoice notes..."
            className="text-xs h-9"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={onClose} className="text-xs h-9 cursor-pointer">
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsPreviewOpen(true)}
            disabled={!canInvoice || isSaving}
            className="text-xs h-9 border-purple-200 text-[#6222cc] hover:bg-purple-50 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 mr-1.5" />
            Preview
          </Button>
          <Button
            type="submit"
            disabled={isSaving || !canSave}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs h-9 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Creating...
              </>
            ) : (
              editInvoice ? 'Save Invoice' : 'Generate Invoice'
            )}
          </Button>
        </div>
      </form>

      {isPreviewOpen && canInvoice && purchase && (() => {
        const previewData = {
          Invoice_No: 'INV-PREVIEW',
          Invoice_Date: invoiceDate,
          Due_Date: dueDate,
          Status: status,
          Payment_Method: paymentMethod,
          Payment_Ref_No: paymentRefNo || '-',
          Customer_Name: customerTenant || 'Customer',
          Product_Name: productName,
          product_code: purchase.product_code || '-',
          product_plan_display: [productName, planName, addonNames.length ? `Add-ons: ${addonNames.join(', ')}` : ''].filter(Boolean).join(' – '),
          Amount_Excl_Tax: exclTax,
          Tax_Percentage: taxRate,
          Tax_Amount: gstAmt,
          Total_Amount: totalAmt,
          Currency_Symbol: currencySymbol,
          Notes: notes,
        };
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={() => setIsPreviewOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-50 dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Invoice Preview
                </h3>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => printStandardInvoice(previewData, companyDetails)}
                    className="bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs h-8 px-3 gap-1.5 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print / Save PDF
                  </Button>
                  <button aria-label="Close"
                    type="button"
                    onClick={() => setIsPreviewOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="p-4 sm:p-6 overflow-y-auto">
                <StandardInvoiceTemplate invoice={previewData} companyDetails={companyDetails} />
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );

  if (inline) {
    return cardContent;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      {cardContent}
    </div>
  );
}
