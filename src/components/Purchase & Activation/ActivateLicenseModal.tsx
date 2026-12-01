'use client';

import React, { useState, useEffect } from 'react';
import { X, Key, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { ActivationRecord, ProductType, PlanEdition } from './purchaseActivationTypes';
import {
  useGetPurchaseActivationLookupsQuery,
  useCreateActivationRecordMutation,
  useActivationRecordActionMutation,
} from '@/service/api/superAdminService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newActivation: ActivationRecord) => void;
  inline?: boolean;
}

export function ActivateLicenseModal({ isOpen, onClose, onSuccess, inline = false }: Props) {
  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const [createActivationRecord, { isLoading: isCreating }] = useCreateActivationRecordMutation();
  const [triggerRecordAction, { isLoading: isActivating }] = useActivationRecordActionMutation();

  const [customerId, setCustomerId] = useState('');
  const [customerTenant, setCustomerTenant] = useState('');
  const [productId, setProductId] = useState('');
  const [product, setProduct] = useState<string>('Pegatto CRM');
  const [planId, setPlanId] = useState('');
  const [planEdition, setPlanEdition] = useState<string>('Professional');
  const [users, setUsers] = useState('50');
  const [assignedUsers, setAssignedUsers] = useState('0');
  const [storage, setStorage] = useState('100 GB');
  const [validFrom, setValidFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [validTo, setValidTo] = useState(() => new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10));
  const [licenseKey, setLicenseKey] = useState('');
  const [coreModules, setCoreModules] = useState('Standard Core Suite');
  const [status, setStatus] = useState<'Active' | 'Pending' | 'Failed'>('Active');
  const [notes, setNotes] = useState('');

  const customersList = lookups?.customers || [];
  const productsList = lookups?.products || [];
  const plansList = lookups?.plans || [];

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

  const isSaving = isCreating || isActivating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerTenant.trim() && !customerId) {
      toast.error('Please select or enter customer/tenant name');
      return;
    }

    try {
      const entitledUsers = parseInt(String(users).split('/').pop() || users, 10) || 50;
      const assignedCount = parseInt(String(assignedUsers), 10) || 0;
      const storageGb = parseInt(String(storage).replace(/[^0-9]/g, ''), 10) || 100;
      const createRes: any = await createActivationRecord({
        ...(customerId ? { Customer_Id: Number(customerId) } : {}),
        Customer_Name: customerTenant.trim(),
        ...(productId ? { Product_Id: Number(productId) } : {}),
        Product_Name: product,
        ...(planId ? { Plan_Id: Number(planId) } : {}),
        Plan_Edition_Name: planEdition,
        Entitled_Users: entitledUsers,
        Assigned_Users: assignedCount,
        Storage_Limit_GB: storageGb,
        Valid_From: validFrom || undefined,
        Valid_To: validTo || undefined,
        License_Key: licenseKey.trim() || undefined,
        Core_Modules: coreModules.trim() || undefined,
        Notes: notes.trim() || undefined,
        Status: status,
      }).unwrap();

      const created = createRes?.data || createRes;
      let activated = created;
      if (status === 'Active') {
        const actRes: any = await triggerRecordAction({
          action: 'activate',
          id: created?.id,
          Activation_Id: created?.Activation_Id,
        }).unwrap();
        activated = actRes?.data || created;
      }
      const newActivation: ActivationRecord = {
        id: activated?.Activation_Id || `ACT-${activated?.id || 'NEW'}`,
        customerTenant: activated?.customer_name || customerTenant.trim(),
        product: (activated?.product_name || product) as ProductType,
        planEdition: (activated?.plan_edition_display || planEdition) as PlanEdition,
        activatedOn: activated?.Activated_On || 'Just now',
        validity: activated?.validity_label || '1 Year License',
        status: (activated?.Status || 'Active') as ActivationRecord['status'],
        purchaseId: activated?.purchase_code || '-',
        licenseKey: activated?.license_key_display || activated?.License_Key || 'PROVISIONED',
        entitlements: {
          users: `${Number(activated?.Assigned_Users || 0)} / ${entitledUsers}`,
          storage: `${Number(activated?.Storage_Limit_GB || storageGb)} GB`,
          coreModules: activated?.Core_Modules || 'Standard Core Suite',
          addOns: '0 Add-ons',
        },
        timeline: [
          { title: 'Purchase Completed', date: 'Just now', completed: true },
          { title: 'License Provisioned', date: 'Just now', completed: true },
          { title: 'Activation Completed', date: 'Just now', completed: true },
        ],
      };

      onSuccess(newActivation);
      toast.success(`License ${newActivation.licenseKey} activated successfully!`);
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

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Entitled Users
            </label>
            <Input
              type="number"
              min="0"
              value={users}
              onChange={(e) => setUsers(e.target.value)}
              placeholder="50"
              className="text-xs h-9"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Assigned Users
            </label>
            <Input
              type="number"
              min="0"
              value={assignedUsers}
              onChange={(e) => setAssignedUsers(e.target.value)}
              placeholder="0"
              className="text-xs h-9"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Storage (GB)
            </label>
            <Input
              value={storage}
              onChange={(e) => setStorage(e.target.value)}
              placeholder="100 GB"
              className="text-xs h-9"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Valid From
            </label>
            <Input
              type="date"
              value={validFrom}
              onChange={(e) => setValidFrom(e.target.value)}
              className="text-xs h-9"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Valid To
            </label>
            <Input
              type="date"
              value={validTo}
              onChange={(e) => setValidTo(e.target.value)}
              className="text-xs h-9"
            />
          </div>
        </div>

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
            disabled={isSaving}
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
