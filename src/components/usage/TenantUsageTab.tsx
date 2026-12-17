'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  Filter,
  Globe,
  PauseCircle,
  Search,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  getProductBadgeStyle,
  getStatusBadgeStyle,
} from '@/components/Purchase & Activation/purchaseActivationUtils';
import {
  getTenantUsageOverview,
  TenantStatusFilter,
  TenantUsageDetailItem,
  TenantUsageOverviewResponse,
} from '@/service/api/usageApi';
import {
  MonitoringStatusBadge,
  PaginationBar,
  ProductOption,
  UsageEmptyState,
  UsageErrorState,
  UsageLoadingState,
} from './UsageShared';
import {
  exportRowsToCsv,
  formatCompactNumber,
  formatMs,
  formatNumber,
  formatPercent,
  formatStorageGb,
} from './usageUtils';

interface TenantUsageTabProps {
  products: ProductOption[];
  onRegisterExport: (exporter: (() => void) | null) => void;
  refreshSignal: number;
}

const PAGE_SIZE = 10;

/**
 * Tenant Usage tab powered by `GET superadmin/TenantUsageOverview/`.
 * Uses compact status ribbon and 7-row pagination so all controls fit cleanly on screen.
 */
export function TenantUsageTab({
  products,
  onRegisterExport,
  refreshSignal,
}: TenantUsageTabProps) {
  const [selectedProduct, setSelectedProduct] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<TenantStatusFilter | ''>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');

  const [data, setData] = useState<TenantUsageOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedTenant, setSelectedTenant] = useState<TenantUsageDetailItem | null>(null);

  const loadData = useCallback(
    async (force = false, isCancelled?: () => boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = await getTenantUsageOverview(
          {
            Product_Id: selectedProduct !== 'all' ? selectedProduct : undefined,
            status: selectedStatus,
            search: appliedSearch,
          },
          { force }
        );
        if (res.Status !== 'Success' || !Array.isArray(res.Tenant_Details)) {
          throw new Error('The API returned an invalid Tenant Usage response.');
        }
        if (!isCancelled?.()) {
          setData(res);
          setCurrentPage(1);
          setSelectedTenant(null);
        }
      } catch (err) {
        if (!isCancelled?.()) {
          setError(
            err instanceof Error ? err.message : 'Failed to load Tenant Usage overview.'
          );
        }
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    [selectedProduct, selectedStatus, appliedSearch]
  );

  useEffect(() => {
    let cancelled = false;
    loadData(false, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadData, refreshSignal]);

  const tenants = useMemo(() => data?.Tenant_Details ?? [], [data]);
  const paginatedTenants = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(tenants.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return tenants.slice(start, start + PAGE_SIZE);
  }, [tenants, currentPage]);

  const hasTelemetryColumn = useMemo(
    () =>
      tenants.some(
        (t) =>
          t.Total_API_Requests != null ||
          t.Active_Users != null ||
          t.Storage_Used != null
      ),
    [tenants]
  );

  useEffect(() => {
    if (loading || error || tenants.length === 0) return;
    onRegisterExport(() => {
      exportRowsToCsv(
        `superadmin-tenant-usage-${new Date().toISOString().slice(0, 10)}.csv`,
        [
          'Instance ID',
          'Tenant ID',
          'Tenant Name',
          'Domain Name',
          'Customer ID',
          'Product ID',
          'Product Name',
          'Subscription ID',
          'Subscription Status',
          'Plan Name',
          'Base Users',
          'Additional Users',
          'Allocated Users',
          'Base Storage (GB)',
          'Additional Storage (GB)',
          'Allocated Storage (GB)',
          'Active Users',
          'Storage Used (GB)',
          'Total API Requests',
          'Failed API Requests',
          'Error Rate (%)',
          'Avg Response Time (ms)',
          'Monitoring Status',
          'Tenant Status',
        ],
        tenants.map((t) => [
          t.id,
          t.Tenant_Id,
          t.Tenant_Name,
          t.Domain_Name,
          t.Customer_Id ?? '',
          t.Product_Id,
          t.Product_Name,
          t.Subscription_Id ?? '',
          t.Subscription_Status ?? 'N/A',
          t.Plan_Name ?? 'N/A',
          t.Base_Users ?? 'N/A',
          t.Additional_Users ?? 'N/A',
          t.Allocated_Users ?? 'N/A',
          t.Base_Storage ?? 'N/A',
          t.Additional_Storage ?? 'N/A',
          t.Allocated_Storage ?? 'N/A',
          t.Active_Users ?? 'N/A',
          t.Storage_Used ?? 'N/A',
          t.Total_API_Requests ?? 'N/A',
          t.Failed_API_Requests ?? 'N/A',
          t.Error_Rate ?? 'N/A',
          t.Average_Response_Time_ms ?? 'N/A',
          t.Monitoring_Status,
          t.Tenant_Status,
        ])
      );
    });
    return () => onRegisterExport(null);
  }, [onRegisterExport, tenants, loading, error]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleReset = () => {
    setSelectedProduct('all');
    setSelectedStatus('');
    setSearchInput('');
    setAppliedSearch('');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleApply}
        className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-sm"
      >
        <div className="flex flex-wrap xl:flex-nowrap items-end gap-3">
          <div className="w-full sm:flex-1 min-w-[200px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Search Tenants
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tenant name or domain..."
                className="w-full h-9 rounded-lg border border-gray-200 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
              />
            </div>
          </div>

          <div className="w-full sm:w-[calc(50%-6px)] lg:flex-1 min-w-[175px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Product
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => {
                setSelectedProduct(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 pr-7 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="all">All Products</option>
              {products.map((p) => (
                <option key={p.Product_Id} value={p.Product_Id}>
                  {p.Product_Name} ({p.Product_Id})
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-[calc(50%-6px)] lg:flex-1 min-w-[165px]">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Tenant Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value as TenantStatusFilter | '');
                setCurrentPage(1);
              }}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 pr-7 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <Button
              type="submit"
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white h-9 px-4 flex-1 sm:flex-initial"
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              Apply Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="h-9 px-3.5 border-gray-200 text-gray-600"
            >
              Reset
            </Button>
          </div>
        </div>
      </form>

      {loading ? (
        <UsageLoadingState rows={2} />
      ) : error ? (
        <UsageErrorState
          title="Tenant Usage failed to load"
          message={error}
          onRetry={() => loadData(true)}
        />
      ) : data ? (
        <>
          <div className="bg-white rounded-xl border border-gray-200 px-4 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Building2 className="w-4 h-4 text-[#6222cc]" />
                <strong className="text-gray-900">{formatNumber(data.Total_Tenants)}</strong>{' '}
                {selectedStatus ? 'Tenants before status filter' : 'Total Tenants'}
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <strong>{formatNumber(data.Active_Tenants)}</strong> Active
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <XCircle className="w-4 h-4" />
                <strong>{formatNumber(data.Inactive_Tenants)}</strong> Inactive
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-rose-600">
                <PauseCircle className="w-4 h-4" />
                <strong>{formatNumber(data.Suspended_Tenants)}</strong> Suspended
              </span>
            </div>
            {selectedStatus && (
              <span className="text-gray-500 font-medium">
                {formatNumber(data.Filtered_Count)} matching tenants
              </span>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {paginatedTenants.length === 0 ? (
              <UsageEmptyState
                title="No matching tenants"
                description="Try adjusting the product, status, or search term filters."
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                        <th className="py-2.5 px-4">Tenant</th>
                        <th className="py-2.5 px-4">Product</th>
                        <th className="py-2.5 px-4">Subscription & Plan</th>
                        <th className="py-2.5 px-4 text-right">Allocated Users</th>
                        <th className="py-2.5 px-4 text-right">Allocated Storage</th>
                        {hasTelemetryColumn && <th className="py-2.5 px-4">Telemetry</th>}
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4 text-center">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs">
                      {paginatedTenants.map((tenant) => (
                        <tr
                          key={`${tenant.id}-${tenant.Tenant_Id}`}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-gray-900">{tenant.Tenant_Name}</div>
                            <div className="text-[11px] text-[#6222cc] font-mono">
                              {tenant.Tenant_Id} • #{tenant.id}
                            </div>
                            <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                              <Globe className="w-3 h-3" /> {tenant.Domain_Name || 'N/A'}
                            </div>
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${getProductBadgeStyle(
                                tenant.Product_Name || tenant.Product_Id || ''
                              )}`}
                            >
                              {tenant.Product_Name || tenant.Product_Id || 'Unmapped'}
                            </span>
                            <div className="text-[11px] text-gray-500 font-mono mt-0.5">
                              {tenant.Product_Id}
                            </div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-gray-900">
                              {tenant.Plan_Name || (tenant.Subscription_Id == null ? 'No subscription' : 'No plan recorded')}
                            </div>
                            <div className="text-[11px] text-gray-500">
                              {tenant.Subscription_Id != null
                                ? `Sub #${tenant.Subscription_Id} • ${
                                    tenant.Subscription_Status || 'Unknown'
                                  }`
                                : `Cust #${tenant.Customer_Id ?? 'N/A'}`}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="font-semibold text-gray-900">
                              {formatNumber(tenant.Allocated_Users)}
                            </div>
                            {tenant.Base_Users != null && tenant.Additional_Users != null && (
                              <div className="text-[11px] text-gray-500">
                                {formatNumber(tenant.Base_Users)} base + {formatNumber(tenant.Additional_Users)} add-on
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="font-semibold text-gray-900">
                              {formatStorageGb(tenant.Allocated_Storage)}
                            </div>
                            {tenant.Base_Storage != null && tenant.Additional_Storage != null && (
                              <div className="text-[11px] text-gray-500">
                                {formatStorageGb(tenant.Base_Storage)} base + {formatStorageGb(tenant.Additional_Storage)} add-on
                              </div>
                            )}
                          </td>
                          {hasTelemetryColumn && (
                            <td className="py-2.5 px-4">
                              <MonitoringStatusBadge status={tenant.Monitoring_Status} />
                              {tenant.Total_API_Requests != null && (
                                <div className="text-[11px] text-gray-500 mt-0.5">
                                  API: {formatCompactNumber(tenant.Total_API_Requests)}
                                </div>
                              )}
                            </td>
                          )}
                          <td className="py-2.5 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeStyle(
                                tenant.Tenant_Status
                              )}`}
                            >
                              {tenant.Tenant_Status}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedTenant(tenant)}
                              className="p-1.5 rounded-md text-gray-500 hover:text-[#6222cc] hover:bg-[#6222cc]/10 transition-colors"
                              aria-label={`View details for ${tenant.Tenant_Name || tenant.Tenant_Id || tenant.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  totalItems={tenants.length}
                  pageSize={PAGE_SIZE}
                  currentPage={currentPage}
                  onPageChange={setCurrentPage}
                  itemLabel="tenants"
                />
              </>
            )}
          </div>
        </>
      ) : null}

      <Dialog
        open={Boolean(selectedTenant)}
        onOpenChange={(open) => {
          if (!open) setSelectedTenant(null);
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedTenant?.Tenant_Name || 'Tenant Detail'}</DialogTitle>
            <DialogDescription>
              Instance #{selectedTenant?.id} • Tenant ID {selectedTenant?.Tenant_Id}
            </DialogDescription>
          </DialogHeader>
          {selectedTenant && (
            <div className="grid grid-cols-2 gap-3 text-xs mt-2">
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Product</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  {selectedTenant.Product_Name || selectedTenant.Product_Id || 'Unmapped'}
                  {selectedTenant.Product_Name && selectedTenant.Product_Id && ` (${selectedTenant.Product_Id})`}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Domain</div>
                <div className="font-semibold text-gray-900 mt-0.5 break-all">
                  {selectedTenant.Domain_Name || 'N/A'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Customer / Subscription</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  Customer #{selectedTenant.Customer_Id ?? 'N/A'} • Sub #
                  {selectedTenant.Subscription_Id ?? 'N/A'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Plan & Subscription Status</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  {selectedTenant.Plan_Name || 'No plan recorded'}
                  {selectedTenant.Subscription_Status
                    ? ` · ${selectedTenant.Subscription_Status}`
                    : selectedTenant.Subscription_Id == null ? ' · No subscription' : ''}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Allocated Users</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  {formatNumber(selectedTenant.Allocated_Users)}
                  {selectedTenant.Base_Users != null && selectedTenant.Additional_Users != null &&
                    ` (${formatNumber(selectedTenant.Base_Users)} base + ${formatNumber(selectedTenant.Additional_Users)} add-on)`}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-gray-500">Allocated Storage</div>
                <div className="font-semibold text-gray-900 mt-0.5">
                  {formatStorageGb(selectedTenant.Allocated_Storage)}
                  {selectedTenant.Base_Storage != null && selectedTenant.Additional_Storage != null &&
                    ` (${formatStorageGb(selectedTenant.Base_Storage)} base + ${formatStorageGb(selectedTenant.Additional_Storage)} add-on)`}
                </div>
              </div>
              {(selectedTenant.Active_Users != null ||
                selectedTenant.Storage_Used != null ||
                selectedTenant.Error_Rate != null ||
                selectedTenant.Average_Response_Time_ms != null) && (
                <div className="p-3 rounded-lg bg-slate-50 col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {selectedTenant.Active_Users != null && (
                    <div>
                      <div className="text-gray-500">Active Users</div>
                      <div className="font-semibold text-gray-900">
                        {formatNumber(selectedTenant.Active_Users)}
                      </div>
                    </div>
                  )}
                  {selectedTenant.Storage_Used != null && (
                    <div>
                      <div className="text-gray-500">Storage Used</div>
                      <div className="font-semibold text-gray-900">
                        {formatStorageGb(selectedTenant.Storage_Used)}
                      </div>
                    </div>
                  )}
                  {selectedTenant.Error_Rate != null && (
                    <div>
                      <div className="text-gray-500">Error Rate</div>
                      <div className="font-semibold text-gray-900">
                        {formatPercent(selectedTenant.Error_Rate)}
                      </div>
                    </div>
                  )}
                  {selectedTenant.Average_Response_Time_ms != null && (
                    <div>
                      <div className="text-gray-500">Avg Latency</div>
                      <div className="font-semibold text-gray-900">
                        {formatMs(selectedTenant.Average_Response_Time_ms)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
