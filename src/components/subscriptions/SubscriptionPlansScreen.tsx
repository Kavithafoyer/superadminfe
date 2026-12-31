'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  PlanRecord,
  useFilterPlansQuery,
  useCreatePlanMutation,
  useGetProductMasterLookupsQuery,
  useGetProductFeaturesListQuery,
  useFilterProductFeaturesQuery,
  useGetPlanLimitsListQuery,
  useGetUsageAnalyticsQuery,
  downloadProductFeatureExportCsv,
} from '@/service/api/superAdminService';
import {
  MarketplaceAddon,
  useGetMarketplaceAddonsPaginatedQuery,
  useSearchMarketplaceAddonsPaginatedQuery,
  useFilterMarketplaceAddonsQuery,
} from '@/service/api/marketplaceAddonApi';
import {
  Box,
  Zap,
  Building2,
  Crown,
  Plus,
  Check,
  Package,
  Layers,
  Store,
  Users,
  Shield,
  LifeBuoy,
  Download,
  UploadCloud,
  SlidersHorizontal,
  HardDrive,
  MessageCircle,
  Database,
  Search,
  Sparkles,
  TrendingUp,
  Settings,
  AlertCircle,
  Edit2,
  Trash2,
  Eye,
  Info,
  Calendar,
  Lock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Tag,
  DollarSign,
  Copy,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PlanSideFormPanel } from './PlanSideFormPanel';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

export interface PlanItem {
  id: string;
  name: string;
  code: string;
  productName?: string;
  description: string;
  icon: React.ElementType;
  monthlyPrice: string;
  annualPrice: string;
  yearlyDiscount?: string;
  period: string;
  subtext: string;
  userSeats: number;
  maxUsers: number;
  storageGb: number;
  trialDays?: number;
  apiCallQuota: string;
  features?: string[];
  buttonLabel: string;
  buttonVariant: 'outline' | 'solid';
  isPopular: boolean;
  badge?: string;
  status: 'Active' | 'Draft';
}

