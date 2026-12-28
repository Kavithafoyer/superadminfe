'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  useCreateSubscriptionMutation,
  useUpdateSubscriptionMutation,
  useGetSubscriptionByIdQuery,
  useFilterPlansQuery,
  useGetAccountsListQuery,
  useGetApplicableSubscriptionCouponsQuery,
  useGetSubscriptionTaxResolveQuery,
} from '@/service/api/superAdminService';
import { Calendar, CheckCircle2, Layers, Tag, UserCheck, Wallet, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';

type BillingPeriod = 'Monthly' | 'Quarterly' | 'Half Yearly' | 'Yearly';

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
  editSubscriptionId,
}: {
  onClose: () => void;
  onCreated?: () => void;
  editSubscriptionId?: string | number | null;
}) {
  const isEditMode = Boolean(editSubscriptionId);
  const [createSubscription, { isLoading: isCreating }] = useCreateSubscriptionMutation();
  const [updateSubscription, { isLoading: isUpdating }] = useUpdateSubscriptionMutation();
  const { data: editSubData, isFetching: isLoadingEdit } = useGetSubscriptionByIdQuery(
    editSubscriptionId as string | number,
    { skip: !editSubscriptionId, refetchOnMountOrArgChange: true }
  );
  const lastLoadedEditIdRef = useRef<string>('');
  const { data: accountsRaw = [] } = useGetAccountsListQuery();
  const { data: plansRaw } = useFilterPlansQuery({}, { refetchOnMountOrArgChange: true });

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
  const [selectedCouponCodes, setSelectedCouponCodes] = useState<string[]>([]);
  const [isDiscountManual, setIsDiscountManual] = useState(false);
  const [taxPercentage, setTaxPercentage] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [isTaxManual, setIsTaxManual] = useState(false);
  const [isTaxPctManual, setIsTaxPctManual] = useState(false);
  const [sendQuoteEmail, setSendQuoteEmail] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');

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
      Customer_Id: customerId ? Number(customerId) : undefined,
      Organization_Id: orgIdNum,
      Start_Date: startDate || undefined,
    }),
    [selectedPlan, customerId, orgIdNum, startDate]
  );

  const { data: applicableCouponsRes, isFetching: isCouponsFetching } =
    useGetApplicableSubscriptionCouponsQuery(couponQueryArgs, {
      skip: !selectedPlan?.id,
    });

  const taxQueryArgs = useMemo(
    () => ({
      Plan_Id: selectedPlan?.id ? Number(selectedPlan.id) : undefined,
      Product_Id:
        selectedPlan?.Product_id || selectedPlan?.Product
          ? Number(selectedPlan.Product_id || selectedPlan.Product)
          : undefined,
      Customer_Id: customerId ? Number(customerId) : undefined,
      Start_Date: startDate || undefined,
    }),
    [selectedPlan, customerId, startDate]
  );

  const { data: resolvedTaxRes, isFetching: isTaxFetching } =
    useGetSubscriptionTaxResolveQuery(taxQueryArgs, {
      skip: !selectedPlan?.id,
    });

  useEffect(() => {
    if (!selectedPlan?.id || !resolvedTaxRes) return;
    if (isTaxPctManual || isTaxManual) return;

    if (resolvedTaxRes.found) {
      if (Number(resolvedTaxRes.tax_percentage) > 0) {
        setTaxPercentage(String(resolvedTaxRes.tax_percentage));
        setTaxAmount('');
        setIsTaxManual(false);
      } else if (Number(resolvedTaxRes.tax_amount) > 0) {
        setTaxPercentage('');
        setTaxAmount(String(resolvedTaxRes.tax_amount));
        setIsTaxManual(true);
      } else {
        setTaxPercentage('0');
        setTaxAmount('');
        setIsTaxManual(false);
      }
    } else {
      setTaxPercentage('');
      setTaxAmount('');
      setIsTaxManual(false);
    }
  }, [selectedPlan?.id, resolvedTaxRes, isTaxPctManual, isTaxManual]);

  const applicableCoupons = useMemo(
    () =>
      Array.isArray(applicableCouponsRes?.applicable_coupons)
        ? applicableCouponsRes.applicable_coupons
        : [],
    [applicableCouponsRes]
  );

  const appliedCouponObjs = useMemo(
    () =>
      selectedCouponCodes
        .map((code) => applicableCoupons.find((c: any) => c.Coupon_Code === code))
        .filter(Boolean),
    [applicableCoupons, selectedCouponCodes]
  );

  const computeMultiCouponDiscount = (couponsList: any[], subtotalAmt: number): number => {
    const sub = Math.max(0, Number(subtotalAmt) || 0);
    if (!couponsList.length || sub <= 0) return 0;

    const pctCoupons: any[] = [];
    const fixedCoupons: any[] = [];
    for (const c of couponsList) {
      const dtype = String(c.Discount_Type || 'Percentage').toLowerCase();
      if (dtype.includes('percent') || dtype === '%') {
        pctCoupons.push(c);
      } else if (!dtype.includes('trial')) {
        fixedCoupons.push(c);
      }
    }

    let remaining = sub;
    let totalDisc = 0;
    for (const c of pctCoupons) {
      const dval = Math.max(0, Number(c.Discount_Value) || 0);
      const amt = round2(Math.min(remaining, round2((sub * dval) / 100)));
      remaining = round2(Math.max(0, remaining - amt));
      totalDisc = round2(totalDisc + amt);
    }
    for (const c of fixedCoupons) {
      const dval = Math.max(0, Number(c.Discount_Value) || 0);
      const amt = round2(Math.min(remaining, dval));
      remaining = round2(Math.max(0, remaining - amt));
      totalDisc = round2(totalDisc + amt);
    }
    return totalDisc;
  };

  // Auto-select best valid coupon for selected customer, plan & start date (unless user switched to manual)
  useEffect(() => {
    if (isEditMode) {
      lastLoadedEditIdRef.current = '';
    }
  }, [editSubscriptionId, isEditMode]);

  useEffect(() => {
    if (!isEditMode || !editSubData || !editSubData.id) return;
    const loadedKey = `${editSubData.id}-${editSubData.Updated_Date || ''}`;
    if (lastLoadedEditIdRef.current === loadedKey) return;
    lastLoadedEditIdRef.current = loadedKey;

    const cId =
      editSubData.Customer_Id && typeof editSubData.Customer_Id === 'object'
        ? editSubData.Customer_Id.id
        : editSubData.Customer_Id;
    const pId =
      editSubData.Plan_Id && typeof editSubData.Plan_Id === 'object'
        ? editSubData.Plan_Id.id
        : editSubData.Plan_Id;
    const rawCycle =
      editSubData.SubscriptionPeriod ||
      (editSubData.Plan_Id && typeof editSubData.Plan_Id === 'object'
        ? editSubData.Plan_Id.billing_cycle
        : '');

    setSubscriptionName(String(editSubData.Subscription_Name || ''));
    setCustomerId(cId ? String(cId) : '');
    setPlanId(pId ? String(pId) : '');
    setSubscriptionPeriod(rawCycle ? normalizePeriodLabel(rawCycle) : '');
    setStatus(String(editSubData.status || 'active').toLowerCase());
    setStartDate(editSubData.start_date || todayStr);
    setEndDate(editSubData.end_date || '');
    setIsEndDateManual(Boolean(editSubData.end_date));
    setNoOfUsers(
      editSubData.Base_Users !== undefined && editSubData.Base_Users !== null
        ? String(editSubData.Base_Users)
        : ''
    );
    setStorageSize(
      editSubData.Basestorage_Size !== undefined && editSubData.Basestorage_Size !== null
        ? String(editSubData.Basestorage_Size)
        : ''
    );
    setPrice(
      editSubData.UnitPrice !== undefined && editSubData.UnitPrice !== null
        ? String(editSubData.UnitPrice)
        : ''
    );
    setServerCost(
      editSubData.Server_cost !== undefined && editSubData.Server_cost !== null
        ? String(editSubData.Server_cost)
        : ''
    );
    setOperationCost(
      editSubData.Operation_cost !== undefined && editSubData.Operation_cost !== null
        ? String(editSubData.Operation_cost)
        : ''
    );
    setDiscount(
      editSubData.discount !== undefined && editSubData.discount !== null
        ? String(editSubData.discount)
        : ''
    );
    setIsDiscountManual(true);
    const applied = Array.isArray(editSubData.Applied_Coupons)
      ? editSubData.Applied_Coupons.map((c: any) => c.Coupon_Code).filter(Boolean)
      : [];
    setSelectedCouponCodes(applied);

    const tPct = Number(editSubData.TaxPercentage ?? 0);
    const tAmt = Number(editSubData.TaxAmount ?? 0);
    setTaxPercentage(tPct > 0 ? String(tPct) : '');
    setTaxAmount(tAmt > 0 ? String(tAmt) : '');
    setIsTaxPctManual(true);
    setIsTaxManual(tPct <= 0 && tAmt > 0);
  }, [isEditMode, editSubData, todayStr]);

  useEffect(() => {
    if (!selectedPlan?.id || !applicableCouponsRes) return;
    if (isDiscountManual) return;

    const stillValidCodes = selectedCouponCodes.filter((code) =>
      applicableCoupons.some((c: any) => c.Coupon_Code === code)
    );

    if (stillValidCodes.length > 0) {
      const nextObjs = stillValidCodes
        .map((code) => applicableCoupons.find((c: any) => c.Coupon_Code === code))
        .filter(Boolean);
      const nextDisc = computeMultiCouponDiscount(nextObjs, grossSubtotal);
      if (stillValidCodes.length !== selectedCouponCodes.length) {
        setSelectedCouponCodes(stillValidCodes);
      }
      setDiscount(String(nextDisc));
      return;
    }

    const best =
      applicableCoupons.length > 0
        ? [...applicableCoupons].sort((a: any, b: any) => {
          const specDiff = Number(b.Specificity || 0) - Number(a.Specificity || 0);
          if (specDiff !== 0) return specDiff;
          const discDiff =
            computeMultiCouponDiscount([b], grossSubtotal) -
            computeMultiCouponDiscount([a], grossSubtotal);
          if (discDiff !== 0) return discDiff;
          return Number(b.id || 0) - Number(a.id || 0);
        })[0]
        : applicableCouponsRes.best_coupon || null;
    if (best) {
      setSelectedCouponCodes([best.Coupon_Code]);
      setDiscount(String(computeMultiCouponDiscount([best], grossSubtotal)));
    } else {
      setSelectedCouponCodes([]);
      setDiscount('');
    }
  }, [selectedPlan?.id, customerId, applicableCouponsRes, applicableCoupons, isDiscountManual, grossSubtotal]);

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
    setIsDiscountManual(false);
    setSelectedCouponCodes([]);
    setDiscount('');
    setIsTaxPctManual(false);
    setIsTaxManual(false);
    const matchedCust = customers.find((c: any) => String(c.id) === newCustomerId);
    if (matchedCust) {
      setRecipientEmail(String(matchedCust.Mail || matchedCust.Email || matchedCust.email || '').trim());
    } else {
      setRecipientEmail('');
    }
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
    setSelectedCouponCodes([]);
    setDiscount('');
    setNoOfUsers(String(matched.No_Of_Users ?? matched.noofuser ?? matched.Base_Users ?? ''));
    setStorageSize(
      String(
        matched.AllocatedStorage ??
        matched.Allocatedstorage ??
        matched.storage ??
        matched.Basestorage_Size ??
        ''
      )
    );

    setIsTaxPctManual(false);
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

  const handleStartDateChange = (newStartDate: string) => {
    setStartDate(newStartDate);
    setIsEndDateManual(false);
    setIsTaxPctManual(false);
    setIsTaxManual(false);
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
    if (sendQuoteEmail && !recipientEmail.trim()) {
      toast.error('Recipient Email is required when emailing subscription details');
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
      Coupon_Code: appliedCouponObjs[0]?.Coupon_Code || undefined,
      Coupon_Id: appliedCouponObjs[0]?.id || undefined,
      Coupon_Codes: appliedCouponObjs.map((c: any) => c.Coupon_Code),
      Coupon_Ids: appliedCouponObjs.map((c: any) => c.id),
      TaxPercentage: effTaxPct,
      TaxAmount: effTaxAmount,
      SuscriptionAmount: totalAmount,
      Organization_Id: Number(orgId),
      Created_By: Number(userId),
      Updated_By: Number(userId),
      Send_Email: sendQuoteEmail,
      Recipient_Email: sendQuoteEmail ? recipientEmail.trim() : undefined,
    };

    try {
      let res: any;
      if (isEditMode && editSubscriptionId) {
        res = await updateSubscription({ id: Number(editSubscriptionId), ...payload }).unwrap();
        toast.success(`Subscription "${payload.Subscription_Name}" updated successfully!`);
      } else {
        res = await createSubscription(payload).unwrap();
        toast.success(`Subscription "${payload.Subscription_Name}" created successfully!`);
      }
      if (sendQuoteEmail) {
        if (res?.email_sent) {
          toast.success(`Subscription details emailed to ${recipientEmail.trim()}`);
        } else if (res?.email_error) {
          toast.warning(`Subscription saved, but email failed: ${res.email_error}`);
        }
      }
      onCreated?.();
      onClose();
    } catch (err: any) {
      toast.error(
        err?.data?.Error ||
        err?.data?.error ||
        err?.data?.detail ||
        `Failed to ${isEditMode ? 'update' : 'create'} subscription`
      );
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
            <h3 className="text-base font-bold text-slate-900">
              {isEditMode ? 'Edit Subscription' : 'Create Subscription'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditMode
                ? 'Update subscription details, quotas, schedule, or pricing.'
                : 'Select customer and plan to auto-fetch quotas, dates, tax, and total amount.'}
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

      {isEditMode && isLoadingEdit && !editSubData ? (
        <div className="py-10 text-center text-xs text-slate-500">
          Loading subscription details...
        </div>
      ) : (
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
                  value={isEditMode ? (editSubData?.Subscription_Id || '') : ''}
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
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">
                    Subscription Period <span className="text-rose-500">*</span>
                  </label>
                  {selectedPlan && subscriptionPeriod && (
                    <span className="text-[10px] font-medium text-[#6222cc]">Auto from plan</span>
                  )}
                </div>
                <Input
                  value={subscriptionPeriod}
                  placeholder="Fetched from plan"
                  disabled
                  readOnly
                  className="h-8.5 text-xs bg-slate-100/80 text-slate-700 font-medium cursor-not-allowed"
                  required
                />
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
                  Discount
                  {appliedCouponObjs.length > 0
                    ? ` (${appliedCouponObjs.map((c: any) => c.Coupon_Code).join(' + ')})`
                    : ''}
                </label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={discount}
                  onChange={(e) => {
                    setDiscount(e.target.value);
                    setSelectedCouponCodes([]);
                    setIsDiscountManual(true);
                  }}
                  placeholder="0.00"
                  className="h-8.5 text-xs"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">
                    Discount Coupons{appliedCouponObjs.length > 0 ? ` (${appliedCouponObjs.length} selected)` : ''}
                  </label>
                  <div className="flex items-center gap-2">
                    {isCouponsFetching && (
                      <span className="text-[10px] text-slate-400">Checking valid coupons...</span>
                    )}
                    {selectedCouponCodes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCouponCodes([]);
                          setDiscount('');
                          setIsDiscountManual(true);
                        }}
                        className="text-[10px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>

                {!selectedPlan ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-400">
                    Select a customer &amp; plan to fetch eligible coupons
                  </div>
                ) : applicableCoupons.length === 0 ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                    No eligible coupons for this customer, plan &amp; date (you can enter a manual discount above)
                  </div>
                ) : (
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
                    {applicableCoupons.map((c: any) => {
                      const checked = selectedCouponCodes.includes(c.Coupon_Code);
                      const isPct = String(c.Discount_Type || '').toLowerCase().includes('percent');
                      const isTrial = String(c.Discount_Type || '').toLowerCase().includes('trial');
                      const valLabel = isPct
                        ? `${c.Discount_Value}% off`
                        : isTrial
                          ? `+${c.Discount_Value} trial days`
                          : `${formatINR(Number(c.Discount_Value || 0))} off`;
                      return (
                        <label
                          key={c.id}
                          className={`flex items-start gap-2.5 px-2.5 py-2 cursor-pointer transition-colors ${checked ? 'bg-purple-50/60' : 'hover:bg-slate-50'
                            }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const nextCodes = e.target.checked
                                ? [...selectedCouponCodes, c.Coupon_Code]
                                : selectedCouponCodes.filter((code) => code !== c.Coupon_Code);
                              const nextObjs = nextCodes
                                .map((code) => applicableCoupons.find((item: any) => item.Coupon_Code === code))
                                .filter(Boolean);
                              setSelectedCouponCodes(nextCodes);
                              setDiscount(
                                nextObjs.length > 0
                                  ? String(computeMultiCouponDiscount(nextObjs, grossSubtotal))
                                  : ''
                              );
                              setIsDiscountManual(nextCodes.length === 0);
                            }}
                            className="mt-0.5 rounded border-slate-300 accent-[#6222cc] h-3.5 w-3.5 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 truncate">
                                <span className="font-mono font-bold text-[#6222cc] text-[11px]">
                                  {c.Coupon_Code}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                                  {c.Scope_Label || 'All Products'}
                                </span>
                              </div>
                              <span className="font-semibold text-emerald-700 text-[11px] shrink-0">
                                {valLabel}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5 flex flex-wrap gap-x-2">
                              <span>{c.Coupon_Name}</span>
                              <span>· Valid {c.Valid_From} to {c.Valid_To}</span>
                              {c.Remaining_Global !== null && c.Remaining_Global !== undefined && (
                                <span>· {c.Remaining_Global} total left</span>
                              )}
                              {c.Remaining_Tenant !== null && c.Remaining_Tenant !== undefined && (
                                <span>· {c.Remaining_Tenant} customer left</span>
                              )}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}

                {appliedCouponObjs.length > 0 && (
                  <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-md px-2 py-1">
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    <span>
                      {appliedCouponObjs.length} coupon{appliedCouponObjs.length > 1 ? 's' : ''} validated
                      {' · '}Total savings <strong className="font-semibold">{formatINR(disc)}</strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">Tax %</label>
                  {isTaxFetching ? (
                    <span className="text-[10px] text-slate-400">Resolving tax...</span>
                  ) : resolvedTaxRes?.source === 'tax_mapping' && !isTaxPctManual ? (
                    <span className="text-[10px] font-medium text-emerald-700">
                      {resolvedTaxRes.mapping_type} Mapping
                    </span>
                  ) : null}
                </div>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={taxPercentage}
                  onChange={(e) => {
                    setTaxPercentage(e.target.value);
                    setIsTaxPctManual(true);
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

              {selectedPlan && resolvedTaxRes && (
                <div className="sm:col-span-2">
                  {resolvedTaxRes.source === 'tax_mapping' ? (
                    <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-md px-2 py-1">
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                      <span>
                        <strong>{resolvedTaxRes.tax_name}</strong> ({resolvedTaxRes.tax_percentage}%)
                        {resolvedTaxRes.rule_name ? ` · ${resolvedTaxRes.rule_name}` : ''}
                        {resolvedTaxRes.mapping_type ? ` · ${resolvedTaxRes.mapping_type} Mapping` : ''}
                        {resolvedTaxRes.effective_from
                          ? ` · Effective ${resolvedTaxRes.effective_from} to ${resolvedTaxRes.effective_to || 'No expiry'}`
                          : ''}
                        {resolvedTaxRes.exemption ? ` · Exemption: ${resolvedTaxRes.exemption}` : ''}
                      </span>
                    </div>
                  ) : resolvedTaxRes.source === 'plan_fallback' ? (
                    <div className="text-[10px] text-slate-500 bg-slate-50 border border-slate-200/80 rounded-md px-2 py-1">
                      Using Plan default tax ({resolvedTaxRes.tax_percentage}%) — no active Tax Mapping for {resolvedTaxRes.check_date}.
                    </div>
                  ) : (
                    <div className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200/80 rounded-md px-2 py-1">
                      No active Tax Mapping or Plan tax configured for {resolvedTaxRes.check_date}.
                    </div>
                  )}
                </div>
              )}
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

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sendQuoteEmail}
                onChange={(e) => setSendQuoteEmail(e.target.checked)}
                className="rounded border-slate-300 accent-[#6222cc] h-4 w-4"
              />
              <span>Email quote to billing contact</span>
            </label>
            {sendQuoteEmail && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 block">
                  Recipient Email <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="customer@company.com"
                  className="h-8.5 text-xs"
                  required={sendQuoteEmail}
                />
              </div>
            )}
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
              disabled={isCreating || isUpdating}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8.5 px-4 font-semibold cursor-pointer"
            >
              {isEditMode
                ? isUpdating
                  ? 'Updating...'
                  : 'Update Subscription'
                : isCreating
                  ? 'Creating...'
                  : 'Create Subscription'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
