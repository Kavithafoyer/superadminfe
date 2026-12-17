'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Cpu,
  HardDrive,
  MemoryStick,
  RefreshCw,
  Search,
  Server,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import {
  getResourceUsageOverview,
  ResourceUsageOverviewResponse,
} from '@/service/api/usageApi';
import {
  MonitoringStatusBadge,
  PaginationBar,
  ResourceMeterBar,
  SectionPillTabs,
  UsageEmptyState,
  UsageErrorState,
  UsageLoadingState,
} from './UsageShared';
import { exportRowsToCsv, formatNumber, formatPercent } from './usageUtils';

interface ResourceUsageTabProps {
  onRegisterExport: (exporter: (() => void) | null) => void;
  refreshSignal: number;
}

type ResourceSection = 'servers' | 'cluster';
const PAGE_SIZE = 7;

/**
 * Resource Usage tab powered by `GET superadmin/ResourceUsageOverview/`.
 * Uses compact cluster summary ribbon + section pills so server table and chart fit cleanly without page scrolling.
 */
export function ResourceUsageTab({
  onRegisterExport,
  refreshSignal,
}: ResourceUsageTabProps) {
  const [data, setData] = useState<ResourceUsageOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [serverSearch, setServerSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeSection, setActiveSection] = useState<ResourceSection>('servers');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const loadData = useCallback(
    async (force = false, isCancelled?: () => boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = await getResourceUsageOverview({ force });
        if (!isCancelled?.()) {
          setData(res);
          setCurrentPage(1);
        }
      } catch (err) {
        if (!isCancelled?.()) {
          setError(
            err instanceof Error
              ? err.message
              : 'Resource telemetry is currently unavailable.'
          );
        }
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    loadData(false, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadData, refreshSignal]);

  const filteredServers = useMemo(() => {
    const list = data?.Server_Details ?? [];
    return list.filter((s) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (s.Status || '').toLowerCase() === statusFilter.toLowerCase();
      const q = serverSearch.trim().toLowerCase();
      const matchesQuery =
        !q || (s.Server_Name || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [data, serverSearch, statusFilter]);

  const paginatedServers = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredServers.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredServers.slice(start, start + PAGE_SIZE);
  }, [filteredServers, currentPage]);

  useEffect(() => {
    onRegisterExport(() => {
      exportRowsToCsv(
        `superadmin-resource-usage-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Server Name', 'Status', 'CPU Usage (%)', 'Memory Usage (%)', 'Disk Usage (%)'],
        filteredServers.map((s) => [
          s.Server_Name,
          s.Status,
          s.CPU_Usage ?? 'N/A',
          s.Memory_Usage ?? 'N/A',
          s.Disk_Usage ?? 'N/A',
        ])
      );
    });
    return () => onRegisterExport(null);
  }, [onRegisterExport, filteredServers]);

  const chartData = useMemo(
    () =>
      filteredServers.map((s) => ({
        Server: s.Server_Name,
        CPU: s.CPU_Usage,
        Memory: s.Memory_Usage,
        Disk: s.Disk_Usage,
      })),
    [filteredServers]
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Filter Host / Instance
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={serverSearch}
                onChange={(e) => {
                  setServerSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search server name or IP..."
                className="w-full h-9 rounded-lg border border-gray-200 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Node Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="all">All Statuses</option>
              <option value="Up">Up</option>
              <option value="Down">Down</option>
              <option value="Unknown">Unknown</option>
            </select>
          </div>
        </div>

        <Button
          type="button"
          onClick={() => loadData(true)}
          className="bg-[#6222cc] hover:bg-[#521bb0] text-white h-9 px-4 shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Refresh Telemetry
        </Button>
      </div>

      {loading ? (
        <UsageLoadingState rows={2} />
      ) : error ? (
        <UsageErrorState
          title="Prometheus Resource Telemetry Unavailable"
          message={error}
          onRetry={() => loadData(true)}
        />
      ) : data ? (
        <>
          <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Server className="w-4 h-4 text-[#6222cc]" />
                <strong className="text-gray-900">{formatNumber(data.Total_Servers)}</strong>{' '}
                Servers ({formatNumber(data.Active_Servers)} Up)
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <Cpu className="w-4 h-4 text-blue-600" />
                Avg CPU:{' '}
                <strong className="text-gray-900">
                  {formatPercent(data.Average_CPU_Usage, '—')}
                </strong>
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <MemoryStick className="w-4 h-4 text-emerald-600" />
                Avg Memory:{' '}
                <strong className="text-gray-900">
                  {formatPercent(data.Average_Memory_Usage, '—')}
                </strong>
              </span>
              <span className="text-gray-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                <HardDrive className="w-4 h-4 text-amber-600" />
                Avg Disk:{' '}
                <strong className="text-gray-900">
                  {formatPercent(data.Average_Disk_Usage, '—')}
                </strong>
              </span>
            </div>

            <SectionPillTabs<ResourceSection>
              value={activeSection}
              onChange={setActiveSection}
              options={[
                {
                  id: 'servers',
                  label: 'Server Health Table',
                  count: filteredServers.length,
                },
                { id: 'cluster', label: 'Cluster Chart & Averages' },
              ]}
            />
          </div>

          {activeSection === 'servers' && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Server Health & Saturation Table
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Live host telemetry per scraped Prometheus target
                  </p>
                </div>
                <span className="text-xs font-medium text-gray-500">
                  {formatNumber(filteredServers.length)} nodes
                </span>
              </div>

              {paginatedServers.length === 0 ? (
                <UsageEmptyState
                  title="No server telemetry targets found"
                  description="Ensure Prometheus node_exporter targets are configured and online."
                />
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                          <th className="py-2.5 px-4">Server Target</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4 w-48">CPU Usage</th>
                          <th className="py-2.5 px-4 w-48">Memory Usage</th>
                          <th className="py-2.5 px-4 w-48">Disk Usage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs">
                        {paginatedServers.map((srv) => (
                          <tr key={srv.Server_Name} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-4 font-mono font-semibold text-gray-900">
                              {srv.Server_Name}
                            </td>
                            <td className="py-2.5 px-4">
                              <MonitoringStatusBadge status={srv.Status} />
                            </td>
                            <td className="py-2.5 px-4">
                              <ResourceMeterBar label="" percentage={srv.CPU_Usage} />
                            </td>
                            <td className="py-2.5 px-4">
                              <ResourceMeterBar label="" percentage={srv.Memory_Usage} />
                            </td>
                            <td className="py-2.5 px-4">
                              <ResourceMeterBar label="" percentage={srv.Disk_Usage} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredServers.length > PAGE_SIZE && (
                    <PaginationBar
                      totalItems={filteredServers.length}
                      pageSize={PAGE_SIZE}
                      currentPage={currentPage}
                      onPageChange={setCurrentPage}
                      itemLabel="servers"
                    />
                  )}
                </>
              )}
            </div>
          )}

          {activeSection === 'cluster' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-4 bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-1">
                    Cluster Utilization Averages
                  </h3>
                  <p className="text-xs text-gray-500 mb-4">
                    Aggregate resource saturation reported by node exporters
                  </p>
                  <div className="space-y-4">
                    <ResourceMeterBar label="Average CPU" percentage={data.Average_CPU_Usage} />
                    <ResourceMeterBar
                      label="Average Memory"
                      percentage={data.Average_Memory_Usage}
                    />
                    <ResourceMeterBar
                      label="Average Disk"
                      percentage={data.Average_Disk_Usage}
                    />
                  </div>
                </div>
                <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                  <span>Active Targets</span>
                  <span className="font-semibold text-gray-900">
                    {formatNumber(data.Active_Servers)} / {formatNumber(data.Total_Servers)}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Per-Server Resource Comparison
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    CPU, Memory, and Disk saturation (%) per exporter target
                  </p>
                </div>
                {chartData.length === 0 ? (
                  <UsageEmptyState
                    title="No servers reported"
                    description="No node_exporter or server scrape targets matched your filter."
                  />
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis
                          dataKey="Server"
                          interval={0}
                          tick={{ fontSize: 11, fill: '#64748b' }}
                        />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip
                          formatter={(val) => [formatPercent(typeof val === 'number' ? val : null), 'Usage']}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="CPU" fill="#6222cc" maxBarSize={36} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Memory" fill="#2563eb" maxBarSize={36} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Disk" fill="#d97706" maxBarSize={36} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