export function SubscriptionPlansScreen() {
  const router = useRouter();

  // Active top tab: 'plans' | 'features' | 'addons' | 'limits'
  const [activeTab, setActiveTab] = useState<'plans' | 'features' | 'addons' | 'limits'>('plans');

  // Billing Cycle Toggle: 'monthly' | 'annual'
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [tabFilters, setTabFilters] = useState<
    Record<'plans' | 'features' | 'addons' | 'limits', { product: string; plan: string }>
  >({
    plans: { product: 'ALL', plan: 'ALL' },
    features: { product: 'ALL', plan: 'ALL' },
    addons: { product: 'ALL', plan: 'ALL' },
    limits: { product: 'ALL', plan: 'ALL' },
  });
  const productFilter = tabFilters[activeTab].product;
  const planFilter = tabFilters[activeTab].plan;
  const setProductFilter = (product: string) =>
    setTabFilters((prev) => ({
      ...prev,
      [activeTab]: { ...prev[activeTab], product },
    }));
  const setPlanFilter = (plan: string) =>
    setTabFilters((prev) => ({
      ...prev,
      [activeTab]: { ...prev[activeTab], plan },
    }));

  const { data: lookupsData } = useGetProductMasterLookupsQuery();
  const { data: allPlansForDropdown } = useFilterPlansQuery({});
  const {
    data: planFilterRes,
    refetch: refetchPlans,
    isLoading: isPlansLoading,
    isFetching: isPlansFetching,
  } = useFilterPlansQuery(
    {
      ...(productFilter !== 'ALL' ? { Product: productFilter } : {}),
      ...(planFilter !== 'ALL' ? { search: planFilter } : {}),
    },
    { refetchOnMountOrArgChange: true }
  );
  const isPlansBusy = isPlansLoading || isPlansFetching;
  const [createPlanApi] = useCreatePlanMutation();
  const [featureSearch, setFeatureSearch] = useState('');
  const [addonSearch, setAddonSearch] = useState('');
  const hasFeatureFilter = Boolean(featureSearch.trim()) || productFilter !== 'ALL';
  const {
    data: productFeaturesListRaw = [],
    isLoading: isFeaturesListLoading,
    isFetching: isFeaturesListFetching,
  } = useGetProductFeaturesListQuery(
    undefined,
    { skip: activeTab !== 'features' || hasFeatureFilter, refetchOnMountOrArgChange: true }
  );
  const {
    data: productFeaturesFilteredRaw = [],
    isLoading: isFeaturesFilterLoading,
    isFetching: isFeaturesFilterFetching,
  } = useFilterProductFeaturesQuery(
    {
      ...(productFilter !== 'ALL' ? { Product_Id: Number(productFilter) } : {}),
      ...(featureSearch.trim() ? { Feature_Name: featureSearch.trim() } : {}),
    },
    { skip: activeTab !== 'features' || !hasFeatureFilter, refetchOnMountOrArgChange: true }
  );
  const isFeaturesBusy = hasFeatureFilter
    ? isFeaturesFilterLoading || isFeaturesFilterFetching
    : isFeaturesListLoading || isFeaturesListFetching;
  const productFeaturesRaw = hasFeatureFilter ? productFeaturesFilteredRaw : productFeaturesListRaw;

  const {
    data: planLimitsRaw = [],
    isLoading: isPlanLimitsLoading,
    isFetching: isPlanLimitsFetching,
  } = useGetPlanLimitsListQuery(undefined, {
    skip: activeTab !== 'limits',
    refetchOnMountOrArgChange: true,
  });
  const {
    data: usageAnalyticsData,
    isLoading: isUsageAnalyticsLoading,
    isFetching: isUsageAnalyticsFetching,
  } = useGetUsageAnalyticsQuery(undefined, {
    skip: activeTab !== 'limits',
    refetchOnMountOrArgChange: true,
  });
  const isLimitsTabBusy =
    isPlansBusy ||
    isPlanLimitsLoading ||
    isPlanLimitsFetching ||
    isUsageAnalyticsLoading ||
    isUsageAnalyticsFetching;

  const trimmedAddonSearch = addonSearch.trim();
  const hasAddonProductFilter = productFilter !== 'ALL';
  const addonsListQuery = useGetMarketplaceAddonsPaginatedQuery(
    { page: 1, page_size: 50 },
    { skip: activeTab !== 'addons' || Boolean(trimmedAddonSearch) || hasAddonProductFilter, refetchOnMountOrArgChange: true }
  );
  const addonsSearchQuery = useSearchMarketplaceAddonsPaginatedQuery(
    { search: trimmedAddonSearch, page: 1 },
    { skip: activeTab !== 'addons' || !trimmedAddonSearch, refetchOnMountOrArgChange: true }
  );
  const addonsFilterQuery = useFilterMarketplaceAddonsQuery(
    { page: 1, Product: productFilter },
    { skip: activeTab !== 'addons' || Boolean(trimmedAddonSearch) || !hasAddonProductFilter, refetchOnMountOrArgChange: true }
  );
  const activeAddonQuery = trimmedAddonSearch
    ? addonsSearchQuery
    : hasAddonProductFilter
      ? addonsFilterQuery
      : addonsListQuery;
  const liveAddons: MarketplaceAddon[] = (activeAddonQuery.currentData?.results ?? [])
    .filter((a) => !a.Is_Deleted)
    .filter((a) => {
      if (!hasAddonProductFilter || !trimmedAddonSearch) return true;
      return (a.products_details ?? []).some((p) => String(p.id) === productFilter);
    })
    .filter((a) => {
      if (planFilter === 'ALL') return true;
      return (a.plans_details ?? []).some(
        (ep) => ep.Plan_Name.trim().toLowerCase() === planFilter.trim().toLowerCase()
      );
    });
  const productOptions: any[] = Array.isArray(lookupsData) ? lookupsData : [];
  const planNameOptions: string[] = Array.from(
    new Set(
      (
        (Array.isArray(allPlansForDropdown)
          ? allPlansForDropdown
          : (allPlansForDropdown as any)?.results || (allPlansForDropdown as any)?.data || []) as any[]
      )
        .filter((p) => productFilter === 'ALL' || String(p.Product_id || '') === productFilter)
        .map((p) => String(p.Plan_Name || p.name || '').trim())
        .filter(Boolean)
    )
  );

  // Plans state (populated exclusively from API)
  const [plans, setPlans] = useState<PlanItem[]>([]);

  // Create Plan Quick Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newPlanForm, setNewPlanForm] = useState({
    name: '',
    code: '',
    description: '',
    monthlyPrice: '29',
    annualPrice: '24',
    userSeats: 25,
    maxUsers: 50,
    storageGb: 25,
    apiQuota: '25,000 Calls / Day',
    isPopular: false,
    badge: '',
  });

  useEffect(() => {
    if (!planFilterRes) return;
    const raw: PlanRecord[] = Array.isArray(planFilterRes)
      ? planFilterRes
      : (planFilterRes as any)?.results || (planFilterRes as any)?.data || [];
    if (!Array.isArray(raw)) {
      setPlans([]);
      return;
    }

    const icons = [Box, Zap, Building2, Crown];
    const mapped: PlanItem[] = raw.map((p: any, idx: number) => {
      const cur = String(p.Currency_Type || p.currency || 'INR').split(' ')[0].toUpperCase();
      const sym = cur === 'USD' ? '$' : cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : '₹';
      const monthly = Number(p.Planmonth_price ?? p.monthly_price ?? p.UnitPrice ?? p.price ?? 0);
      const yearly = Number(p.Planyear_price ?? p.yearly_price ?? (monthly > 0 ? Math.round(monthly * 10) : 0));
      const seats = Number(p.No_Of_Users ?? p.noofuser ?? p.Base_Users ?? 10);
      const storage = Number(p.AllocatedStorage ?? p.storage ?? p.Basestorage_Size ?? 10);
      const trialDays = Number(p.Trialperiod ?? p.trailperiod ?? 0);
      const productName = p.Product_name || p.Product || 'Global';
      const features = Array.isArray(p.features) ? p.features : [];
      const yearlyDiscount =
        monthly > 0 && yearly > 0 && yearly < monthly * 12
          ? `Save ${Math.round((1 - yearly / (monthly * 12)) * 100)}%`
          : '';
      const isFree = String(p.Plantype || p.plantype || '').toLowerCase() === 'free' || (monthly === 0 && yearly === 0);
      const name = p.Plan_Name || p.name || `Plan ${idx + 1}`;
      const isPopular = /pro|popular/i.test(name);

      return {
        id: String(p.id),
        name,
        code: p.Plan_Id || p.Plan_Code || p.code || `PLA-${p.id}`,
        productName,
        description: p.Description || p.PlanDetails || `${productName} subscription tier`,
        icon: icons[idx % icons.length],
        monthlyPrice: isFree ? `${sym}0` : `${sym}${monthly.toLocaleString('en-IN')}`,
        annualPrice: isFree ? `${sym}0` : `${sym}${yearly.toLocaleString('en-IN')}`,
        yearlyDiscount,
        period: isFree ? '' : billingCycle === 'annual' ? '/year' : '/month',
        subtext: isFree
          ? 'Free Forever'
          : billingCycle === 'monthly' && yearly > 0
            ? `or ${sym}${yearly.toLocaleString('en-IN')} / year`
            : `per tenant (up to ${seats} users)`,
        userSeats: seats,
        maxUsers: seats * 2,
        storageGb: storage,
        trialDays,
        apiCallQuota: trialDays > 0 ? `${trialDays} Days Trial` : 'Standard SLA',
        features,
        buttonLabel: `Choose ${name}`,
        buttonVariant: isPopular ? 'solid' : 'outline',
        isPopular,
        badge: isFree ? 'Free Forever' : isPopular ? 'Most Popular' : undefined,
        status: p.Is_Active_Flg === false || p.is_active === false ? 'Draft' : 'Active',
      };
    });
    setPlans(mapped);
  }, [planFilterRes, billingCycle]);

  // Feature Comparison Rows
  const featureRows = [
    {
      category: 'Core Platform',
      feature: 'Product Access',
      icon: Package,
      starter: '1 Product',
      professional: 'Up to 3 Products',
      business: 'Up to 10 Products',
      enterprise: 'Unlimited Suite',
    },
    {
      category: 'Core Platform',
      feature: 'Tenant Management',
      icon: Building2,
      starter: 'check',
      professional: 'check',
      business: 'check',
      enterprise: 'check',
    },
    {
      category: 'Marketplace',
      feature: 'Add-on Marketplace Access',
      icon: Store,
      starter: 'check',
      professional: 'check',
      business: 'check',
      enterprise: 'check',
    },
    {
      category: 'Partners',
      feature: 'Partner Management Portal',
      icon: Users,
      starter: 'dash',
      professional: 'check',
      business: 'check',
      enterprise: 'check',
    },
    {
      category: 'Security & Access',
      feature: 'User & Access Management (RBAC)',
      icon: Shield,
      starter: 'check',
      professional: 'check',
      business: 'check',
      enterprise: 'check',
    },
    {
      category: 'Security & Access',
      feature: 'Single Sign-On (SAML / Azure AD)',
      icon: Lock,
      starter: 'dash',
      professional: 'dash',
      business: 'check',
      enterprise: 'check',
    },
    {
      category: 'Security & Access',
      feature: 'Dedicated Audit Logging & Telemetry',
      icon: ShieldCheck,
      starter: 'dash',
      professional: '30 Days Retention',
      business: '90 Days Retention',
      enterprise: 'Unlimited Retention',
    },
    {
      category: 'Usage & Quotas',
      feature: 'Usage & Quotas Tier',
      icon: Layers,
      starter: 'Basic Quotas',
      professional: 'Standard Quotas',
      business: 'Advanced Quotas',
      enterprise: 'Dedicated Resources',
    },
    {
      category: 'Integrations & APIs',
      feature: 'Webhooks & Developer REST API',
      icon: Sparkles,
      starter: 'Basic (10k req/day)',
      professional: 'Pro (50k req/day)',
      business: 'High Cap (200k req/day)',
      enterprise: 'Dedicated Gateway',
    },
    {
      category: 'Support',
      feature: 'Support Tier & SLA',
      icon: LifeBuoy,
      starter: 'Email Support (48h)',
      professional: 'Priority Email (12h)',
      business: 'Chat & Phone (4h SLA)',
      enterprise: 'Dedicated CSM (1h SLA)',
    },
  ];

  // Add-ons list for Tab 3
  const [addons, setAddons] = useState([
    {
      id: 'addon-1',
      name: 'AI Lead Scoring & Automation Pack',
      code: 'ADD-AI-01',
      category: 'AI & Automation',
      price: '$29 /month',
      eligiblePlans: ['Professional', 'Business', 'Enterprise'],
      status: 'Active',
      description: 'Intelligent predictive deal scoring, churn detection, and automated assignment algorithms.',
      icon: Sparkles,
    },
    {
      id: 'addon-2',
      name: 'WhatsApp Business Cloud Gateway',
      code: 'ADD-WA-02',
      category: 'Communication',
      price: '$49 /month',
      eligiblePlans: ['Starter', 'Professional', 'Business', 'Enterprise'],
      status: 'Active',
      description: 'Official Meta WhatsApp Business Cloud API with broadcast templates and two-way chats.',
      icon: MessageCircle,
    },
    {
      id: 'addon-3',
      name: 'Extra Storage Booster (100 GB)',
      code: 'ADD-STG-100',
      category: 'Infrastructure',
      price: '$19 /month',
      eligiblePlans: ['Starter', 'Professional', 'Business', 'Enterprise'],
      status: 'Active',
      description: 'High-speed NVMe object storage for student dossiers, invoices, contracts, and media.',
      icon: HardDrive,
    },
    {
      id: 'addon-4',
      name: 'Custom Domain & White-Labeling',
      code: 'ADD-WHT-04',
      category: 'Branding',
      price: '$79 /month',
      eligiblePlans: ['Business', 'Enterprise'],
      status: 'Active',
      description: 'Host portal under your own custom domain with custom SSL, branded emails, and logos.',
      icon: Store,
    },
    {
      id: 'addon-5',
      name: 'Multi-Region Data Residency',
      code: 'ADD-RES-05',
      category: 'Compliance',
      price: '$149 /month',
      eligiblePlans: ['Business', 'Enterprise'],
      status: 'Active',
      description: 'Pin tenant data to isolated AWS/Azure regions in EU (GDPR), India (DPDP), or US (HIPAA).',
      icon: Database,
    },
    {
      id: 'addon-6',
      name: 'API Throughput Doubler',
      code: 'ADD-API-2X',
      category: 'Developer',
      price: '$39 /month',
      eligiblePlans: ['Professional', 'Business', 'Enterprise'],
      status: 'Active',
      description: 'Doubles daily REST API quota and elevates burst rate limit per minute.',
      icon: Zap,
    },
  ]);

  // Usage Limits State for Tab 4
  const [usageLimits, setUsageLimits] = useState([
    {
      metric: 'User Seats & Tenant Logins',
      icon: Users,
      starter: 'Up to 10 Seats',
      professional: 'Up to 50 Seats',
      business: 'Up to 200 Seats',
      enterprise: 'Custom (500+)',
      overagePolicy: '$2 per extra user seat / month',
      hardCap: false,
    },
    {
      metric: 'Cloud Storage & Documents',
      icon: HardDrive,
      starter: '10 GB NVMe',
      professional: '50 GB NVMe',
      business: '200 GB NVMe',
      enterprise: '1 TB+ Dedicated',
      overagePolicy: '$0.15 per additional GB / month',
      hardCap: false,
    },
    {
      metric: 'Daily API & Webhook Calls',
      icon: Zap,
      starter: '10,000 req / day',
      professional: '50,000 req / day',
      business: '200,000 req / day',
      enterprise: 'Dedicated Uncapped Gateway',
      overagePolicy: 'Throttled at 120% burst limit',
      hardCap: true,
    },
    {
      metric: 'Monthly WhatsApp & SMS Quota',
      icon: MessageCircle,
      starter: '500 messages / mo',
      professional: '2,500 messages / mo',
      business: '10,000 messages / mo',
      enterprise: 'Unlimited / Custom Gateway',
      overagePolicy: '$0.008 per outbound SMS / WhatsApp message',
      hardCap: false,
    },
    {
      metric: 'Concurrent Active Sessions',
      icon: Layers,
      starter: '25 Sessions',
      professional: '150 Sessions',
      business: '500 Sessions',
      enterprise: 'Unlimited Load Balanced',
      overagePolicy: 'Automatic queue with priority handling',
      hardCap: true,
    },
    {
      metric: 'Data Audit Log Retention',
      icon: Clock,
      starter: '30 Days',
      professional: '90 Days',
      business: '1 Year',
      enterprise: '7 Years (Regulatory / HIPAA)',
      overagePolicy: 'Archived to cold storage upon expiry',
      hardCap: true,
    },
  ]);

  // Filtered feature rows
  const filteredFeatures = featureRows.filter(
    (row) =>
      row.feature.toLowerCase().includes(featureSearch.toLowerCase()) ||
      row.category.toLowerCase().includes(featureSearch.toLowerCase())
  );

  // Filtered add-ons
  const filteredAddons = addons.filter(
    (a) =>
      a.name.toLowerCase().includes(addonSearch.toLowerCase()) ||
      a.category.toLowerCase().includes(addonSearch.toLowerCase()) ||
      a.code.toLowerCase().includes(addonSearch.toLowerCase())
  );

  const renderCell = (val: string) => {
    if (val === 'check') {
      return (
        <div className="flex justify-center">
          <div className="h-5 w-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/60">
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          </div>
        </div>
      );
    }
    if (val === 'dash') {
      return <span className="text-slate-300 font-semibold text-sm">—</span>;
    }
    return <span className="text-xs font-semibold text-slate-800">{val}</span>;
  };

  // Handle Quick Create Plan Submit
  const handleCreatePlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanForm.name.trim() || !newPlanForm.code.trim()) {
      toast.error('Please enter plan code and name');
      return;
    }

    try {
      await createPlanApi({
        Plan_Name: newPlanForm.name.trim(),
        Plan_Id: newPlanForm.code.trim().toUpperCase(),
        Description: newPlanForm.description || 'Custom configured subscription plan tier.',
        Planmonth_price: Number(newPlanForm.monthlyPrice || 0),
        Planyear_price: Number(newPlanForm.annualPrice || 0),
        No_Of_Users: Number(newPlanForm.userSeats || 25),
        AllocatedStorage: Number(newPlanForm.storageGb || 25),
        Currency_Type: 'USD',
        Is_Active_Flg: true,
      } as any).unwrap();
      setIsCreateModalOpen(false);
      toast.success(`Plan "${newPlanForm.name}" created successfully!`);
      refetchPlans();
    } catch (err: any) {
      toast.error(err?.data?.Error || 'Failed to create plan');
    }
  };

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* ==============================================================
          1. BREADCRUMBS
         ============================================================== */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span
          className="hover:text-slate-800 cursor-pointer"
          onClick={() => router.push('/subscriptions/plans')}
        >
          Subscription Management
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">Subscription Plans</span>
      </div>

      {/* ==============================================================
          2. HEADER WITH TITLE, DESCRIPTION, AND CREATE PLAN BUTTONS
         ============================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Subscription Plans
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Create, configure and manage commercial subscription tiers, feature entitlements, and operational quotas.
          </p>
        </div>

        {/* Product & Plan Filters */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs shadow-2xs">
            <span className="text-slate-500 font-medium">Product</span>
            <select
              value={productFilter}
              onChange={(e) => {
                const nextProd = e.target.value;
                setTabFilters((prev) => ({
                  ...prev,
                  [activeTab]: { product: nextProd, plan: 'ALL' },
                }));
              }}
              className="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer text-xs"
            >
              <option value="ALL">All Products</option>
              {productOptions.map((prod: any) => (
                <option key={prod.id} value={String(prod.id)}>
                  {prod.Product_Name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs shadow-2xs">
            <span className="text-slate-500 font-medium">Plan</span>
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer text-xs"
            >
              <option value="ALL">All Plans</option>
              {planNameOptions.map((pName) => (
                <option key={pName} value={pName}>
                  {pName}
                </option>
              ))}
            </select>
          </div>

          {(productFilter !== 'ALL' || planFilter !== 'ALL') && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setTabFilters((prev) => ({
                  ...prev,
                  [activeTab]: { product: 'ALL', plan: 'ALL' },
                }));
              }}
              className="h-8 px-3 text-xs font-semibold text-[#6222cc] border-purple-200 hover:bg-purple-50 cursor-pointer"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* ==============================================================
          3. TABS BAR & BILLING CYCLE TOGGLE (MATCHING STANDARD)
         ============================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200">
        <nav className="flex space-x-6 sm:space-x-8 text-xs sm:text-sm">
          {[
            { id: 'plans', label: 'Plans' },
            { id: 'features', label: 'Plan Features' },
            { id: 'addons', label: 'Add-ons' },
            { id: 'limits', label: 'Usage & Limits' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                'pb-3 font-semibold transition-all relative cursor-pointer',
                activeTab === tab.id
                  ? 'text-[#6222cc] border-b-2 border-[#6222cc] -mb-[1px]'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Billing Toggle: Monthly / Annual with Save 20% */}
        <div className="flex items-center gap-2 pb-2 sm:pb-0">
          <div className="bg-slate-100 p-0.5 rounded-lg flex items-center text-xs">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={cn(
                'px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer',
                billingCycle === 'monthly'
                  ? 'bg-[#6222cc] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={cn(
                'px-3 py-1.5 rounded-md font-semibold transition-all cursor-pointer',
                billingCycle === 'annual'
                  ? 'bg-[#6222cc] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Annual
            </button>
          </div>
          <span className="bg-emerald-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-md shadow-2xs">
            Save 20%
          </span>
        </div>
      </div>

      {/* ==============================================================
          TAB 1: PLANS (CARDS + QUICK SPEC GRID)
         ============================================================== */}
      {activeTab === 'plans' && (
        <div className={cn(editingPlanId ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start' : 'space-y-6')}>
          <div className={cn(editingPlanId ? 'lg:col-span-7 space-y-6' : 'space-y-6')}>
          {isPlansBusy ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-[#6222cc]" />
              <span className="text-xs font-medium">Loading subscription plans...</span>
            </div>
          ) : plans.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs py-16 text-center text-xs text-slate-500">
              No subscription plans found for the selected filter.
            </div>
          ) : (
          <>
          {/* 4 PLAN CARDS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            {plans.map((plan) => {
              const Icon = plan.icon;
              const isSelectedPopular = selectedPlanId ? selectedPlanId === plan.id : plan.isPopular;
              const displayPrice = billingCycle === 'monthly' ? plan.monthlyPrice : plan.annualPrice;

              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={cn(
                    'relative rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 cursor-pointer',
                    isSelectedPopular
                      ? 'bg-[#fcfaff] border-2 border-[#6222cc] shadow-md shadow-purple-500/10'
                      : 'bg-white border border-slate-200/90 shadow-2xs hover:border-slate-300'
                  )}
                >
                  {/* Badge */}
                  {plan.badge && (
                    <div className="absolute -top-3.5 right-6 z-10">
                      <span className="bg-[#6222cc] text-white text-[11px] font-bold px-3 py-1 rounded-t-lg rounded-b-sm shadow-xs tracking-wide">
                        {plan.badge}
                      </span>
                    </div>
                  )}

                  <div>
                    {/* Icon and Code Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="p-2.5 bg-purple-50 text-[#6222cc] rounded-xl border border-purple-100/70 inline-block shadow-2xs">
                        <Icon className="h-5 w-5 stroke-[1.8]" />
                      </div>
                      <div className="text-right">
                        {plan.productName && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-[#6222cc] border border-purple-100 mb-0.5">
                            {plan.productName}
                          </span>
                        )}
                        <div className="text-[10px] font-mono text-slate-400 font-semibold">
                          {plan.code}
                        </div>
                      </div>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-3.5">
                      {plan.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 min-h-[34px] leading-relaxed line-clamp-2">
                      {plan.description}
                    </p>

                    {/* Price Display */}
                    <div className="mt-3.5 flex items-baseline gap-1 flex-wrap">
                      <span className="text-2xl sm:text-[28px] font-extrabold text-slate-900">
                        {displayPrice}
                      </span>
                      {plan.period && (
                        <span className="text-xs font-normal text-slate-500">
                          {plan.period}
                        </span>
                      )}
                      {plan.yearlyDiscount && (
                        <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#dcfce7] text-[#15803d]">
                          {plan.yearlyDiscount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{plan.subtext}</p>

                    {/* Quick Specs */}
                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          <span>Seats:</span>
                        </span>
                        <span className="font-semibold text-slate-800">{plan.userSeats} seats</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <HardDrive className="h-3.5 w-3.5 text-slate-400" />
                          <span>Storage:</span>
                        </span>
                        <span className="font-semibold text-slate-800">{plan.storageGb} GB</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <Zap className="h-3.5 w-3.5 text-slate-400" />
                          <span>Trial / SLA:</span>
                        </span>
                        <span className="font-semibold text-slate-800 truncate max-w-[120px] text-right">
                          {plan.apiCallQuota}
                        </span>
                      </div>
                    </div>

                    {Array.isArray(plan.features) && plan.features.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                        {plan.features.slice(0, 3).map((feat, fIdx) => (
                          <div key={fIdx} className="flex items-start gap-1.5 text-[11px] text-slate-600">
                            <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="truncate">{feat}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Bottom Action Button */}
                  <div className="pt-5 mt-auto space-y-2" onClick={(e) => e.stopPropagation()}>
                    {isSelectedPopular ? (
                      <Button
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className="w-full bg-[#6222cc] hover:bg-[#521cb0] text-white font-semibold text-xs h-9 rounded-lg shadow-xs cursor-pointer"
                      >
                        {plan.buttonLabel}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className="w-full bg-white hover:bg-purple-50/70 border border-[#6222cc] text-[#6222cc] font-semibold text-xs h-9 rounded-lg shadow-2xs cursor-pointer"
                      >
                        {plan.buttonLabel}
                      </Button>
                    )}

                    <div className="flex items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingPlanId(plan.id)}
                        className="text-[11px] font-medium text-slate-500 hover:text-[#6222cc] flex items-center gap-1 cursor-pointer"
                      >
                        <Edit2 className="h-3 w-3" />
                        Edit Plan
                      </button>
                      <span className="text-slate-300">&bull;</span>
                      <button
                        type="button"
                        onClick={() => router.push(`/subscriptions/view/${plan.id}`)}
                        className="text-[11px] font-medium text-slate-500 hover:text-[#6222cc] flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        Overview
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* PLAN MANAGEMENT TABLE (like Plans & Pricing) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden mt-6">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#6222cc]" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Plan Management</h3>
                  <p className="text-xs text-slate-500">All configured subscription plans, pricing, and limits.</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActiveTab('features')}
                className="text-xs border-[#6222cc] text-[#6222cc] hover:bg-purple-50 cursor-pointer"
              >
                <span>View Full Matrix &rarr;</span>
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                    <th className="py-2.5 px-3 w-10 text-center font-bold text-slate-900">#</th>
                    <th className="py-2.5 px-3 font-bold text-slate-900">Plan Name</th>
                    <th className="py-2.5 px-3 font-bold text-slate-900">Plan Code</th>
                    <th className="py-2.5 px-3 font-bold text-slate-900">Product</th>
                    <th className="py-2.5 px-3 font-bold text-slate-900">Price (Monthly)</th>
                    <th className="py-2.5 px-3 font-bold text-slate-900">Price (Yearly)</th>
                    <th className="py-2.5 px-3 font-bold text-slate-900">Users Limit</th>
                    <th className="py-2.5 px-3 font-bold text-slate-900">Storage</th>
                    <th className="py-2.5 px-3 text-center font-bold text-slate-900">Status</th>
                    <th className="py-2.5 px-3 text-center font-bold text-slate-900">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {plans.map((pl, idx) => {
                    const PlanIcon = pl.icon;
                    return (
                      <tr
                        key={pl.id}
                        onClick={() => setSelectedPlanId(pl.id)}
                        className={cn(
                          'hover:bg-slate-50/70 transition-colors cursor-pointer',
                          selectedPlanId === pl.id && 'bg-purple-50/50'
                        )}
                      >
                        <td className="py-2.5 px-3 text-center text-slate-500 font-semibold text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          <div className="flex items-center gap-2">
                            <PlanIcon className="h-4 w-4 text-[#6222cc] shrink-0" />
                            <span>{pl.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700">{pl.code}</td>
                        <td className="py-2.5 px-3 text-slate-700">{pl.productName || 'Global'}</td>
                        <td className="py-2.5 px-3 text-slate-800 font-semibold">{pl.monthlyPrice}</td>
                        <td className="py-2.5 px-3 text-slate-800 font-semibold">{pl.annualPrice}</td>
                        <td className="py-2.5 px-3 text-slate-700">{pl.userSeats} users</td>
                        <td className="py-2.5 px-3 text-slate-600">{pl.storageGb} GB</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={cn(
                              'inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold',
                              pl.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            )}
                          >
                            {pl.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingPlanId(pl.id)}
                              className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                              title="Edit Plan"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => router.push(`/subscriptions/view/${pl.id}`)}
                              className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                              title="Overview"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          </>
          )}
          </div>
          {editingPlanId && (
            <div className="lg:col-span-5">
              <PlanSideFormPanel
                mode="edit"
                planId={editingPlanId}
                onClose={() => setEditingPlanId(null)}
                onSaved={() => refetchPlans()}
              />
            </div>
          )}
        </div>
      )}

      {/* ==============================================================
          TAB 2: PLAN FEATURES (COMPREHENSIVE MATRIX)
         ============================================================== */}
      {activeTab === 'features' && (
        <div className="space-y-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Full Feature Entitlement Matrix</h3>
              <p className="text-xs text-slate-500">
                Live product features from ProductFeaturelistwithoutpaginaton mapped across your plans.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative w-56">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={featureSearch}
                  onChange={(e) => setFeatureSearch(e.target.value)}
                  placeholder="Filter feature or product..."
                  className="pl-8 h-8 text-xs rounded-lg"
                />
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  const ok = await downloadProductFeatureExportCsv({
                    Product_Id: productFilter !== 'ALL' ? productFilter : undefined,
                    Feature_Name: featureSearch.trim() || undefined,
                  });
                  if (ok) toast.success('Product features exported to CSV');
                }}
                className="h-8 text-xs border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 mr-1" />
                Export
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-slate-800 font-bold border-b border-slate-200">
                  <th className="py-3 px-4 min-w-[240px]">Feature &amp; Product</th>
                  {plans.map((pl) => (
                    <th key={pl.id} className="py-3 px-4 text-center min-w-[130px]">
                      <div className="font-bold text-slate-900">{pl.name}</div>
                      {pl.productName && (
                        <div className="text-[10px] font-medium text-[#6222cc]">{pl.productName}</div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(() => {
                  if (isFeaturesBusy) {
                    return (
                      <tr>
                        <td colSpan={plans.length + 1} className="py-12 text-center text-slate-500">
                          <div className="inline-flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                            <span>Loading product features...</span>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  const liveList = (Array.isArray(productFeaturesRaw) ? productFeaturesRaw : []).filter((f: any) => {
                    const q = featureSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      String(f.Feature_Name || '').toLowerCase().includes(q) ||
                      String(f.product_name || '').toLowerCase().includes(q) ||
                      String(f.Feature_Code || '').toLowerCase().includes(q) ||
                      String(f.Description || '').toLowerCase().includes(q)
                    );
                  });

                  if (liveList.length === 0) {
                    return (
                      <tr>
                        <td colSpan={plans.length + 1} className="py-8 text-center text-slate-400">
                          No product features found matching your filter.
                        </td>
                      </tr>
                    );
                  }

                  return liveList.map((feat: any, idx: number) => (
                    <tr key={feat.id ?? idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4 text-slate-800 font-medium">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-md bg-purple-50 text-[#6222cc] shrink-0">
                            <Package className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <span className="block font-semibold text-slate-900">
                              {feat.Feature_Name}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {feat.product_name || 'Global'} • {feat.Feature_Code}
                              {feat.Description ? ` — ${feat.Description}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>
                      {plans.map((pl) => {
                        const included = (pl.features || []).some(
                          (pf) =>
                            String(pf).trim().toLowerCase() ===
                            String(feat.Feature_Name || '').trim().toLowerCase()
                        );
                        return (
                          <td key={pl.id} className="py-3 px-4 text-center">
                            {renderCell(included ? 'check' : 'dash')}
                          </td>
                        );
                      })}
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==============================================================
          TAB 3: ADD-ONS (ELIGIBILITY & PRICING)
         ============================================================== */}
      {activeTab === 'addons' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Subscription Add-on Modules</h3>
                <p className="text-xs text-slate-500">
                  Expansion packs, quota boosters, and enterprise connectors attachable to plans.
                </p>
              </div>

              <div className="relative w-64">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={addonSearch}
                  onChange={(e) => setAddonSearch(e.target.value)}
                  placeholder="Search add-on packs..."
                  className="pl-8 h-8 text-xs rounded-lg"
                />
              </div>
            </div>

            {activeAddonQuery.isLoading || activeAddonQuery.isFetching ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-[#6222cc]" />
                <span>Loading add-ons and feature details...</span>
              </div>
            ) : liveAddons.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No add-ons found for the selected filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-3">
                {liveAddons.map((addon) => {
                  const currencySym =
                    addon.Currency_code?.toUpperCase() === 'INR'
                      ? '₹'
                      : addon.Currency_code?.toUpperCase() === 'EUR'
                        ? '€'
                        : addon.Currency_code?.toUpperCase() === 'GBP'
                          ? '£'
                          : '$';
                  const numericPrice = Number(addon.Price ?? 0);
                  const priceLabel = Number.isFinite(numericPrice)
                    ? `${currencySym}${numericPrice.toLocaleString()}`
                    : `${currencySym}${addon.Price ?? '0'}`;
                  const cycleLabel = addon.Billing_Cycle
                    ? `/${addon.Billing_Cycle.toLowerCase()}`
                    : '';
                  const featuresList = Array.isArray(addon.Features)
                    ? addon.Features.filter((f) => Boolean(f && f.trim()))
                    : [];
                  const eligiblePlans = addon.plans_details ?? [];
                  const productNames = (addon.products_details ?? []).map((p) => p.Product_Name);

                  return (
                    <div
                      key={addon.id}
                      className="p-4 rounded-xl border border-slate-200/90 hover:border-purple-200 bg-white shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="p-2 rounded-xl bg-purple-50 text-[#6222cc] border border-purple-100/80">
                            <Sparkles className="h-5 w-5" />
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {productNames.map((pname) => (
                              <span
                                key={pname}
                                className="text-[10px] font-semibold bg-purple-50 text-[#6222cc] px-2 py-0.5 rounded border border-purple-100"
                              >
                                {pname}
                              </span>
                            ))}
                            <span className="font-mono text-[10px] text-slate-400 font-semibold bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                              {addon.Addon_Code || addon.AddonMaster_Id || `ADD-${addon.id}`}
                            </span>
                          </div>
                        </div>

                        <h4 className="font-bold text-slate-900 text-sm mt-3">
                          {addon.Addon_Name}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                          {addon.Description || 'No description provided.'}
                        </p>

                        <div className="mt-3 pt-2.5 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                            Included Features ({featuresList.length})
                          </span>
                          {featuresList.length > 0 ? (
                            <ul className="space-y-1.5">
                              {featuresList.map((feat, idx) => (
                                <li
                                  key={`${addon.id}-feat-${idx}`}
                                  className="flex items-start gap-2 text-xs text-slate-700"
                                >
                                  <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5 stroke-[2.5]" />
                                  <span className="leading-snug">{feat}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              No features configured
                            </span>
                          )}
                        </div>

                        <div className="mt-3.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">Add-on Price:</span>
                          <span className="font-extrabold text-slate-900 text-sm">
                            {priceLabel}
                            {cycleLabel && (
                              <span className="text-xs font-medium text-slate-500 ml-0.5">
                                {cycleLabel}
                              </span>
                            )}
                          </span>
                        </div>

                        {eligiblePlans.length > 0 && (
                          <div className="mt-2.5">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                              Eligible Plans:
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {eligiblePlans.map((ep) => (
                                <span
                                  key={ep.id}
                                  className="text-[10px] font-medium bg-purple-50 text-[#6222cc] px-2 py-0.5 rounded border border-purple-100/70"
                                >
                                  {ep.Plan_Name}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-4 mt-auto">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => router.push('/extension-marketplace/pricing')}
                          className="w-full text-xs h-8 border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-[#6222cc] cursor-pointer"
                        >
                          Manage in Marketplace &rarr;
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==============================================================
          TAB 4: USAGE & LIMITS (PROPERLY DESIGNED TAB AS REQUESTED)
         ============================================================== */}
      {activeTab === 'limits' && (
        <div className="space-y-6">
          {/* Top Info Banner */}
          <div className="bg-gradient-to-r from-purple-50/80 to-indigo-50/60 rounded-2xl border border-purple-100/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-white text-[#6222cc] rounded-xl border border-purple-100 shadow-2xs shrink-0">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Plan Quota &amp; Operational Usage Policies
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
                  Enforce strict throughput boundaries, storage capacities, seat allowances, and overage billing schedules across active tenants.
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => router.push('/tenant-management/usage')}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 rounded-lg font-semibold shrink-0 cursor-pointer shadow-2xs"
            >
              <span>Monitor Live Tenant Usage &rarr;</span>
            </Button>
          </div>

          {isLimitsTabBusy ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-[#6222cc]" />
              <span className="text-xs font-medium">Loading plan quotas &amp; usage limits...</span>
            </div>
          ) : plans.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs py-16 text-center text-xs text-slate-500">
              No plans available for the selected filter.
            </div>
          ) : (
            <>
              {/* HIGHLIGHT LIMIT CARDS FROM LIVE PLANS & USAGE ANALYTICS */}
              {(() => {
                const seatValues = plans.map((p) => p.userSeats);
                const storageValues = plans.map((p) => p.storageGb);
                const activeCount = plans.filter((p) => p.status === 'Active').length;
                const planIdSet = new Set(plans.map((p) => String(p.id)));
                const matchingLimitsCount = planLimitsRaw.filter(
                  (lim: any) => !lim.Plan_Id || planIdSet.has(String(lim.Plan_Id))
                ).length;
                const totalAllocatedStorage = usageAnalyticsData?.total_storage_gb;
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">User Seats Range</span>
                        <Users className="h-4 w-4 text-[#6222cc]" />
                      </div>
                      <div className="text-2xl font-bold text-slate-900">
                        {Math.min(...seatValues)} &rarr; {Math.max(...seatValues)}
                      </div>
                      <p className="text-[11px] text-slate-500">Across {plans.length} filtered plan(s)</p>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Storage Ceiling</span>
                        <HardDrive className="h-4 w-4 text-emerald-600" />
                      </div>
                      <div className="text-2xl font-bold text-slate-900">
                        {Math.min(...storageValues)} GB &rarr; {Math.max(...storageValues)} GB
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {typeof totalAllocatedStorage === 'number'
                          ? `Total fleet usage: ${totalAllocatedStorage.toLocaleString()} GB`
                          : 'Allocated storage across plans'}
                      </p>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Plan Limit Rules</span>
                        <Zap className="h-4 w-4 text-amber-600" />
                      </div>
                      <div className="text-2xl font-bold text-slate-900">
                        {matchingLimitsCount}
                      </div>
                      <p className="text-[11px] text-slate-500">From PlanLimitlistwithoutpaginaton</p>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Plans</span>
                        <ShieldCheck className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="text-2xl font-bold text-slate-900">
                        {activeCount} / {plans.length}
                      </div>
                      <p className="text-[11px] text-slate-500">Live plans currently enabled</p>
                    </div>
                  </div>
                );
              })()}

              {/* DETAILED USAGE LIMITS COMPARISON TABLE */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Plan Quota Enforcement Matrix</h3>
                    <p className="text-xs text-slate-500">Live capacities and limits configured per subscription plan.</p>
                  </div>

                  <span className="bg-purple-50 text-[#6222cc] border border-purple-200 text-xs px-2.5 py-1 rounded-md font-semibold">
                    {plans.length} Live Plan{plans.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-purple-50/40 text-slate-900 border-b border-slate-200 font-bold text-xs">
                        <th className="py-3 px-4 w-[24%] text-slate-800">Operational Metric</th>
                        {plans.map((pl) => (
                          <th key={pl.id} className="py-3 px-3 text-center text-slate-800">
                            <div>{pl.name}</div>
                            {pl.productName && (
                              <div className="text-[10px] font-medium text-[#6222cc]">{pl.productName}</div>
                            )}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-slate-900 font-semibold">
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 rounded-md bg-purple-50 text-[#6222cc] shrink-0">
                              <Users className="h-4 w-4" />
                            </div>
                            <span>User Seats Limit</span>
                          </div>
                        </td>
                        {plans.map((pl) => (
                          <td key={pl.id} className="py-3 px-3 text-center font-semibold text-slate-800">
                            {pl.userSeats} seats
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-slate-900 font-semibold">
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 rounded-md bg-purple-50 text-[#6222cc] shrink-0">
                              <HardDrive className="h-4 w-4" />
                            </div>
                            <span>Storage Allocation</span>
                          </div>
                        </td>
                        {plans.map((pl) => (
                          <td key={pl.id} className="py-3 px-3 text-center font-semibold text-slate-800">
                            {pl.storageGb} GB
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-slate-900 font-semibold">
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 rounded-md bg-purple-50 text-[#6222cc] shrink-0">
                              <Zap className="h-4 w-4" />
                            </div>
                            <span>Trial / SLA</span>
                          </div>
                        </td>
                        {plans.map((pl) => (
                          <td key={pl.id} className="py-3 px-3 text-center font-semibold text-slate-800">
                            {pl.apiCallQuota}
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-slate-900 font-semibold">
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 rounded-md bg-purple-50 text-[#6222cc] shrink-0">
                              <DollarSign className="h-4 w-4" />
                            </div>
                            <span>Monthly / Annual Price</span>
                          </div>
                        </td>
                        {plans.map((pl) => (
                          <td key={pl.id} className="py-3 px-3 text-center font-bold text-[#6222cc]">
                            {pl.monthlyPrice} / {pl.annualPrice}
                          </td>
                        ))}
                      </tr>
                      {Array.from(
                        new Set(
                          planLimitsRaw
                            .map((lim: any) => String(lim.Limit_Name || '').trim())
                            .filter(Boolean)
                        )
                      ).map((limitName) => (
                        <tr key={limitName} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4 text-slate-900 font-semibold">
                            <div className="flex items-center gap-2.5">
                              <div className="p-1.5 rounded-md bg-purple-50 text-[#6222cc] shrink-0">
                                <SlidersHorizontal className="h-4 w-4" />
                              </div>
                              <span>{limitName}</span>
                            </div>
                          </td>
                          {plans.map((pl) => {
                            const match = planLimitsRaw.find(
                              (lim: any) =>
                                String(lim.Limit_Name || '').trim() === limitName &&
                                (String(lim.Plan_Id || '') === String(pl.id) ||
                                  String(lim.plan_name || lim.Plan_Name || '').trim().toLowerCase() ===
                                    pl.name.trim().toLowerCase())
                            );
                            if (!match) {
                              return (
                                <td key={pl.id} className="py-3 px-3 text-center text-slate-400">
                                  &mdash;
                                </td>
                              );
                            }
                            return (
                              <td key={pl.id} className="py-3 px-3 text-center font-semibold text-slate-800">
                                {match.Is_Unlimited ? (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                                    Unlimited
                                  </span>
                                ) : (
                                  `${match.Limit_Value ?? '—'}${match.Unit ? ` ${match.Unit}` : ''}`
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Actions inside table container */}
                <div className="p-4 border-t border-slate-100 bg-slate-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Info className="h-4 w-4 text-[#6222cc] shrink-0" />
                    <span>
                      Tenants hitting hard caps receive instant email alerts and have a 7-day grace period to upgrade.
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==============================================================
          QUICK CREATE PLAN MODAL DIALOG
         ============================================================== */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-xl rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Create New Subscription Plan
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Define the commercial code, monthly/annual rates, and usage quotas for this new tier.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreatePlanSubmit} className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">
                  Plan Code <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={newPlanForm.code}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, code: e.target.value })}
                  placeholder="e.g. SUB-PLN-05"
                  className="h-8 text-xs font-mono font-semibold uppercase"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">
                  Plan Name <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={newPlanForm.name}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, name: e.target.value })}
                  placeholder="e.g. Growth Pro"
                  className="h-8 text-xs font-semibold"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Plan Description</label>
              <Input
                value={newPlanForm.description}
                onChange={(e) => setNewPlanForm({ ...newPlanForm, description: e.target.value })}
                placeholder="Target segment and value proposition..."
                className="h-8 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Monthly Price ($)</label>
                <Input
                  value={newPlanForm.monthlyPrice}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, monthlyPrice: e.target.value })}
                  placeholder="e.g. 29"
                  className="h-8 text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Annual Price ($ /mo)</label>
                <Input
                  value={newPlanForm.annualPrice}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, annualPrice: e.target.value })}
                  placeholder="e.g. 24"
                  className="h-8 text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">User Seats</label>
                <Input
                  type="number"
                  value={newPlanForm.userSeats}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, userSeats: Number(e.target.value) })}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Storage (GB)</label>
                <Input
                  type="number"
                  value={newPlanForm.storageGb}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, storageGb: Number(e.target.value) })}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Daily API Limit</label>
                <Input
                  value={newPlanForm.apiQuota}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, apiQuota: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Card Badge (Optional)</label>
                <Input
                  value={newPlanForm.badge}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, badge: e.target.value })}
                  placeholder="e.g. Most Popular"
                  className="h-8 text-xs"
                />
              </div>

              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="popCheck"
                  checked={newPlanForm.isPopular}
                  onChange={(e) => setNewPlanForm({ ...newPlanForm, isPopular: e.target.checked })}
                  className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-4 w-4"
                />
                <label htmlFor="popCheck" className="text-xs font-medium text-slate-700 cursor-pointer">
                  Highlight as Popular Plan
                </label>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-xs h-8"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-8 px-4 font-semibold"
              >
                Create Plan Tier
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
