'use client';

import React, { useState } from 'react';
import { X, ShoppingCart, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PurchaseSubscriptionFields, usePurchaseSubscription } from './PurchaseSubscriptionFields';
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
  canClose?: boolean;
}

export function RegisterPurchaseModal({
  isOpen,
  onClose,
  onSuccess,
  inline = false,
  canClose = true,
}: Props) {
  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const [createPurchaseActivation, { isLoading: isSaving }] = useCreatePurchaseActivationMutation();

  const flow = usePurchaseSubscription(isOpen);
  const { selection } = flow;
  const [channel, setChannel] = useState('Direct');

  const channelsList: string[] = lookups?.purchase_channels || [
    'Direct',
    'Partner',
    'Online',
    'Sales Team',
    'Marketplace',
  ];

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selection || isSaving) return;

    try {
      const payload = {
        Customer_Id: Number(selection.customerId),
        Customer_Name: selection.customerName,
        Subscription_Id: Number(selection.subscriptionId),
        Product_Id: selection.productId,
        Product_Name: selection.productName,
        Plan_Id: selection.planId,
        Edition_Id: selection.editionId,
        Plan_Edition_Name: selection.editionName || selection.planName,
        Allocated_Addons: selection.addons.map((addon) => addon.id),
        Entitled_Users: selection.users,
        Amount: selection.amount.toFixed(2),
        Currency: selection.currency,
        Currency_Symbol: new Intl.NumberFormat('en-IN', { style: 'currency', currency: selection.currency })
          .formatToParts(0).find((part) => part.type === 'currency')?.value,
        License_Valid_From: selection.validFrom,
        License_Valid_To: selection.validTo,
        Purchase_Channel: channel,
        Payment_Status: 'UnPaid',
        Activation_Status: 'Pending',
      };

      const res: any = await createPurchaseActivation(payload).unwrap();
      const created = res?.data || res;
      const newPurchase: PurchaseRecord = {
        id: created?.Purchase_Id || created?.Purchase_Code || `PUR-${created?.id || 'NEW'}`,
        customerTenant: created?.customer_name || created?.Customer_Name || selection.customerName,
        product: (created?.product_name || created?.Product_Name || selection.productName) as ProductType,
        planEdition: (created?.plan_edition_display || created?.Plan_Edition_Name || selection.planName) as PlanEdition,
        purchaseDate: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        amount: Number(created?.Amount ?? selection.amount),
        currency: created?.Currency || selection.currency,
        paymentStatus: created?.Payment_Status || payload.Payment_Status,
        activationStatus: created?.Activation_Status || payload.Activation_Status,
        channel: created?.Purchase_Channel || channel,
        invoiceNo: created?.invoice_code || undefined,
        activationDate: 'Pending Payment',
        validity: created?.license_validity_label || '1 Year License',
        timeline: [
          { title: 'Purchase Received', date: 'Just now', completed: true },
          { title: 'Payment Confirmed', date: 'Pending', completed: false },
          { title: 'Activation Completed', date: 'Pending', completed: false },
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
        {canClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <PurchaseSubscriptionFields flow={flow} />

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

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={onClose} className="text-xs h-9 cursor-pointer">
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving || !selection}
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
