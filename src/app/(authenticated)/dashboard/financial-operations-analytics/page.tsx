'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw,
  TrendingUp,
  CreditCard,
  Layers,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  DollarSign,
  Activity,
  FileText,
  Server,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Zap,
  Filter,
  ChevronDown,
  Building2,
  PieChart as PieChartIcon,
  Receipt,
  Landmark,
  Check,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  useGetRevenueSubscriptionAnalyticsDashboardQuery,
  useGetProductDropdownQuery,
  useGetPaymentDashboardAnalyticsQuery,
  useGetTopPlansDistributionAnalyticsQuery,
  useGetRequestOperationsDashboardQuery,
  mapUiFiltersToApiParams,
  buildUniqueProductLabels,
} from '@/service/api/superAdminService';

const Rupee = '₹';

interface FilterState {
  dateRange: string;
  product: string;
  region: string;
  customerType: string;
  partner: string;
}

const DEFAULT_FILTERS: FilterState = {
  dateRange: 'Last 12 Months',
  product: 'All Products',
  region: 'All Regions',
  customerType: 'All',
  partner: 'All Partners',
};

const PLAN_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
const REQUEST_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b'];

export default function FinancialOperationsAnalyticsPage() {
  const router = useRouter();
  const [viewType, setViewType] = useState<'mrr' | 'arr'>('mrr');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const { data: productOptions = [] } = useGetProductDropdownQuery();
  const apiParams = useMemo(
    () => mapUiFiltersToApiParams(appliedFilters, productOptions),
    [appliedFilters, productOptions]
  );

  // Live RTK Query API Hooks (zero mock fallbacks)
  const { data: revData, isLoading: isRevLoading, refetch: refetchRev } = useGetRevenueSubscriptionAnalyticsDashboardQuery(apiParams);
  const { data: paymentData, refetch: refetchPayment } = useGetPaymentDashboardAnalyticsQuery();
  const { data: plansData, refetch: refetchPlans } = useGetTopPlansDistributionAnalyticsQuery();
  const { data: requestData, refetch: refetchRequest } = useGetRequestOperationsDashboardQuery();

  const handleRefetchAll = async () => {
    setIsRefreshing(true);
    await Promise.allSettled([
      refetchRev(),
      refetchPayment(),
      refetchPlans(),
      refetchRequest(),
    ]);
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success('Financial & operations metrics updated');
    }, 400);
  };

  const handleFilterChange = (key: keyof FilterState, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
  };

  const handleApplyFilters = () => {
    setAppliedFilters(filters);
    toast.success('Filters applied to financial analytics');
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    toast.info('Filters reset to default view');
  };

  // Live MRR / ARR trend data
  const chartPoints = useMemo(() => {
    const list = (revData as any)?.charts?.subscription_revenue_trend?.monthly_data;
    if (Array.isArray(list) && list.length > 0) {
      return list.map((item: any) => ({
        month: item.month,
        amount: viewType === 'mrr' ? Number(item.mrr_lakhs ?? 0) : Number(item.arr_crores ?? 0),
      }));
    }
    return [];
  }, [revData, viewType]);

  // Live Top Plans distribution
  const topPlansItems = useMemo(() => {
    const segs = (revData as any)?.charts?.revenue_by_subscription_plan?.segments;
    if (Array.isArray(segs) && segs.length > 0) {
      return segs.map((s: any) => {
        const rev = Math.round(Number(s.revenue ?? 0));
        return {
          name: s.plan_name || 'Unassigned',
          count: rev,
          formatted: s.revenue_formatted || formatCurrency(rev),
        };
      });
    }
    if (plansData && Array.isArray(plansData.labels) && plansData.labels.length > 0) {
      return plansData.labels.map((label: string, idx: number) => ({
        name: label,
        count: plansData.counts[idx] || 0,
        formatted: String(plansData.counts[idx] || 0),
      }));
    }
    return [];
  }, [revData, plansData]);

  const totalPlanSubscriptions = topPlansItems.reduce((acc, curr) => acc + curr.count, 0);

  // Live Operations & Automated Requests distribution
  const requestItems = useMemo(() => {
    const opsDist = (revData as any)?.operations_distribution;
    if (Array.isArray(opsDist) && opsDist.length > 0) {
      return opsDist.map((item: any) => ({
        name: item.module,
        value: Number(item.count ?? 0),
      }));
    }
    if (requestData && Array.isArray(requestData.request_distribution) && requestData.request_distribution.length > 0) {
      return requestData.request_distribution.map((item) => ({
        name: item.module,
        value: item.count,
      }));
    }
    return [];
  }, [revData, requestData]);

  const totalRequestsCount = requestItems.reduce((acc, curr) => acc + curr.value, 0);

  const formatCurrency = (amount: number | undefined) => {
    if (typeof amount !== 'number' || isNaN(amount)) return isRevLoading ? '...' : '₹ 0';
    if (amount >= 10000000) return `₹ ${(amount / 10000000).toFixed(2)} Cr`;
    if (amount >= 100000) return `₹ ${(amount / 100000).toFixed(1)} L`;
    return `₹ ${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  };

  const fin = (revData as any)?.financial_summary || {};
  const kpis = (revData as any)?.kpis || {};
  const renewalFunnel = (revData as any)?.renewal_funnel || {};

  const totalInvoicedVal = fin.total_invoiced ?? paymentData?.total_invoiced ?? 0;
  const collectionsVal = fin.collections_received ?? 0;
  const pendingVal = fin.pending_collections ?? paymentData?.outstanding_amount ?? 0;
  const collectionRateVal = fin.collection_rate_pct ?? paymentData?.payment_success_rate ?? 0;

  // 8 Meaningful Live KPI Cards
  const KPI_CARDS = [
    {
      title: 'Total Invoiced',
      value: fin.total_invoiced_formatted || formatCurrency(totalInvoicedVal),
      change: `${kpis.active_subscriptions?.value ?? 0} active subs`,
      isPositive: true,
      subtext: 'Billed across selected period',
      icon: DollarSign,
      iconColor: 'text-sky-600 dark:text-sky-400',
      cardBg: 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-200/90 dark:border-sky-800/60',
    },
    {
      title: 'Collections Received',
      value: fin.collections_received_formatted || formatCurrency(collectionsVal),
      change: `${collectionRateVal}% realized`,
      isPositive: true,
      subtext: 'Paid invoices & gateway receipts',
      icon: Receipt,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      cardBg: 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200/90 dark:border-emerald-800/60',
    },
    {
      title: 'Pending Collections',
      value: fin.pending_collections_formatted || formatCurrency(pendingVal),
      change: totalInvoicedVal > 0 ? `${Math.round((pendingVal / totalInvoicedVal) * 100)}% due` : '0% due',
      isPositive: pendingVal === 0,
      subtext: 'Unpaid / open invoices',
      icon: Clock,
      iconColor: 'text-amber-600 dark:text-amber-400',
      cardBg: 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200/90 dark:border-amber-800/60',
    },
    {
      title: 'Collection Rate',
      value: `${collectionRateVal}%`,
      change: `${kpis.new_subscriptions?.value ?? 0} new subs`,
      isPositive: true,
      subtext: 'Cash realization ratio',
      icon: Landmark,
      iconColor: 'text-purple-600 dark:text-purple-400',
      cardBg: 'bg-purple-50/80 dark:bg-purple-950/30 border-purple-200/90 dark:border-purple-800/60',
    },
    {
      title: 'Monthly Recurring (MRR)',
      value: kpis.mrr?.formatted || formatCurrency(kpis.mrr?.value),
      change: kpis.mrr?.growth_label || '0%',
      isPositive: (kpis.mrr?.growth_pct ?? 0) >= 0,
      subtext: 'Active recurring monthly value',
      icon: TrendingUp,
      iconColor: 'text-[#1574fe] dark:text-indigo-400',
      cardBg: 'bg-blue-50/80 dark:bg-blue-950/30 border-indigo-200/90 dark:border-indigo-800/60',
    },
    {
      title: 'Annual Run-Rate (ARR)',
      value: kpis.arr?.formatted || formatCurrency(kpis.arr?.value),
      change: kpis.arr?.growth_label || '0%',
      isPositive: (kpis.arr?.growth_pct ?? 0) >= 0,
      subtext: 'Annualized recurring revenue',
      icon: Layers,
      iconColor: 'text-rose-600 dark:text-rose-400',
      cardBg: 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200/90 dark:border-rose-800/60',
    },
    {
      title: 'Renewal Rate',
      value: `${kpis.renewal_rate?.value ?? 0}%`,
      change: `${kpis.subscription_renewals?.value ?? 0} renewals`,
      isPositive: true,
      subtext: 'Subscription renewal performance',
      icon: ShieldCheck,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      cardBg: 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200/90 dark:border-emerald-800/60',
    },
    {
      title: 'Churn Rate',
      value: `${kpis.churn_rate?.value ?? 0}%`,
      change: `${kpis.churn_rate?.pp_change ?? 0} pp`,
      isPositive: (kpis.churn_rate?.value ?? 0) <= 5,
      subtext: 'Cancelled / expired share',
      icon: AlertTriangle,
      iconColor: 'text-sky-600 dark:text-sky-400',
      cardBg: 'bg-sky-50/80 dark:bg-sky-950/30 border-sky-200/90 dark:border-sky-800/60',
    },
  ];

  const uniqueProductOptions = useMemo(
    () =>
      buildUniqueProductLabels(
        productOptions.map((p) => ({
          product_id: p.id,
          product_name: (p as { product_name?: string; name?: string }).product_name || p.name || `Product #${p.id}`,
        }))
      ),
    [productOptions]
  );

  return (
    <div className="space-y-5 pb-12 text-left">
      {/* ══════════════════════════════════════════════════════════════════════
          1. HEADER & ACTIONS
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#1574fe] dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 shadow-xs">
            <TrendingUp className="h-6 w-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                Financial & Operations Analytics
              </h1>
              <Badge
                variant="outline"
                className="text-[10px] font-bold border-blue-500/30 text-blue-700 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full inline-flex items-center gap-1.5"
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500" />
                </span>
                Financial Run-Rate
              </Badge>
            </div>
            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 font-normal">
              Revenue Forecasting, Payment Collections, Renewal Funnels & Operations Telemetry
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefetchAll}
            disabled={isRefreshing}
            className="h-9 px-3 gap-1.5 cursor-pointer text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-2xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : 'text-slate-500'}`} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. FILTER CONTROLS BAR (Business Overview Standard)
      ══════════════════════════════════════════════════════════════════════ */}
      <Card className="border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/95 shadow-xs">
        <CardContent className="p-3.5 md:p-4">
          <div className="flex flex-wrap items-end gap-3 lg:gap-4">
            {/* Date Range */}
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Date Range
              </label>
              <div className="relative">
                <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={filters.dateRange}
                  onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                  className="w-full appearance-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 pl-8 pr-8 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors cursor-pointer"
                >
                  <option value="Last 12 Months">Last 12 Months</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                  <option value="Last 90 Days">Last 90 Days</option>
                  <option value="Year to Date">Year to Date (YTD)</option>
                  <option value="All Time">All Time</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Product */}
            <div className="flex-1 min-w-[150px]">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Product
              </label>
              <div className="relative">
                <select
                  value={filters.product}
                  onChange={(e) => handleFilterChange('product', e.target.value)}
                  className="w-full appearance-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors cursor-pointer"
                >
                  <option value="All Products">All Products</option>
                  {uniqueProductOptions.map((p) => (
                    <option key={p.uniqueKey} value={p.displayName}>
                      {p.displayName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Region */}
            <div className="flex-1 min-w-[140px]">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Region
              </label>
              <div className="relative">
                <select
                  value={filters.region}
                  onChange={(e) => handleFilterChange('region', e.target.value)}
                  className="w-full appearance-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors cursor-pointer"
                >
                  <option value="All Regions">All Regions</option>
                  <option value="India">India</option>
                  <option value="North America">North America</option>
                  <option value="Europe">Europe</option>
                  <option value="Middle East">Middle East</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Customer Type */}
            <div className="flex-1 min-w-[130px]">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Customer Type
              </label>
              <div className="relative">
                <select
                  value={filters.customerType}
                  onChange={(e) => handleFilterChange('customerType', e.target.value)}
                  className="w-full appearance-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors cursor-pointer"
                >
                  <option value="All">All Types</option>
                  <option value="Paying">Paying Tenants</option>
                  <option value="Free">Free Core</option>
                  <option value="Trial">Trial Tenants</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Filter Action Buttons */}
            <div className="flex items-center gap-2">
              <Button
                onClick={handleApplyFilters}
                className="h-8 px-4 text-xs font-semibold bg-[#1574fe] hover:bg-[#0d62e0] text-white shadow-xs cursor-pointer rounded-lg"
              >
                <Filter className="h-3 w-3 mr-1" />
                Apply
              </Button>
              <Button
                variant="ghost"
                onClick={handleResetFilters}
                className="h-8 px-3 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer rounded-lg"
              >
                Reset
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ══════════════════════════════════════════════════════════════════════
          3. TINTED KPI CARDS (2 rows x 4 cards across)
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-4">
        {KPI_CARDS.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <Card
              key={idx}
              className={`p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md rounded-xl ${kpi.cardBg}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider truncate">
                  {kpi.title}
                </span>
                <div className="h-8 w-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-2xs flex items-center justify-center shrink-0">
                  <Icon className={`h-4 w-4 ${kpi.iconColor}`} />
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-1">
                <span className="text-xl md:text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
                  {kpi.value}
                </span>
                <span className="inline-flex items-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {kpi.change}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                {kpi.subtext}
              </p>
            </Card>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          4. CHARTS: REVENUE RUN-RATE FORECAST
      ══════════════════════════════════════════════════════════════════════ */}
      <Card className="border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs rounded-2xl">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Subscription Revenue & Forecasted Run-Rate
            </CardTitle>
            <CardDescription className="text-xs">
              Historical MRR and projected annual run-rate growth trend
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setViewType('mrr')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewType === 'mrr'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                MRR (₹ Lakhs)
              </button>
              <button
                type="button"
                onClick={() => setViewType('arr')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewType === 'arr'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                ARR (₹ Crores)
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartPoints} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.6} />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(val: any) => [`${Rupee} ${val} ${viewType === 'mrr' ? 'L' : 'Cr'}`, viewType.toUpperCase()]}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
                <Area type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#revGradient)" name={viewType.toUpperCase()} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* ══════════════════════════════════════════════════════════════════════
          5. TWO DONUT CHARTS: TOP PLANS & OPERATIONS DISTRIBUTION
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Top Plans Donut */}
        <Card className="border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs rounded-2xl">
          <CardHeader className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Subscription Plan Revenue Distribution
            </CardTitle>
            <CardDescription className="text-xs">
              Breakdown of tenant subscriptions by commercial tier
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            <div className="h-52 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={topPlansItems}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {topPlansItems.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PLAN_COLORS[index % PLAN_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.95)',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '11px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-black text-slate-900 dark:text-slate-100">
                  {(revData as any)?.charts?.revenue_by_subscription_plan?.total_revenue_formatted || formatCurrency(totalPlanSubscriptions)}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  {(revData as any)?.charts?.revenue_by_subscription_plan?.segments?.length ? 'Total Revenue' : 'Total Plans'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              {topPlansItems.slice(0, 6).map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5 truncate">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: PLAN_COLORS[idx % PLAN_COLORS.length] }}
                  />
                  <span className="text-slate-600 dark:text-slate-400 text-[11px] truncate flex-1">{item.name}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-[11px]">{item.formatted}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Operations & Requests Donut */}
        <Card className="border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs rounded-2xl">
          <CardHeader className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Operations & Automated Requests Distribution
            </CardTitle>
            <CardDescription className="text-xs">
              Volume of customer provisioning, invoice generation, and storage events
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            <div className="h-52 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={requestItems}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {requestItems.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={REQUEST_COLORS[index % REQUEST_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.95)',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '11px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-black text-slate-900 dark:text-slate-100">
                  {totalRequestsCount}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  Operations
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              {requestItems.slice(0, 4).map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5 truncate">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: REQUEST_COLORS[idx % REQUEST_COLORS.length] }}
                  />
                  <span className="text-slate-600 dark:text-slate-400 text-[11px] truncate flex-1">{item.name}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-[11px]">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          6. RENEWAL & CONVERSION PIPELINE FUNNEL
      ══════════════════════════════════════════════════════════════════════ */}
      <Card className="border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs rounded-2xl">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800">
          <CardTitle className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            Subscription Lifecycle Renewal Funnel
          </CardTitle>
          <CardDescription className="text-xs">
            Stages from contract eligibility to on-time renewal and long-term retention
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-center">
            <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60">
              <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 tracking-wider">
                1. Eligible for Renewal
              </span>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {Number(renewalFunnel.eligible_for_renewal ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Active &amp; renewal pool</p>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-indigo-200/80 dark:border-indigo-800/60">
              <span className="text-[10px] uppercase font-bold text-[#1574fe] dark:text-indigo-400 tracking-wider">
                2. Pending Renewals
              </span>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {Number(renewalFunnel.pending_renewals ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Awaiting customer action</p>
            </div>

            <div className="p-4 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/60">
              <span className="text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400 tracking-wider">
                3. Approved Renewals
              </span>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {Number(renewalFunnel.approved_renewals ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">Confirmed / paid renewals</p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
              <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider">
                4. Renewed &amp; Retained
              </span>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {Number(renewalFunnel.renewed_and_retained ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-emerald-600 font-bold mt-1">
                {renewalFunnel.renewal_rate_pct ?? kpis.renewal_rate?.value ?? 0}% renewal rate
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
