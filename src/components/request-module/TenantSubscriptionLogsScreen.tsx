'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Loader2,
  RefreshCw,
  ScrollText,
  Search,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGetTenantSubscriptionLogsQuery } from '@/service/api/superAdminService';
import { cn } from '@/lib/utils';
import {
  requestCardClass,
  RequestModuleHeader,
  RequestPagination,
  requestTableClass,
} from './RequestModuleShared';

const ITEMS_PER_PAGE = 10;

const STATUS_BADGE_MAP: Record<string, string> = {
  SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  SKIPPED: 'bg-amber-50 text-amber-700 border-amber-200',
};

function formatTimestamp(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TenantSubscriptionLogsScreen() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      limit: 200,
    }),
    [debouncedSearch, statusFilter],
  );

  const { data, isLoading, isFetching, isError, refetch } =
    useGetTenantSubscriptionLogsQuery(queryParams);

  const rows = useMemo(
    () => (Array.isArray(data?.results) ? data.results : []),
    [data],
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return rows.slice(start, start + ITEMS_PER_PAGE);
  }, [rows, safePage]);

  return (
    <div className="space-y-5 pb-10">
      <RequestModuleHeader
        title="Tenant Subscription Logs"
        subtitle="View tenant subscription sync logs across customers and domains."
        breadcrumb="Tenant Subscription Logs"
        icon={ScrollText}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 text-xs"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', isFetching && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      <div className={requestCardClass}>
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by domain, subscription ID, remote ID, or error..."
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by status"
              className="h-9 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20 focus:border-[#6222cc]"
            >
              <option value="">All Statuses</option>
              <option value="SUCCESS">Success</option>
              <option value="FAILED">Failed</option>
              <option value="SKIPPED">Skipped</option>
            </select>

            <Badge
              variant="secondary"
              className="bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-medium whitespace-nowrap"
            >
              {data?.count ?? rows.length} Logs
            </Badge>
          </div>
        </div>

        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#6222cc]" />
            <span>Loading tenant subscription logs...</span>
          </div>
        ) : isError ? (
          <div className="py-14 px-4 flex flex-col items-center justify-center gap-2 text-center">
            <AlertCircle className="h-6 w-6 text-rose-500" />
            <p className="text-sm font-semibold text-slate-800">
              Failed to load tenant subscription logs
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="mt-1 h-8 text-xs"
            >
              Retry
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No tenant subscription logs found.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className={requestTableClass}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Tenant</th>
                    <th>Domain</th>
                    <th>Subscription</th>
                    <th>Remote ID</th>
                    <th>Action</th>
                    <th>Status</th>
                    <th>HTTP</th>
                    <th className="text-right">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="whitespace-nowrap text-slate-600">
                        {formatTimestamp(row.created_at)}
                      </td>
                      <td>
                        <div className="font-semibold text-slate-900">
                          {row.tenant_name || '—'}
                        </div>
                        {row.tenant_code && (
                          <div className="text-[11px] text-slate-500">{row.tenant_code}</div>
                        )}
                      </td>
                      <td className="text-slate-700 whitespace-nowrap">
                        {row.tenant_domain || '—'}
                      </td>
                      <td className="font-medium text-slate-800 whitespace-nowrap">
                        {row.subscription_code || '—'}
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="text-slate-800 font-medium">
                          {row.remote_tenant_subscription_id || '—'}
                        </div>
                        {row.remote_id !== null && row.remote_id !== undefined && (
                          <div className="text-[11px] text-slate-500">ID: {row.remote_id}</div>
                        )}
                      </td>
                      <td className="capitalize text-slate-700 whitespace-nowrap">
                        {row.action || '—'}
                      </td>
                      <td className="whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[11px] font-semibold',
                            STATUS_BADGE_MAP[row.status] ||
                              'bg-slate-50 text-slate-700 border-slate-200',
                          )}
                        >
                          {row.status || '—'}
                        </Badge>
                      </td>
                      <td className="text-slate-600 whitespace-nowrap">
                        {row.http_status ?? '—'}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedLog(row)}
                          className="h-8 px-2.5 text-xs text-[#6222cc] hover:bg-purple-50 hover:text-[#6222cc]"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <RequestPagination
              totalRecords={rows.length}
              currentPage={safePage}
              totalPages={totalPages}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>

      {selectedLog && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Log #{selectedLog.id} — {selectedLog.tenant_domain || selectedLog.subscription_code || 'Details'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatTimestamp(selectedLog.created_at)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedLog(null)}
                aria-label="Close details"
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                <div>
                  <span className="text-slate-500">Status</span>
                  <div className="mt-1">
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[11px] font-semibold',
                        STATUS_BADGE_MAP[selectedLog.status] ||
                          'bg-slate-50 text-slate-700 border-slate-200',
                      )}
                    >
                      {selectedLog.status}
                    </Badge>
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Action / HTTP</span>
                  <div className="font-semibold text-slate-800 mt-1 capitalize">
                    {selectedLog.action} / {selectedLog.http_status ?? '—'}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500">Target URL</span>
                  <div className="font-mono text-[11px] text-slate-800 break-all mt-0.5">
                    {selectedLog.target_url || '—'}
                  </div>
                </div>
                {selectedLog.error_message && (
                  <div className="sm:col-span-2">
                    <span className="text-rose-600 font-medium">Error Message</span>
                    <div className="mt-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 p-2.5 break-words">
                      {selectedLog.error_message}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div className="font-semibold text-slate-800 mb-1.5">Request Payload</div>
                <pre className="rounded-xl bg-slate-950 text-slate-100 p-3 text-[11px] overflow-x-auto max-h-56">
                  {JSON.stringify(selectedLog.request_payload ?? {}, null, 2)}
                </pre>
              </div>

              <div>
                <div className="font-semibold text-slate-800 mb-1.5">Response Body</div>
                <pre className="rounded-xl bg-slate-950 text-slate-100 p-3 text-[11px] overflow-x-auto max-h-56">
                  {JSON.stringify(selectedLog.response_body ?? {}, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
