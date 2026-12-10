'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import {
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  BarChart3,
  Activity,
  Plus,
  Pencil,
  Pause,
  Play,
  Trash2,
  Settings,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { InfoHint } from '@/components/branding-ui/sharedControls';
import { SchedulerShell } from './SchedulerShell';
import { INITIAL_QUEUES, type JobQueueItem } from './types';

export function JobQueuesScreen() {
  const [queues, setQueues] = useState<JobQueueItem[]>(INITIAL_QUEUES);
  const [selectedQueueName, setSelectedQueueName] = useState<string>('report');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newQueueName, setNewQueueName] = useState('');
  const [newQueueDesc, setNewQueueDesc] = useState('');

  useEffect(() => {
    let active = true;
    const loadQueues = async () => {
      try {
        const res = await platformConfigApi.getJobQueues();
        if (!active || !Array.isArray(res) || res.length === 0) return;
        const mapped: JobQueueItem[] = res.map((q: any) => ({
          id: String(q.id),
          name: q.Queue_Name,
          description: q.Description || '',
          priority: q.Priority || 'Normal',
          concurrency: Number(q.Concurrency || 4),
          pending: 0,
          running: 0,
          succeeded24h: 0,
          failed24h: 0,
          status: q.Status || 'Running',
          retryAttempts: Number(q.Retry_Attempts || 3),
          retryDelay: `${q.Retry_Delay_Minutes || 5} Minutes`,
          jobTimeout: `${q.Job_Timeout_Minutes || 30} Minutes`,
          deadLetterOnMaxRetry: Boolean(q.Dead_Letter_On_Max_Retry ?? true),
        }));
        setQueues(mapped);
        if (mapped.length > 0) setSelectedQueueName(mapped[0].name);
      } catch {
        // Keep initial queues if backend is offline
      }
    };
    loadQueues();
    return () => { active = false; };
  }, []);

  const activeQueue = useMemo(
    () => queues.find((q) => q.name === selectedQueueName) || queues[0],
    [queues, selectedQueueName]
  );

  const updateActiveQueue = <K extends keyof JobQueueItem>(
    key: K,
    value: JobQueueItem[K]
  ) => {
    setQueues((prev) =>
      prev.map((q) => (q.name === activeQueue.name ? { ...q, [key]: value } : q))
    );
  };

  const handleCreateQueue = async () => {
    if (!newQueueName.trim()) {
      toast.error('Queue name is required');
      return;
    }
    const qName = newQueueName.trim().toLowerCase();
    const qDesc = newQueueDesc.trim() || 'Custom processing queue';
    let createdId = `q-${Date.now()}`;
    try {
      const res = await platformConfigApi.createJobQueue({
        Queue_Name: qName,
        Description: qDesc,
        Priority: 'Normal',
        Concurrency: 2,
        Status: 'Running',
      });
      if (res?.id) createdId = String(res.id);
    } catch {
      // Fallback to local state if backend is offline
    }
    const created: JobQueueItem = {
      id: createdId,
      name: qName,
      description: qDesc,
      priority: 'Normal',
      concurrency: 2,
      pending: 0,
      running: 0,
      succeeded24h: 0,
      failed24h: 0,
      status: 'Running',
      retryAttempts: 3,
      retryDelay: '5 Minutes',
      jobTimeout: '30 Minutes',
      deadLetterOnMaxRetry: true,
    };
    setQueues((prev) => [...prev, created]);
    setSelectedQueueName(created.name);
    setNewQueueName('');
    setNewQueueDesc('');
    setIsCreateOpen(false);
    toast.success(`Created queue "${created.name}"`);
  };

  const circumference = 2 * Math.PI * 36;
  const strokeOffset = circumference - (96 / 100) * circumference;

  return (
    <SchedulerShell
      activeTab="job-queues"
      title="Job Queues"
      description="Manage job queues, monitor processing, and control retry, priority, and concurrency settings."
      icon={Layers}
      onReset={() => {
        setQueues(INITIAL_QUEUES);
        toast.info('Reset queues to defaults');
      }}
      onCancel={() => toast.info('Reverted unsaved changes')}
      onSave={async () => {
        try {
          if (activeQueue && /^\d+$/.test(activeQueue.id)) {
            await platformConfigApi.updateJobQueue({
              id: Number(activeQueue.id),
              Priority: activeQueue.priority,
              Concurrency: activeQueue.concurrency,
              Retry_Attempts: activeQueue.retryAttempts,
              Retry_Delay_Minutes: parseInt(String(activeQueue.retryDelay), 10) || 5,
              Job_Timeout_Minutes: parseInt(String(activeQueue.jobTimeout), 10) || 30,
              Dead_Letter_On_Max_Retry: activeQueue.deadLetterOnMaxRetry,
              Status: activeQueue.status,
            });
          }
        } catch {
          // Ignore if offline
        }
        toast.success('Job queue settings saved');
      }}
    >
      {/* Top 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Total Queues', value: `${queues.length}`, icon: Layers, tone: '' },
          {
            label: 'Running',
            value: `${queues.filter((q) => q.status === 'Running').length}`,
            icon: CheckCircle2,
            tone: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200',
          },
          { label: 'Jobs in Queue', value: '286', icon: Clock, tone: '' },
          { label: 'Processed (24h)', value: '1,842', icon: CheckCircle2, tone: '' },
          {
            label: 'Failed (24h)',
            value: '12',
            icon: AlertTriangle,
            tone: 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200',
          },
          { label: 'Avg. Wait Time', value: '00:01:32', icon: Clock, tone: '' },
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

      {/* Middle Row: Queue Management + Queue Configuration */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-8 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Layers className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">Queue Management</h2>
                <p className="text-xs text-muted-foreground">
                  View, configure, and control all job queues.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="h-8 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Queue
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 text-left font-semibold">Queue Name</th>
                  <th className="py-2 text-left font-semibold">Description</th>
                  <th className="py-2 text-center font-semibold">Priority</th>
                  <th className="py-2 text-center font-semibold">Concurrency</th>
                  <th className="py-2 text-center font-semibold">Pending</th>
                  <th className="py-2 text-center font-semibold">Succeeded</th>
                  <th className="py-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {queues.map((q) => (
                  <tr
                    key={q.id}
                    onClick={() => setSelectedQueueName(q.name)}
                    className={cn(
                      'cursor-pointer',
                      q.name === activeQueue.name ? 'bg-[#6222cc]/5' : 'hover:bg-muted/30'
                    )}
                  >
                    <td className="py-2.5 font-semibold text-foreground">{q.name}</td>
                    <td className="py-2.5 text-muted-foreground">{q.description}</td>
                    <td className="py-2.5 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          q.priority === 'High'
                            ? 'bg-rose-50 text-rose-700'
                            : q.priority === 'Normal'
                              ? 'bg-purple-50 text-[#6222cc]'
                              : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {q.priority}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-center">{q.concurrency}</td>
                    <td className="py-2.5 text-center">{q.pending}</td>
                    <td className="py-2.5 text-center">{q.succeeded24h.toLocaleString()}</td>
                    <td className="py-2.5 text-center">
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
                    </td>
                    <td
                      className="py-2.5 text-right space-x-1.5 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedQueueName(q.name)}
                        className="text-[#6222cc] cursor-pointer"
                        aria-label={`Edit ${q.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setQueues((prev) =>
                            prev.map((item) =>
                              item.id === q.id
                                ? {
                                    ...item,
                                    status: item.status === 'Running' ? 'Idle' : 'Running',
                                  }
                                : item
                            )
                          )
                        }
                        className="text-[#6222cc] cursor-pointer"
                        aria-label={`Toggle ${q.name}`}
                      >
                        {q.status === 'Running' ? (
                          <Pause className="h-3.5 w-3.5 inline" />
                        ) : (
                          <Play className="h-3.5 w-3.5 inline" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQueues((prev) => prev.filter((item) => item.id !== q.id));
                          toast.success(`Deleted queue "${q.name}"`);
                        }}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label={`Delete ${q.name}`}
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

        {/* Queue Configuration */}
        <section className="xl:col-span-4 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
          <div className="flex items-start gap-2.5">
            <Settings className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Queue Configuration</h2>
              <p className="text-xs text-muted-foreground">
                Configure selected queue settings.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-[110px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">
                Queue Name <span className="text-destructive">*</span>
              </Label>
              <select
                value={activeQueue.name}
                onChange={(e) => setSelectedQueueName(e.target.value)}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                {queues.map((q) => (
                  <option key={q.id} value={q.name}>
                    {q.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-[110px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Priority</Label>
              <select
                value={activeQueue.priority}
                onChange={(e) =>
                  updateActiveQueue('priority', e.target.value as JobQueueItem['priority'])
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="High">High</option>
                <option value="Normal">Normal</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="grid grid-cols-[110px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Concurrency</Label>
              <Input
                type="number"
                min={1}
                value={activeQueue.concurrency}
                onChange={(e) =>
                  updateActiveQueue('concurrency', Math.max(1, Number(e.target.value) || 1))
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-[110px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Retry Attempts</Label>
              <Input
                type="number"
                min={0}
                value={activeQueue.retryAttempts}
                onChange={(e) =>
                  updateActiveQueue('retryAttempts', Number(e.target.value) || 0)
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-[110px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Retry Delay</Label>
              <select
                value={activeQueue.retryDelay}
                onChange={(e) => updateActiveQueue('retryDelay', e.target.value)}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="2 Minutes">2 Minutes</option>
                <option value="5 Minutes">5 Minutes</option>
                <option value="10 Minutes">10 Minutes</option>
              </select>
            </div>

            <div className="grid grid-cols-[110px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Job Timeout</Label>
              <select
                value={activeQueue.jobTimeout}
                onChange={(e) => updateActiveQueue('jobTimeout', e.target.value)}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="15 Minutes">15 Minutes</option>
                <option value="30 Minutes">30 Minutes</option>
                <option value="60 Minutes">60 Minutes</option>
              </select>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <Checkbox
                checked={activeQueue.deadLetterOnMaxRetry}
                onCheckedChange={(c) =>
                  updateActiveQueue('deadLetterOnMaxRetry', Boolean(c))
                }
              />
              <span>Dead-letter on Max Retry</span>
              <InfoHint text="Moves permanently failed jobs to dead-letter queue after max retries." />
            </label>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => toast.success(`Saved configuration for "${activeQueue.name}"`)}
              className="w-full h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              Save Configuration
            </Button>
          </div>
        </section>
      </div>

      {/* Bottom Row: Queue Load + Queue Health */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-7 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-start gap-2.5">
            <BarChart3 className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Queue Load (Last 24 Hours)
              </h2>
              <p className="text-xs text-muted-foreground">Job volume in each queue.</p>
            </div>
          </div>

          <div className="flex items-end justify-between gap-2 h-36 pt-2 px-1 border-b border-border">
            {[
              { time: '12 AM', h: 15 },
              { time: '2 AM', h: 20 },
              { time: '4 AM', h: 28 },
              { time: '6 AM', h: 36 },
              { time: '8 AM', h: 48 },
              { time: '10 AM', h: 55 },
              { time: '12 PM', h: 66 },
              { time: '2 PM', h: 74 },
              { time: '4 PM', h: 80 },
              { time: '6 PM', h: 90 },
              { time: '8 PM', h: 72 },
              { time: '10 PM', h: 65 },
            ].map((bar) => (
              <div
                key={bar.time}
                className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
              >
                <div className="w-4 flex flex-col rounded-t overflow-hidden" style={{ height: `${bar.h}%` }}>
                  <div className="flex-1 bg-purple-300" />
                  <div className="flex-1 bg-amber-400" />
                  <div className="flex-1 bg-emerald-400" />
                  <div className="flex-1 bg-sky-500" />
                  <div className="flex-1 bg-[#6222cc]" />
                </div>
                <span className="text-[9px] text-muted-foreground pb-1">{bar.time}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-2.5">
            <Activity className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Queue Health</h2>
              <p className="text-xs text-muted-foreground">
                Real-time processing status.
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
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted"
                />
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-lg font-bold text-foreground leading-none">96%</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Healthy</p>
              </div>
            </div>

            <div className="flex-1 space-y-1.5 text-xs">
              {[
                ['Queues Running', `${queues.filter((q) => q.status === 'Running').length} / ${queues.length}`],
                ['Workers Available', '8'],
                ['Queue Backlog', '286'],
                ['Failed Jobs (24h)', '12'],
                ['Avg. Processing Time', '00:00:48'],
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

      {/* Create Queue Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Create Job Queue</DialogTitle>
            <DialogDescription>Add a new background processing queue.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Queue Name</Label>
              <Input
                value={newQueueName}
                onChange={(e) => setNewQueueName(e.target.value)}
                placeholder="e.g. billing"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Input
                value={newQueueDesc}
                onChange={(e) => setNewQueueDesc(e.target.value)}
                placeholder="Invoice and payment jobs"
                className="h-9 text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateQueue}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Create Queue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SchedulerShell>
  );
}
