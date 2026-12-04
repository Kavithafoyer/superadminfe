'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Boxes,
  Building2,
  Clock,
  Cpu,
  Download,
  HardDrive,
  LayoutDashboard,
  RefreshCw,
  Server,
  Users,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  getProductMasterDropdownList,
  getUsageOverview,
  invalidateUsageCache,
  UsageOverviewResponse,
} from '@/service/api/usageApi';
import { ApiUsageTab } from './ApiUsageTab';
import { OverviewTab } from './OverviewTab';
import { ProductUsageTab } from './ProductUsageTab';
import { ResourceUsageTab } from './ResourceUsageTab';
import { TenantUsageTab } from './TenantUsageTab';
// Temporarily disabled until user activity events are available.
// import { UserActivityTab } from './UserActivityTab';
import { MonitoringStatusBadge, ProductOption } from './UsageShared';
import {
  formatDateTime,
  formatMs,
  formatNumber,
  formatPercent,
  formatStorageGb,
} from './usageUtils';
import { USAGE_TABS } from './usageNavigation';
import type { UsageTabName } from './usageNavigation';

export type { UsageTabName } from './usageNavigation';

const TAB_ICONS: Record<UsageTabName, React.ReactNode> = {
  Overview: <LayoutDashboard className="w-4 h-4" />,
  'Product Usage': <Boxes className="w-4 h-4" />,
  'Tenant Usage': <Building2 className="w-4 h-4" />,
  // 'User Activity': <Users className="w-4 h-4" />,
  'Resource Usage': <Server className="w-4 h-4" />,
  'API Usage': <Activity className="w-4 h-4" />,
};

/**
 * SuperAdmin Usage Analytics screen integrating all 6 backend usage endpoints:
 * UsageOverview, ProductUsageOverview, TenantUsageOverview,
 * UserActivityOverview, ResourceUsageOverview, and APIUsageOverview.
 */
