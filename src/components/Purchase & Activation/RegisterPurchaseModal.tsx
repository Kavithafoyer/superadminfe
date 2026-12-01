'use client';

import React, { useState, useEffect } from 'react';
import { X, ShoppingCart, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { PurchaseRecord, ProductType, PlanEdition } from './purchaseActivationTypes';
import {
  useCreatePurchaseActivationMutation,
  useGetPurchaseActivationLookupsQuery,
} from '@/service/api/superAdminService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newPurchase: PurchaseRecord) => void;
  inline?: boolean;
}

export function RegisterPurchaseModal({ isOpen, onClose, onSuccess, inline = false }: Props) {
  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const [createPurchaseActivation, { isLoading: isSaving }] = useCreatePurchaseActivationMutation();

  const [customerId, setCustomerId] = useState('');
  const [customerTenant, setCustomerTenant] = useState('');
  const [productId, setProductId] = useState('');
  const [product, setProduct] = useState<string>('Pegatto CRM');
  const [planId, setPlanId] = useState('');
  const [planEdition, setPlanEdition] = useState<string>('Professional');
  const [amount, setAmount] = useState('49900');
  const [channel, setChannel] = useState('Direct');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Pending'>('Paid');

  const productsList = lookups?.products || [];
  const plansList = lookups?.plans || [];
  const customersList = lookups?.customers || [];
  const channelsList: string[] = lookups?.purchase_channels || [
    'Direct',
    'Partner',
    'Online',
    'Sales Team',
    'Marketplace',
  ];

  useEffect(() => {
    if (productsList.length > 0 && !productId) {
      setProductId(String(productsList[0].id));
      setProduct(productsList[0].Product_Name || 'Pegatto CRM');
    }
  }, [productsList, productId]);

  useEffect(() => {
    if (plansList.length > 0 && !planId) {
      setPlanId(String(plansList[0].id));
      setPlanEdition(plansList[0].Plan_Name || 'Professional');
    }
  }, [plansList, planId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerTenant.trim() && !customerId) {
      toast.error('Please select or enter customer/tenant name');
      return;
    }

    try {
      const payload: Record<string, any> = {
        ...(customerId ? { Customer_Id: Number(customerId) } : {}),
        Customer_Name: customerTenant.trim(),
        ...(productId ? { Product_Id: Number(productId) } : {}),
        Product_Name: product,
        ...(planId ? { Plan_Id: Number(planId) } : {}),
        Plan_Edition_Name: planEdition,
        Amount: Number(amount) || 0,
        Purchase_Channel: channel,
        Payment_Status: paymentStatus,
        Activation_Status: paymentStatus === 'Paid' ? 'Activated' : 'Pending',
      };

      const res: any = await createPurchaseActivation(payload).unwrap();
      const created = res?.data || res;
      const newPurchase: PurchaseRecord = {
        id: created?.Purchase_Id || created?.Purchase_Code || `PUR-${created?.id || 'NEW'}`,
        customerTenant: created?.customer_name || created?.Customer_Name || customerTenant.trim(),
        product: (created?.product_name || created?.Product_Name || product) as ProductType,
        planEdition: (created?.plan_edition_display || created?.Plan_Edition_Name || planEdition) as PlanEdition,
        purchaseDate: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        amount: Number(created?.Amount ?? amount) || 0,
        paymentStatus: (created?.Payment_Status || paymentStatus) as any,
        activationStatus: (created?.Activation_Status || (paymentStatus === 'Paid' ? 'Activated' : 'Pending')) as any,
        channel: created?.Purchase_Channel || channel,
        invoiceNo: created?.invoice_code || undefined,
        activationDate: paymentStatus === 'Paid' ? 'Just now' : 'Pending Payment',
        validity: created?.license_validity_label || '1 Year License',
        timeline: [
          { title: 'Purchase Received', date: 'Just now', completed: true },
          { title: 'Payment Confirmed', date: paymentStatus === 'Paid' ? 'Just now' : 'Pending', completed: paymentStatus === 'Paid' },
          { title: 'Activation Completed', date: paymentStatus === 'Paid' ? 'Just now' : 'Queued', completed: paymentStatus === 'Paid' },
        ],
      };

      onSuccess(newPurchase);
      toast.success(`Purchase ${newPurchase.id} registered successfully!`);
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to register purchase');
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
            <ShoppingCart className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Register Purchase</h3>
            <p className="text-xs text-slate-500">Add a new customer subscription purchase</p>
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
            placeholder="e.g. Acme Corp / Euro Textiles"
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
              value={productId || product}
              onChange={(e) => {
                const val = e.target.value;
                const found = productsList.find((p: any) => String(p.id) === val);
                if (found) {
                  setProductId(String(found.id));
                  setProduct(found.Product_Name);
                } else {
                  setProductId('');
                  setProduct(val);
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
                <>
                  <option value="Pegatto CRM">Pegatto CRM</option>
                  <option value="Pegatto Education">Pegatto Education</option>
                  <option value="Pegatto IT">Pegatto IT</option>
                  <option value="Pegatto People">Pegatto People</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Plan / Edition
            </label>
            <select
              value={planId || planEdition}
              onChange={(e) => {
                const val = e.target.value;
                const found = plansList.find((pl: any) => String(pl.id) === val);
                if (found) {
                  setPlanId(String(found.id));
                  setPlanEdition(found.Plan_Name);
                } else {
                  setPlanId('');
                  setPlanEdition(val);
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
                <>
                  <option value="Standard">Standard</option>
                  <option value="Professional">Professional</option>
                  <option value="Enterprise">Enterprise</option>
                </>
              )}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Amount (₹)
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
              Purchase Channel
            </label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            >
              {channelsList.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Payment Status
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="radio"
                name="paymentStatus"
                checked={paymentStatus === 'Paid'}
                onChange={() => setPaymentStatus('Paid')}
                className="accent-[#6222cc] focus:ring-[#6222cc]"
              />
              <span>Paid (Auto-Provision)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="radio"
                name="paymentStatus"
                checked={paymentStatus === 'Pending'}
                onChange={() => setPaymentStatus('Pending')}
                className="accent-[#6222cc] focus:ring-[#6222cc]"
              />
              <span>Pending (Queue for Verification)</span>
            </label>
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
              'Register & Save'
            )}
          </Button>
        </div>
      </form>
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
