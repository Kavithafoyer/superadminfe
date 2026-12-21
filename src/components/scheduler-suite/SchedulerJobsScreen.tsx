'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import {
  CalendarClock,
  ListChecks,
  History,
  Layers,
  Activity,
  Plus,
  Play,
  Save,
  Pencil,
  Pause,
  Trash2,
  Eye,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { InfoHint, ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import { SchedulerShell } from './SchedulerShell';
import {
  type JobHistoryItem,
  type JobQueueItem,
  type ScheduledJobItem,
} from './types';

const EMPTY_JOB_FORM: ScheduledJobItem = {
  id: '',
  jobName: '',
  jobType: 'System',
  schedule: '0 * * * *',
  timeZone: '(GMT+05:30) India (IST)',
  jobAction: 'Run Backup Process',
  nextRun: '-',
  status: 'Enabled',
  enableJob: true,
  runAsBackground: true,
  retainHistory: true,
  maxRetries: 3,
};

export function SchedulerJobsScreen() {
  const router = useRouter();
  const { selectedTenantId } = usePlatformTenants();
  const [jobs, setJobs] = useState<ScheduledJobItem[]>([]);
  const [recentHistory, setRecentHistory] = useState<JobHistoryItem[]>([]);
  const [queues, setQueues] = useState<JobQueueItem[]>([]);
  const [form, setForm] = useState<ScheduledJobItem>(EMPTY_JOB_FORM);
  const [isNew, setIsNew] = useState(true);

  const loadJobs = async () => {
    try {
      const [jobsRes, histRes, queuesRes] = await Promise.allSettled([
        platformConfigApi.getScheduledJobs(selectedTenantId ?? undefined),
        platformConfigApi.getJobHistory(undefined, selectedTenantId ?? undefined),
        platformConfigApi.getJobQueues(selectedTenantId ?? undefined),
      ]);
      if (jobsRes.status === 'fulfilled') {
        const raw = jobsRes.value;
        const list = Array.isArray(raw) ? raw : (raw?.results || raw?.data || []);
        const mapped: ScheduledJobItem[] = list.map((j: any) => ({
          id: String(j.id),
          jobName: j.Job_Name || '',
          jobType: (j.Job_Type || 'System') as ScheduledJobItem['jobType'],
          schedule: j.Schedule || '',
          timeZone: j.Time_Zone || 'UTC',
          jobAction: j.Job_Action || '',
          nextRun: j.Next_Run || '-',
          status: (j.Status === 'Disabled' ? 'Disabled' : 'Enabled') as 'Enabled' | 'Disabled',
          enableJob: Boolean(j.Enable_Job ?? (j.Status !== 'Disabled')),
          runAsBackground: Boolean(j.Run_As_Background ?? true),
          retainHistory: Boolean(j.Retain_History ?? true),
          maxRetries: Number(j.Max_Retries ?? 3),
        }));
        setJobs(mapped);
        if (mapped.length > 0) {
          setForm(mapped[0]);
          setIsNew(false);
        } else {
          setForm({ ...EMPTY_JOB_FORM, id: `sj-${Date.now()}` });
          setIsNew(true);
        }
      }
      if (histRes.status === 'fulfilled') {
        const raw = histRes.value;
        const list = Array.isArray(raw) ? raw : (raw?.results || raw?.data || []);
        setRecentHistory(
          list.map((h: any) => ({
            id: String(h.id),
            executedOn: h.Executed_On || h.created_at || '-',
            jobName: h.Job_Name || '',
            jobType: h.Job_Type || 'System',
            queue: h.Queue_Name || 'default',
            duration: h.Duration || '00:00:00',
            status: h.Status || 'Succeeded',
            recordsProcessed: String(h.Records_Processed ?? '0'),
            retryCount: Number(h.Retry_Count ?? 0),
          }))
        );
      }
      if (queuesRes.status === 'fulfilled') {
        const raw = queuesRes.value;
        const list = Array.isArray(raw) ? raw : (raw?.results || raw?.data || []);
        setQueues(
          list.map((q: any) => ({
            id: String(q.id),
            name: q.Queue_Name || '',
            description: q.Description || '',
            priority: q.Priority || 'Normal',
            concurrency: Number(q.Concurrency || 4),
            pending: Number(q.Pending_Count || 0),
            running: Number(q.Running_Count || 0),
            succeeded24h: Number(q.Succeeded_24h || 0),
            failed24h: Number(q.Failed_24h || 0),
            status: q.Status || 'Running',
            retryAttempts: Number(q.Retry_Attempts || 3),
            retryDelay: `${q.Retry_Delay_Minutes || 5} Minutes`,
            jobTimeout: `${q.Job_Timeout_Minutes || 30} Minutes`,
            deadLetterOnMaxRetry: Boolean(q.Dead_Letter_On_Max_Retry ?? true),
          }))
        );
      }
    } catch (err) {
      console.error('Failed to load scheduled jobs:', err);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [selectedTenantId]);

  const handleSaveJob = async () => {
    if (!form.jobName.trim() || !form.schedule.trim()) {
      toast.error('Job Name and Schedule (Cron) are required');
      return;
    }
    const payload = {
      ...(selectedTenantId ? { Tenant_Id: selectedTenantId } : {}),
      Job_Name: form.jobName,
      Job_Type: form.jobType,
      Schedule: form.schedule,
      Time_Zone: form.timeZone,
      Job_Action: form.jobAction,
      Next_Run: form.nextRun,
      Status: form.enableJob ? 'Enabled' : 'Disabled',
      Enable_Job: form.enableJob,
      Run_As_Background: form.runAsBackground,
      Retain_History: form.retainHistory,
      Max_Retries: form.maxRetries,
    };
    try {
      if (isNew || !/^\d+$/.test(String(form.id))) {
        await platformConfigApi.createScheduledJob(payload);
        setIsNew(false);
        toast.success(`Created scheduled job "${form.jobName}"`);
      } else {
        await platformConfigApi.updateScheduledJob({ id: Number(form.id), ...payload });
        toast.success(`Updated scheduled job "${form.jobName}"`);
      }
      await loadJobs();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save scheduled job');
    }
  };

  const handleCreateNew = () => {
    setIsNew(true);
    setForm({
      id: `sj-${Date.now()}`,
      jobName: '',
      jobType: 'System',
      schedule: '0 * * * *',
      timeZone: '(GMT+05:30) India (IST)',
      jobAction: 'Run Backup Process',
      nextRun: '04 Dec 2026, 12:00 PM',
      status: 'Enabled',
      enableJob: true,
      runAsBackground: true,
      retainHistory: true,
      maxRetries: 3,
    });
  };

  const toggleJobStatus = async (job: ScheduledJobItem) => {
    const nextEnabled = job.status !== 'Enabled';
    try {
      await platformConfigApi.actionScheduledJob(Number(job.id), nextEnabled ? 'enable' : 'disable');
      setJobs((prev) =>
        prev.map((j) =>
          j.id === job.id
            ? { ...j, enableJob: nextEnabled, status: nextEnabled ? 'Enabled' : 'Disabled' }
            : j
        )
      );
      toast.success(`${job.jobName} ${nextEnabled ? 'enabled' : 'disabled'}`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update job status');
    }
  };

  const circumference = 2 * Math.PI * 36;

  return (
    <SchedulerShell
      activeTab="scheduler-jobs"
      title="Scheduler and Jobs"
      description="Configure and monitor scheduled tasks, background jobs, and automated processes."
      icon={CalendarClock}
      onReset={() => {
        loadJobs();
        toast.info('Reloaded scheduled jobs from database');
      }}
      onCancel={() => {
        loadJobs();
        toast.info('Reverted unsaved changes');
      }}
      onSave={handleSaveJob}
    >
      {/* Top 2-Column Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Create / Manage Scheduled Jobs */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <CalendarClock className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Create / Manage Scheduled Jobs
              </h2>
              <p className="text-xs text-muted-foreground">
                Define jobs to run automatically at specified intervals.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-2.5 text-xs">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Job Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={form.jobName}
                  onChange={(e) => setForm((p) => ({ ...p, jobName: e.target.value }))}
                  placeholder="e.g. Daily Data Backup"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Job Type <span className="text-destructive">*</span>
                </Label>
                <select
                  value={form.jobType}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      jobType: e.target.value as ScheduledJobItem['jobType'],
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
                >
                  <option value="System">System Job</option>
                  <option value="Notification">Notification</option>
                  <option value="Integration">Integration</option>
                  <option value="Report">Report</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">
                    Schedule (Cron) <span className="text-destructive">*</span>
                  </Label>
                  <InfoHint text="Standard 5-field cron expression (minute hour day month weekday)." />
                </div>
                <Input
                  value={form.schedule}
                  onChange={(e) => setForm((p) => ({ ...p, schedule: e.target.value }))}
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Time Zone <span className="text-destructive">*</span>
                </Label>
                <select
                  value={form.timeZone}
                  onChange={(e) => setForm((p) => ({ ...p, timeZone: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
                >
                  <option value="(GMT+05:30) India (IST)">(GMT+05:30) India (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="(GMT-05:00) Eastern Time">(GMT-05:00) Eastern Time</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  Job Action <span className="text-destructive">*</span>
                </Label>
                <select
                  value={form.jobAction}
                  onChange={(e) => setForm((p) => ({ ...p, jobAction: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
                >
                  <option value="Run Backup Process">Run Backup Process</option>
                  <option value="Dispatch Email Queue">Dispatch Email Queue</option>
                  <option value="Sync External Webhook">Sync External Webhook</option>
                  <option value="Build Scheduled Reports">Build Scheduled Reports</option>
                  <option value="Run Retention Purge">Run Retention Purge</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-4 text-xs">
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2.5">
                  <ToggleSwitch
                    checked={form.enableJob}
                    onCheckedChange={(v) => setForm((p) => ({ ...p, enableJob: v }))}
                    label="Enable Job"
                  />
                  <span>Enable Job</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ToggleSwitch
                    checked={form.runAsBackground}
                    onCheckedChange={(v) => setForm((p) => ({ ...p, runAsBackground: v }))}
                    label="Run as Background Job"
                  />
                  <span>Run as Background Job</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ToggleSwitch
                    checked={form.retainHistory}
                    onCheckedChange={(v) => setForm((p) => ({ ...p, retainHistory: v }))}
                    label="Retain Job History"
                  />
                  <span>Retain Job History</span>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <span className="text-muted-foreground">Retry on Failure</span>
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    value={form.maxRetries}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, maxRetries: Number(e.target.value) || 0 }))
                    }
                    className="h-8 w-14 text-xs text-center"
                  />
                  <span className="text-muted-foreground">Max Retries</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    if (/^\d+$/.test(String(form.id))) {
                      try {
                        await platformConfigApi.actionScheduledJob(Number(form.id), 'run_now');
                        toast.success(`Test run triggered for "${form.jobName}"`);
                        await loadJobs();
                      } catch (err: any) {
                        toast.error(err?.message || 'Failed to trigger test run');
                      }
                    } else {
                      toast.info('Save the job first before triggering a test run');
                    }
                  }}
                  className="flex-1 h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300 gap-1"
                >
                  <Play className="h-3.5 w-3.5" />
                  Test Run
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveJob}
                  className="flex-1 h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Job
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Scheduled Jobs List */}
        <section className="xl:col-span-7 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <ListChecks className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Scheduled Jobs List</h2>
                <p className="text-xs text-muted-foreground">
                  View, edit, and manage all configured scheduled jobs.
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCreateNew}
              className="h-8 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300 gap-1 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Job
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 pr-2 text-left font-semibold">Job Name</th>
                  <th className="py-2 pr-2 text-left font-semibold">Job Type</th>
                  <th className="py-2 pr-2 text-left font-semibold">Schedule</th>
                  <th className="py-2 pr-2 text-left font-semibold">Next Run</th>
                  <th className="py-2 pr-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-muted/30">
                    <td className="py-2.5 pr-2 font-medium text-foreground whitespace-nowrap">
                      {job.jobName}
                    </td>
                    <td className="py-2.5 pr-2 text-muted-foreground">{job.jobType}</td>
                    <td className="py-2.5 pr-2 font-mono text-muted-foreground whitespace-nowrap">
                      {job.schedule}
                    </td>
                    <td className="py-2.5 pr-2 text-muted-foreground whitespace-nowrap">
                      {job.nextRun}
                    </td>
                    <td className="py-2.5 pr-2 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          job.status === 'Enabled'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        )}
                      >
                        {job.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNew(false);
                          setForm(job);
                        }}
                        aria-label={`Edit ${job.jobName}`}
                        className="text-[#6222cc] dark:text-purple-400 hover:opacity-75 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleJobStatus(job)}
                        aria-label={`Toggle ${job.jobName}`}
                        className="text-[#6222cc] dark:text-purple-400 hover:opacity-75 cursor-pointer"
                      >
                        <Pause className="h-3.5 w-3.5 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setJobs((prev) => prev.filter((j) => j.id !== job.id));
                          toast.success(`Deleted "${job.jobName}"`);
                        }}
                        aria-label={`Delete ${job.jobName}`}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Bottom 3-Column Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Job Execution History */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <History className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Job Execution History
                </h2>
                <p className="text-xs text-muted-foreground">
                  Track past executions and results.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push('/job-history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6222cc] dark:text-purple-300 hover:underline cursor-pointer shrink-0"
            >
              <span>View All History</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground text-[11px]">
                <th className="py-1.5 text-left font-semibold">Run Time</th>
                <th className="py-1.5 text-left font-semibold">Job Name</th>
                <th className="py-1.5 text-center font-semibold">Status</th>
                <th className="py-1.5 w-6" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {recentHistory.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-muted-foreground">
                    No job execution history recorded yet.
                  </td>
                </tr>
              ) : (
                recentHistory.slice(0, 5).map((h) => (
                <tr key={h.id}>
                  <td className="py-2 text-muted-foreground whitespace-nowrap">
                    {h.executedOn.split(',')[1]?.trim() || h.executedOn}
                  </td>
                  <td className="py-2 font-medium text-foreground truncate max-w-[130px]">
                    {h.jobName}
                  </td>
                  <td className="py-2 text-center">
                    <Badge
                      variant="ghost"
                      className={cn(
                        'text-[10px] px-2 py-0 rounded-full',
                        h.status === 'Succeeded'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      )}
                    >
                      {h.status === 'Succeeded' ? 'Success' : h.status}
                    </Badge>
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => router.push('/job-history')}
                      className="text-[#6222cc] cursor-pointer"
                      aria-label="Inspect execution"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </section>

        {/* Job Queues & Workers */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-start gap-2.5">
            <Layers className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Job Queues &amp; Workers
              </h2>
              <p className="text-xs text-muted-foreground">
                Monitor background job queues and worker status.
              </p>
            </div>
          </div>

          <div className="divide-y divide-border/60 text-xs">
            {queues.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">No job queues configured for this tenant.</p>
            ) : (
              queues.map((q) => (
              <div key={q.id} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-medium text-foreground capitalize">
                  {q.name} Queue
                </span>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px] font-semibold">
                    {q.pending} Jobs
                  </Badge>
                  <Badge
                    variant="ghost"
                    className={cn(
                      'text-[10px] px-2 py-0 rounded-full',
                      q.status === 'Running'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    )}
                  >
                    {q.status}
                  </Badge>
                </div>
              </div>
            ))
            )}
          </div>
        </section>

        {/* Scheduler Health */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-2.5">
            <Activity className="h-4.5 w-4.5 text-[#6222cc] dark:text-purple-300 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Scheduler Health</h2>
              <p className="text-xs text-muted-foreground">
                Overall status of scheduler and background jobs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88">
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={0}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-lg font-bold text-foreground leading-none">100%</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Healthy</p>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              {[
                ['Scheduled Jobs', String(jobs.length)],
                ['Active Jobs', `${jobs.filter((j) => j.status === 'Enabled').length} / ${jobs.length}`],
                ['Queued Jobs', String(queues.reduce((acc, q) => acc + (q.pending || 0), 0))],
                ['Failed Executions', String(recentHistory.filter((h) => h.status === 'Failed').length)],
                ['Latest Duration', recentHistory[0]?.duration || '-'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {k}
                  </span>
                  <span className="font-semibold text-foreground">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </SchedulerShell>
  );
}
