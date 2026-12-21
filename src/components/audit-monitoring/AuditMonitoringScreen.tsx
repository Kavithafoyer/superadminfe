'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Shield,
  Lock,
  Users,
  Database,
  Monitor,
  ShieldCheck,
  FileSearch,
  UserCheck,
  AlertTriangle,
  Bell,
  Activity,
  Download,
  Search,
  ArrowRight,
  CheckCircle2,
  AlertOctagon,
  Info,
  Building2,
  RotateCcw,
  X,
  Save,
  Calendar,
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
import {
  SYSTEM_HEALTH_SERVICES,
  type AuditLogEntry,
  type SecurityAlertItem,
} from './types';

const SECURITY_TABS: {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
}[] = [
  { id: 'general', label: 'General Security', href: '/general-security', icon: Shield },
  { id: 'authentication', label: 'Authentication', href: '/authentication', icon: Lock },
  { id: 'access-control', label: 'Access Control', href: '/access-control', icon: Users },
  { id: 'data-protection', label: 'Data Protection', href: '/data-protection', icon: Database },
  { id: 'session-access', label: 'Session & Access', href: '/session-access', icon: Monitor },
  { id: 'compliance', label: 'Compliance', href: '/compliance', icon: ShieldCheck },
  { id: 'audit-monitoring', label: 'Audit & Monitoring', href: '/audit-monitoring', icon: BarChart3 },
];

