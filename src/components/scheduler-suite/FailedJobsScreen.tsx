'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import {
  AlertOctagon,
  Server,
  AlertTriangle,
  RotateCw,
  CheckCircle2,
  Clock,
  Zap,
  Search,
  Download,
  FileText,
  Eye,
  Bug,
  Play,
  BarChart3,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import { SchedulerShell } from './SchedulerShell';
import { type FailedJobItem } from './types';

export function FailedJobsScreen() {
  const { selectedTenantId } = usePlatformTenants();
  const [rows, setRows] = useState<FailedJobItem[]>([]);
  const [selectedRow, setSelectedRow] = useState<FailedJobItem | null>(null);
  const [jobTypeFilter, setJobTypeFilter] = useState('All Job Types');
  const [queueFilter, setQueueFilter] = useState('All Queues');
  const [statusFilter, setStatusFilter] = useState('Failed');
  const [detailModal, setDetailModal] = useState<'logs' | 'error' | null>(null);

  const loadFailedJobs = async () => {
    try {
      const res = await platformConfigApi.getJobHistory(undefined, selectedTenantId ?? undefined);
      const list = Array.isArray(res) ? res : (res?.results || res?.data || []);
      const failedList = list.filter((r: any) => ['Failed', 'Retried', 'Recovered'].includes(r.Status));
      const mapped: FailedJobItem[] = failedList.map((r: any) => ({
        id: String(r.id),
        failedOn: r.Executed_On || '',
        jobName: r.Job_Name || '',
        jobType: r.Job_Type || 'System',
        queue: r.Queue || 'default',
        attempts: r.Retry_Count || '3 / 3',
        lastErrorSummary: r.Error_Message ? String(r.Error_Message).slice(0, 60) : 'Execution failed',
        status: (r.Status || 'Failed') as FailedJobItem['status'],
        duration: r.Duration || '-',
        errorDetail: r.Error_Message || 'Execution failed',
      }));
      setRows(mapped);
      setSelectedRow(mapped.length > 0 ? mapped[0] : null);
    } catch (err) {
      console.error('Failed to load failed jobs:', err);
      setRows([]);
      setSelectedRow(null);
    }
  };

  useEffect(() => {
    loadFailedJobs();
  }, [selectedTenantId]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (jobTypeFilter !== 'All Job Types' && r.jobType !== jobTypeFilter) return false;
      if (queueFilter !== 'All Queues' && r.queue !== queueFilter) return false;
      if (statusFilter !== 'All Status' && r.status !== statusFilter) return false;
      return true;
    });
  }, [rows, jobTypeFilter, queueFilter, statusFilter]);

  const handleRetry = async (item: FailedJobItem) => {
    try {
      await platformConfigApi.actionJobHistory(Number(item.id), 'recover');
      setRows((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, status: 'Recovered' } : r))
      );
      setSelectedRow((prev) =>
        prev && prev.id === item.id ? { ...prev, status: 'Recovered' } : prev
      );
      toast.success(`Retried "${item.jobName}" — recovered successfully`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to recover job');
    }
  };

  const handleExport = () => {
    const csv =
      'Failed On,Job Name,Job Type,Queue,Attempts,Last Error,Status\n' +
      filtered
        .map(
          (r) =>
            `"${r.failedOn}","${r.jobName}","${r.jobType}","${r.queue}","${r.attempts}","${r.lastErrorSummary}","${r.status}"`
        )
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'failed-jobs.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Exported failed jobs CSV');
  };

  const circumference = 2 * Math.PI * 36;

  return (
    <SchedulerShell
      activeTab="failed-jobs"
      title="Failed Jobs"
      description="View, analyze, and retry jobs that failed during execution, with detailed error information and resolution options."
      icon={AlertOctagon}
      onReset={() => {
        loadFailedJobs();
        setJobTypeFilter('All Job Types');
        setQueueFilter('All Queues');
        setStatusFilter('Failed');
        toast.info('Reloaded failed jobs from database');
      }}
      onCancel={() => toast.info('Reverted unsaved changes')}
      onSave={() => toast.success('Failed jobs preferences saved')}
    >
      {/* Top 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Failed Jobs (Total)', value: String(rows.length), icon: Server, tone: '' },
          {
            label: 'Still Failed',
            value: String(rows.filter((r) => r.status === 'Failed').length),
            icon: AlertTriangle,
            tone: 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200',
          },
          { label: 'Retried', value: String(rows.filter((r) => r.status === 'Retried').length), icon: RotateCw, tone: '' },
          {
            label: 'Recovered (After Retry)',
            value: String(rows.filter((r) => r.status === 'Recovered').length),
            icon: CheckCircle2,
            tone: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200',
          },
          { label: 'Latest Duration', value: selectedRow?.duration || '-', icon: Clock, tone: '' },
          { label: 'Active Queue', value: selectedRow?.queue || '-', icon: Zap, tone: '' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={cn(
                'bg-card border border-border rounded-xl p-3.5 shadow-sm flex items-center gap-2.5',
                kpi.tone
              )}
            >
              <Icon className="h-5 w-5 text-[#6222cc] shrink-0" />
              <div>
                <p className="text-base font-bold text-foreground leading-tight">
                  {kpi.value}
                </p>
                <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-8 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">Job Type</span>
              <select
                value={jobTypeFilter}
                onChange={(e) => setJobTypeFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="All Job Types">All Job Types</option>
                <option value="Integration">Integration</option>
                <option value="Report">Report</option>
                <option value="System">System</option>
                <option value="Notification">Notification</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">Queue</span>
              <select
                value={queueFilter}
                onChange={(e) => setQueueFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="All Queues">All Queues</option>
                <option value="integration">integration</option>
                <option value="report">report</option>
                <option value="default">default</option>
                <option value="email">email</option>
                <option value="maintenance">maintenance</option>
              </select>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="Failed">Failed</option>
                <option value="Recovered">Recovered</option>
                <option value="All Status">All Status</option>
              </select>
            </div>
            <Button
              type="button"
              onClick={() => toast.info(`Found ${filtered.length} matching jobs`)}
              className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1.5"
            >
              <Search className="h-3.5 w-3.5" />
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleExport}
              className="h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 text-left font-semibold">Failed On</th>
                  <th className="py-2 text-left font-semibold">Job Name</th>
                  <th className="py-2 text-left font-semibold">Queue</th>
                  <th className="py-2 text-center font-semibold">Attempts</th>
                  <th className="py-2 text-left font-semibold">Last Error (Summary)</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedRow(item)}
                    className={cn(
                      'cursor-pointer',
                      selectedRow?.id === item.id ? 'bg-[#6222cc]/10' : 'hover:bg-muted/30'
                    )}
                  >
                    <td className="py-2 text-muted-foreground whitespace-nowrap">
                      {item.failedOn}
                    </td>
                    <td className="py-2 font-semibold text-foreground whitespace-nowrap">
                      {item.jobName}
                    </td>
                    <td className="py-2 text-muted-foreground">{item.queue}</td>
                    <td className="py-2 text-center font-mono">{item.attempts}</td>
                    <td className="py-2 text-muted-foreground truncate max-w-[190px]">
                      {item.lastErrorSummary}
                    </td>
                    <td
                      className="py-2 text-right space-x-1.5 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <RotateCw
                        onClick={() => handleRetry(item)}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <FileText
                        onClick={() => {
                          setSelectedRow(item);
                          setDetailModal('logs');
                        }}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <Eye
                        onClick={() => setSelectedRow(item)}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Job Details */}
        <section className="xl:col-span-4 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-[#6222cc]" />
            <h2 className="text-sm font-semibold text-foreground">Job Details</h2>
          </div>

          {!selectedRow ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Select a failed job to inspect its details.
            </p>
          ) : (
            <>
              <div className="space-y-2 text-xs">
                {[
                  ['Job Name', selectedRow.jobName],
                  ['Job Type', selectedRow.jobType],
                  ['Queue', selectedRow.queue],
                  ['Failed On', selectedRow.failedOn],
                  ['Attempts', selectedRow.attempts],
                  ['Duration', selectedRow.duration],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[90px_1fr] gap-2">
                    <span className="text-muted-foreground">{k}</span>
                    <span className="font-medium text-foreground">{v}</span>
                  </div>
                ))}
                <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                  <span className="text-muted-foreground">Status</span>
                  <Badge
                    variant="ghost"
                    className={cn(
                      'w-fit text-[10px]',
                      selectedRow.status === 'Recovered'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    )}
                  >
                    {selectedRow.status}
                  </Badge>
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 dark:bg-rose-950/20 p-2.5 text-[11px] text-rose-700 dark:text-rose-300">
                  {selectedRow.errorDetail}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => handleRetry(selectedRow)}
                  className="border-[#6222cc]/35 text-[#6222cc] gap-1"
                >
                  <Play className="h-3 w-3" />
                  Retry Job
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setDetailModal('logs')}
                  className="border-[#6222cc]/35 text-[#6222cc] gap-1"
                >
                  <FileText className="h-3 w-3" />
                  View Logs
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setDetailModal('error')}
                  className="border-[#6222cc]/35 text-[#6222cc] gap-1"
                >
                  <Bug className="h-3 w-3" />
                  Error Details
                </Button>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-start gap-2.5">
            <BarChart3 className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Failed Jobs Trend (Last 7 Days)
              </h2>
              <p className="text-xs text-muted-foreground">
                Number of failed, retried, and recovered jobs per day.
              </p>
            </div>
          </div>
          <div className="flex items-end justify-between gap-3 h-32 pt-2 px-2 border-b border-border">
            {rows.length === 0 ? (
              <p className="w-full self-center text-center text-xs text-muted-foreground">
                No failed job trend data for this tenant yet.
              </p>
            ) : (
              Array.from(
                rows.reduce((map, r) => {
                  const key = (r.failedOn || 'Unknown').split(',')[0].trim();
                  map.set(key, (map.get(key) || 0) + 1);
                  return map;
                }, new Map<string, number>())
              )
                .slice(0, 7)
                .map(([d, count]) => (
                  <div key={d} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div
                      className="w-7 flex flex-col rounded-t overflow-hidden"
                      style={{ height: `${Math.min(100, Math.max(25, count * 25))}%` }}
                    >
                      <div className="flex-1 bg-rose-500" />
                    </div>
                    <span className="text-[10px] text-muted-foreground pb-1">{d}</span>
                  </div>
                ))
            )}
          </div>
        </section>

        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-2.5">
            <Layers className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Failure Outcome</h2>
              <p className="text-xs text-muted-foreground">
                Result of retried failed jobs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88">
                <circle cx="44" cy="44" r="36" fill="none" stroke="#eab308" strokeWidth="9" />
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="9"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * 0.15}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-sm font-bold text-foreground">{rows.length}</p>
                <p className="text-[10px] text-muted-foreground">Total</p>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-emerald-700 font-medium">Recovered</span>
                <span className="font-semibold">
                  {rows.filter((r) => r.status === 'Recovered').length} (
                  {rows.length > 0
                    ? `${Math.round((rows.filter((r) => r.status === 'Recovered').length / rows.length) * 100)}%`
                    : '0%'}
                  )
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-600 font-medium">Still Failed</span>
                <span className="font-semibold">
                  {rows.filter((r) => r.status === 'Failed').length} (
                  {rows.length > 0
                    ? `${Math.round((rows.filter((r) => r.status === 'Failed').length / rows.length) * 100)}%`
                    : '0%'}
                  )
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Detail Modal */}
      <Dialog open={Boolean(detailModal && selectedRow)} onOpenChange={(o) => !o && setDetailModal(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {detailModal === 'logs' ? 'Job Logs' : 'Error Stack Trace'}:{' '}
              {selectedRow?.jobName || ''}
            </DialogTitle>
            <DialogDescription>{selectedRow?.failedOn || ''}</DialogDescription>
          </DialogHeader>
          <pre className="rounded-lg bg-slate-950 text-slate-100 p-3 text-[11px] font-mono overflow-x-auto">
            {selectedRow
              ? detailModal === 'logs'
                ? `[${selectedRow.failedOn}] ERROR ${selectedRow.errorDetail}\n[${selectedRow.failedOn}] WARN  Attempts exhausted: ${selectedRow.attempts}`
                : `Exception: ${selectedRow.lastErrorSummary}\nDetail: ${selectedRow.errorDetail}\nQueue: ${selectedRow.queue}`
              : ''}
          </pre>
          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setDetailModal(null)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SchedulerShell>
  );
}
