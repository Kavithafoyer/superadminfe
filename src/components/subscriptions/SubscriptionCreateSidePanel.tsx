'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  useCreateSubscriptionMutation,
  useFilterPlansQuery,
  useGetAccountsListQuery,
} from '@/service/api/superAdminService';
import { Tag, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function SubscriptionCreateSidePanel({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: () => void;
}) {
  const [createSubscription, { isLoading: isCreating }] = useCreateSubscriptionMutation();
  const { data: accountsRaw = [] } = useGetAccountsListQuery();
  const { data: plansRaw } = useFilterPlansQuery({});

  const customers = useMemo(
    () => (Array.isArray(accountsRaw) ? accountsRaw : []),
    [accountsRaw]
  );

  const plans = useMemo(() => {
    const raw = Array.isArray(plansRaw)
      ? plansRaw
      : (plansRaw as any)?.results || (plansRaw as any)?.data || [];
    return Array.isArray(raw) ? raw : [];
  }, [plansRaw]);

  const todayStr = new Date().toISOString().slice(0, 10);

  const [subscriptionName, setSubscriptionName] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [planId, setPlanId] = useState('');
  const [noOfUsers, setNoOfUsers] = useState('');
  const [price, setPrice] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [subscriptionPeriod, setSubscriptionPeriod] = useState('');
  const [startDate, setStartDate] = useState(todayStr);
  const [status, setStatus] = useState('Active');
  const [storageSize, setStorageSize] = useState('');
  const [operationCost, setOperationCost] = useState('');
  const [serverCost, setServerCost] = useState('');
  const [discount, setDiscount] = useState('');
  const [amount, setAmount] = useState('0');

  useEffect(() => {
    const p = Number(price) || 0;
    const t = Number(taxAmount) || 0;
    const d = Number(discount) || 0;
    const computed = Math.max(0, p + t - d);
    setAmount(String(computed));
  }, [price, taxAmount, discount]);

  const handlePlanChange = (newPlanId: string) => {
    setPlanId(newPlanId);
    const matched: any = plans.find((pl: any) => String(pl.id) === newPlanId);
    if (!matched) return;
    const cycle = String(matched.billing_cycle || 'monthly').toLowerCase();
    const mappedPeriod =
      cycle === 'yearly' || cycle === 'annual'
        ? 'Yearly'
        : cycle === 'quarterly'
          ? 'Quarterly'
          : 'Monthly';
    setSubscriptionPeriod(mappedPeriod);
    const planPrice =
      mappedPeriod === 'Yearly'
        ? Number(matched.Planyear_price ?? matched.Planmonth_price ?? matched.UnitPrice ?? 0)
        : Number(matched.Planmonth_price ?? matched.UnitPrice ?? 0);
    setPrice(String(planPrice));
    setNoOfUsers(String(matched.No_Of_Users ?? matched.noofuser ?? matched.Base_Users ?? ''));
    setStorageSize(String(matched.AllocatedStorage ?? matched.storage ?? matched.Basestorage_Size ?? ''));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscriptionName.trim()) {
      toast.error('Subscription Name is required');
      return;
    }
    if (!customerId) {
      toast.error('Customer Name is required');
      return;
    }
    if (!planId) {
      toast.error('Plan Name is required');
      return;
    }
    if (!noOfUsers) {
      toast.error('No of Users is required');
      return;
    }
    if (!price) {
      toast.error('Price is required');
      return;
    }
    if (!subscriptionPeriod) {
      toast.error('Subscription Period is required');
      return;
    }
    if (!startDate) {
      toast.error('Start Date is required');
      return;
    }

    const selectedCustomer: any = customers.find((c: any) => String(c.id) === customerId);
    const selectedPlan: any = plans.find((p: any) => String(p.id) === planId);
    const orgId = typeof window !== 'undefined' ? (localStorage.getItem('OrganizationId') || '1') : '1';
    const userId = typeof window !== 'undefined' ? (localStorage.getItem('UserId') || '1') : '1';

    const startObj = new Date(`${startDate}T00:00:00Z`);
    const isTrialStatus = status.toLowerCase() === 'trial';
    const computeEndDateStr = () => {
      if (Number.isNaN(startObj.getTime())) return undefined;
      const endObj = new Date(startObj.getTime());
      if (isTrialStatus) {
        const trialDays = Number(selectedPlan?.Trialperiod) || 14;
        endObj.setUTCDate(endObj.getUTCDate() + trialDays);
        return endObj.toISOString().slice(0, 10);
      }
      const periodLow = subscriptionPeriod.toLowerCase();
      if (periodLow.includes('year') || periodLow.includes('annual')) {
        endObj.setUTCFullYear(endObj.getUTCFullYear() + 1);
      } else if (periodLow.includes('quarter')) {
        endObj.setUTCMonth(endObj.getUTCMonth() + 3);
      } else if (periodLow.includes('half')) {
        endObj.setUTCMonth(endObj.getUTCMonth() + 6);
      } else {
        endObj.setUTCMonth(endObj.getUTCMonth() + 1);
      }
      return endObj.toISOString().slice(0, 10);
    };
    const computedEndDate = computeEndDateStr();

    const payload: Record<string, any> = {
      Subscription_Name: subscriptionName.trim(),
      Customer_Id: Number(customerId),
      Customer_Name:
        selectedCustomer?.Organization_Name ||
        selectedCustomer?.company_name ||
        selectedCustomer?.Contact_Name ||
        selectedCustomer?.name ||
        '',
      Plan_Id: Number(planId),
      Plan_Name: selectedPlan?.Plan_Name || selectedPlan?.name || '',
      Product_Id: selectedPlan?.Product_id || selectedPlan?.Product || undefined,
      Base_Users: Number(noOfUsers) || 0,
      UnitPrice: Number(price) || 0,
      TaxAmount: Number(taxAmount) || 0,
      SubscriptionPeriod: subscriptionPeriod,
      start_date: startDate,
      end_date: computedEndDate,
      Next_Renewal_Date: computedEndDate,
      SubscriptionDate: startDate,
      status: status.toLowerCase(),
      is_trial: isTrialStatus,
      Trial_Start_Date: isTrialStatus ? startDate : undefined,
      Trial_End_Date: isTrialStatus ? computedEndDate : undefined,
      Basestorage_Size: Number(storageSize) || 0,
      Operation_cost: Number(operationCost) || 0,
      Server_cost: Number(serverCost) || 0,
      discount: Number(discount) || 0,
      SuscriptionAmount: Number(amount) || 0,
      Organization_Id: Number(orgId),
      Created_By: Number(userId),
      Updated_By: Number(userId),
    };

    try {
      await createSubscription(payload).unwrap();
      toast.success(`Subscription "${payload.Subscription_Name}" created successfully!`);
      onCreated?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.error || err?.data?.detail || 'Failed to create subscription');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
      <div className="flex items-start justify-between pb-3 border-b border-slate-100 gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-[#6222cc] border border-purple-100 shrink-0">
            <Tag className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Create Subscription</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign a plan, customer, seats, storage, and billing amount.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          title="Close panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Subscription Name <span className="text-rose-500">*</span>
            </label>
            <Input
              value={subscriptionName}
              onChange={(e) => setSubscriptionName(e.target.value)}
              placeholder="Subscription Name"
              className="h-8.5 text-xs"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Customer Name <span className="text-rose-500">*</span>
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full h-8.5 rounded-lg border border-slate-200 px-2 text-xs bg-white"
              required
            >
              <option value="">Customer Name</option>
              {customers.map((c: any) => (
                <option key={c.id} value={String(c.id)}>
                  {c.Organization_Name || c.company_name || c.Contact_Name || c.name || `Customer #${c.id}`}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Plan Name <span className="text-rose-500">*</span>
            </label>
            <select
              value={planId}
              onChange={(e) => handlePlanChange(e.target.value)}
              className="w-full h-8.5 rounded-lg border border-slate-200 px-2 text-xs bg-white"
              required
            >
              <option value="">Plan Name</option>
              {plans.map((pl: any) => (
                <option key={pl.id} value={String(pl.id)}>
                  {pl.Plan_Name || pl.name} {pl.Product_name ? `(${pl.Product_name})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              No of Users <span className="text-rose-500">*</span>
            </label>
            <Input
              type="number"
              min={1}
              value={noOfUsers}
              onChange={(e) => setNoOfUsers(e.target.value)}
              placeholder="No of Users"
              className="h-8.5 text-xs"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Price <span className="text-rose-500">*</span>
            </label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price"
              className="h-8.5 text-xs"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Tax Amount</label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={taxAmount}
              onChange={(e) => setTaxAmount(e.target.value)}
              placeholder="Tax Amount"
              className="h-8.5 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Subscription Period <span className="text-rose-500">*</span>
            </label>
            <select
              value={subscriptionPeriod}
              onChange={(e) => setSubscriptionPeriod(e.target.value)}
              className="w-full h-8.5 rounded-lg border border-slate-200 px-2 text-xs bg-white"
              required
            >
              <option value="">Subscription Period</option>
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Yearly">Yearly</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Start Date <span className="text-rose-500">*</span>
            </label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8.5 text-xs"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Status <span className="text-rose-500">*</span>
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full h-8.5 rounded-lg border border-slate-200 px-2 text-xs bg-white"
              required
            >
              <option value="Active">Active</option>
              <option value="Trial">Trial</option>
              <option value="Expired">Expired</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Storage Size</label>
            <Input
              type="number"
              min={0}
              value={storageSize}
              onChange={(e) => setStorageSize(e.target.value)}
              placeholder="Storage Size"
              className="h-8.5 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Operation Cost</label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={operationCost}
              onChange={(e) => setOperationCost(e.target.value)}
              placeholder="Operation Cost"
              className="h-8.5 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Server Cost</label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={serverCost}
              onChange={(e) => setServerCost(e.target.value)}
              placeholder="Server Cost"
              className="h-8.5 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Discount</label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              placeholder="Discount"
              className="h-8.5 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">
              Amount <span className="text-rose-500">*</span>
            </label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-8.5 text-xs font-bold"
              required
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} className="text-xs h-8.5 px-3 cursor-pointer">
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isCreating}
            className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8.5 px-4 font-semibold cursor-pointer"
          >
            {isCreating ? 'Creating...' : 'Create Subscription'}
          </Button>
        </div>
      </form>
    </div>
  );
}
