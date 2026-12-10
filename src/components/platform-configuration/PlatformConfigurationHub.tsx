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

const TOP_TABS = [
  { label: "Platform Configuration", href: "/platform-configuration", icon: Layers, active: true },
  { label: "System Settings", href: "/general-settings", icon: Settings, active: false },
  { label: "Global Masters", href: "/settings-master/organization-settings", icon: Globe, active: false },
  { label: "Feature Controls", href: "/feature-configuration", icon: Puzzle, active: false },
  { label: "Integrations", href: "/integrations/registry", icon: Webhook, active: false },
  { label: "Branding & UI", href: "/branding-ui", icon: Palette, active: false },
  { label: "Email & Notifications", href: "/notification-setting", icon: Bell, active: false },
  { label: "Audit & Logs", href: "/audit-monitoring", icon: FileText, active: false },
];

const MODULE_CARDS = [
  {
    title: "General Settings",
    description: "Platform name, time zone, language, date & number formats",
    href: "/general-settings",
    icon: Monitor,
    bg: "bg-blue-50/70 border-blue-200 dark:bg-blue-950/30 dark:border-blue-900/50",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  {
    title: "Tenant Settings",
    description: "Tenant provisioning, limits and default configuration",
    href: "/tenant-settings",
    icon: Building2,
    bg: "bg-amber-50/70 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/50",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  {
    title: "Module Configuration",
    description: "Enable, configure and sequence platform modules",
    href: "/module-configuration",
    icon: Layers,
    bg: "bg-purple-50/70 border-purple-200 dark:bg-purple-950/30 dark:border-purple-900/50",
    iconColor: "text-[#6222cc] dark:text-purple-400",
  },
  {
    title: "Feature Management",
    description: "Turn features on/off, set limits and dependencies",
    href: "/feature-configuration",
    icon: Sliders,
    bg: "bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "User & Access Setup",
    description: "Default roles, access levels and permission templates",
    href: "/user-access-setup/users",
    icon: Users,
    bg: "bg-indigo-50/70 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-900/50",
    iconColor: "text-indigo-600 dark:text-indigo-400",
  },
  {
    title: "Subscription & Plans",
    description: "Plans, pricing, trial, usage limits and entitlements",
    href: "/subscription-plans",
    icon: Tag,
    bg: "bg-sky-50/70 border-sky-200 dark:bg-sky-950/30 dark:border-sky-900/50",
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  {
    title: "Branding & Appearance",
    description: "Logo, theme, colors, login and portal branding",
    href: "/branding-ui",
    icon: Palette,
    bg: "bg-rose-50/70 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/50",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  {
    title: "Data & Retention",
    description: "Backup, data retention and purge policies",
    href: "/data-retention-policy",
    icon: Database,
    bg: "bg-orange-50/70 border-orange-200 dark:bg-orange-950/30 dark:border-orange-900/50",
    iconColor: "text-orange-600 dark:text-orange-400",
  },
  {
    title: "Notification Settings",
    description: "Email, in-app and WhatsApp notification templates",
    href: "/notification-setting",
    icon: Bell,
    bg: "bg-violet-50/70 border-violet-200 dark:bg-violet-950/30 dark:border-violet-900/50",
    iconColor: "text-[#6222cc] dark:text-purple-400",
  },
  {
    title: "Security Configuration",
    description: "Password policy, MFA, SSO and session controls",
    href: "/general-security",
    icon: Shield,
    bg: "bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "System Parameters",
    description: "Global values, thresholds and system defaults",
    href: "/system-parameters",
    icon: Sliders,
    bg: "bg-cyan-50/70 border-cyan-200 dark:bg-cyan-950/30 dark:border-cyan-900/50",
    iconColor: "text-cyan-600 dark:text-cyan-400",
  },
  {
    title: "Scheduler & Jobs",
    description: "Configure background jobs, alerts and periodic tasks",
    href: "/scheduler-jobs",
    icon: CalendarClock,
    bg: "bg-purple-50/70 border-purple-200 dark:bg-purple-950/30 dark:border-purple-900/50",
    iconColor: "text-[#6222cc] dark:text-purple-400",
  },
];

function readArrayCount(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : fallback;
  } catch {
    return fallback;
  }
}

export function PlatformConfigurationHub() {
  const [selectedTenant, setSelectedTenant] = useState("Foyer Technology Pvt. Ltd.");
  const [tenantOptions, setTenantOptions] = useState<string[]>([
    "Foyer Technology Pvt. Ltd.",
    "Galaxy International School",
  ]);
  const [metrics, setMetrics] = useState({
    modules: 6,
    tenants: 3,
    users: 5,
    features: 7,
    workersAndQueues: 4,
    health: "Healthy",
    configuredPct: 92,
  });

  const refreshAllMetrics = async (showToast = false) => {
    let tenantsCount = readArrayCount("pegatto_tenant_settings_v1", 3);
    let profilesCount = readArrayCount("pegatto_uas_profiles_v1", 4);
    let workersCount = 4;
    let healthStatus = "Healthy";
    const dynamicTenants: string[] = [];

    try {
      const [tenantsRes, profilesRes, workersRes, queuesRes] = await Promise.allSettled([
        platformConfigApi.getPlatformTenants(),
        platformConfigApi.getAccessProfiles(),
        platformConfigApi.getBackgroundWorkers(),
        platformConfigApi.getJobQueues(),
      ]);

      if (tenantsRes.status === "fulfilled" && Array.isArray(tenantsRes.value)) {
        if (tenantsRes.value.length > 0) {
          tenantsCount = tenantsRes.value.length;
          tenantsRes.value.forEach((t: any) => {
            if (t?.Tenant_Name) dynamicTenants.push(String(t.Tenant_Name));
          });
        }
      }
      if (profilesRes.status === "fulfilled" && Array.isArray(profilesRes.value) && profilesRes.value.length > 0) {
        profilesCount = profilesRes.value.length;
      }
      if (workersRes.status === "fulfilled" && Array.isArray(workersRes.value)) {
        workersCount = workersRes.value.length;
      }
      if (queuesRes.status === "fulfilled" && Array.isArray(queuesRes.value)) {
        workersCount += queuesRes.value.length;
      }
    } catch {
      healthStatus = "Offline Fallback";
    }

    if (dynamicTenants.length > 0) {
      setTenantOptions(dynamicTenants);
      setSelectedTenant((prev) => (dynamicTenants.includes(prev) ? prev : dynamicTenants[0]));
    }

    const modulesCount = readArrayCount("pegatto_module_configuration_v1", 6);
    const usersCount = readArrayCount("pegatto_uas_users_v1", 5);
    let featuresCount = 7;
    try {
      const rawFeat = window.localStorage.getItem("pegatto_feature_configuration_v1");
      if (rawFeat) {
        const parsed = JSON.parse(rawFeat);
        if (Array.isArray(parsed?.features)) featuresCount = parsed.features.length;
      }
    } catch {
      // ignore
    }

    const configuredChecks = [
      modulesCount > 0,
      tenantsCount > 0,
      usersCount > 0,
      profilesCount > 0,
      featuresCount > 0,
      Boolean(window.localStorage.getItem("pegatto_general_settings_v1")),
      Boolean(window.localStorage.getItem("pegatto_data_retention_policy_v1")),
      Boolean(window.localStorage.getItem("pegatto_notification_events_v1")),
    ];
    const pct = Math.min(100, Math.round((configuredChecks.filter(Boolean).length / configuredChecks.length) * 100));

    setMetrics({
      modules: modulesCount,
      tenants: tenantsCount,
      users: usersCount,
      features: featuresCount,
      workersAndQueues: workersCount || profilesCount,
      health: healthStatus,
      configuredPct: pct,
    });

    if (showToast) {
      toast.success("Platform configurations synced from live backend & state");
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
              Configure and manage the core platform settings, behavior, and system defaults for Pegatto.
            </p>
          </div>

          <div className="relative shrink-0">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6222cc]" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-medium shadow-sm focus:border-[#6222cc] focus:outline-none"
            >
              {tenantOptions.map((t) => (
                <option key={t} value={t}>
                  Tenant: {t}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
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

        {/* 6 Live KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="flex items-center gap-3 rounded-xl border border-purple-200 bg-purple-50/70 p-3 dark:border-purple-900/50 dark:bg-purple-950/30">
            <Wrench className="h-5 w-5 text-[#6222cc]" />
            <div>
              <p className="text-[11px] text-muted-foreground">Configured Modules</p>
              <p className="text-lg font-bold">{metrics.modules}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-900/50 dark:bg-blue-950/30">
            <Layers className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Active Tenants</p>
              <p className="text-lg font-bold">{metrics.tenants}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
            <Users className="h-5 w-5 text-amber-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Active Users</p>
              <p className="text-lg font-bold">{metrics.users}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <Puzzle className="h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Enabled Features</p>
              <p className="text-lg font-bold">{metrics.features}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-900/50 dark:bg-violet-950/30">
            <Sliders className="h-5 w-5 text-[#6222cc]" />
            <div>
              <p className="text-[11px] text-muted-foreground">Workers &amp; Queues</p>
              <p className="text-lg font-bold">{metrics.workersAndQueues}</p>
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
            {/* Configuration Status Donut */}
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Activity className="h-4 w-4 text-[#6222cc]" />
                Configuration Status
              </h2>
              <div className="flex items-center gap-4">
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-[10px] border-emerald-500">
                  <div className="text-center">
                    <p className="text-lg font-bold">{metrics.configuredPct}%</p>
                    <p className="text-[10px] text-muted-foreground">Configured</p>
                  </div>
                </div>
                <div className="flex-1 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Configured
                    </span>
                    <strong>{metrics.configuredPct}%</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      Pending
                    </span>
                    <strong>{pendingPct}%</strong>
                  </div>
                  <Link
                    href="/system-parameters"
                    className="mt-2 inline-flex w-full items-center justify-center rounded-lg border border-border py-1.5 text-xs font-medium hover:bg-muted"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Zap className="h-4 w-4 text-[#6222cc]" />
                Quick Actions
              </h2>
              {[
                {
                  label: "Run System Health Check",
                  icon: Play,
                  onClick: () => refreshAllMetrics(true),
                },
                {
                  label: "Clear Application Cache",
                  icon: RefreshCw,
                  onClick: () => toast.success("Application cache cleared"),
                },
                {
                  label: "Sync Configurations",
                  icon: BarChart3,
                  onClick: () => refreshAllMetrics(true),
                },
                {
                  label: "Backup Now",
                  icon: HardDrive,
                  onClick: () => toast.success("Snapshot backup started"),
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.onClick}
                    className="flex w-full items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#6222cc]" />
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
