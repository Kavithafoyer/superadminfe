"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Database,
  Globe,
  Info,
  Layers,
  Lock,
  MoreHorizontal,
  Palette,
  Puzzle,
  RotateCcw,
  Save,
  Settings,
  Shield,
  Sliders,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";

const PLATFORM_TABS = [
  { label: "General Settings", href: "/general-settings", icon: Settings, active: true },
  { label: "Tenant Settings", href: "/tenant-settings", icon: Building2, active: false },
  { label: "Module Configuration", href: "/module-configuration", icon: Layers, active: false },
  { label: "Feature Controls", href: "/feature-configuration", icon: Puzzle, active: false },
  { label: "Branding & UI", href: "/branding-ui", icon: Palette, active: false },
  { label: "Email & Notifications", href: "/notification-setting", icon: Bell, active: false },
  { label: "Security & Access", href: "/user-access-setup/users", icon: Shield, active: false },
  { label: "Data & Retention", href: "/data-retention-policy", icon: Database, active: false },
  { label: "Other Settings", href: "/system-parameters", icon: MoreHorizontal, active: false },
];

interface GeneralSettingsState {
  platformName: string;
  platformUrl: string;
  defaultLanguage: string;
  defaultTimeZone: string;
  dateFormat: string;
  timeFormat: string;
  currency: string;
  weekStartDay: string;
  enableMultiTenant: boolean;
  enableSelfRegistration: boolean;
  enableLocalization: boolean;
  allowUserProfileCustomization: boolean;
  enableThemes: boolean;
  showProductAnnouncements: boolean;
  enableAutoUpdates: boolean;
  sessionTimeout: number;
  idleTimeout: number;
  rememberMe: boolean;
  allowConcurrentSessions: boolean;
  forcePasswordChange: boolean;
  forcePasswordDays: number;
}

const DEFAULT_SETTINGS: GeneralSettingsState = {
  platformName: "Pegatto",
  platformUrl: "https://app.pegatto.in",
  defaultLanguage: "English (India)",
  defaultTimeZone: "Asia/Kolkata (IST)",
  dateFormat: "DD MMM YYYY (02 Dec 2026)",
  timeFormat: "12 Hour (AM/PM)",
  currency: "INR (₹)",
  weekStartDay: "Monday",
  enableMultiTenant: true,
  enableSelfRegistration: true,
  enableLocalization: true,
  allowUserProfileCustomization: true,
  enableThemes: true,
  showProductAnnouncements: true,
  enableAutoUpdates: true,
  sessionTimeout: 30,
  idleTimeout: 15,
  rememberMe: true,
  allowConcurrentSessions: true,
  forcePasswordChange: false,
  forcePasswordDays: 90,
};

