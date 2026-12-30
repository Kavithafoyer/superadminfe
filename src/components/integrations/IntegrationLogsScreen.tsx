'use client';

import Link from 'next/link';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Braces,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Eye,
  FileText,
  KeyRound,
  Plug,
  RefreshCw,
  Search,
  Settings,
  Webhook,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useIntLogListQuery } from '@/service/api/integrationManagementApi';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import {
  BrandAvatar,
  HeaderTabItem,
  IntegrationPageHeader,
  StatusPill,
  ToggleSwitch,
} from './IntegrationShared';

type LogsMainTab =
  | 'integrations'
  | 'api-keys'
  | 'webhooks'
  | 'logs'
  | 'sync-jobs'
  | 'settings';

const MAIN_TABS: HeaderTabItem<LogsMainTab>[] = [
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'api-keys', label: 'API Keys', icon: KeyRound },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'logs', label: 'Logs', icon: FileText },
  { id: 'sync-jobs', label: 'Sync Jobs', icon: RefreshCw },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface DetailedLogRecord {
  id: string;
  dateTime: string;
  integration: string;
  brandKey: string;
  logType: 'API Call' | 'Webhook' | 'Sync';
  endpoint: string;
  method: 'POST' | 'GET';
  status: 'Success' | 'Failed' | 'In Progress';
  responseTimeMs: number;
  message: string;
  requestId: string;
  payload: Record<string, unknown>;
}

