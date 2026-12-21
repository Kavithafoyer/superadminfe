'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import {
  Bell,
  AlertTriangle,
  Clock,
  RotateCw,
  CheckCircle2,
  ListChecks,
  Search,
  Download,
  Eye,
  Check,
  Settings,
  Save,
  X,
  BarChart3,
  Layers,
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
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import { SchedulerShell } from './SchedulerShell';
import { type JobAlertItem } from './types';

export function JobAlertsScreen() {
  const { selectedTenantId } = usePlatformTenants();
  const [alerts, setAlerts] = useState<JobAlertItem[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<JobAlertItem | null>(null);
  const [typeFilter, setTypeFilter] = useState('All Types');
  const [severityFilter, setSeverityFilter] = useState('All Severities');
  const [statusFilter, setStatusFilter] = useState('All Status');

  const loadAlerts = async () => {
    try {
      const [res, sysRes] = await Promise.all([
        platformConfigApi.getJobAlerts(selectedTenantId ?? undefined),
        platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined).catch(() => null),
      ]);
      const list = Array.isArray(res) ? res : (res?.results || res?.data || []);
      const mapped: JobAlertItem[] = list.map((a: any) => ({
        id: String(a.id),
        alertTime: a.Alert_Time || '',
        jobName: a.Job_Name || '',
        queue: 'default',
        alertType: a.Alert_Type || 'Failure',
        severity: (a.Severity || 'High') as JobAlertItem['severity'],
        message: a.Message || '',
        status: (a.Status || 'Open') as JobAlertItem['status'],
      }));
      setAlerts(mapped);
      const sysRow = Array.isArray(sysRes)
        ? sysRes[0]
        : Array.isArray(sysRes?.data)
        ? sysRes.data[0]
        : Array.isArray(sysRes?.results)
        ? sysRes.results[0]
        : sysRes?.data ?? sysRes;
      if (sysRow?.Config_JSON?.job_alert_rule && typeof sysRow.Config_JSON.job_alert_rule === 'object') {
        setRule((prev) => ({ ...prev, ...sysRow.Config_JSON.job_alert_rule }));
      }
    } catch (err) {
      console.error('Failed to load job alerts:', err);
      setAlerts([]);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [selectedTenantId]);

  const [rule, setRule] = useState({
    alertType: 'Job Failure',
    severity: 'High',
    notifyEmail: true,
    notifySms: true,
    notifySlack: true,
    recipients: 'admin@foyertech.com, ops@foyertech.com',
    threshold: 'On Every Failure',
    cooldownMin: 30,
  });

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (typeFilter !== 'All Types' && a.alertType !== typeFilter) return false;
      if (severityFilter !== 'All Severities' && a.severity !== severityFilter) return false;
      if (statusFilter !== 'All Status' && a.status !== statusFilter) return false;
      return true;
    });
  }, [alerts, typeFilter, severityFilter, statusFilter]);

  const handleResolve = async (id: string) => {
    try {
      await platformConfigApi.actionJobAlert(Number(id), 'resolve');
      setAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'Resolved' } : a))
      );
      toast.success('Job alert marked as resolved');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to resolve job alert');
    }
  };

  const handleExport = () => {
    const csv =
      'Alert Time,Job Name,Queue,Alert Type,Severity,Message,Status\n' +
      filtered
        .map(
          (a) =>
            `"${a.alertTime}","${a.jobName}","${a.queue}","${a.alertType}","${a.severity}","${a.message}","${a.status}"`
        )
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'job-alerts.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Exported job alerts CSV');
  };

  const circumference = 2 * Math.PI * 36;

  const saveAlertRule = async () => {
    try {
      const sysRes = await platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined).catch(() => null);
      const sysRow = Array.isArray(sysRes) ? sysRes[0] : Array.isArray(sysRes?.data) ? sysRes.data[0] : Array.isArray(sysRes?.results) ? sysRes.results[0] : sysRes?.data ?? sysRes;
      const cfg = sysRow?.Config_JSON && typeof sysRow.Config_JSON === 'object' ? sysRow.Config_JSON : {};
      await platformConfigApi.saveSystemParameterSetting({
        ...(sysRow?.id ? { id: sysRow.id } : {}),
        ...(selectedTenantId ? { Tenant_Id: selectedTenantId } : {}),
        Config_JSON: { ...cfg, job_alert_rule: rule },
      });
      toast.success(`Saved alert rule for ${rule.alertType} to database`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save alert rule');
    }
  };

  return (
    <SchedulerShell
      activeTab="job-alerts"
      title="Job Alerts"
      description="Configure real-time notifications and alert rules for job failures, delays, retries, and queue health."
      icon={Bell}
      onReset={() => {
        loadAlerts();
        setTypeFilter('All Types');
        setSeverityFilter('All Severities');
        setStatusFilter('All Status');
        toast.info('Reloaded job alerts from database');
      }}
      onCancel={() => {
        loadAlerts();
        toast.info('Reverted unsaved changes');
      }}
      onSave={saveAlertRule}
    >
      {/* Top 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <Bell className="h-5 w-5 text-[#6222cc]" />
          <div>
            <p className="text-lg font-bold text-foreground">{alerts.length}</p>
            <p className="text-xs text-muted-foreground">Total Alerts (7d)</p>
          </div>
        </div>
        <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-600" />
          <div>
            <p className="text-lg font-bold text-foreground">
              {alerts.filter((a) => a.alertType.toLowerCase().includes('fail')).length}
            </p>
            <p className="text-xs text-muted-foreground">Failure Alerts</p>
          </div>
        </div>
        <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <Clock className="h-5 w-5 text-amber-600" />
          <div>
            <p className="text-lg font-bold text-foreground">
              {alerts.filter((a) => a.alertType.toLowerCase().includes('delay') || a.alertType.toLowerCase().includes('slow')).length}
            </p>
            <p className="text-xs text-muted-foreground">Delay Alerts</p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3">
          <RotateCw className="h-5 w-5 text-[#6222cc]" />
          <div>
            <p className="text-lg font-bold text-foreground">
              {alerts.filter((a) => a.alertType.toLowerCase().includes('retr')).length}
            </p>
            <p className="text-xs text-muted-foreground">Retry Alerts</p>
          </div>
        </div>
        <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="text-lg font-bold text-foreground">
              {alerts.filter((a) => a.status === 'Open').length}
            </p>
            <p className="text-xs text-muted-foreground">Open Alerts</p>
          </div>
        </div>
      </div>

      {/* Middle Row: Alert Events + Alert Configuration */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-8 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-2.5">
            <ListChecks className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Alert Events</h2>
              <p className="text-xs text-muted-foreground">
                Recent job alert events with status and actions.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">Alert Type</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="All Types">All Types</option>
                <option value="Failure">Failure</option>
                <option value="Delay">Delay</option>
                <option value="Retry">Retry</option>
              </select>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">Severity</span>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="All Severities">All Severities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="All Status">All Status</option>
                <option value="Open">Open</option>
                <option value="Acknowledged">Acknowledged</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
            <Button
              type="button"
              onClick={() => toast.info(`Filtered ${filtered.length} alerts`)}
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
                  <th className="py-2 text-left font-semibold">Alert Time</th>
                  <th className="py-2 text-left font-semibold">Job Name</th>
                  <th className="py-2 text-left font-semibold">Type</th>
                  <th className="py-2 text-center font-semibold">Severity</th>
                  <th className="py-2 text-left font-semibold">Message</th>
                  <th className="py-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((a) => (
                  <tr key={a.id} className="hover:bg-muted/30">
                    <td className="py-2 text-muted-foreground whitespace-nowrap">
                      {a.alertTime}
                    </td>
                    <td className="py-2 font-semibold text-foreground whitespace-nowrap">
                      {a.jobName}
                    </td>
                    <td className="py-2 text-muted-foreground">{a.alertType}</td>
                    <td className="py-2 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          a.severity === 'High'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        )}
                      >
                        {a.severity}
                      </Badge>
                    </td>
                    <td className="py-2 text-muted-foreground truncate max-w-[170px]">
                      {a.message}
                    </td>
                    <td className="py-2 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          a.status === 'Resolved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : a.status === 'Open'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-purple-50 text-[#6222cc]'
                        )}
                      >
                        {a.status}
                      </Badge>
                    </td>
                    <td className="py-2 text-right space-x-1.5 whitespace-nowrap">
                      <Eye
                        onClick={() => setSelectedAlert(a)}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <Check
                        onClick={() => handleResolve(a.id)}
                        className="h-3.5 w-3.5 inline text-emerald-600 cursor-pointer"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Alert Configuration */}
        <section className="xl:col-span-4 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
          <div className="flex items-start gap-2.5">
            <Settings className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Alert Configuration</h2>
              <p className="text-xs text-muted-foreground">
                Set when and how job alerts are triggered.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-[115px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Alert Type *</Label>
              <select
                value={rule.alertType}
                onChange={(e) => setRule((p) => ({ ...p, alertType: e.target.value }))}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="Job Failure">Job Failure</option>
                <option value="Execution Delay">Execution Delay</option>
                <option value="Queue Backlog">Queue Backlog</option>
              </select>
            </div>

            <div className="grid grid-cols-[115px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Severity *</Label>
              <select
                value={rule.severity}
                onChange={(e) => setRule((p) => ({ ...p, severity: e.target.value }))}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="grid grid-cols-[115px_1fr] items-center gap-2">
              <span className="font-medium">Notify Via *</span>
              <div className="flex flex-wrap gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={rule.notifyEmail}
                    onCheckedChange={(c) =>
                      setRule((p) => ({ ...p, notifyEmail: Boolean(c) }))
                    }
                  />
                  <span>Email</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={rule.notifySms}
                    onCheckedChange={(c) =>
                      setRule((p) => ({ ...p, notifySms: Boolean(c) }))
                    }
                  />
                  <span>SMS</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={rule.notifySlack}
                    onCheckedChange={(c) =>
                      setRule((p) => ({ ...p, notifySlack: Boolean(c) }))
                    }
                  />
                  <span>Slack</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-[115px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Recipients *</Label>
              <Input
                value={rule.recipients}
                onChange={(e) => setRule((p) => ({ ...p, recipients: e.target.value }))}
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-[115px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Threshold *</Label>
              <select
                value={rule.threshold}
                onChange={(e) => setRule((p) => ({ ...p, threshold: e.target.value }))}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="On Every Failure">On Every Failure</option>
                <option value="After 3 Consecutive Failures">
                  After 3 Consecutive Failures
                </option>
              </select>
            </div>

            <div className="grid grid-cols-[115px_1fr] items-center gap-2">
              <Label className="text-xs font-medium">Cooldown (Min) *</Label>
              <Input
                type="number"
                min={1}
                value={rule.cooldownMin}
                onChange={(e) =>
                  setRule((p) => ({ ...p, cooldownMin: Number(e.target.value) || 15 }))
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setRule({
                    alertType: 'Job Failure',
                    severity: 'High',
                    notifyEmail: true,
                    notifySms: false,
                    notifySlack: false,
                    recipients: '',
                    threshold: 'On Every Failure',
                    cooldownMin: 30,
                  })
                }
                className="flex-1 h-9 text-xs gap-1"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={saveAlertRule}
                className="flex-1 h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1"
              >
                <Save className="h-3.5 w-3.5" />
                Save Alert Rule
              </Button>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-start gap-2.5">
            <BarChart3 className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Alerts Trend (Last 7 Days)
              </h2>
              <p className="text-xs text-muted-foreground">Daily alert count by severity.</p>
            </div>
          </div>

          <div className="flex items-end justify-between gap-3 h-32 pt-2 px-2 border-b border-border">
            {alerts.length === 0 ? (
              <p className="w-full self-center text-center text-xs text-muted-foreground">
                No alert trend data for this tenant yet.
              </p>
            ) : (
              Array.from(
                alerts.reduce((map, a) => {
                  const key = (a.alertTime || 'Unknown').split(',')[0].trim();
                  map.set(key, (map.get(key) || 0) + 1);
                  return map;
                }, new Map<string, number>())
              )
                .slice(0, 7)
                .map(([d, count]) => (
                  <div key={d} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div
                      className="w-8 flex flex-col rounded-t overflow-hidden"
                      style={{ height: `${Math.min(100, Math.max(25, count * 25))}%` }}
                    >
                      <div className="flex-1 bg-amber-400" />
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
              <h2 className="text-sm font-semibold text-foreground">Alert Summary</h2>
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
                  stroke="#ef4444"
                  strokeWidth="9"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * 0.65}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-base font-bold text-foreground">{alerts.length}</p>
                <p className="text-[9px] text-muted-foreground">Total Alerts</p>
              </div>
            </div>

            <div className="flex-1 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-rose-600 font-medium">Failure Alerts</span>
                <span className="font-semibold">
                  {alerts.filter((a) => a.alertType.toLowerCase().includes('fail')).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-600 font-medium">Delay Alerts</span>
                <span className="font-semibold">
                  {alerts.filter((a) => a.alertType.toLowerCase().includes('delay') || a.alertType.toLowerCase().includes('slow')).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6222cc] font-medium">Retry Alerts</span>
                <span className="font-semibold">
                  {alerts.filter((a) => a.alertType.toLowerCase().includes('retr')).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-600 font-medium">Open Alerts</span>
                <span className="font-semibold">
                  {alerts.filter((a) => a.status === 'Open').length}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <Dialog open={Boolean(selectedAlert)} onOpenChange={(o) => !o && setSelectedAlert(null)}>
        <DialogContent className="sm:max-w-md">
          {selectedAlert && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedAlert.jobName}</DialogTitle>
                <DialogDescription>
                  {selectedAlert.alertType} &bull; {selectedAlert.severity} Severity &bull;{' '}
                  {selectedAlert.alertTime}
                </DialogDescription>
              </DialogHeader>
              <p className="text-xs bg-muted/30 rounded-lg p-3 border border-border">
                {selectedAlert.message}
              </p>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setSelectedAlert(null)}>
                  Close
                </Button>
                {selectedAlert.status !== 'Resolved' && (
                  <Button
                    size="sm"
                    onClick={() => {
                      handleResolve(selectedAlert.id);
                      setSelectedAlert(null);
                    }}
                    className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                  >
                    Mark Resolved
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </SchedulerShell>
  );
}
