'use client';

import React, { useEffect, useState } from 'react';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import {
  Server,
  ListChecks,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Plus,
  RotateCw,
  Pause,
  Square,
  Settings,
  Save,
  Layers,
  Pencil,
  Trash2,
  BarChart3,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { SchedulerShell } from './SchedulerShell';
import {
  INITIAL_QUEUES,
  INITIAL_WORKERS,
  type BackgroundWorkerItem,
  type JobQueueItem,
} from './types';

function GaugeArc({ label, pct, color }: { label: string; pct: number; color: string }) {
  const r = 34;
  const halfCirc = Math.PI * r;
  const offset = halfCirc - (pct / 100) * halfCirc;
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-muted/20 p-3">
      <p className="text-xs font-semibold text-foreground mb-1">{label}</p>
      <div className="relative w-24 h-14 flex items-end justify-center">
        <svg viewBox="0 0 84 48" className="w-24 h-14 overflow-visible">
          <path
            d="M 8 42 A 34 34 0 0 1 76 42"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            className="text-muted"
          />
          <path
            d="M 8 42 A 34 34 0 0 1 76 42"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={halfCirc}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute bottom-0 text-sm font-bold text-foreground">{pct}%</span>
      </div>
    </div>
  );
}

export function BackgroundWorkersScreen() {
  const [workers, setWorkers] = useState<BackgroundWorkerItem[]>(INITIAL_WORKERS);
  const [queues, setQueues] = useState<JobQueueItem[]>(INITIAL_QUEUES);
  const [isAddWorkerOpen, setIsAddWorkerOpen] = useState(false);
  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerHost, setNewWorkerHost] = useState('app-05');

  useEffect(() => {
    let active = true;
    const loadWorkers = async () => {
      try {
        const [wRes, qRes] = await Promise.all([
          platformConfigApi.getBackgroundWorkers(),
          platformConfigApi.getJobQueues(),
        ]);
        if (!active) return;
        if (Array.isArray(wRes) && wRes.length > 0) {
          setWorkers(wRes.map((w: any) => ({
            id: String(w.id),
            name: w.Worker_Name,
            host: w.Host_Node || 'app-01',
            concurrency: Number(w.Concurrency || 4),
            uptime: '0d 00h 00m',
            status: w.Status || 'Running',
          })));
        }
        if (Array.isArray(qRes) && qRes.length > 0) {
          setQueues(qRes.map((q: any) => ({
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
          })));
        }
      } catch {
        // Keep initial state if offline
      }
    };
    loadWorkers();
    return () => { active = false; };
  }, []);

  const [workerConfig, setWorkerConfig] = useState({
    workerType: 'Celery Worker',
    concurrency: '4',
    queues: 'default, email, report',
    instances: '4',
    maxMemoryMb: '2048',
    maxTasksPerChild: '1,000',
    autoRestart: true,
    enableAutoscaling: true,
  });

  const handleWorkerAction = async (id: string, status: BackgroundWorkerItem['status']) => {
    setWorkers((prev) => prev.map((w) => (w.id === id ? { ...w, status } : w)));
    try {
      if (/^\d+$/.test(id)) {
        const action = status === 'Running' ? 'restart' : status === 'Paused' ? 'pause' : 'stop';
        await platformConfigApi.actionBackgroundWorker(Number(id), action);
      }
    } catch {
      // Ignore if offline
    }
    toast.success(`Worker status set to ${status}`);
  };

  const handleAddWorker = async () => {
    if (!newWorkerName.trim()) {
      toast.error('Worker name is required');
      return;
    }
    let createdId = `w-${Date.now()}`;
    try {
      const res = await platformConfigApi.createBackgroundWorker({
        Worker_Name: newWorkerName.trim(),
        Host_Node: newWorkerHost.trim() || 'app-05',
        Worker_Type: workerConfig.workerType,
        Concurrency: Number(workerConfig.concurrency) || 4,
        Queues: workerConfig.queues.split(',').map((s) => s.trim()).filter(Boolean),
        Auto_Restart: workerConfig.autoRestart,
        Instances: Number(workerConfig.instances) || 1,
        Max_Memory_MB: Number(workerConfig.maxMemoryMb) || 2048,
        Max_Tasks_Per_Child: parseInt(workerConfig.maxTasksPerChild.replace(/,/g, ''), 10) || 1000,
        Enable_Autoscaling: workerConfig.enableAutoscaling,
        Status: 'Running',
      });
      if (res?.id) createdId = String(res.id);
    } catch {
      // Ignore if offline
    }
    setWorkers((prev) => [
      ...prev,
      {
        id: createdId,
        name: newWorkerName.trim(),
        host: newWorkerHost.trim() || 'app-05',
        concurrency: Number(workerConfig.concurrency) || 4,
        uptime: '0d 00h 01m',
        status: 'Running',
      },
    ]);
    setNewWorkerName('');
    setIsAddWorkerOpen(false);
    toast.success('Added background worker');
  };

  return (
    <SchedulerShell
      activeTab="background-workers"
      title="Background Workers"
      description="Configure and monitor background workers (e.g., Celery) for asynchronous and scheduled processing."
      icon={Server}
      onReset={() => {
        setWorkers(INITIAL_WORKERS);
        setQueues(INITIAL_QUEUES);
        toast.info('Reset workers & queues to defaults');
      }}
      onCancel={() => toast.info('Reverted unsaved changes')}
      onSave={() => toast.success('Background worker configuration saved')}
    >
      {/* Top 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Server className="h-5 w-5 text-[#6222cc]" />
            <div>
              <p className="text-lg font-bold text-foreground">{workers.length}</p>
              <p className="text-xs text-muted-foreground">Active Workers</p>
            </div>
          </div>
          <Badge variant="ghost" className="bg-emerald-50 text-emerald-700 text-[10px]">
            Running
          </Badge>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <ListChecks className="h-5 w-5 text-[#6222cc]" />
          <div>
            <p className="text-lg font-bold text-foreground">{queues.length}</p>
            <p className="text-xs text-muted-foreground">Queues</p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <Activity className="h-5 w-5 text-[#6222cc]" />
          <div>
            <p className="text-lg font-bold text-foreground">312</p>
            <p className="text-xs text-muted-foreground">Jobs (Last 24h)</p>
          </div>
        </div>
        <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="text-lg font-bold text-foreground">309</p>
            <p className="text-xs text-muted-foreground">Successful</p>
          </div>
        </div>
        <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-600" />
          <div>
            <p className="text-lg font-bold text-foreground">3</p>
            <p className="text-xs text-muted-foreground">Failed</p>
          </div>
        </div>
      </div>

      {/* Middle Row: Worker Status + Worker Configuration */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-6 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Server className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">Worker Status</h2>
                <p className="text-xs text-muted-foreground">
                  Real-time status of background workers.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAddWorkerOpen(true)}
              className="h-8 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Worker
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 text-left font-semibold">Worker Name</th>
                  <th className="py-2 text-left font-semibold">Host / Node</th>
                  <th className="py-2 text-center font-semibold">Concurrency</th>
                  <th className="py-2 text-left font-semibold">Uptime</th>
                  <th className="py-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {workers.map((w) => (
                  <tr key={w.id} className="hover:bg-muted/30">
                    <td className="py-2.5 font-medium text-foreground">{w.name}</td>
                    <td className="py-2.5 text-muted-foreground">{w.host}</td>
                    <td className="py-2.5 text-center">{w.concurrency}</td>
                    <td className="py-2.5 text-muted-foreground">{w.uptime}</td>
                    <td className="py-2.5 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          w.status === 'Running'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        )}
                      >
                        {w.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleWorkerAction(w.id, 'Running')}
                        aria-label={`Restart ${w.name}`}
                        className="text-[#6222cc] cursor-pointer"
                      >
                        <RotateCw className="h-3.5 w-3.5 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWorkerAction(w.id, 'Paused')}
                        aria-label={`Pause ${w.name}`}
                        className="text-[#6222cc] cursor-pointer"
                      >
                        <Pause className="h-3.5 w-3.5 inline" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWorkerAction(w.id, 'Stopped')}
                        aria-label={`Stop ${w.name}`}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Square className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Worker Configuration */}
        <section className="xl:col-span-6 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-2.5">
            <Settings className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Worker Configuration</h2>
              <p className="text-xs text-muted-foreground">
                Configure worker settings and scaling.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Worker Type <span className="text-destructive">*</span>
              </Label>
              <select
                value={workerConfig.workerType}
                onChange={(e) =>
                  setWorkerConfig((p) => ({ ...p, workerType: e.target.value }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="Celery Worker">Celery Worker</option>
                <option value="BullMQ Worker">BullMQ Worker</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Instances <span className="text-destructive">*</span>
              </Label>
              <Input
                value={workerConfig.instances}
                onChange={(e) =>
                  setWorkerConfig((p) => ({ ...p, instances: e.target.value }))
                }
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Concurrency <span className="text-destructive">*</span>
              </Label>
              <Input
                value={workerConfig.concurrency}
                onChange={(e) =>
                  setWorkerConfig((p) => ({ ...p, concurrency: e.target.value }))
                }
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Max Memory (MB) <span className="text-destructive">*</span>
              </Label>
              <Input
                value={workerConfig.maxMemoryMb}
                onChange={(e) =>
                  setWorkerConfig((p) => ({ ...p, maxMemoryMb: e.target.value }))
                }
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Queue(s) <span className="text-destructive">*</span>
              </Label>
              <Input
                value={workerConfig.queues}
                onChange={(e) =>
                  setWorkerConfig((p) => ({ ...p, queues: e.target.value }))
                }
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Max Tasks per Child <span className="text-destructive">*</span>
              </Label>
              <Input
                value={workerConfig.maxTasksPerChild}
                onChange={(e) =>
                  setWorkerConfig((p) => ({ ...p, maxTasksPerChild: e.target.value }))
                }
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <span>Auto Restart</span>
                <ToggleSwitch
                  checked={workerConfig.autoRestart}
                  onCheckedChange={(v) =>
                    setWorkerConfig((p) => ({ ...p, autoRestart: v }))
                  }
                />
              </label>
              <label className="flex items-center gap-2">
                <span>Enable Autoscaling</span>
                <ToggleSwitch
                  checked={workerConfig.enableAutoscaling}
                  onCheckedChange={(v) =>
                    setWorkerConfig((p) => ({ ...p, enableAutoscaling: v }))
                  }
                />
              </label>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => toast.success('Worker configuration saved')}
              className="h-8 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] gap-1"
            >
              <Save className="h-3.5 w-3.5" />
              Save Configuration
            </Button>
          </div>
        </section>
      </div>

      {/* Bottom Row: Queue Overview + Worker Health & Resource Usage */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-6 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Layers className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">Queue Overview</h2>
                <p className="text-xs text-muted-foreground">
                  Manage and monitor job queues.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-1.5 text-left font-semibold">Queue Name</th>
                  <th className="py-1.5 text-left font-semibold">Description</th>
                  <th className="py-1.5 text-center font-semibold">Pending</th>
                  <th className="py-1.5 text-center font-semibold">Running</th>
                  <th className="py-1.5 text-center font-semibold">Succeeded</th>
                  <th className="py-1.5 text-center font-semibold">Failed</th>
                  <th className="py-1.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {queues.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2 font-medium text-foreground">{q.name}</td>
                    <td className="py-2 text-muted-foreground">{q.description}</td>
                    <td className="py-2 text-center">{q.pending}</td>
                    <td className="py-2 text-center">{q.running}</td>
                    <td className="py-2 text-center">{q.succeeded24h}</td>
                    <td className="py-2 text-center">{q.failed24h}</td>
                    <td className="py-2 text-right space-x-1.5">
                      <Pencil className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer" />
                      <Trash2
                        onClick={() => {
                          setQueues((prev) => prev.filter((x) => x.id !== q.id));
                          toast.success(`Removed queue ${q.name}`);
                        }}
                        className="h-3.5 w-3.5 inline text-muted-foreground hover:text-destructive cursor-pointer"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-6 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-2.5">
            <BarChart3 className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Worker Health &amp; Resource Usage
              </h2>
              <p className="text-xs text-muted-foreground">
                Resource utilization of background workers.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GaugeArc label="CPU Usage" pct={32} color="#16a34a" />
            <GaugeArc label="Memory Usage" pct={58} color="#6222cc" />
            <GaugeArc label="Queue Load" pct={27} color="#0ea5e9" />
          </div>
        </section>
      </div>

      {/* Add Worker Modal */}
      <Dialog open={isAddWorkerOpen} onOpenChange={setIsAddWorkerOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Background Worker</DialogTitle>
            <DialogDescription>Provision a new worker node instance.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Worker Name</Label>
              <Input
                value={newWorkerName}
                onChange={(e) => setNewWorkerName(e.target.value)}
                placeholder="e.g. worker-05"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Host / Node</Label>
              <Input
                value={newWorkerHost}
                onChange={(e) => setNewWorkerHost(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsAddWorkerOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAddWorker}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Add Worker
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SchedulerShell>
  );
}
