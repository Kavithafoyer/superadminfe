'use client';

import React, { useState, useEffect } from 'react';
import { X, CreditCard, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  useCreatePurchasePaymentTransactionMutation,
  useGetPurchaseActivationLookupsQuery,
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
  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const [createPaymentTxn, { isLoading: isSaving }] = useCreatePurchasePaymentTransactionMutation();

  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('Pegatto CRM');
  const [planId, setPlanId] = useState('');
  const [planName, setPlanName] = useState('Professional');
  const [transactionType, setTransactionType] = useState('Purchase');
  const [paymentMethod, setPaymentMethod] = useState('Razorpay (UPI)');
  const [amount, setAmount] = useState('49900');
  const [currency, setCurrency] = useState('INR');
  const [status, setStatus] = useState<'Success' | 'Pending' | 'Failed' | 'Refunded'>('Success');
  const [orderId, setOrderId] = useState('');
  const [paymentRefNo, setPaymentRefNo] = useState('');
  const [notes, setNotes] = useState('');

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
    if (!customerName.trim() && !customerId) {
      toast.error('Please select or enter customer/tenant name');
      return;
    }

    try {
      const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₹';
      const res: any = await createPaymentTxn({
        ...(customerId ? { Customer_Id: Number(customerId) } : {}),
        Customer_Name: customerName.trim(),
        ...(productId ? { Product_Id: Number(productId) } : {}),
        Product_Name: productName,
        ...(planId ? { Plan_Id: Number(planId) } : {}),
        Plan_Edition_Name: planName,
        Transaction_Type: transactionType,
        Payment_Method: paymentMethod,
        Amount: Number(amount || 0),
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
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Customer / Tenant <span className="text-rose-500">*</span>
          </label>
          {customersList.length > 0 && (
            <select
              value={customerId}
              onChange={(e) => {
                const val = e.target.value;
                setCustomerId(val);
                const found = customersList.find((c: any) => String(c.id) === val);
                if (found) setCustomerName(found.Organization_Name || found.Contact_Name || '');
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
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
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
              {productsList.map((p: any) => (
                <option key={p.id} value={String(p.id)}>
                  {p.Product_Name}
                </option>
              ))}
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
              {plansList.map((pl: any) => (
                <option key={pl.id} value={String(pl.id)}>
                  {pl.Plan_Name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Amount <span className="text-rose-500">*</span>
            </label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-xs h-9"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>
        </div>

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
              <option value="Refund">Refund</option>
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
              <option value="Refunded">Refunded</option>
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
            disabled={isSaving}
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