const LOG_TYPE_STYLES: Record<DetailedLogRecord['logType'], string> = {
  'API Call': 'bg-purple-50 text-[#6222cc] border-purple-200',
  Webhook: 'bg-sky-50 text-sky-700 border-sky-200',
  Sync: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function IntegrationLogsScreen() {
  const { selectedTenant } = usePlatformTenants();
  const [activeTab, setActiveTab] = useState<LogsMainTab>('logs');
  const [logTypeFilter, setLogTypeFilter] = useState('All Logs');
  const [integrationFilter, setIntegrationFilter] = useState('All Integrations');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [dateRange, setDateRange] = useState('Last 30 Days');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [inspectLog, setInspectLog] = useState<{
    record: DetailedLogRecord;
    mode: 'details' | 'json';
  } | null>(null);
  const [retentionDays, setRetentionDays] = useState('90');
  const [maskPii, setMaskPii] = useState(true);

  const { data: apiLogsData } = useIntLogListQuery({ page: 1, page_size: 100 });

  const allLogs: DetailedLogRecord[] = useMemo(() => {
    const rawList: any[] = Array.isArray(apiLogsData)
      ? apiLogsData
      : Array.isArray((apiLogsData as any)?.results)
      ? (apiLogsData as any).results
      : Array.isArray((apiLogsData as any)?.data)
      ? (apiLogsData as any).data
      : [];
    return rawList.map((item: any, idx: number) => ({
      id: String(item.id ?? idx),
      dateTime: item.Created_Date
        ? new Date(item.Created_Date).toLocaleString()
        : item.Timestamp || '-',
      integration: item.Integration_Name || item.Provider_Name || item.Source || 'Integration',
      brandKey: String(item.Integration_Name || item.Provider_Name || item.Source || 'webhook').toLowerCase().replace(/\s+/g, ''),
      logType: (['Webhook', 'Sync', 'Connection Test', 'Auth'].includes(item.Log_Type) ? item.Log_Type : 'API Call') as DetailedLogRecord['logType'],
      endpoint: item.Endpoint_Or_Event || item.Endpoint || item.Action || '-',
      method: (item.Method === 'GET' ? 'GET' : 'POST') as DetailedLogRecord['method'],
      status: (item.Status === 'Failed' || item.Status === 'In Progress' ? item.Status : 'Success') as DetailedLogRecord['status'],
      responseTimeMs: Number(item.Response_Time_Ms ?? 0),
      message: item.Message || item.Details || '-',
      requestId: item.Request_Id || `req_${item.id ?? idx}`,
      payload:
        item.Request_Metadata || item.Response_Metadata
          ? { request: item.Request_Metadata, response: item.Response_Metadata }
          : item.Payload && typeof item.Payload === 'object'
          ? item.Payload
          : { tenant: selectedTenant, raw: item },
    }));
  }, [apiLogsData, selectedTenant]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allLogs.filter((log) => {
      const matchesType =
        logTypeFilter === 'All Logs' || log.logType === logTypeFilter;
      const matchesIntegration =
        integrationFilter === 'All Integrations' ||
        log.integration === integrationFilter;
      const matchesStatus =
        statusFilter === 'All Status' || log.status === statusFilter;
      const matchesSearch =
        !q ||
        log.requestId.toLowerCase().includes(q) ||
        log.message.toLowerCase().includes(q) ||
        log.endpoint.toLowerCase().includes(q) ||
        log.integration.toLowerCase().includes(q);
      return matchesType && matchesIntegration && matchesStatus && matchesSearch;
    });
    return sortAsc ? [...list].reverse() : list;
  }, [allLogs, logTypeFilter, integrationFilter, statusFilter, searchQuery, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const visibleLogs = filteredLogs.slice(
    (safePage - 1) * rowsPerPage,
    safePage * rowsPerPage
  );

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={FileText}
        title="Integration Logs"
        subtitle="View and track all integration activities, API calls, webhooks, and sync events."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'logs' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-2 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-600">
                Log Type
              </Label>
              <select
                value={logTypeFilter}
                onChange={(e) => {
                  setLogTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
              >
                <option value="All Logs">All Logs</option>
                <option value="API Call">API Call</option>
                <option value="Webhook">Webhook</option>
                <option value="Sync">Sync</option>
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-600">
                Integration
              </Label>
              <select
                value={integrationFilter}
                onChange={(e) => {
                  setIntegrationFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
              >
                <option value="All Integrations">All Integrations</option>
                {Array.from(
                  new Set(allLogs.map((l) => l.integration))
                ).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-600">
                Status
              </Label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
              >
                <option value="All Status">All Status</option>
                <option value="Success">Success</option>
                <option value="Failed">Failed</option>
                <option value="In Progress">In Progress</option>
              </select>
            </div>

            <div className="lg:col-span-3 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-600">
                Date Range
              </Label>
              <Input
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="h-9 text-xs bg-white"
              />
            </div>

            <div className="lg:col-span-3 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-600">
                Search
              </Label>
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by request ID, message, or endpoint..."
                  className="pl-8 h-9 text-xs bg-white"
                />
              </div>
            </div>
          </div>

          {/* 4 Pastel KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-full bg-white shadow-2xs flex items-center justify-center text-sky-600 shrink-0">
                <Code2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-600">
                  Total Requests
                </div>
                <div className="text-2xl font-bold text-slate-900">{allLogs.length}</div>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-full bg-white shadow-2xs flex items-center justify-center text-emerald-600 shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-600">Successful</div>
                <div className="text-2xl font-bold text-slate-900">
                  {allLogs.filter((l) => l.status === 'Success').length}{' '}
                  <span className="text-xs font-semibold text-slate-600">
                    ({allLogs.length > 0 ? Math.round((allLogs.filter((l) => l.status === 'Success').length / allLogs.length) * 100) : 0}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-4 flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-full bg-white shadow-2xs flex items-center justify-center text-rose-600 shrink-0">
                <XCircle className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-600">Failed</div>
                <div className="text-2xl font-bold text-slate-900">
                  {allLogs.filter((l) => l.status === 'Failed').length}{' '}
                  <span className="text-xs font-semibold text-slate-600">
                    ({allLogs.length > 0 ? Math.round((allLogs.filter((l) => l.status === 'Failed').length / allLogs.length) * 100) : 0}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4 flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-full bg-white shadow-2xs flex items-center justify-center text-amber-600 shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-600">In Progress</div>
                <div className="text-2xl font-bold text-slate-900">
                  {allLogs.filter((l) => l.status === 'In Progress').length}{' '}
                  <span className="text-xs font-semibold text-slate-600">
                    ({allLogs.length > 0 ? Math.round((allLogs.filter((l) => l.status === 'In Progress').length / allLogs.length) * 100) : 0}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Logs Table */}
          <Card className="border-slate-200/90 shadow-xs">
            <CardContent className="pt-4 space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-purple-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-2.5 w-8">#</th>
                      <th className="py-2.5 px-2.5">
                        <button
                          type="button"
                          onClick={() => setSortAsc((s) => !s)}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                        >
                          <span>Date &amp; Time</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="py-2.5 px-2.5">Integration</th>
                      <th className="py-2.5 px-2.5">Log Type</th>
                      <th className="py-2.5 px-2.5">Endpoint / Event</th>
                      <th className="py-2.5 px-2.5">Method</th>
                      <th className="py-2.5 px-2.5">Status</th>
                      <th className="py-2.5 px-2.5">Response Time</th>
                      <th className="py-2.5 px-2.5">Message</th>
                      <th className="py-2.5 px-2.5">Request ID</th>
                      <th className="py-2.5 px-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleLogs.map((log, idx) => (
                      <tr key={log.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-2.5 text-slate-500">
                          {(safePage - 1) * rowsPerPage + idx + 1}
                        </td>
                        <td className="py-3 px-2.5 text-slate-700 whitespace-nowrap">
                          {log.dateTime}
                        </td>
                        <td className="py-3 px-2.5">
                          <div className="flex items-center gap-2">
                            <BrandAvatar brandKey={log.brandKey} size="sm" />
                            <span className="font-semibold text-slate-900 whitespace-nowrap">
                              {log.integration}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2.5">
                          <span
                            className={cn(
                              'inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium border whitespace-nowrap',
                              LOG_TYPE_STYLES[log.logType]
                            )}
                          >
                            {log.logType}
                          </span>
                        </td>
                        <td className="py-3 px-2.5 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                          {log.endpoint}
                        </td>
                        <td className="py-3 px-2.5">
                          <span className="inline-flex rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                            {log.method}
                          </span>
                        </td>
                        <td className="py-3 px-2.5">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold border whitespace-nowrap',
                              log.status === 'Success'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : log.status === 'Failed'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                            )}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-3 px-2.5 text-slate-700 whitespace-nowrap">
                          {log.responseTimeMs.toLocaleString()} ms
                        </td>
                        <td className="py-3 px-2.5 text-slate-600 max-w-[200px] truncate">
                          {log.message}
                        </td>
                        <td className="py-3 px-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {log.requestId}
                        </td>
                        <td className="py-3 px-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setInspectLog({ record: log, mode: 'details' })
                              }
                              className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                              aria-label={`View details for ${log.requestId}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setInspectLog({ record: log, mode: 'json' })
                              }
                              className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                              aria-label={`View JSON payload for ${log.requestId}`}
                            >
                              <Braces className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {visibleLogs.length === 0 && (
                      <tr>
                        <td
                          colSpan={11}
                          className="py-8 text-center text-xs text-slate-500"
                        >
                          No logs found matching your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>
                  Showing {visibleLogs.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1} -{' '}
                  {(safePage - 1) * rowsPerPage + visibleLogs.length} of{' '}
                  {filteredLogs.length} logs
                </span>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span>Rows per page:</span>
                    <select
                      value={rowsPerPage}
                      onChange={(e) => {
                        setRowsPerPage(Number(e.target.value));
                        setPage(1);
                      }}
                      className="h-7 rounded border border-input bg-white px-2 text-xs text-slate-700"
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <span className="h-7 min-w-7 px-2 inline-flex items-center justify-center rounded-md bg-[#6222cc] text-white font-semibold">
                      {safePage}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab !== 'logs' && activeTab !== 'settings' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardContent className="p-6 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
            <span>
              Viewing <strong className="text-slate-900 uppercase">{activeTab}</strong> logs ({allLogs.filter((l) =>
                activeTab === 'webhooks' ? l.logType === 'Webhook'
                  : activeTab === 'sync-jobs' ? l.logType === 'Sync'
                  : activeTab === 'api-keys' ? String(l.logType) === 'Auth' || l.endpoint.includes('APIKey')
                  : true
              ).length} matching records).
            </span>
            <div className="flex items-center gap-2">
              <Link
                href={
                  activeTab === 'integrations' ? '/integrations/registry'
                    : activeTab === 'sync-jobs' ? '/integrations/third-party-connectors'
                    : '/integrations/api-keys-webhooks'
                }
                className="inline-flex h-8 items-center rounded-md border border-purple-200 bg-[#f3eafa] px-3 text-xs font-semibold text-[#6222cc] hover:bg-purple-100"
              >
                Open {activeTab === 'integrations' ? 'Integration Registry' : activeTab === 'sync-jobs' ? 'Connectors' : 'API Keys & Webhooks'}
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setLogTypeFilter(activeTab === 'webhooks' ? 'Webhook' : activeTab === 'sync-jobs' ? 'Sync' : 'All Logs');
                  setActiveTab('logs');
                }}
              >
                View in All Logs
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'settings' && (
        <Card className="border-slate-200/90 shadow-xs max-w-2xl">
          <CardContent className="p-5 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                Log Retention Period (Days)
              </Label>
              <select
                value={retentionDays}
                onChange={(e) => setRetentionDays(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="30">30 Days</option>
                <option value="90">90 Days</option>
                <option value="180">180 Days</option>
                <option value="365">365 Days</option>
              </select>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Mask Sensitive PII in Payloads
                </div>
                <div className="text-[11px] text-slate-500">
                  Automatically redact tokens, phone numbers, and emails in stored logs.
                </div>
              </div>
              <ToggleSwitch
                checked={maskPii}
                onChange={setMaskPii}
                ariaLabel="Mask Sensitive PII"
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() => toast.success('Log retention settings saved.')}
                className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
              >
                Save Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inspect Log / JSON Modal */}
      <Dialog open={inspectLog !== null} onOpenChange={() => setInspectLog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              {inspectLog?.mode === 'json' ? (
                <Braces className="h-4 w-4 text-[#6222cc]" />
              ) : (
                <Eye className="h-4 w-4 text-[#6222cc]" />
              )}
              {inspectLog?.mode === 'json' ? 'Request Payload JSON' : 'Log Event Details'} —{' '}
              {inspectLog?.record.requestId}
            </DialogTitle>
            <DialogDescription>
              {inspectLog?.record.integration} ({inspectLog?.record.endpoint})
            </DialogDescription>
          </DialogHeader>
          {inspectLog && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 border border-slate-200">
                <div>
                  <span className="text-slate-500">Status:</span>{' '}
                  <StatusPill
                    active={inspectLog.record.status === 'Success'}
                    activeLabel={inspectLog.record.status}
                    inactiveLabel={inspectLog.record.status}
                  />
                </div>
                <div>
                  <span className="text-slate-500">Response:</span>{' '}
                  <strong>{inspectLog.record.responseTimeMs} ms</strong>
                </div>
              </div>
              <pre className="rounded-lg bg-slate-900 text-slate-100 p-3 text-[11px] overflow-x-auto">
                {JSON.stringify(inspectLog.record.payload, null, 2)}
              </pre>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
