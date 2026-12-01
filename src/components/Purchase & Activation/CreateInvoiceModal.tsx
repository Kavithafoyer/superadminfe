'use client';

import React, { useState, useEffect } from 'react';
import { X, Receipt, Loader2, Eye, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { InvoiceRecord } from './purchaseActivationTypes';
import { StandardInvoiceTemplate, printStandardInvoice } from './StandardInvoiceTemplate';
import {
  useCreatePurchaseInvoiceMutation,
  useGetPurchaseActivationLookupsQuery,
  useGetCompanyDetailsQuery,
} from '@/service/api/superAdminService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newInvoice: InvoiceRecord) => void;
  inline?: boolean;
}

export function CreateInvoiceModal({ isOpen, onClose, onSuccess, inline = false }: Props) {
  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const { data: companyDetails } = useGetCompanyDetailsQuery();
  const [createPurchaseInvoice, { isLoading: isSaving }] = useCreatePurchaseInvoiceMutation();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [customerTenant, setCustomerTenant] = useState('');
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('Pegatto CRM');
  const [planId, setPlanId] = useState('');
  const [planName, setPlanName] = useState('Professional');
  const [amount, setAmount] = useState('49900');
  const [taxPct, setTaxPct] = useState('18');
  const [currency, setCurrency] = useState('INR');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState('Online Gateway');
  const [paymentRefNo, setPaymentRefNo] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'Paid' | 'Pending' | 'Draft'>('Pending');

  const customersList = lookups?.customers || [];
  const productsList = lookups?.products || [];
  const plansList = lookups?.plans || [];

  useEffect(() => {
    if (productsList.length > 0 && !productId) {
      setProductId(String(productsList[0].id));
      setProductName(productsList[0].Product_Name || 'Pegatto CRM');
    }
  }, [productsList, productId]);

  useEffect(() => {
    if (plansList.length > 0 && !planId) {
      setPlanId(String(plansList[0].id));
      setPlanName(plansList[0].Plan_Name || 'Professional');
    }
  }, [plansList, planId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerTenant.trim() && !customerId) {
      toast.error('Please select or enter customer/tenant name');
      return;
    }

    const totalAmt = Number(amount) || 0;
    const taxRate = Math.max(0, Number(taxPct) || 0);
    const exclTax = taxRate > 0 ? Math.round(totalAmt / (1 + taxRate / 100)) : totalAmt;
    const gstAmt = totalAmt - exclTax;

    try {
      const res: any = await createPurchaseInvoice({
        ...(customerId ? { Customer_Id: Number(customerId) } : {}),
        Customer_Name: customerTenant.trim(),
        ...(productId ? { Product_Id: Number(productId) } : {}),
        Product_Name: productName,
        ...(planId ? { Plan_Id: Number(planId) } : {}),
        Plan_Edition_Name: planName,
        Invoice_Date: invoiceDate || undefined,
        Due_Date: dueDate || undefined,
        Currency: currency,
        Currency_Symbol: currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹',
        Amount_Excl_Tax: exclTax,
        Tax_Percentage: taxRate,
        Tax_Amount: gstAmt,
        Total_Amount: totalAmt,
        Status: status,
        Payment_Method: paymentMethod || undefined,
        Payment_Ref_No: paymentRefNo.trim() || undefined,
        Notes: notes.trim() || undefined,
      }).unwrap();

      const created = res?.data || res;
      const newInvoice: InvoiceRecord = {
        id: created?.Invoice_No || created?.Invoice_Code || `INV-${created?.id || 'NEW'}`,
        customerTenant: created?.Customer_Name || customerTenant.trim(),
        productPlan: `${created?.Product_Name || productName} – ${created?.Plan_Edition_Name || planName}`,
        invoiceDate: created?.Invoice_Date || invoiceDate,
        dueDate: created?.Due_Date || dueDate,
        amount: Number(created?.Total_Amount ?? totalAmt),
        status: (created?.Status || status) as any,
        amountExclTax: Number(created?.Amount_Excl_Tax ?? exclTax),
        gst18: Number(created?.Tax_Amount ?? gstAmt),
        paymentInfo: {
          status: created?.Status || status,
          date: created?.Payment_Date || (status === 'Paid' ? 'Paid today' : 'Pending'),
          method: created?.Payment_Method || 'Online Gateway',
          transactionId: created?.Payment_Ref_No || '-',
        },
        timeline: [
          { title: 'Invoice Created', date: 'Just now', completed: true },
          { title: 'Payment Received', date: status === 'Paid' ? 'Just now' : 'Pending', completed: status === 'Paid' },
        ],
      };

      onSuccess(newInvoice);
      toast.success(`Invoice ${newInvoice.id} created successfully!`);
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to create invoice');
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
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Create Invoice</h3>
            <p className="text-xs text-slate-500">Generate a billing invoice for subscription or service</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Customer / Tenant <span className="text-red-500">*</span>
          </label>
          {customersList.length > 0 && (
            <select
              value={customerId}
              onChange={(e) => {
                const cid = e.target.value;
                setCustomerId(cid);
                const found = customersList.find((c: any) => String(c.id) === cid);
                if (found) setCustomerTenant(found.Organization_Name || found.Contact_Name || '');
              }}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc] mb-2"
            >
              <option value="">Select Existing Customer (or type below)</option>
              {customersList.map((c: any) => (
                <option key={c.id} value={String(c.id)}>
                  {c.Organization_Name || c.Contact_Name} ({c.Account_Id})
                </option>
              ))}
            </select>
          )}
          <Input
            value={customerTenant}
            onChange={(e) => setCustomerTenant(e.target.value)}
            placeholder="e.g. Euro Textiles"
            className="text-xs h-9"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Product
            </label>
            <select
              value={productId || productName}
              onChange={(e) => {
                const val = e.target.value;
                const found = productsList.find((p: any) => String(p.id) === val);
                if (found) {
                  setProductId(String(found.id));
                  setProductName(found.Product_Name);
                } else {
                  setProductId('');
                  setProductName(val);
                }
              }}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            >
              {productsList.length > 0 ? (
                productsList.map((p: any) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.Product_Name}
                  </option>
                ))
              ) : (
                <option value="Pegatto CRM">Pegatto CRM</option>
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Plan / Edition
            </label>
            <select
              value={planId || planName}
              onChange={(e) => {
                const val = e.target.value;
                const found = plansList.find((pl: any) => String(pl.id) === val);
                if (found) {
                  setPlanId(String(found.id));
                  setPlanName(found.Plan_Name);
                } else {
                  setPlanId('');
                  setPlanName(val);
                }
              }}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            >
              {plansList.length > 0 ? (
                plansList.map((pl: any) => (
                  <option key={pl.id} value={String(pl.id)}>
                    {pl.Plan_Name}
                  </option>
                ))
              ) : (
                <option value="Professional">Professional</option>
              )}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Invoice Date
            </label>
            <Input
              type="date"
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
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="text-xs h-9"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Total Amount
            </label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="49900"
              className="text-xs h-9"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Tax (%)
            </label>
            <Input
              type="number"
              min={0}
              value={taxPct}
              onChange={(e) => setTaxPct(e.target.value)}
              placeholder="18"
              className="text-xs h-9"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc] h-9"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Invoice Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc] h-9"
            >
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc] h-9"
            >
              <option value="Online Gateway">Online Gateway</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Credit Card">Credit Card</option>
            </select>
          </div>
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
            className="text-xs h-9 border-purple-200 text-[#6222cc] hover:bg-purple-50 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 mr-1.5" />
            Preview
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs h-9 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Creating...
              </>
            ) : (
              'Generate Invoice'
            )}
          </Button>
        </div>
      </form>

      {isPreviewOpen && (() => {
        const totalNum = Number(amount || 0);
        const taxRate = Number(taxPct || 18);
        const exclNum = Number((totalNum / (1 + taxRate / 100)).toFixed(2));
        const taxNum = Number((totalNum - exclNum).toFixed(2));
        const selectedProd = productsList.find((p: any) => String(p.id) === String(productId));
        const previewData = {
          Invoice_No: 'INV-PREVIEW',
          Invoice_Date: invoiceDate,
          Due_Date: dueDate,
          Status: status,
          Payment_Method: paymentMethod,
          Payment_Ref_No: paymentRefNo || '-',
          Customer_Name: customerTenant || 'Customer',
          Product_Name: productName,
          product_code: selectedProd?.Product_Code || '-',
          product_plan_display: planName ? `${productName} – ${planName}` : productName,
          Amount_Excl_Tax: exclNum,
          Tax_Percentage: taxRate,
          Tax_Amount: taxNum,
          Total_Amount: totalNum,
          Currency_Symbol: currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₹',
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
                  <button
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
