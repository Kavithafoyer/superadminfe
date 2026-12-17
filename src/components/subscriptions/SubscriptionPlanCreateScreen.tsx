'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useCreatePlanMutation,
  useGetPlanByIdQuery,
  useUpdatePlanMutation,
  useGetProductMasterLookupsQuery,
  useGetProductFeaturesListQuery,
} from '@/service/api/superAdminService';
import {
  ArrowLeft,
  Check,
  Loader2,
  Save,
  Tag,
  Users,
  HardDrive,
  Clock,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function SubscriptionPlanCreateScreen({
  mode = 'create',
  planId,
}: {
  mode?: 'create' | 'edit';
  planId?: string;
}) {
  const router = useRouter();
  const [createPlan, { isLoading: isCreating }] = useCreatePlanMutation();
  const [updatePlan, { isLoading: isUpdating }] = useUpdatePlanMutation();

  const numericPlanId = planId && /^\d+$/.test(planId) ? planId : '';
  const {
    data: existingPlan,
    isLoading: isPlanLoading,
    isFetching: isPlanFetching,
  } = useGetPlanByIdQuery(numericPlanId, {
    skip: mode !== 'edit' || !numericPlanId,
    refetchOnMountOrArgChange: true,
  });

  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formProductId, setFormProductId] = useState('');
  const [formPlanType, setFormPlanType] = useState('Paid');
  const [formMonthly, setFormMonthly] = useState('999');
  const [formYearly, setFormYearly] = useState('9990');
  const [formCurrency, setFormCurrency] = useState('INR');
  const [formCycle, setFormCycle] = useState('monthly');
  const [formUsers, setFormUsers] = useState('50');
  const [formStorage, setFormStorage] = useState('50');
  const [formTrial, setFormTrial] = useState('14');
  const [formDescription, setFormDescription] = useState('');
  const [formStatus, setFormStatus] = useState<'Active' | 'Draft'>('Active');
  const [formFeatures, setFormFeatures] = useState<string[]>([]);
  const [customFeature, setCustomFeature] = useState('');
  const [previewCycle, setPreviewCycle] = useState<'monthly' | 'annual'>('monthly');

  const { data: productLookups = [] } = useGetProductMasterLookupsQuery();
  const { data: productFeatures = [] } = useGetProductFeaturesListQuery(
    formProductId ? { product: formProductId } : undefined
  );

  const featureChoices = useMemo(() => {
    const set = new Set<string>();
    (Array.isArray(productFeatures) ? productFeatures : []).forEach((f: any) => {
      const name = String(f.Feature_Name || f.name || '').trim();
      if (name) set.add(name);
    });
    formFeatures.forEach((f) => {
      if (f.trim()) set.add(f.trim());
    });
    return Array.from(set);
  }, [productFeatures, formFeatures]);

  useEffect(() => {
    if (mode !== 'edit' || !existingPlan) return;
    const p: any = existingPlan;
    setFormName(p.Plan_Name || p.name || '');
    setFormCode(p.Plan_Id || p.Plan_Code || p.code || '');
    setFormProductId(p.Product ? String(p.Product) : p.Product_id ? String(p.Product_id) : '');
    setFormPlanType(p.Plantype || p.plantype || 'Paid');
    setFormMonthly(String(p.Planmonth_price ?? p.monthly_price ?? p.UnitPrice ?? 0));
    setFormYearly(String(p.Planyear_price ?? p.yearly_price ?? 0));
    setFormCurrency(String(p.Currency_Type || p.currency || 'INR').split(' ')[0].toUpperCase());
    setFormCycle(String(p.billing_cycle || 'monthly').toLowerCase());
    setFormUsers(String(p.No_Of_Users ?? p.noofuser ?? p.Base_Users ?? 10));
    setFormStorage(String(p.AllocatedStorage ?? p.storage ?? p.Basestorage_Size ?? 10));
    setFormTrial(String(p.Trialperiod ?? p.trailperiod ?? 0));
    setFormDescription(p.Description || p.PlanDetails || '');
    setFormStatus(p.Is_Active_Flg === false || p.is_active === false ? 'Draft' : 'Active');
    setFormFeatures(Array.isArray(p.features) ? p.features : []);
  }, [mode, existingPlan]);

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error('Please enter a Plan Name');
      return;
    }
    const monthly = formPlanType === 'Free' ? 0 : Math.max(0, Math.round(Number(formMonthly) || 0));
    const yearly = formPlanType === 'Free' ? 0 : Math.max(0, Math.round(Number(formYearly) || 0));
    const payload: Record<string, any> = {
      Plan_Name: formName.trim(),
      Product: formProductId ? Number(formProductId) : null,
      Plantype: formPlanType,
      Planmonth_price: monthly,
      Planyear_price: yearly,
      UnitPrice: formCycle === 'yearly' && monthly === 0 ? yearly : monthly,
      Currency_Type: formCurrency || 'INR',
      billing_cycle: formCycle || 'monthly',
      No_Of_Users: Math.max(1, Math.round(Number(formUsers) || 10)),
      AllocatedStorage: Math.max(1, Math.round(Number(formStorage) || 10)),
      Trialperiod: Math.max(0, Math.round(Number(formTrial) || 0)),
      Description: formDescription.trim(),
      Is_Active_Flg: formStatus === 'Active',
      features: formFeatures,
    };

    try {
      if (mode === 'create') {
        await createPlan(payload).unwrap();
        toast.success(`Plan "${payload.Plan_Name}" created successfully!`);
      } else {
        payload.id = Number(numericPlanId || (existingPlan as any)?.id);
        await updatePlan(payload).unwrap();
        toast.success(`Plan "${payload.Plan_Name}" updated successfully!`);
      }
      router.push('/subscriptions/plans');
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.error || 'Failed to save plan');
    }
  };

  const selectedProductName =
    productLookups.find((p) => String(p.id) === formProductId)?.Product_Name || 'Global';
  const currencySym =
    formCurrency === 'USD' ? '$' : formCurrency === 'EUR' ? '€' : formCurrency === 'GBP' ? '£' : '₹';
  const isFree = formPlanType === 'Free';
  const previewPrice = isFree
    ? `${currencySym}0`
    : previewCycle === 'monthly'
      ? `${currencySym}${Number(formMonthly || 0).toLocaleString('en-IN')}`
      : `${currencySym}${Number(formYearly || 0).toLocaleString('en-IN')}`;

  if (mode === 'edit' && (isPlanLoading || isPlanFetching)) {
    return (
      <div className="w-full py-24 flex flex-col items-center justify-center gap-2 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-[#6222cc]" />
        <span className="text-xs font-medium">Loading plan details...</span>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span
          className="hover:text-slate-800 cursor-pointer"
          onClick={() => router.push('/subscriptions/plans')}
        >
          Subscription Plans
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">
          {mode === 'create' ? 'Create Plan' : `Edit Plan${formName ? `: ${formName}` : ''}`}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => router.back()}
            className="h-9 w-9 rounded-xl border-slate-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {mode === 'create' ? 'Create Subscription Plan' : `Edit Plan: ${formName || planId}`}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Configure plan details, pricing, quotas, and features.
            </p>
          </div>
        </div>
      </div>

      {/* Split Layout: Form (7 cols) + Live Preview (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSavePlan}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4 text-xs"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-[#6222cc] border border-purple-100 shrink-0">
              <Tag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Plan Configuration</h2>
              <p className="text-[11px] text-slate-500">
                Mirrors Plans &amp; Pricing schema and saves directly to your backend.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Plan Name *</label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Professional"
                className="h-9 text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Plan Code (Auto-generated)</label>
              <Input
                value={formCode}
                readOnly
                disabled
                placeholder="Auto-generated on save"
                className="h-9 text-xs font-mono bg-slate-100 text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Product</label>
              <select
                value={formProductId}
                onChange={(e) => setFormProductId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs bg-white"
              >
                <option value="">Select Product</option>
                {productLookups.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.Product_Name} ({p.Product_Code})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Plan Type</label>
              <select
                value={formPlanType}
                onChange={(e) => setFormPlanType(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs bg-white"
              >
                <option value="Paid">Paid</option>
                <option value="Free">Free</option>
                <option value="Trial Plan">Trial Plan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Monthly Price</label>
              <Input
                type="number"
                min={0}
                value={formMonthly}
                onChange={(e) => setFormMonthly(e.target.value)}
                placeholder="999"
                disabled={isFree}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Yearly Price</label>
              <Input
                type="number"
                min={0}
                value={formYearly}
                onChange={(e) => setFormYearly(e.target.value)}
                placeholder="9990"
                disabled={isFree}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Currency</label>
              <select
                value={formCurrency}
                onChange={(e) => setFormCurrency(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs bg-white"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Cycle</label>
              <select
                value={formCycle}
                onChange={(e) => setFormCycle(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 px-2 text-xs bg-white"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Users Limit</label>
              <Input
                type="number"
                min={1}
                value={formUsers}
                onChange={(e) => setFormUsers(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Storage (GB)</label>
              <Input
                type="number"
                min={1}
                value={formStorage}
                onChange={(e) => setFormStorage(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Trial (Days)</label>
              <Input
                type="number"
                min={0}
                value={formTrial}
                onChange={(e) => setFormTrial(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as 'Active' | 'Draft')}
                className="w-full h-9 rounded-lg border border-slate-200 px-2 text-xs bg-white"
              >
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700">Description</label>
            <Input
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="Short plan summary"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-2">
            <label className="font-semibold text-slate-700">Features</label>
            {featureChoices.length > 0 && (
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 max-h-40 overflow-y-auto">
                {featureChoices.map((feat) => (
                  <label key={feat} className="flex items-center gap-2 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formFeatures.some((f) => f.toLowerCase() === feat.toLowerCase())}
                      onChange={(e) =>
                        setFormFeatures((prev) =>
                          e.target.checked
                            ? [...prev, feat]
                            : prev.filter((f) => f.toLowerCase() !== feat.toLowerCase())
                        )
                      }
                      className="accent-[#6222cc]"
                    />
                    <span className="truncate">{feat}</span>
                  </label>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Input
                value={customFeature}
                onChange={(e) => setCustomFeature(e.target.value)}
                placeholder="Add feature..."
                className="h-8.5 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const clean = customFeature.trim();
                  if (!clean) return;
                  if (!formFeatures.some((f) => f.toLowerCase() === clean.toLowerCase())) {
                    setFormFeatures((prev) => [...prev, clean]);
                  }
                  setCustomFeature('');
                }}
                className="h-8.5 px-3 text-xs cursor-pointer"
              >
                Add
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              className="text-xs h-9 px-4 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isCreating || isUpdating}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-5 font-semibold gap-1.5 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isCreating || isUpdating ? 'Saving...' : mode === 'create' ? 'Create Plan' : 'Update Plan'}</span>
            </Button>
          </div>
        </form>

        {/* Live Plan Preview Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#6222cc]" />
              Live Plan Card Preview
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px]">
              <button
                type="button"
                onClick={() => setPreviewCycle('monthly')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  previewCycle === 'monthly' ? 'bg-[#6222cc] text-white' : 'text-slate-600'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setPreviewCycle('annual')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  previewCycle === 'annual' ? 'bg-[#6222cc] text-white' : 'text-slate-600'
                }`}
              >
                Annual
              </button>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#6222cc]/30 bg-[#fcfaff] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold bg-purple-50 text-[#6222cc] px-2.5 py-0.5 rounded-full border border-purple-100">
                {selectedProductName}
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {formCode || 'AUTO-CODE'}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">{formName || 'Untitled Plan'}</h3>
              <p className="text-xs text-slate-500 mt-1">
                {formDescription || `${selectedProductName} subscription tier`}
              </p>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-slate-900">{previewPrice}</span>
              {!isFree && (
                <span className="text-xs text-slate-500">
                  /{previewCycle === 'monthly' ? 'month' : 'year'}
                </span>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200/70 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-[#6222cc]" /> Seats:</span>
                <span className="font-bold text-slate-900">{formUsers || 10} seats</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5"><HardDrive className="h-3.5 w-3.5 text-[#6222cc]" /> Storage:</span>
                <span className="font-bold text-slate-900">{formStorage || 10} GB</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-[#6222cc]" /> Trial:</span>
                <span className="font-bold text-slate-900">{formTrial || 0} Days</span>
              </div>
            </div>

            {formFeatures.length > 0 && (
              <div className="pt-3 border-t border-slate-200/70 space-y-1.5">
                {formFeatures.map((feat) => (
                  <div key={feat} className="flex items-center gap-2 text-xs text-slate-700">
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
