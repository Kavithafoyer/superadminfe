'use client';

import React, { useState } from 'react';
import { X, Key, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PurchaseSubscriptionFields, usePurchaseSubscription } from './PurchaseSubscriptionFields';
import { toast } from 'sonner';
import { ActivationRecord, ProductType, PlanEdition } from './purchaseActivationTypes';
import { useCreateActivationRecordMutation } from '@/service/api/superAdminService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newActivation: ActivationRecord) => void;
  inline?: boolean;
}

export function ActivateLicenseModal({ isOpen, onClose, onSuccess, inline = false }: Props) {
  const flow = usePurchaseSubscription(isOpen);
  const { selection } = flow;
  const [createActivationRecord, { isLoading: isSaving }] = useCreateActivationRecordMutation();
  const [assignedUsers, setAssignedUsers] = useState('0');
  const [licenseKey, setLicenseKey] = useState('');
  const [coreModules, setCoreModules] = useState('Standard Core Suite');
  const [status, setStatus] = useState<'Active' | 'Pending' | 'Failed'>('Active');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selection || isSaving) return;

    try {
      const assignedCount = Number(assignedUsers) || 0;
      const createRes: any = await createActivationRecord({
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
        Assigned_Users: assignedCount,
        Storage_Limit_GB: selection.storage,
        Valid_From: selection.validFrom,
        Valid_To: selection.validTo,
        License_Key: licenseKey.trim() || undefined,
        Core_Modules: coreModules.trim() || undefined,
        Notes: notes.trim() || undefined,
        Status: status,
      }).unwrap();

      const activated = createRes?.data || createRes;
      const newActivation: ActivationRecord = {
        id: activated?.Activation_Id || `ACT-${activated?.id || 'NEW'}`,
        customerTenant: activated?.customer_name || selection.customerName,
        product: (activated?.product_name || selection.productName) as ProductType,
        planEdition: (activated?.plan_edition_display || selection.planName) as PlanEdition,
        activatedOn: activated?.Activated_On || 'Just now',
        validity: activated?.validity_label || [selection.validFrom, selection.validTo].filter(Boolean).join(' ? ') || '?',
        status: (activated?.Status || status) as ActivationRecord['status'],
        purchaseId: activated?.purchase_code || '-',
        licenseKey: activated?.license_key_display || activated?.License_Key || '?',
        entitlements: {
          users: `${Number(activated?.Assigned_Users || 0)} / ${selection.users}`,
          storage: `${Number(activated?.Storage_Limit_GB ?? selection.storage)} GB`,
          coreModules: activated?.Core_Modules || 'Standard Core Suite',
          addOns: selection.addons.map((addon) => addon.Addon_Name || addon.Addon_Code || addon.id).join(', ') || '0 Add-ons',
        },
        timeline: activated?.Activation_Timeline?.map((step: { step: string; timestamp?: string; status: string }) => ({
          title: step.step,
          date: step.timestamp ? new Date(step.timestamp).toLocaleString('en-IN') : '?',
          completed: step.status === 'completed',
        })) ?? [],
      };

      onSuccess(newActivation);
      toast.success(status === 'Active' ? 'Activation created.' : `Activation saved as ${status.toLowerCase()}.`);
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to activate license');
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
            <Key className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Activate License</h3>
            <p className="text-xs text-slate-500">Provision and issue a new software license key</p>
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
        <PurchaseSubscriptionFields flow={flow} />

        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Assigned Users
          <Input
            type="number"
            min="0"
            max={selection?.users}
            value={assignedUsers}
            onChange={(e) => setAssignedUsers(e.target.value)}
            className="mt-1 text-xs h-9"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              License Key
            </label>
            <Input
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="Auto or enter custom key"
              className="text-xs h-9"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Active' | 'Pending' | 'Failed')}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-200 outline-hidden focus:ring-2 focus:ring-[#6222cc]"
            >
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Core Modules
          </label>
          <Input
            value={coreModules}
            onChange={(e) => setCoreModules(e.target.value)}
            placeholder="e.g. CRM, Leads, Deals, Reports"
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
            placeholder="Optional activation notes..."
            className="text-xs h-9"
          />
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
                Activating...
              </>
            ) : (
              'Issue & Activate License'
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