export function UsageScreen() {
  const pathname = usePathname();
  const router = useRouter();
  const activeSubTab = USAGE_TABS.find(({ path }) => path === pathname)?.label ?? 'Overview';
  const [overview, setOverview] = useState<UsageOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [dropdownProducts, setDropdownProducts] = useState<ProductOption[]>([]);
  const [refreshSignal, setRefreshSignal] = useState<number>(0);

  const activeExportRef = useRef<(() => void) | null>(null);

  const registerExporter = useCallback((exporter: (() => void) | null) => {
    activeExportRef.current = exporter;
  }, []);

  const loadOverview = useCallback(async (force = false) => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const res = await getUsageOverview({ force });
      setOverview(res);
    } catch (err) {
      setOverviewError(
        err instanceof Error ? err.message : 'Failed to load Usage overview.'
      );
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setOverviewLoading(true);
    setOverviewError(null);
    getUsageOverview()
      .then((res) => {
        if (!cancelled) {
          setOverview(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOverviewError(
            err instanceof Error ? err.message : 'Failed to load Usage overview.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setOverviewLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  useEffect(() => {
    let cancelled = false;
    getProductMasterDropdownList()
      .then((res) => {
        if (!cancelled) {
          setDropdownProducts(res);
        }
      })
      .catch(() => {
        // Falls back to overview.Product_Distribution if ProductMasterdropdownlist is unreachable.
      });
    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  const products: ProductOption[] = useMemo(() => {
    if (dropdownProducts.length > 0) {
      return dropdownProducts;
    }
    if (overview?.Product_Distribution && overview.Product_Distribution.length > 0) {
      return overview.Product_Distribution.map((p) => ({
        Product_Id: p.Product_Id,
        Product_Name: p.Product_Name,
      }));
    }
    return [];
  }, [dropdownProducts, overview]);

  const handleRefreshAll = () => {
    invalidateUsageCache();
    setRefreshSignal((prev) => prev + 1);
    toast.info('Refreshing live usage metrics...');
  };

  const handleExport = () => {
    if (activeExportRef.current) {
      activeExportRef.current();
      toast.success(`Exported ${activeSubTab} CSV report`);
    } else {
      toast.error('Wait for data to finish loading before exporting.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="text-xs text-gray-500 flex items-center gap-1.5 mb-0.5">
            <span>Subscriptions</span>
            <span>&gt;</span>
            <span className="text-gray-800 font-medium">Usage</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Usage</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Monitor product usage, resource consumption, user activity, and tenant-wise analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {overview && (
            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-600 shadow-xs">
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              <span>Updated: {formatDateTime(overview.Last_Updated, 'N/A')}</span>
              <span className="text-gray-300">|</span>
              <MonitoringStatusBadge status={overview.Prometheus_Status} />
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={handleRefreshAll}
            className="h-9 border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className={`w-4 h-4 mr-1.5 ${overviewLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            type="button"
            onClick={handleExport}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white shadow-sm"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export Usage Report
          </Button>
        </div>
      </div>

      {/* Top 5 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-[#6222cc]/10 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-[#6222cc]" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-gray-500">Total Tenants</div>
            <div className="text-2xl font-bold text-gray-900 mt-0.5">
              {overviewLoading && !overview
                ? '...'
                : formatNumber(overview?.Total_Tenants)}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5 truncate">
              {overview
                ? `${formatNumber(overview.Active_Tenants)} Active${overview.Unmapped_Tenants > 0
                  ? ` • ${formatNumber(overview.Unmapped_Tenants)} Unmapped`
                  : ''
                }`
                : 'Loading tenant totals'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-gray-500">
              Allocated Users
            </div>
            <div className="text-2xl font-bold text-gray-900 mt-0.5">
              {overviewLoading && !overview
                ? '...'
                : formatNumber(overview?.Total_Allocated_Users)}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5 truncate">
              {overview && overview.Unavailable_Subscriptions > 0
                ? `${formatNumber(overview.Unavailable_Subscriptions)} tenants without a subscription`
                : overviewLoading && !overview ? 'Loading allocations' : null}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-sky-50 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5 text-sky-600" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-gray-500">
              {overview?.Total_Storage_Used !== null &&
                overview?.Total_Storage_Used !== undefined
                ? 'Total Storage Used'
                : 'Allocated Storage'}
            </div>
            <div className="text-2xl font-bold text-gray-900 mt-0.5">
              {overviewLoading && !overview
                ? '...'
                : formatStorageGb(
                  overview?.Total_Storage_Used ?? overview?.Total_Allocated_Storage
                )}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5 truncate">
              {overview
                ? overview.Total_Storage_Used !== null &&
                  overview.Total_Storage_Used !== undefined
                  ? `Quota: ${formatStorageGb(overview.Total_Allocated_Storage)}`
                  : `Across ${formatNumber(overview.Total_Tenants - overview.Unavailable_Subscriptions)} tenants with subscriptions`
                : 'Loading storage quota'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5 text-amber-600" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-gray-500">Average CPU Usage</div>
            <div className="text-2xl font-bold text-gray-900 mt-0.5">
              {overviewLoading && !overview
                ? '...'
                : formatPercent(
                  overview?.Compute_Usage ?? overview?.Average_CPU_Usage,
                  '—'
                )}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5 truncate">
              {overview
                ? [
                  overview.Average_Memory_Usage != null
                    ? `Mem: ${formatPercent(overview.Average_Memory_Usage)}`
                    : null,
                  overview.Average_Disk_Usage != null
                    ? `Disk: ${formatPercent(overview.Average_Disk_Usage)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' • ') || 'Live host telemetry'
                : 'Loading host metrics'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-pink-50 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5 text-pink-600" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-gray-500">API Calls (This Month)</div>
            <div className="text-2xl font-bold text-gray-900 mt-0.5">
              {overviewLoading && !overview
                ? '...'
                : formatNumber(overview?.API_Calls_This_Month)}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5 truncate">
              {overview
                ? [
                  overview.API_Success_Rate != null
                    ? `Success: ${formatPercent(overview.API_Success_Rate)}`
                    : null,
                  overview.Average_Response_Time_ms != null
                    ? `Avg: ${formatMs(overview.Average_Response_Time_ms)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' • ') || 'API metrics unavailable'
                : 'Loading API traffic'}
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs with clear active state */}
      <nav
        aria-label="Usage analytics sections"
        className="flex items-center gap-1.5 border-b border-gray-200 overflow-x-auto pb-0"
      >
        {USAGE_TABS.map(({ label, path }) => {
          const isActive = activeSubTab === label;
          return (
            <Link
              key={path}
              href={path}
              scroll={false}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm whitespace-nowrap border-b-2 rounded-t-lg transition-all cursor-pointer shrink-0 ${isActive
                  ? 'border-[#6222cc] bg-white text-[#6222cc] font-semibold shadow-2xs'
                  : 'border-transparent text-gray-500 font-medium hover:text-gray-900 hover:bg-white/60'
                }`}
            >
              {TAB_ICONS[label]}
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Active Tab Content */}
      {activeSubTab === 'Overview' && (
        <OverviewTab
          overview={overview}
          overviewLoading={overviewLoading}
          overviewError={overviewError}
          onRetryOverview={() => loadOverview(true)}
          products={products}
          onNavigateTab={(tab) => {
            const destination = USAGE_TABS.find(({ label }) => label === tab);
            if (destination) router.push(destination.path, { scroll: false });
          }}
          onRegisterExport={registerExporter}
          refreshSignal={refreshSignal}
        />
      )}

      {activeSubTab === 'Product Usage' && (
        <ProductUsageTab
          products={products}
          onRegisterExport={registerExporter}
          refreshSignal={refreshSignal}
        />
      )}

      {activeSubTab === 'Tenant Usage' && (
        <TenantUsageTab
          products={products}
          onRegisterExport={registerExporter}
          refreshSignal={refreshSignal}
        />
      )}

      {/* {activeSubTab === 'User Activity' && (
        <UserActivityTab
          products={products}
          onRegisterExport={registerExporter}
          refreshSignal={refreshSignal}
        />
      )} */}

      {activeSubTab === 'Resource Usage' && (
        <ResourceUsageTab
          onRegisterExport={registerExporter}
          refreshSignal={refreshSignal}
        />
      )}

      {activeSubTab === 'API Usage' && (
        <ApiUsageTab
          products={products}
          onRegisterExport={registerExporter}
          refreshSignal={refreshSignal}
        />
      )}

      {/* Subtle Telemetry Scope Footer */}
      {overview && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-gray-500 pt-2">
          <span className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#6222cc]" />
            API telemetry scope: <strong className="text-gray-700">
              {overview.API_Metric_Scope === 'All_Products' ? 'Products reporting telemetry' : overview.API_Metric_Scope}
            </strong>{' '}
            • Period Start: {formatDateTime(overview.API_Period_Start)}
          </span>
          <span>
            Active Products: {formatNumber(overview.Active_Products)} /{' '}
            {formatNumber(overview.Total_Products)} • Unavailable Subscriptions:{' '}
            {formatNumber(overview.Unavailable_Subscriptions)}
          </span>
        </div>
      )}
    </div>
  );
}

export default UsageScreen;