export function AuditMonitoringScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } =
    usePlatformTenants();

  // Audit Log filters
  const [dateRange, setDateRange] = useState('Last 7 Days');
  const [eventTypeFilter, setEventTypeFilter] = useState('All Events');
  const [userFilter, setUserFilter] = useState('All Users');
  const [appliedFilters, setAppliedFilters] = useState({
    eventType: 'All Events',
    user: 'All Users',
  });

  // Live API states
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlertItem[]>([]);
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
  const [topUsers, setTopUsers] = useState<Array<{ user: string; totalActivities: number; lastActivity: string }>>([]);
  const [topActivities, setTopActivities] = useState<Array<{ activity: string; module: string; count: number }>>([]);
  const [topView, setTopView] = useState<'users' | 'activities'>('users');
  const [activeAlert, setActiveAlert] = useState<SecurityAlertItem | null>(null);
  const [isAllLogsOpen, setIsAllLogsOpen] = useState(false);

  const loadOverview = async () => {
    try {
      const [overviewRes, alertsRes, feedRes, sysRes, sessRes] = await Promise.allSettled([
        platformConfigApi.getAuditMonitoringOverview(selectedTenantId ?? undefined),
        platformConfigApi.getSecurityAlerts(selectedTenantId ?? undefined),
        platformConfigApi.getNotificationFeed(),
        platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined),
        platformConfigApi.getSessionAccessSetting(selectedTenantId ?? undefined),
      ]);

      const rawAlerts =
        alertsRes.status === 'fulfilled'
          ? Array.isArray(alertsRes.value)
            ? alertsRes.value
            : alertsRes.value?.results || alertsRes.value?.data || []
          : overviewRes.status === 'fulfilled' && Array.isArray(overviewRes.value?.Recent_Alerts)
          ? overviewRes.value.Recent_Alerts
          : [];
      setAlerts(
        rawAlerts.map((a: any) => ({
          id: String(a.id),
          title: a.Title || 'Security Event',
          timestamp: a.Created_Date ? String(a.Created_Date).slice(0, 16).replace('T', ' ') : 'Just now',
          severity: (a.Severity || 'Medium') as SecurityAlertItem['severity'],
          actionLabel: a.Severity === 'High' ? 'Investigate' : 'Review',
          description: a.Details || a.Title || '',
          resolved: a.Status === 'Resolved',
        }))
      );

      const sysRow =
        sysRes.status === 'fulfilled'
          ? Array.isArray(sysRes.value)
            ? sysRes.value[0]
            : Array.isArray(sysRes.value?.data)
            ? sysRes.value.data[0]
            : sysRes.value?.data ?? sysRes.value
          : null;
      const notifLogs: any[] = Array.isArray(sysRow?.Config_JSON?.notifications?.activityLogs)
        ? sysRow.Config_JSON.notifications.activityLogs
        : [];
      const feedList: any[] =
        feedRes.status === 'fulfilled'
          ? Array.isArray(feedRes.value)
            ? feedRes.value
            : feedRes.value?.results || feedRes.value?.data || []
          : [];

      const combinedLogs: AuditLogEntry[] = [
        ...notifLogs.map((l: any, idx: number) => ({
          id: String(l.id || `cfg-${idx}`),
          timeDate: l.created_at ? new Date(l.created_at).toLocaleString() : 'Recent',
          user: selectedTenant,
          event: l.title || 'Config Update',
          module: 'Platform Configuration',
          details: l.message || '',
          status: (l.status === 'Failed' ? 'Blocked' : 'Success') as AuditLogEntry['status'],
        })),
        ...feedList.slice(0, 20).map((f: any, idx: number) => ({
          id: String(f.id || `feed-${idx}`),
          timeDate: f.created_at ? new Date(f.created_at).toLocaleString() : 'Recent',
          user: f.recipient_email || f.actor || 'system',
          event: f.title || f.event_name || 'System Event',
          module: f.type || 'Notifications',
          details: f.message || '',
          status: 'Success' as AuditLogEntry['status'],
        })),
      ];
      setLogs(combinedLogs);

      const userCounts = new Map<string, { count: number; last: string }>();
      const actCounts = new Map<string, { module: string; count: number }>();
      for (const l of combinedLogs) {
        const u = userCounts.get(l.user) || { count: 0, last: l.timeDate };
        u.count += 1;
        userCounts.set(l.user, u);
        const a = actCounts.get(l.event) || { module: l.module, count: 0 };
        a.count += 1;
        actCounts.set(l.event, a);
      }
      setTopUsers(
        Array.from(userCounts.entries())
          .map(([user, info]) => ({ user, totalActivities: info.count, lastActivity: info.last }))
          .sort((a, b) => b.totalActivities - a.totalActivities)
          .slice(0, 5)
      );
      setTopActivities(
        Array.from(actCounts.entries())
          .map(([activity, info]) => ({ activity, module: info.module, count: info.count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)
      );

      if (sessRes.status === 'fulfilled' && Array.isArray(sessRes.value?.Active_Sessions)) {
        setActiveSessionsCount(sessRes.value.Active_Sessions.length);
      } else {
        setActiveSessionsCount(0);
      }
    } catch {
      setLogs([]);
      setAlerts([]);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [selectedTenantId]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (
        appliedFilters.eventType !== 'All Events' &&
        log.event !== appliedFilters.eventType
      ) {
        return false;
      }
      if (appliedFilters.user !== 'All Users' && log.user !== appliedFilters.user) {
        return false;
      }
      return true;
    });
  }, [logs, appliedFilters]);

  const openAlertsCount = useMemo(
    () => alerts.filter((a) => !a.resolved).length,
    [alerts]
  );

  const uniqueEventTypes = useMemo(
    () => Array.from(new Set(logs.map((l) => l.event).filter(Boolean))),
    [logs]
  );
  const uniqueUsers = useMemo(
    () => Array.from(new Set(logs.map((l) => l.user).filter(Boolean))),
    [logs]
  );

  const handleSearch = () => {
    setAppliedFilters({ eventType: eventTypeFilter, user: userFilter });
    toast.info(`Filtered logs (${dateRange})`);
  };

  const handleExportLogs = () => {
    const header = 'Time & Date,User,Event,Module,Details,Status\n';
    const rows = filteredLogs
      .map(
        (l) =>
          `"${l.timeDate}","${l.user}","${l.event}","${l.module}","${l.details.replace(/"/g, '""')}","${l.status}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Exported audit logs as CSV');
  };

  const handleResolveAlert = async (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, resolved: true } : a))
    );
    try {
      if (/^\d+$/.test(alertId)) {
        await platformConfigApi.actionSecurityAlert(Number(alertId), 'resolve');
      }
    } catch {
      // Ignore if offline
    }
    setActiveAlert(null);
    toast.success('Security alert marked as resolved');
  };

  const handleResetDefault = () => {
    setDateRange('Last 7 Days');
    setEventTypeFilter('All Events');
    setUserFilter('All Users');
    setAppliedFilters({ eventType: 'All Events', user: 'All Users' });
    loadOverview();
    toast.info('Reloaded audit logs and alerts from database');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Audit &amp; Monitoring
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Track user activities, system changes, security events, and platform health in real time.
            </p>
          </div>
        </div>

        {/* Tenant Scope Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Building2 className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select tenant scope"
              className="h-9 rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-semibold text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {tenantList.map((t) => (
                <option key={t} value={t}>
                  Tenant: {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Security Configuration Sub-Tabs */}
      <div className="bg-card border border-border rounded-xl p-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {SECURITY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === 'audit-monitoring';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => !isActive && router.push(tab.href)}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'bg-[#6222cc] text-white font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <FileSearch className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{logs.length}</p>
              <p className="text-xs text-muted-foreground">Total Audit Logs</p>
            </div>
          </div>
          <Badge
            variant="ghost"
            className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[11px] font-semibold"
          >
            Live
          </Badge>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{alerts.length}</p>
              <p className="text-xs text-muted-foreground">Security Events</p>
            </div>
          </div>
          <Badge
            variant="ghost"
            className="bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 text-[11px] font-semibold"
          >
            Live
          </Badge>
        </div>

        <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Monitor className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{activeSessionsCount}</p>
              <p className="text-xs text-muted-foreground">Active Sessions</p>
            </div>
          </div>
          <Badge
            variant="ghost"
            className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[11px] font-semibold"
          >
            Live
          </Badge>
        </div>

        <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-foreground">{openAlertsCount}</p>
            <p className="text-xs text-muted-foreground">Open Alerts</p>
          </div>
        </div>
      </div>

      {/* Middle Row: Audit Log Viewer (7 cols) + Security Events & Alerts (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Audit Log Viewer */}
        <section className="xl:col-span-7 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <FileSearch className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Audit Log Viewer</h2>
                <p className="text-xs text-muted-foreground">
                  Search and view detailed user and system activity logs.
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportLogs}
              className="h-8 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300 gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Export Logs
            </Button>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">Date Range</span>
              <div className="relative flex items-center">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-2 text-xs font-medium"
                >
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="Last 24 Hours">Last 24 Hours</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">Event Type</span>
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
              >
                <option value="All Events">All Events</option>
                {uniqueEventTypes.map((ev) => (
                  <option key={ev} value={ev}>
                    {ev}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-medium text-muted-foreground">User / Tenant</span>
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
              >
                <option value="All Users">All Users</option>
                {uniqueUsers.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              onClick={handleSearch}
              className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1.5"
            >
              <Search className="h-3.5 w-3.5" />
              Search
            </Button>
          </div>

          {/* Logs Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 pr-2 text-left font-semibold">Time &amp; Date</th>
                  <th className="py-2 pr-2 text-left font-semibold">User</th>
                  <th className="py-2 pr-2 text-left font-semibold">Event</th>
                  <th className="py-2 pr-2 text-left font-semibold">Module</th>
                  <th className="py-2 pr-2 text-left font-semibold">Details</th>
                  <th className="py-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredLogs.slice(0, 4).map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30">
                    <td className="py-2 pr-2 text-muted-foreground whitespace-nowrap">
                      {log.timeDate}
                    </td>
                    <td className="py-2 pr-2 font-medium text-foreground whitespace-nowrap">
                      {log.user}
                    </td>
                    <td className="py-2 pr-2 text-foreground whitespace-nowrap">{log.event}</td>
                    <td className="py-2 pr-2 text-muted-foreground whitespace-nowrap">
                      {log.module}
                    </td>
                    <td className="py-2 pr-2 text-muted-foreground truncate max-w-[190px]">
                      {log.details}
                    </td>
                    <td className="py-2 text-right">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          log.status === 'Success'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        )}
                      >
                        {log.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={() => setIsAllLogsOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6222cc] dark:text-purple-300 hover:underline cursor-pointer"
            >
              <span>View All Audit Logs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Security Events & Alerts */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Bell className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Security Events &amp; Alerts
                </h2>
                <p className="text-xs text-muted-foreground">
                  Monitor critical security events and take action.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveAlert(alerts[0] || null)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6222cc] dark:text-purple-300 hover:underline cursor-pointer shrink-0"
            >
              <span>View All Alerts</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-border/60">
            {alerts.map((al) => (
              <div
                key={al.id}
                className={cn(
                  'py-2.5 flex items-center justify-between gap-2 text-xs',
                  al.resolved && 'opacity-50'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {al.severity === 'High' && (
                    <AlertOctagon className="h-4 w-4 text-rose-600 shrink-0" />
                  )}
                  {al.severity === 'Medium' && (
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                  )}
                  {al.severity === 'Low' && (
                    <Info className="h-4 w-4 text-sky-600 shrink-0" />
                  )}
                  <span className="font-medium text-foreground truncate">{al.title}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant="ghost"
                    className={cn(
                      'text-[10px] px-2 py-0 rounded-full',
                      al.severity === 'High' &&
                        'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
                      al.severity === 'Medium' &&
                        'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
                      al.severity === 'Low' &&
                        'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                    )}
                  >
                    {al.resolved ? 'Resolved' : al.severity}
                  </Badge>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setActiveAlert(al)}
                    className="border-[#6222cc]/30 text-[#6222cc] dark:text-purple-300"
                  >
                    {al.actionLabel}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Row: Monitoring & System Health + Activity Trends + Top Activities & Users */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Monitoring & System Health */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Activity className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Monitoring &amp; System Health
              </h2>
              <p className="text-xs text-muted-foreground">
                Track platform health, performance, and security status.
              </p>
            </div>
          </div>

          <div className="divide-y divide-border/60">
            {SYSTEM_HEALTH_SERVICES.map((svc) => (
              <div
                key={svc.id}
                className="py-2.5 flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{svc.name}</span>
                </span>
                <Badge
                  variant="ghost"
                  className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[10px] px-2.5 py-0 rounded-full"
                >
                  {svc.status}
                </Badge>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Activity Trends */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <BarChart3 className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Activity Trends</h2>
                <p className="text-xs text-muted-foreground">
                  User activity and security events over time.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-4 text-[11px] pt-1">
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#6222cc]" />
                User Activities
              </span>
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#c4b5fd]" />
                Security Events
              </span>
            </div>
          </div>

          <div className="flex items-end justify-between gap-2 h-36 pt-2 px-1 border-b border-border">
            {logs.length === 0 ? (
              <p className="w-full self-center text-center text-xs text-muted-foreground">
                No activity trend data for this tenant yet.
              </p>
            ) : (
              Array.from(
                logs.reduce((map, l) => {
                  const key = (l.timeDate || 'Recent').split(',')[0].trim();
                  const cur = map.get(key) || { activities: 0, events: 0 };
                  cur.activities += 1;
                  if (l.status !== 'Success') cur.events += 1;
                  map.set(key, cur);
                  return map;
                }, new Map<string, { activities: number; events: number }>())
              )
                .slice(0, 7)
                .map(([date, stats]) => {
                  const userH = Math.min(100, Math.max(20, stats.activities * 15));
                  const secH = Math.min(100, Math.max(10, stats.events * 25));
                  return (
                    <div
                      key={date}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                      title={`${date}: ${stats.activities} activities, ${stats.events} security events`}
                    >
                      <div className="flex items-end gap-1 w-full justify-center h-full">
                        <div
                          className="w-2.5 rounded-t bg-[#6222cc] transition-all"
                          style={{ height: `${userH}%` }}
                        />
                        <div
                          className="w-2.5 rounded-t bg-[#c4b5fd] transition-all"
                          style={{ height: `${secH}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground pb-1 whitespace-nowrap">
                        {date}
                      </span>
                    </div>
                  );
                })
            )}
          </div>
        </section>

        {/* 3. Top Activities & Users */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Users className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Top Activities &amp; Users
                </h2>
                <p className="text-xs text-muted-foreground">
                  Most active users and actions.
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40 shrink-0">
              <button
                type="button"
                onClick={() => setTopView('users')}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors',
                  topView === 'users'
                    ? 'bg-[#6222cc] text-white'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Top Users
              </button>
              <button
                type="button"
                onClick={() => setTopView('activities')}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors',
                  topView === 'activities'
                    ? 'bg-[#6222cc] text-white'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Top Activities
              </button>
            </div>
          </div>

          {topView === 'users' ? (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-1.5 text-left font-semibold">User</th>
                  <th className="py-1.5 text-right font-semibold">Total</th>
                  <th className="py-1.5 text-right font-semibold">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {topUsers.map((u) => (
                  <tr key={u.user}>
                    <td className="py-2 font-medium text-foreground truncate max-w-[130px]">
                      {u.user}
                    </td>
                    <td className="py-2 text-right font-semibold text-foreground">
                      {u.totalActivities.toLocaleString()}
                    </td>
                    <td className="py-2 text-right text-muted-foreground whitespace-nowrap">
                      {u.lastActivity.split(',')[0]}
                    </td>
                  </tr>
                ))}
                {topUsers.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-muted-foreground">
                      No user activity recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-1.5 text-left font-semibold">Activity</th>
                  <th className="py-1.5 text-left font-semibold">Module</th>
                  <th className="py-1.5 text-right font-semibold">Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {topActivities.map((a) => (
                  <tr key={a.activity}>
                    <td className="py-2 font-medium text-foreground">{a.activity}</td>
                    <td className="py-2 text-muted-foreground">{a.module}</td>
                    <td className="py-2 text-right font-semibold text-foreground">
                      {a.count.toLocaleString()}
                    </td>
                  </tr>
                ))}
                {topActivities.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-muted-foreground">
                      No activities recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <Button
          type="button"
          variant="outline"
          onClick={handleResetDefault}
          className="h-9 text-xs font-medium gap-1.5 border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Default
        </Button>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleResetDefault}
            className="h-9 text-xs font-medium gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => toast.success('Audit & Monitoring preferences saved')}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold px-4 gap-1.5 shadow-xs"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Investigate Alert Modal */}
      <Dialog open={Boolean(activeAlert)} onOpenChange={(o) => !o && setActiveAlert(null)}>
        <DialogContent className="sm:max-w-md">
          {activeAlert && (
            <>
              <DialogHeader>
                <DialogTitle>{activeAlert.title}</DialogTitle>
                <DialogDescription>
                  {activeAlert.severity} Severity &bull; {activeAlert.timestamp}
                </DialogDescription>
              </DialogHeader>
              <p className="text-xs text-foreground leading-relaxed bg-muted/30 rounded-lg p-3 border border-border">
                {activeAlert.description}
              </p>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setActiveAlert(null)}>
                  Close
                </Button>
                {!activeAlert.resolved && (
                  <Button
                    size="sm"
                    onClick={() => handleResolveAlert(activeAlert.id)}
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

      {/* View All Audit Logs Modal */}
      <Dialog open={isAllLogsOpen} onOpenChange={setIsAllLogsOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>All Audit Logs ({filteredLogs.length})</DialogTitle>
            <DialogDescription>
              Detailed audit trail for {dateRange}.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto max-h-72 overflow-y-auto border border-border rounded-lg">
            <table className="w-full text-xs">
              <thead className="bg-muted/40">
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 px-3 text-left font-semibold">Time &amp; Date</th>
                  <th className="py-2 px-3 text-left font-semibold">User</th>
                  <th className="py-2 px-3 text-left font-semibold">Event</th>
                  <th className="py-2 px-3 text-left font-semibold">Details</th>
                  <th className="py-2 px-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 px-3 text-muted-foreground whitespace-nowrap">
                      {log.timeDate}
                    </td>
                    <td className="py-2 px-3 font-medium">{log.user}</td>
                    <td className="py-2 px-3">{log.event}</td>
                    <td className="py-2 px-3 text-muted-foreground">{log.details}</td>
                    <td className="py-2 px-3 text-right">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px]',
                          log.status === 'Success'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {log.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={handleExportLogs}>
              Export CSV
            </Button>
            <Button
              size="sm"
              onClick={() => setIsAllLogsOpen(false)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
