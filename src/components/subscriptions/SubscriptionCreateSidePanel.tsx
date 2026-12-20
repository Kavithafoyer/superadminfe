'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  useCreateSubscriptionMutation,
  useFilterPlansQuery,
  useGetAccountsListQuery,
  useGetApplicableSubscriptionCouponsQuery,
} from '@/service/api/superAdminService';
import { Calendar, CheckCircle2, Layers, Tag, UserCheck, Wallet, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';

type BillingPeriod = 'Monthly' | 'Quarterly' | 'Half Yearly' | 'Yearly';

const BILLING_PERIOD_OPTIONS: BillingPeriod[] = [
  'Monthly',
  'Quarterly',
  'Half Yearly',
  'Yearly',
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'trial', label: 'Trial' },
  { value: 'pending_payment', label: 'Pending Payment' },
  { value: 'expired', label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
];

function round2(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function formatINR(value: number): string {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function normalizePeriodLabel(raw?: string | null): BillingPeriod {
  const key = String(raw || '').trim().toLowerCase();
  if (key.includes('year') || key.includes('annual')) return 'Yearly';
  if (key.includes('half') || key.includes('semi')) return 'Half Yearly';
  if (key.includes('quarter')) return 'Quarterly';
  return 'Monthly';
}

function getPeriodMonths(period: string): number {
  const key = String(period || '').trim().toLowerCase();
  if (key.includes('year') || key.includes('annual')) return 12;
  if (key.includes('half') || key.includes('semi')) return 6;
  if (key.includes('quarter')) return 3;
  return 1;
}

function addMonthsClamped(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return '';
  const totalMonths = y * 12 + (m - 1) + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, daysInTargetMonth);
  const result = new Date(Date.UTC(targetYear, targetMonth, clampedDay));
  return result.toISOString().slice(0, 10);
}

function addDaysUTC(dateStr: string, days: number): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function computeSubscriptionDates(
  startDate: string,
  period: string,
  status: string,
  trialDays?: number
): { endDate: string; nextRenewalDate: string } {
  if (!startDate) return { endDate: '', nextRenewalDate: '' };
  const startCheck = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(startCheck.getTime())) return { endDate: '', nextRenewalDate: '' };

  if (status.toLowerCase() === 'trial') {
    const safeTrialDays = Math.max(1, Number(trialDays) || 14);
    const endDate = addDaysUTC(startDate, safeTrialDays - 1);
    const nextRenewalDate = endDate ? addDaysUTC(endDate, 1) : '';
    return { endDate, nextRenewalDate };
  }

  if (!period) return { endDate: '', nextRenewalDate: '' };
  const nextRenewalDate = addMonthsClamped(startDate, getPeriodMonths(period));
  const endDate = nextRenewalDate ? addDaysUTC(nextRenewalDate, -1) : '';
  return { endDate, nextRenewalDate };
}

function getPlanPriceForPeriod(plan: any, period: string): number {
  if (!plan) return 0;
  const monthly = Number(plan.Planmonth_price ?? 0);
  const yearly = Number(plan.Planyear_price ?? 0);
  const unit = Number(plan.UnitPrice ?? 0);
  const key = String(period || '').trim().toLowerCase();

  if (key.includes('year') || key.includes('annual')) {
    if (yearly > 0) return yearly;
    if (monthly > 0) return round2(monthly * 12);
    return unit;
  }
  if (key.includes('half') || key.includes('semi')) {
    if (monthly > 0) return round2(monthly * 6);
    if (yearly > 0) return round2(yearly / 2);
    return unit;
  }
  if (key.includes('quarter')) {
    if (monthly > 0) return round2(monthly * 3);
    if (yearly > 0) return round2(yearly / 4);
    return unit;
  }
  if (monthly > 0) return monthly;
  return unit;
}

function getCustomerDisplayName(customer: any): string {
  if (!customer) return '';
  return (
    customer.Organization_Name ||
    customer.company_name ||
    customer.Contact_Name ||
    customer.name ||
    `Customer #${customer.id}`
  );
}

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

  const planOptions = useMemo(
    () =>
      plans.map((pl: any) => {
        const name = String(pl.Plan_Name || pl.name || '').trim();
        const product = String(pl.product_name || pl.Product_name || '').trim();
        return {
          value: String(pl.id),
          label: product ? `${name} (${product})` : name,
        };
      }),
    [plans]
  );

  const todayStr = new Date().toISOString().slice(0, 10);

  // 1. Subscription, Customer & Plan
  const [subscriptionName, setSubscriptionName] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [planId, setPlanId] = useState('');

  // 2. Period, Status & Dates
  const [subscriptionPeriod, setSubscriptionPeriod] = useState('');
  const [status, setStatus] = useState('active');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState('');
  const [isEndDateManual, setIsEndDateManual] = useState(false);

  // 3. Plan Quotas
  const [noOfUsers, setNoOfUsers] = useState('');
  const [storageSize, setStorageSize] = useState('');

  // 4. Pricing, Coupon, Tax & Total Calculation
  const [price, setPrice] = useState('');
  const [serverCost, setServerCost] = useState('');
  const [operationCost, setOperationCost] = useState('');
  const [discount, setDiscount] = useState('');
  const [selectedCouponCode, setSelectedCouponCode] = useState('');
  const [isDiscountManual, setIsDiscountManual] = useState(false);
  const [taxPercentage, setTaxPercentage] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [isTaxManual, setIsTaxManual] = useState(false);

  const selectedCustomer = useMemo(
    () => customers.find((c: any) => String(c.id) === customerId),
    [customers, customerId]
  );

  const selectedPlan = useMemo(
    () => plans.find((p: any) => String(p.id) === planId),
    [plans, planId]
  );

  // Derived cost components (before coupon discount)
  const basePrice = Math.max(0, Number(price) || 0);
  const srvCost = Math.max(0, Number(serverCost) || 0);
  const opsCost = Math.max(0, Number(operationCost) || 0);
  const grossSubtotal = round2(Math.max(0, basePrice + srvCost + opsCost));

  const orgIdNum = useMemo(() => {
    if (typeof window === 'undefined') return undefined;
    const raw = localStorage.getItem('OrganizationId');
    return raw && /^\d+$/.test(raw) ? Number(raw) : undefined;
  }, []);

  const couponQueryArgs = useMemo(
    () => ({
      Plan_Id: selectedPlan?.id ? Number(selectedPlan.id) : undefined,
      Product_Id:
        selectedPlan?.Product_id || selectedPlan?.Product
          ? Number(selectedPlan.Product_id || selectedPlan.Product)
          : undefined,
      Organization_Id: orgIdNum,
      Start_Date: startDate || undefined,
      Subtotal: grossSubtotal,
    }),
    [selectedPlan, orgIdNum, startDate, grossSubtotal]
  );

  const { data: applicableCouponsRes, isFetching: isCouponsFetching } =
    useGetApplicableSubscriptionCouponsQuery(couponQueryArgs, {
      skip: !selectedPlan?.id,
    });

  const applicableCoupons = useMemo(
    () =>
      Array.isArray(applicableCouponsRes?.applicable_coupons)
        ? applicableCouponsRes.applicable_coupons
        : [],
    [applicableCouponsRes]
  );

  const appliedCouponObj = useMemo(
    () =>
      selectedCouponCode
        ? applicableCoupons.find((c: any) => c.Coupon_Code === selectedCouponCode) || null
        : null,
    [applicableCoupons, selectedCouponCode]
  );

  // Auto-select best valid coupon for selected plan & start date (unless user switched to manual)
  useEffect(() => {
    if (!selectedPlan?.id || !applicableCouponsRes) return;
    if (isDiscountManual) return;

    const currentStillValid = selectedCouponCode
      ? applicableCoupons.find((c: any) => c.Coupon_Code === selectedCouponCode)
      : null;

    const target = currentStillValid || applicableCouponsRes.best_coupon || null;
    if (target) {
      setSelectedCouponCode(target.Coupon_Code);
      setDiscount(String(target.Computed_Discount ?? 0));
    } else {
      setSelectedCouponCode('');
      setDiscount('');
    }
  }, [selectedPlan?.id, applicableCouponsRes, applicableCoupons, isDiscountManual, selectedCouponCode]);

  const computedDates = useMemo(
    () =>
      computeSubscriptionDates(
        startDate,
        subscriptionPeriod,
        status,
        Number(selectedPlan?.Trialperiod) || 14
      ),
    [startDate, subscriptionPeriod, status, selectedPlan]
  );

  const displayedEndDate = isEndDateManual ? endDate : computedDates.endDate;
  const effectiveNextRenewal = isEndDateManual
    ? (endDate ? addDaysUTC(endDate, 1) : '')
    : computedDates.nextRenewalDate;

  // Derived cost breakdown
  const disc = Math.max(0, Number(discount) || 0);
  const taxableSubtotal = round2(Math.max(0, grossSubtotal - disc));
  const effTaxPct = Math.max(0, Number(taxPercentage) || 0);
  const effTaxAmount = isTaxManual
    ? round2(Math.max(0, Number(taxAmount) || 0))
    : round2((taxableSubtotal * effTaxPct) / 100);
  const totalAmount = round2(Math.max(0, taxableSubtotal + effTaxAmount));

  const handleCustomerChange = (newCustomerId: string) => {
    setCustomerId(newCustomerId);
  };

  const handlePlanChange = (newPlanId: string) => {
    setPlanId(newPlanId);
    const matched: any = plans.find((pl: any) => String(pl.id) === newPlanId);
    if (!matched) return;

    const mappedPeriod = normalizePeriodLabel(matched.billing_cycle);
    setSubscriptionPeriod(mappedPeriod);
    setIsEndDateManual(false);
    const nextDates = computeSubscriptionDates(
      startDate,
      mappedPeriod,
      status,
      Number(matched.Trialperiod) || 14
    );
    setEndDate(nextDates.endDate);

    const planPrice = getPlanPriceForPeriod(matched, mappedPeriod);
    setPrice(String(planPrice));
    setIsDiscountManual(false);
    setSelectedCouponCode('');
    setDiscount('');
    setNoOfUsers(String(matched.No_Of_Users ?? matched.noofuser ?? matched.Base_Users ?? ''));
    setStorageSize(
      String(matched.AllocatedStorage ?? matched.storage ?? matched.Basestorage_Size ?? '')
    );

    const planTaxPct = Number(matched.TaxPercentage ?? 0);
    const planTaxAmt = Number(matched.TaxAmount ?? 0);
    if (planTaxPct > 0) {
      setTaxPercentage(String(planTaxPct));
      setTaxAmount('');
      setIsTaxManual(false);
    } else if (planTaxAmt > 0) {
      setTaxPercentage('');
      setTaxAmount(String(planTaxAmt));
      setIsTaxManual(true);
    } else {
      setTaxPercentage('');
      setTaxAmount('');
      setIsTaxManual(false);
    }
  };

  const handlePeriodChange = (newPeriod: string) => {
    setSubscriptionPeriod(newPeriod);
    setIsEndDateManual(false);
    const nextDates = computeSubscriptionDates(
      startDate,
      newPeriod,
      status,
      Number(selectedPlan?.Trialperiod) || 14
    );
    setEndDate(nextDates.endDate);

    if (selectedPlan && newPeriod) {
      const updatedPrice = getPlanPriceForPeriod(selectedPlan, newPeriod);
      setPrice(String(updatedPrice));
    }
  };

  const handleStartDateChange = (newStartDate: string) => {
    setStartDate(newStartDate);
    setIsEndDateManual(false);
    const nextDates = computeSubscriptionDates(
      newStartDate,
      subscriptionPeriod,
      status,
      Number(selectedPlan?.Trialperiod) || 14
    );
    setEndDate(nextDates.endDate);
  };

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
    setIsEndDateManual(false);
    const nextDates = computeSubscriptionDates(
      startDate,
      subscriptionPeriod,
      newStatus,
      Number(selectedPlan?.Trialperiod) || 14
    );
    setEndDate(nextDates.endDate);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      toast.error('Customer Name is required');
      return;
    }
    if (!planId) {
      toast.error('Plan Name is required');
      return;
    }
    if (!subscriptionName.trim()) {
      toast.error('Subscription Name is required');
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
    if (!displayedEndDate) {
      toast.error('End Date is required');
      return;
    }
    if (displayedEndDate < startDate) {
      toast.error('End Date cannot be earlier than Start Date');
      return;
    }
    if (!noOfUsers || Number(noOfUsers) < 1) {
      toast.error('No of Users must be at least 1');
      return;
    }
    if (price === '') {
      toast.error('Plan Price is required');
      return;
    }

    const orgId = typeof window !== 'undefined' ? (localStorage.getItem('OrganizationId') || '1') : '1';
    const userId = typeof window !== 'undefined' ? (localStorage.getItem('UserId') || '1') : '1';
    const isTrialStatus = status.toLowerCase() === 'trial';

    const payload: Record<string, any> = {
      Subscription_Name: subscriptionName.trim(),
      Customer_Id: Number(customerId),
      Customer_Name: getCustomerDisplayName(selectedCustomer),
      Plan_Id: Number(planId),
      Plan_Name: selectedPlan?.Plan_Name || selectedPlan?.name || '',
      Product_Id: selectedPlan?.Product_id || selectedPlan?.Product || undefined,
      SubscriptionPeriod: subscriptionPeriod,
      start_date: startDate,
      end_date: displayedEndDate,
      Next_Renewal_Date: effectiveNextRenewal || displayedEndDate,
      SubscriptionDate: startDate,
      status: status.toLowerCase(),
      is_trial: isTrialStatus,
      Trial_Start_Date: isTrialStatus ? startDate : undefined,
      Trial_End_Date: isTrialStatus ? displayedEndDate : undefined,
      Base_Users: Number(noOfUsers) || 0,
      Basestorage_Size: Number(storageSize) || 0,
      UnitPrice: basePrice,
      Server_cost: srvCost,
      Operation_cost: opsCost,
      discount: disc,
      Coupon_Code: appliedCouponObj?.Coupon_Code || undefined,
      Coupon_Id: appliedCouponObj?.id || undefined,
      TaxPercentage: effTaxPct,
      TaxAmount: effTaxAmount,
      SuscriptionAmount: totalAmount,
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
              Select customer and plan to auto-fetch quotas, dates, tax, and total amount.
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

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* SECTION 1: SUBSCRIPTION, CUSTOMER & PLAN */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <UserCheck className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>1. Subscription, Customer &amp; Plan</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Subscription ID</label>
              <Input
                value=""
                placeholder="Auto-generated on save"
                disabled
                readOnly
                className="h-8.5 text-xs font-mono bg-slate-100/80 text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                Subscription Name <span className="text-rose-500">*</span>
              </label>
              <Input
                value={subscriptionName}
                onChange={(e) => setSubscriptionName(e.target.value)}
                placeholder="Enter subscription name"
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
                onChange={(e) => handleCustomerChange(e.target.value)}
                className="w-full h-8.5 rounded-lg border border-slate-200 px-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                required
              >
                <option value="">Select Customer</option>
                {customers.map((c: any) => (
                  <option key={c.id} value={String(c.id)}>
                    {getCustomerDisplayName(c)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                Plan Name <span className="text-rose-500">*</span>
              </label>
              <SearchableSelect
                options={planOptions}
                value={planId}
                onChange={handlePlanChange}
                placeholder="Select or search plan"
                triggerClassName="flex h-8.5 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-2 text-xs outline-none text-left focus:ring-1 focus:ring-[#6222cc] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              />
            </div>
          </div>

          {selectedPlan && (
            <div className="rounded-lg bg-purple-50/70 border border-purple-100 px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-700">
              <span>
                <span className="font-semibold text-slate-900">Product:</span>{' '}
                {selectedPlan.product_name || selectedPlan.Product_name || '—'}
              </span>
              <span>
                <span className="font-semibold text-slate-900">Cycle:</span>{' '}
                {normalizePeriodLabel(selectedPlan.billing_cycle)}
              </span>
              <span>
                <span className="font-semibold text-slate-900">Trial:</span>{' '}
                {Number(selectedPlan.Trialperiod) || 14} days
              </span>
              {Number(selectedPlan.TaxPercentage) > 0 && (
                <span>
                  <span className="font-semibold text-slate-900">Tax:</span>{' '}
                  {selectedPlan.TaxPercentage}%
                </span>
              )}
            </div>
          )}
        </div>

        {/* SECTION 2: PERIOD & DATES */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <Calendar className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>2. Period &amp; Schedule</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                Subscription Period <span className="text-rose-500">*</span>
              </label>
              <select
                value={subscriptionPeriod}
                onChange={(e) => handlePeriodChange(e.target.value)}
                className="w-full h-8.5 rounded-lg border border-slate-200 px-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                required
              >
                <option value="">Select Period</option>
                {BILLING_PERIOD_OPTIONS.map((periodOpt) => (
                  <option key={periodOpt} value={periodOpt}>
                    {periodOpt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                Status <span className="text-rose-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full h-8.5 rounded-lg border border-slate-200 px-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#6222cc]"
                required
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                Start Date <span className="text-rose-500">*</span>
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="h-8.5 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">
                  End Date <span className="text-rose-500">*</span>
                </label>
                {displayedEndDate && (
                  <span className="text-[10px] font-medium text-[#6222cc]">
                    {isEndDateManual
                      ? 'Manual override'
                      : status === 'trial'
                        ? `Trial (${Number(selectedPlan?.Trialperiod) || 14}d)`
                        : 'Auto-calculated'}
                  </span>
                )}
              </div>
              <Input
                type="date"
                value={displayedEndDate}
                min={startDate || undefined}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setIsEndDateManual(true);
                }}
                className="h-8.5 text-xs bg-slate-50/70"
                required
              />
              {effectiveNextRenewal && (
                <p className="text-[10px] text-slate-500">
                  Next renewal: <span className="font-mono font-medium">{effectiveNextRenewal}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 3: PLAN QUOTAS */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <Layers className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>3. Plan Quotas</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                No of Users <span className="text-rose-500">*</span>
              </label>
              <Input
                type="number"
                min={1}
                value={noOfUsers}
                onChange={(e) => setNoOfUsers(e.target.value)}
                placeholder="Fetched from plan"
                className="h-8.5 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Storage Size (GB)</label>
              <Input
                type="number"
                min={0}
                value={storageSize}
                onChange={(e) => setStorageSize(e.target.value)}
                placeholder="Fetched from plan"
                className="h-8.5 text-xs"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: PRICING & TOTAL CALCULATION */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <Wallet className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>4. Pricing &amp; Total Amount</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                Plan Price <span className="text-rose-500">*</span>
              </label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="h-8.5 text-xs"
                required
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
                placeholder="0.00"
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
                placeholder="0.00"
                className="h-8.5 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">
                Discount{appliedCouponObj ? ` (${appliedCouponObj.Coupon_Code})` : ''}
              </label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={discount}
                onChange={(e) => {
                  setDiscount(e.target.value);
                  setSelectedCouponCode('');
                  setIsDiscountManual(true);
                }}
                placeholder="0.00"
                className="h-8.5 text-xs"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Discount Coupon</label>
                {isCouponsFetching && (
                  <span className="text-[10px] text-slate-400">Checking valid coupons...</span>
                )}
              </div>
              <select
                value={selectedCouponCode}
                disabled={!selectedPlan}
                onChange={(e) => {
                  const code = e.target.value;
                  if (!code) {
                    setSelectedCouponCode('');
                    setDiscount('');
                    setIsDiscountManual(true);
                    return;
                  }
                  const match = applicableCoupons.find((c: any) => c.Coupon_Code === code);
                  if (match) {
                    setSelectedCouponCode(match.Coupon_Code);
                    setDiscount(String(match.Computed_Discount ?? 0));
                    setIsDiscountManual(false);
                  }
                }}
                className="w-full h-8.5 rounded-lg border border-slate-200 px-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#6222cc] disabled:bg-slate-50 disabled:text-slate-400"
              >
                <option value="">
                  {!selectedPlan
                    ? 'Select a plan to fetch valid coupons'
                    : applicableCoupons.length === 0
                      ? 'No valid coupon for this plan & date (Manual)'
                      : 'No Coupon (Manual Discount)'}
                </option>
                {applicableCoupons.map((c: any) => {
                  const isPct = String(c.Discount_Type || '').toLowerCase().includes('percent');
                  const valLabel = isPct
                    ? `${c.Discount_Value}% off`
                    : `${formatINR(Number(c.Discount_Value || 0))} off`;
                  return (
                    <option key={c.id} value={c.Coupon_Code}>
                      {c.Coupon_Code} — {valLabel} (Valid till {c.Valid_To})
                    </option>
                  );
                })}
              </select>
              {appliedCouponObj && (
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-md px-2 py-1">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  <span>
                    <strong className="font-mono">{appliedCouponObj.Coupon_Code}</strong> auto-validated
                    {' · '}Valid {appliedCouponObj.Valid_From} to {appliedCouponObj.Valid_To}
                    {appliedCouponObj.Remaining_Global !== null && appliedCouponObj.Remaining_Global !== undefined
                      ? ` · ${appliedCouponObj.Remaining_Global} left`
                      : ''}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Tax %</label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={taxPercentage}
                onChange={(e) => {
                  setTaxPercentage(e.target.value);
                  setIsTaxManual(false);
                }}
                placeholder="e.g. 18"
                className="h-8.5 text-xs"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Tax Amount</label>
                {!isTaxManual && effTaxPct > 0 && (
                  <span className="text-[10px] font-medium text-[#6222cc]">Auto ({effTaxPct}%)</span>
                )}
              </div>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={isTaxManual ? taxAmount : (effTaxAmount > 0 ? String(effTaxAmount) : '')}
                onChange={(e) => {
                  setTaxAmount(e.target.value);
                  setIsTaxManual(true);
                }}
                placeholder="0.00"
                className="h-8.5 text-xs"
              />
            </div>
          </div>

          {/* Live Breakdown Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1.5 text-[11px]">
            <div className="flex justify-between text-slate-600">
              <span>Plan Price</span>
              <span className="font-medium text-slate-800">{formatINR(basePrice)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>+ Server Cost</span>
              <span className="font-medium text-slate-800">{formatINR(srvCost)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>+ Operation Cost</span>
              <span className="font-medium text-slate-800">{formatINR(opsCost)}</span>
            </div>
            {disc > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>− Discount</span>
                <span className="font-medium">−{formatINR(disc)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600 border-t border-slate-200/80 pt-1">
              <span>Taxable Subtotal</span>
              <span className="font-semibold text-slate-900">{formatINR(taxableSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>+ Tax Amount{effTaxPct > 0 ? ` (${effTaxPct}%)` : ''}</span>
              <span className="font-medium text-slate-800">{formatINR(effTaxAmount)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-purple-200 pt-2 mt-1">
              <span className="text-xs font-bold text-slate-900">
                Total Amount <span className="text-rose-500">*</span>
              </span>
              <span className="text-base font-bold text-[#6222cc]">{formatINR(totalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="text-xs h-8.5 px-3 cursor-pointer"
          >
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