export function GeneralSettingsScreen() {
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [form, setForm] = useState<GeneralSettingsState>(DEFAULT_SETTINGS);
  const [lastUpdated, setLastUpdated] = useState("02 Dec 2026, 10:24 AM");
  const [settingId, setSettingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getGeneralSetting(selectedTenantId ?? undefined);
        if (!active || !res) return;
        setSettingId(res.id ?? null);
        const cfg = res.Config_JSON && Object.keys(res.Config_JSON).length > 0
          ? res.Config_JSON
          : {
              platformName: res.Platform_Name || DEFAULT_SETTINGS.platformName,
              platformUrl: res.Platform_URL || DEFAULT_SETTINGS.platformUrl,
              defaultLanguage: res.Default_Language || DEFAULT_SETTINGS.defaultLanguage,
              defaultTimeZone: res.Default_Time_Zone || DEFAULT_SETTINGS.defaultTimeZone,
              dateFormat: res.Date_Format || DEFAULT_SETTINGS.dateFormat,
              timeFormat: res.Time_Format || DEFAULT_SETTINGS.timeFormat,
              currency: res.Currency || DEFAULT_SETTINGS.currency,
              weekStartDay: res.Week_Start_Day || DEFAULT_SETTINGS.weekStartDay,
            };
        setForm({ ...DEFAULT_SETTINGS, ...cfg });
        if (res.Updated_Date) {
          setLastUpdated(new Date(res.Updated_Date).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }));
        }
      } catch (err) {
        console.warn("Failed to load general settings:", err);
      }
    })();
    return () => { active = false; };
  }, [selectedTenantId]);

  const handleSave = async () => {
    try {
      await platformConfigApi.saveGeneralSetting({
        ...(settingId ? { id: settingId } : {}),
        Tenant_Id: selectedTenantId,
        Platform_Name: form.platformName,
        Platform_URL: form.platformUrl,
        Default_Language: form.defaultLanguage,
        Default_Time_Zone: form.defaultTimeZone,
        Date_Format: form.dateFormat,
        Time_Format: form.timeFormat,
        Currency: form.currency,
        Week_Start_Day: form.weekStartDay,
        Config_JSON: form,
      });
      setLastUpdated(new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }));
      toast.success("General platform settings saved to database");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save general platform settings");
    }
  };

  const handleReset = () => {
    setForm(DEFAULT_SETTINGS);
    toast.info("Reset to default platform settings");
  };

  return (
    <div className="min-h-screen bg-background px-4 py-5 text-foreground md:px-6">
      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* Breadcrumb + Tenant */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
              <span>System Administration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span>Platform Configuration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">General Settings</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Configure core platform preferences, organizational defaults and global settings.
            </p>
          </div>

          <div className="relative shrink-0">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6222cc]" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-medium shadow-sm"
            >
              {tenantList.map((t) => (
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
          {PLATFORM_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.label}
                href={tab.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  tab.active
                    ? "bg-[#6222cc] text-white shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>

        {/* 6 Summary Pills */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Platform Status</p>
              <p className="text-xs font-bold">Operational</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-purple-200 bg-purple-50/70 p-3 dark:border-purple-900/50 dark:bg-purple-950/30">
            <Clock className="h-5 w-5 text-[#6222cc]" />
            <div>
              <p className="text-[11px] text-muted-foreground">Default Time Zone</p>
              <p className="text-xs font-bold">{form.defaultTimeZone}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-900/50 dark:bg-blue-950/30">
            <Globe className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Default Language</p>
              <p className="text-xs font-bold">{form.defaultLanguage}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
            <Calendar className="h-5 w-5 text-amber-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Date Format</p>
              <p className="text-xs font-bold">DD MMM YYYY</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900/50 dark:bg-rose-950/30">
            <Coins className="h-5 w-5 text-rose-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Currency</p>
              <p className="text-xs font-bold">{form.currency}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <Calendar className="h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Week Start Day</p>
              <p className="text-xs font-bold">{form.weekStartDay}</p>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* General Platform Settings */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-6 space-y-3 text-xs">
            <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
              <Settings className="h-4 w-4 text-[#6222cc]" />
              General Platform Settings
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium">
                  Platform Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.platformName}
                  onChange={(e) => setForm({ ...form, platformName: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">
                  Platform URL <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.platformUrl}
                  onChange={(e) => setForm({ ...form, platformUrl: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">
                  Default Language <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.defaultLanguage}
                  onChange={(e) => setForm({ ...form, defaultLanguage: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                >
                  <option value="English (India)">English (India)</option>
                  <option value="English (US)">English (US)</option>
                  <option value="English (UK)">English (UK)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">
                  Default Time Zone <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.defaultTimeZone}
                  onChange={(e) => setForm({ ...form, defaultTimeZone: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                >
                  <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York (EST)">America/New_York (EST)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">
                  Date Format <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.dateFormat}
                  onChange={(e) => setForm({ ...form, dateFormat: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                >
                  <option value="DD MMM YYYY (02 Dec 2026)">DD MMM YYYY (02 Dec 2026)</option>
                  <option value="YYYY-MM-DD (2026-12-02)">YYYY-MM-DD (2026-12-02)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">
                  Time Format <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.timeFormat}
                  onChange={(e) => setForm({ ...form, timeFormat: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                >
                  <option value="12 Hour (AM/PM)">12 Hour (AM/PM)</option>
                  <option value="24 Hour">24 Hour</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">
                  Currency <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                >
                  <option value="INR (₹)">INR (₹)</option>
                  <option value="USD ($)">USD ($)</option>
                  <option value="EUR (€)">EUR (€)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">
                  Week Start Day <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.weekStartDay}
                  onChange={(e) => setForm({ ...form, weekStartDay: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                >
                  <option value="Monday">Monday</option>
                  <option value="Sunday">Sunday</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-lg border border-border p-2.5">
                <ToggleSwitch
                  checked={form.enableMultiTenant}
                  onCheckedChange={(v) => setForm({ ...form, enableMultiTenant: v })}
                />
                <div>
                  <p className="font-semibold">Enable Multi-Tenant</p>
                  <p className="text-[11px] text-muted-foreground">
                    Allow multiple organizations (tenants) on the platform
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border border-border p-2.5">
                <ToggleSwitch
                  checked={form.enableSelfRegistration}
                  onCheckedChange={(v) => setForm({ ...form, enableSelfRegistration: v })}
                />
                <div>
                  <p className="font-semibold">Enable Self Registration</p>
                  <p className="text-[11px] text-muted-foreground">
                    Allow users/tenants to sign up
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Platform Preferences + System Information + Session & Access */}
          <div className="space-y-4 lg:col-span-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5 text-xs">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Sliders className="h-4 w-4 text-[#6222cc]" />
                  Platform Preferences
                </h2>
                {[
                  {
                    label: "Enable Localization (Multi-Language)",
                    val: form.enableLocalization,
                    onChange: (v: boolean) => setForm({ ...form, enableLocalization: v }),
                  },
                  {
                    label: "Allow User Profile Customization",
                    val: form.allowUserProfileCustomization,
                    onChange: (v: boolean) =>
                      setForm({ ...form, allowUserProfileCustomization: v }),
                  },
                  {
                    label: "Enable Themes (Light/Dark)",
                    val: form.enableThemes,
                    onChange: (v: boolean) => setForm({ ...form, enableThemes: v }),
                  },
                  {
                    label: "Show Product Announcements",
                    val: form.showProductAnnouncements,
                    onChange: (v: boolean) => setForm({ ...form, showProductAnnouncements: v }),
                  },
                  {
                    label: "Enable Auto Updates",
                    val: form.enableAutoUpdates,
                    onChange: (v: boolean) => setForm({ ...form, enableAutoUpdates: v }),
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <span>{row.label}</span>
                    <ToggleSwitch checked={row.val} onCheckedChange={row.onChange} />
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5 text-xs">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Info className="h-4 w-4 text-[#6222cc]" />
                  System Information
                </h2>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Platform Version</span>
                  <span className="rounded bg-[#6222cc]/10 px-2 py-0.5 font-semibold text-[#6222cc]">
                    v2.0.0
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last Updated</span>
                  <strong>{lastUpdated}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Database</span>
                  <strong>PostgreSQL 16</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Environment</span>
                  <strong>Production</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Uptime</span>
                  <strong className="text-emerald-600">99.9%</strong>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3 text-xs">
              <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                <Lock className="h-4 w-4 text-[#6222cc]" />
                Session &amp; Access
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2.5">
                  <div>
                    <label className="mb-1 block font-medium">
                      Session Timeout (minutes) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={form.sessionTimeout}
                      onChange={(e) =>
                        setForm({ ...form, sessionTimeout: Number(e.target.value) || 30 })
                      }
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">
                      Idle Timeout (minutes) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={form.idleTimeout}
                      onChange={(e) =>
                        setForm({ ...form, idleTimeout: Number(e.target.value) || 15 })
                      }
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                </div>
                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between">
                    <span>Remember Me</span>
                    <ToggleSwitch
                      checked={form.rememberMe}
                      onCheckedChange={(v) => setForm({ ...form, rememberMe: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Allow Concurrent Sessions</span>
                    <ToggleSwitch
                      checked={form.allowConcurrentSessions}
                      onCheckedChange={(v) =>
                        setForm({ ...form, allowConcurrentSessions: v })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ToggleSwitch
                        checked={form.forcePasswordChange}
                        onCheckedChange={(v) =>
                          setForm({ ...form, forcePasswordChange: v })
                        }
                      />
                      <span>Force Password Change (days)</span>
                    </div>
                    <input
                      type="number"
                      value={form.forcePasswordDays}
                      onChange={(e) =>
                        setForm({ ...form, forcePasswordDays: Number(e.target.value) || 90 })
                      }
                      className="h-8 w-16 rounded border border-border bg-background px-2 text-center"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-medium hover:bg-muted"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Defaults
          </button>
        </div>
      </div>
    </div>
  );
}
