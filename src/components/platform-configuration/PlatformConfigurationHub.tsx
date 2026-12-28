"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Database,
  FileText,
  Globe,
  HardDrive,
  Layers,
  Monitor,
  Palette,
  Play,
  Puzzle,
  RefreshCw,
  Settings,
  Shield,
  Sliders,
  Tag,
  Users,
  Webhook,
  Wrench,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const TOP_TABS = [
  { label: "Platform Overview", href: "/platform-configuration", icon: Layers, active: true },
  { label: "General Settings", href: "/general-settings?from=overview", icon: Settings, active: false },
  { label: "Organization Settings", href: "/settings-master/organization-settings?from=overview", icon: Globe, active: false },
  { label: "Feature Master", href: "/products/features?from=overview", icon: Puzzle, active: false },
  { label: "Integrations", href: "/integrations/registry?from=overview", icon: Webhook, active: false },
  { label: "Branding & UI", href: "/branding-ui/branding-appearance?from=overview", icon: Palette, active: false },
  { label: "Email & Notifications", href: "/notification-setting?from=overview", icon: Bell, active: false },
];

const MODULE_CARDS = [
  {
    title: "General Settings",
    description: "Platform name, time zone, language, date & number formats",
    href: "/general-settings?from=overview",
    icon: Monitor,
    bg: "bg-blue-50/70 border-blue-200 dark:bg-blue-950/30 dark:border-blue-900/50",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  {
    title: "Tenant Settings",
    description: "Tenant provisioning, limits and default configuration",
    href: "/tenant-management/registration?from=overview",
    icon: Building2,
    bg: "bg-amber-50/70 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/50",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  {
    title: "Module Configuration",
    description: "Enable, configure and sequence platform modules (Module Master)",
    href: "/products/modules?from=overview",
    icon: Layers,
    bg: "bg-purple-50/70 border-purple-200 dark:bg-purple-950/30 dark:border-purple-900/50",
    iconColor: "text-[#6222cc] dark:text-purple-400",
  },
  {
    title: "Feature Management",
    description: "Turn features on/off, set limits and dependencies (Feature Master)",
    href: "/products/features?from=overview",
    icon: Sliders,
    bg: "bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "User & Access Setup",
    description: "Default roles, access levels and permission templates",
    href: "/user-access-setup/users?from=overview",
    icon: Users,
    bg: "bg-indigo-50/70 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-900/50",
    iconColor: "text-indigo-600 dark:text-indigo-400",
  },
  {
    title: "Plan Configuration",
    description: "Plans, pricing, trial, usage limits and entitlements (Subscription Plans)",
    href: "/subscriptions/plans?from=overview",
    icon: Tag,
    bg: "bg-sky-50/70 border-sky-200 dark:bg-sky-950/30 dark:border-sky-900/50",
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  {
    title: "Branding & Appearance",
    description: "Logo, theme, colors, login and portal branding",
    href: "/branding-ui/branding-appearance?from=overview",
    icon: Palette,
    bg: "bg-rose-50/70 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/50",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  {
    title: "Data & Retention",
    description: "Backup, data retention and purge policies",
    href: "/data-retention-policy?from=overview",
    icon: Database,
    bg: "bg-orange-50/70 border-orange-200 dark:bg-orange-950/30 dark:border-orange-900/50",
    iconColor: "text-orange-600 dark:text-orange-400",
  },
  {
    title: "Notification Settings",
    description: "Email, in-app and WhatsApp notification templates",
    href: "/notification-setting?from=overview",
    icon: Bell,
    bg: "bg-violet-50/70 border-violet-200 dark:bg-violet-950/30 dark:border-violet-900/50",
    iconColor: "text-[#6222cc] dark:text-purple-400",
  },
  {
    title: "Security Configuration",
    description: "Password policy, MFA, SSO and session controls",
    href: "/general-security?from=overview",
    icon: Shield,
    bg: "bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "System Parameters",
    description: "Global values, thresholds and system defaults",
    href: "/system-parameters?from=overview",
    icon: Sliders,
    bg: "bg-cyan-50/70 border-cyan-200 dark:bg-cyan-950/30 dark:border-cyan-900/50",
    iconColor: "text-cyan-600 dark:text-cyan-400",
  },
  {
    title: "Scheduler & Jobs",
    description: "Configure background jobs, alerts and periodic tasks",
    href: "/scheduler-jobs?from=overview",
    icon: CalendarClock,
    bg: "bg-purple-50/70 border-purple-200 dark:bg-purple-950/30 dark:border-purple-900/50",
    iconColor: "text-[#6222cc] dark:text-purple-400",
  },
];

function extractList(res: any): any[] {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

export function PlatformConfigurationHub() {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const fetchSeqRef = React.useRef(0);
  const [statusDetails, setStatusDetails] = useState<
    Array<{ label: string; href: string; configured: boolean; detail: string; count?: number }>
  >([]);
  const [metrics, setMetrics] = useState({
    totalTenants: 0,
    organizations: 0,
    profiles: 0,
    retentionRules: 0,
    workersAndQueues: 0,
    health: "Checking...",
    configuredPct: 0,
  });

  const refreshAllMetrics = async (showToast = false) => {
    const seq = ++fetchSeqRef.current;
    setLoadingMetrics(true);
    let totalTenantsCount = 0;
    let activeTenantsCount = 0;
    let orgsCount = 0;
    let profilesCount = 0;
    let workersCount = 0;
    let modulesCount = 0;
    let usersCount = 0;
    let featuresCount = 0;
    let hasGeneral = false;
    let hasRetention = false;
    let hasNotifications = false;
    let retentionCount = 0;
    let notificationsCount = 0;
    let generalId: number | null = null;
    let healthStatus = "Healthy";

    try {
      const [
        tenantsRes,
        orgsRes,
        profilesRes,
        workersRes,
        queuesRes,
        modulesRes,
        usersRes,
        featuresRes,
        generalRes,
        retentionRes,
        notifRes,
      ] = await Promise.allSettled([
        platformConfigApi.getPlatformTenants(),
        platformConfigApi.getOrganizationSetting(),
        platformConfigApi.getAccessProfiles(),
        platformConfigApi.getBackgroundWorkers(),
        platformConfigApi.getJobQueues(),
        platformConfigApi.getModuleMasters(),
        platformConfigApi.getUsersList(),
        platformConfigApi.getFeatureConfiguration({}),
        platformConfigApi.getGeneralSetting(),
        platformConfigApi.getRetentionSettings(),
        platformConfigApi.getNotificationEvents(),
      ]);

      const tenantList = tenantsRes.status === "fulfilled" ? extractList(tenantsRes.value) : [];
      if (tenantsRes.status === "fulfilled") {
        totalTenantsCount = tenantList.length;
        activeTenantsCount = tenantList.filter(
          (t: any) =>
            t?.Is_Active !== false &&
            !["inactive", "suspended", "deleted"].includes(String(t?.Status || "active").toLowerCase())
        ).length;
      } else {
        healthStatus = "API Unreachable";
      }

      if (orgsRes.status === "fulfilled" && orgsRes.value) {
        const orgList = extractList(orgsRes.value);
        if (orgList.length > 0) {
          orgsCount = orgList.length;
        } else if (orgsRes.value?.id || orgsRes.value?.Organization_Name) {
          orgsCount = 1;
        }
      }

      if (profilesRes.status === "fulfilled") {
        profilesCount = extractList(profilesRes.value).length;
      }
      if (workersRes.status === "fulfilled") {
        workersCount += extractList(workersRes.value).length;
      }
      if (queuesRes.status === "fulfilled") {
        workersCount += extractList(queuesRes.value).length;
      }
      if (modulesRes.status === "fulfilled") {
        const list = extractList(modulesRes.value);
        modulesCount = list.filter(
          (m: any) =>
            m?.Is_Active !== false &&
            String(m?.Status || "active").toLowerCase() !== "inactive"
        ).length;
      }
      if (usersRes.status === "fulfilled") {
        const list = extractList(usersRes.value);
        usersCount = list.filter(
          (u: any) =>
            u?.is_active !== false &&
            u?.Is_Active !== false &&
            String(u?.Status || "active").toLowerCase() !== "inactive"
        ).length;
      }
      if (featuresRes.status === "fulfilled") {
        const list = extractList(featuresRes.value);
        featuresCount = list.filter(
          (f: any) =>
            f?.Is_Enabled !== false &&
            f?.is_enabled !== false &&
            !["disabled", "inactive"].includes(String(f?.Status || "active").toLowerCase())
        ).length;
      }
      if (generalRes.status === "fulfilled" && generalRes.value?.id) {
        hasGeneral = true;
        generalId = Number(generalRes.value.id);
      }
      if (retentionRes.status === "fulfilled") {
        retentionCount = extractList(retentionRes.value).length;
        hasRetention = retentionCount > 0;
      }
      if (notifRes.status === "fulfilled") {
        notificationsCount = extractList(notifRes.value).length;
        hasNotifications = notificationsCount > 0;
      }
    } catch {
      healthStatus = "API Unreachable";
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoadingMetrics(false);
      }
    }

    if (seq !== fetchSeqRef.current) return;

    const detailItems = [
      { label: "Tenant Settings", href: "/tenant-management/registration?from=overview", configured: totalTenantsCount > 0, detail: `${activeTenantsCount} active / ${totalTenantsCount} total tenants`, count: totalTenantsCount },
      { label: "Organization Settings", href: "/settings-master/organization-settings?from=overview", configured: orgsCount > 0, detail: `${orgsCount} organization(s) in DB`, count: orgsCount },
      { label: "Access Profiles", href: "/user-access-setup/access-profiles?from=overview", configured: profilesCount > 0, detail: `${profilesCount} access profiles in DB`, count: profilesCount },
      { label: "General Settings", href: "/general-settings?from=overview", configured: hasGeneral, detail: hasGeneral ? `Configured (Record #${generalId})` : "Not configured", count: hasGeneral ? 1 : 0 },
      { label: "Data & Retention", href: "/data-retention-policy?from=overview", configured: hasRetention, detail: `${retentionCount} retention rules in DB`, count: retentionCount },
      { label: "Notification Settings", href: "/notification-setting?from=overview", configured: hasNotifications, detail: `${notificationsCount} notification events in DB`, count: notificationsCount },
      { label: "Workers & Queues", href: "/scheduler-jobs?from=overview", configured: workersCount > 0, detail: `${workersCount} workers & queues`, count: workersCount },
    ];
    setStatusDetails(detailItems);

    const configuredChecks = detailItems.map((d) => d.configured);
    const pct = Math.min(100, Math.round((configuredChecks.filter(Boolean).length / configuredChecks.length) * 100));

    setMetrics({
      totalTenants: totalTenantsCount,
      organizations: orgsCount,
      profiles: profilesCount,
      retentionRules: retentionCount,
      workersAndQueues: workersCount,
      health: healthStatus,
      configuredPct: pct,
    });

    if (showToast) {
      toast.success("Platform configurations synced from live backend");
    }
  };

  useEffect(() => {
    refreshAllMetrics(false);
  }, []);

  const pendingPct = Math.max(0, 100 - metrics.configuredPct);

  return (
    <div className="min-h-screen bg-background px-4 py-5 text-foreground md:px-6">
      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* Breadcrumb + Tenant */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
              <span>System Administration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">Platform Configuration</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Configure and manage the core platform settings, behavior, and system defaults for Pegatto (platform-wide totals across all tenants).
            </p>
          </div>
        </div>

        {/* 8-Tab Strip */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-sm">
          {TOP_TABS.map((t) => {
            const Icon = t.icon;
            return (
              <Link
                key={t.label}
                href={t.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  t.active
                    ? "bg-[#6222cc] text-white shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </Link>
            );
          })}
        </div>

        {/* 7 Live Tenant-Based KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          <div className="flex items-center gap-3 rounded-xl border border-purple-200 bg-purple-50/70 p-3 dark:border-purple-900/50 dark:bg-purple-950/30">
            <Layers className="h-5 w-5 text-[#6222cc]" />
            <div>
              <p className="text-[11px] text-muted-foreground">Total Tenants</p>
              <p className="text-lg font-bold">{loadingMetrics ? "..." : metrics.totalTenants}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-900/50 dark:bg-blue-950/30">
            <Building2 className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Total Organizations</p>
              <p className="text-lg font-bold">{loadingMetrics ? "..." : metrics.organizations}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3 dark:border-teal-900/50 dark:bg-teal-950/30">
            <Activity className="h-5 w-5 text-teal-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Config Progress</p>
              <p className="text-lg font-bold">{loadingMetrics ? "..." : `${metrics.configuredPct}%`}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
            <Shield className="h-5 w-5 text-amber-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Total Access Profiles</p>
              <p className="text-lg font-bold">{loadingMetrics ? "..." : metrics.profiles}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <Database className="h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Total Retention Rules</p>
              <p className="text-lg font-bold">{loadingMetrics ? "..." : metrics.retentionRules}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-900/50 dark:bg-violet-950/30">
            <Sliders className="h-5 w-5 text-[#6222cc]" />
            <div>
              <p className="text-[11px] text-muted-foreground">Workers &amp; Queues</p>
              <p className="text-lg font-bold">{loadingMetrics ? "..." : metrics.workersAndQueues}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">System Health</p>
              <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{metrics.health}</p>
            </div>
          </div>
        </div>

        {/* Main Grid: 12 Module Cards + Right Status & Quick Actions */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-9 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Settings className="h-4 w-4 text-[#6222cc]" />
              Platform Configuration
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MODULE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.title}
                    href={card.href}
                    className={`group flex flex-col items-center rounded-xl border p-4 text-center transition-all hover:shadow-md ${card.bg}`}
                  >
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-card shadow-sm">
                      <Icon className={`h-5 w-5 ${card.iconColor}`} />
                    </div>
                    <h3 className="text-xs font-semibold text-foreground group-hover:text-[#6222cc]">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                      {card.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 xl:col-span-3">
            {/* Configuration Breakdown Multi-Segment SVG Donut Chart */}
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Activity className="h-4 w-4 text-[#6222cc]" />
                Configuration Breakdown
              </h2>
              {(() => {
                const segments = [
                  { label: "Tenants", count: metrics.totalTenants, color: "#6222cc", dot: "bg-[#6222cc]" },
                  { label: "Notifications", count: statusDetails.find((d) => d.label === "Notification Settings")?.count ?? 0, color: "#10b981", dot: "bg-emerald-500" },
                  { label: "Access Profiles", count: metrics.profiles, color: "#f59e0b", dot: "bg-amber-500" },
                  { label: "Workers & Jobs", count: metrics.workersAndQueues, color: "#3b82f6", dot: "bg-blue-500" },
                  { label: "Retention Rules", count: metrics.retentionRules, color: "#ec4899", dot: "bg-pink-500" },
                ];
                const totalItems = segments.reduce((sum, s) => sum + s.count, 0);
                const radius = 36;
                const circumference = 2 * Math.PI * radius;
                let cumulativeOffset = 0;

                return (
                  <div className="space-y-3">
                    <div className="flex items-center gap-4">
                      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                          <circle
                            cx="48"
                            cy="48"
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="12"
                            className="text-slate-200 dark:text-slate-700"
                          />
                          {!loadingMetrics &&
                            totalItems > 0 &&
                            segments.map((seg) => {
                              if (seg.count <= 0) return null;
                              const segLen = (seg.count / totalItems) * circumference;
                              const dashArray = `${segLen} ${circumference - segLen}`;
                              const dashOffset = -cumulativeOffset;
                              cumulativeOffset += segLen;
                              return (
                                <circle
                                  key={seg.label}
                                  cx="48"
                                  cy="48"
                                  r={radius}
                                  fill="none"
                                  stroke={seg.color}
                                  strokeWidth="12"
                                  strokeDasharray={dashArray}
                                  strokeDashoffset={dashOffset}
                                  className="transition-all duration-500"
                                />
                              );
                            })}
                        </svg>
                        <div className="absolute text-center">
                          <p className="text-base font-bold leading-none">
                            {loadingMetrics ? "..." : totalItems}
                          </p>
                          <p className="mt-0.5 text-[10px] text-muted-foreground">Records</p>
                        </div>
                      </div>
                      <div className="flex-1 space-y-1 text-[11px]">
                        {segments.map((seg) => (
                          <div key={seg.label} className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 truncate">
                              <span className={`h-2 w-2 shrink-0 rounded-full ${seg.dot}`} />
                              <span className="truncate">{seg.label}</span>
                            </span>
                            <strong className="ml-2 shrink-0">
                              {loadingMetrics ? "..." : seg.count}
                            </strong>
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailsOpen(true)}
                      className="inline-flex w-full items-center justify-center rounded-lg border border-border py-1.5 text-xs font-medium hover:bg-muted cursor-pointer"
                    >
                      View Details
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Quick Actions (Live & Working Only) */}
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Zap className="h-4 w-4 text-[#6222cc]" />
                Quick Actions
              </h2>
              <button
                type="button"
                onClick={() => refreshAllMetrics(true)}
                className="flex w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 text-[#6222cc]" />
                <span>Run System Health Check</span>
              </button>
              <button
                type="button"
                onClick={() => refreshAllMetrics(true)}
                className="flex w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#6222cc]" />
                <span>Sync Configurations</span>
              </button>
              <Link
                href="/tenant-management/registration?from=overview"
                className="flex w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted"
              >
                <Building2 className="h-3.5 w-3.5 text-[#6222cc]" />
                <span>Review Tenant Applications</span>
              </Link>
              <Link
                href="/tenant-management/export-deletion?from=overview"
                className="flex w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted"
              >
                <HardDrive className="h-3.5 w-3.5 text-[#6222cc]" />
                <span>Export Tenant Data</span>
              </Link>
              <Link
                href="/scheduler-jobs?from=overview"
                className="flex w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted"
              >
                <CalendarClock className="h-3.5 w-3.5 text-[#6222cc]" />
                <span>Manage Scheduled Jobs</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Configuration Status Details</DialogTitle>
            <DialogDescription>
              Live database readiness across Platform Configuration modules ({metrics.configuredPct}% Configured).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {statusDetails.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      item.configured ? "bg-emerald-500" : "bg-amber-400"
                    }`}
                  />
                  <div>
                    <p className="font-semibold text-foreground">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground">{item.detail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.configured
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                    }`}
                  >
                    {item.configured ? "Configured" : "Pending"}
                  </span>
                  <Link
                    href={item.href}
                    onClick={() => setDetailsOpen(false)}
                    className="rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted"
                  >
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
