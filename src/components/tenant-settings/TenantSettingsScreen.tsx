"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Filter,
  Hourglass,
  Layers,
  MoreHorizontal,
  Palette,
  PauseCircle,
  Pencil,
  Plus,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import {
  useDeleteTenantLifecycleMutation,
  useGetTenantLifecycleListQuery,
} from "@/service/api/superAdminService";
import {
  INITIAL_TENANTS,
  TENANT_SETTINGS_STORAGE_KEY,
  TenantSettingsItem,
} from "./AddTenantWizard";

const PLATFORM_TABS = [
  { label: "General Settings", href: "/general-settings", icon: Settings, active: false },
  { label: "Tenant Settings", href: "/tenant-settings", icon: Building2, active: true },
  { label: "Module Configuration", href: "/module-configuration", icon: Layers, active: false },
  { label: "Feature Controls", href: "/feature-configuration", icon: Puzzle, active: false },
  { label: "Branding & UI", href: "/branding-ui", icon: Palette, active: false },
  { label: "Email & Notifications", href: "/notification-setting", icon: Bell, active: false },
  { label: "Security & Access", href: "/user-access-setup/users", icon: Shield, active: false },
  { label: "Data & Retention", href: "/data-retention-policy", icon: Database, active: false },
  { label: "Other Settings", href: "/system-parameters", icon: MoreHorizontal, active: false },
];

const DEFAULTS_KEY = "pegatto_tenant_defaults_v1";

export function TenantSettingsScreen({
  apiMode = "platform-config",
  addPath,
}: {
  apiMode?: "platform-config" | "tenant-management";
  addPath?: string;
} = {}) {
  const router = useRouter();
  const isLifecycleMode = apiMode === "tenant-management";
  const targetAddPath = addPath || (isLifecycleMode ? "/tenant-management/create" : "/tenant-settings/add");
  const { data: lifecycleRes, refetch: refetchLifecycle } = useGetTenantLifecycleListQuery({}, { skip: !isLifecycleMode });
  const [deleteLifecycleTenant] = useDeleteTenantLifecycleMutation();
  const { tenants: tenantList, selectedTenant: selectedTenantScope, setSelectedTenant: setSelectedTenantScope } = usePlatformTenants();
  const [view, setView] = useState<"list" | "defaults">("list");
  const [selectedSettingsTenant, setSelectedSettingsTenant] = useState<TenantSettingsItem | null>(null);
  const [analyticsTenant, setAnalyticsTenant] = useState<TenantSettingsItem | null>(null);
  const [analyticsUsersCount, setAnalyticsUsersCount] = useState<number | null>(null);
  const [tenants, setTenants] = useState<TenantSettingsItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "Active" | "Trial" | "Suspended">("ALL");

  const [defaults, setDefaults] = useState({
    provisioning: "Admin Approval",
    idFormat: "TEN-{YYYY}-{####}",
    defaultPlan: "Free Core",
    trialPeriodDays: 14,
    defaultStorage: "10 GB",
    defaultUserLimit: "3",
    allowSelfReg: true,
    allowPlanChange: true,
    autoProvisionOnPayment: true,
    inactivityDays: 60,
    autoSuspend: true,
    autoDeactivateDays: 180,
    retentionAfterDeactivation: 90,
    allowDataExport: true,
    maxUsersPerTenant: 100,
    storagePerTenantGb: 500,
    maxProductsPerTenant: 6,
    maxAddonsPerTenant: 20,
    apiRateLimit: 5000,
    defaultRoles: ["Tenant Admin", "User", "Viewer"],
    defaultModules: ["CRM", "Sales", "Education"],
    allowTenantBranding: true,
    defaultTheme: "Pegatto (Light)",
    sendCreationEmail: true,
    sendTrialReminder: true,
    sendRenewalReminder: true,
  });

  useEffect(() => {
    if (isLifecycleMode) {
      const raw = Array.isArray(lifecycleRes?.data) ? lifecycleRes.data : [];
      const mapped: TenantSettingsItem[] = raw.map((t: any) => ({
        ...INITIAL_TENANTS[0],
        id: String(t.id),
        tenantName: t.tenant_name || "",
        tenantId: t.tenant_code || `TEN-${t.id}`,
        domain: t.domain || t.subdomain || "",
        industry: t.custom_settings?.industry || t.product_name || "",
        orgType: t.custom_settings?.org_type || "Company",
        address: t.custom_settings?.address || "",
        city: t.custom_settings?.city || "",
        state: t.custom_settings?.state || "",
        country: t.custom_settings?.country || "India",
        pinCode: t.custom_settings?.pin_code || "",
        plan: t.plan_name || "Standard",
        billingCycle: t.custom_settings?.billing_cycle || "Yearly (Save 20%)",
        maxUsers: Number(t.total_seats ?? t.active_users ?? 0),
        storageGb: Number(t.storage_gb ?? 0),
        storageLimit: `${t.storage_gb ?? 0} GB`,
        maxProducts: Number(t.custom_settings?.max_products ?? 1),
        maxAddons: Number(t.custom_settings?.max_addons ?? 0),
        modules: Array.isArray(t.custom_settings?.assigned_modules) ? t.custom_settings.assigned_modules : [],
        adminName: t.primary_contact_name || t.account_name || "",
        adminEmail: t.primary_contact_email || "",
        adminMobile: t.primary_contact_phone || "",
        primaryColor: t.custom_settings?.primary_color || "#6222cc",
        secondaryColor: t.custom_settings?.secondary_color || "#e9d8ff",
        theme: t.custom_settings?.theme || "Light",
        status: (["Active", "Trial", "Suspended", "Draft"].includes(t.status) ? t.status : "Active") as TenantSettingsItem["status"],
      }));
      setTenants(mapped);
      return;
    }

    let active = true;
    const loadTenants = async () => {
      try {
        const res = await platformConfigApi.getPlatformTenants();
        if (active && Array.isArray(res)) {
          const mapped: TenantSettingsItem[] = res.map((t: any) => ({
            ...INITIAL_TENANTS[0],
            id: String(t.id ?? t.Tenant_Code ?? Date.now()),
            tenantName: t.Tenant_Name || "",
            tenantId: t.Tenant_Code || `TEN-${t.id}`,
            domain: t.Domain_URL || "",
            industry: t.Industry_Edition || "",
            orgType: t.Organization_Type || "Company",
            address: t.Address || "",
            city: t.City || "",
            state: t.State || "",
            country: t.Country || "India",
            pinCode: t.PIN_Code || "",
            plan: t.Plan_Name || "Professional",
            billingCycle: t.Billing_Cycle || "Yearly (Save 20%)",
            maxUsers: Number(t.Max_Users || 0),
            storageGb: Number(t.Storage_Limit_GB || 0),
            storageLimit: `${t.Storage_Limit_GB || 0} GB`,
            maxProducts: Number(t.Max_Products || 0),
            maxAddons: Number(t.Max_Addons || 0),
            modules: Array.isArray(t.Module_Access) ? t.Module_Access : [],
            adminName: t.Admin_Name || "",
            adminEmail: t.Admin_Email || "",
            adminMobile: t.Admin_Mobile || "",
            primaryColor: t.Branding_Primary_Color || "#6222cc",
            secondaryColor: t.Branding_Secondary_Color || "#e9d8ff",
            theme: t.Branding_Theme || "Light",
            status: (t.Status as TenantSettingsItem["status"]) || "Active",
          }));
          setTenants(mapped);
          return;
        }
      } catch {
        toast.error("Unable to fetch tenants from backend API");
      }
      if (active) setTenants([]);
    };
    loadTenants();
    (async () => {
      try {
        const sysRes = await platformConfigApi.getSystemParameterSetting();
        const cfg = sysRes?.Config_JSON || sysRes?.data?.Config_JSON || {};
        if (active && cfg?.tenant_defaults && typeof cfg.tenant_defaults === "object") {
          setDefaults((prev) => ({ ...prev, ...cfg.tenant_defaults }));
        }
      } catch {
        // ignore if SystemParameterCRUD unreachable
      }
    })();
    const totalTenantsCount = tenants.length;
  const activeTenantsCount = tenants.filter((t) => t.status === "Active").length;
  const trialTenantsCount = tenants.filter((t) => t.status === "Trial").length;
  const paidTenantsCount = tenants.filter((t) => t.status === "Active" && t.plan !== "Basic").length;
  const suspendedTenantsCount = tenants.filter((t) => t.status === "Suspended").length;
  const draftTenantsCount = tenants.filter((t) => t.status === "Draft").length;

  return () => {
      active = false;
    };
  }, [isLifecycleMode, lifecycleRes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchesQ =
        !q ||
        t.tenantName.toLowerCase().includes(q) ||
        t.tenantId.toLowerCase().includes(q) ||
        t.domain.toLowerCase().includes(q) ||
        t.plan.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [tenants, search, statusFilter]);

  const handleExport = () => {
    const header = "Tenant Name,Tenant ID,Plan,Domain,Users,Storage,Valid Till,Status";
    const rows = filtered.map(
      (t) =>
        `"${t.tenantName}","${t.tenantId}","${t.plan}","${t.domain}",${t.maxUsers},"${t.storageLimit}","${t.validTill || "31 Mar 2027"}","${t.status}"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pegatto-tenants.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported tenants CSV");
  };

  const handleDelete = async (id: string) => {
    try {
      if (isLifecycleMode) {
        await deleteLifecycleTenant(id).unwrap();
        await refetchLifecycle();
      } else if (/^\d+$/.test(String(id))) {
        await platformConfigApi.deletePlatformTenant(id);
      }
      setTenants((prev) => prev.filter((t) => t.id !== id));
      toast.success("Tenant removed from database");
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || "Failed to delete tenant");
    }
  };

  const saveDefaults = async () => {
    try {
      const sysRes = await platformConfigApi.getSystemParameterSetting().catch(() => null);
      const existingCfg = sysRes?.Config_JSON || sysRes?.data?.Config_JSON || {};
      await platformConfigApi.saveSystemParameterSetting({
        Tenant_Id: null,
        Config_JSON: { ...existingCfg, tenant_defaults: defaults },
      });
      toast.success("Tenant configuration & defaults saved in database");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save tenant defaults");
    }
  };

  const totalTenantsCount = tenants.length;
  const activeTenantsCount = tenants.filter((t) => t.status === "Active").length;
  const trialTenantsCount = tenants.filter((t) => t.status === "Trial").length;
  const paidTenantsCount = tenants.filter((t) => t.status === "Active" && t.plan !== "Basic").length;
  const suspendedTenantsCount = tenants.filter((t) => t.status === "Suspended").length;
  const draftTenantsCount = tenants.filter((t) => t.status === "Draft").length;

  return (
    <div className="min-h-screen bg-background px-4 py-5 text-foreground md:px-6">
      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* Breadcrumb + Scope */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
              <span>System Administration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span>Platform Configuration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">Tenant Settings</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {view === "list"
                ? "View, manage and configure tenant setups, plans, access limits and lifecycle."
                : "Configure tenant provisioning, defaults, access limits and lifecycle policies."}
            </p>
          </div>
        </div>

        {/* 8-Tab Platform Strip */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-sm">
          {PLATFORM_TABS.map((tab) => {
            const Icon = tab.icon;
            const totalTenantsCount = tenants.length;
  const activeTenantsCount = tenants.filter((t) => t.status === "Active").length;
  const trialTenantsCount = tenants.filter((t) => t.status === "Trial").length;
  const paidTenantsCount = tenants.filter((t) => t.status === "Active" && t.plan !== "Basic").length;
  const suspendedTenantsCount = tenants.filter((t) => t.status === "Suspended").length;
  const draftTenantsCount = tenants.filter((t) => t.status === "Draft").length;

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

        {/* 6 KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="flex items-center gap-3 rounded-xl border border-purple-200 bg-purple-50/70 p-3 dark:border-purple-900/50 dark:bg-purple-950/30">
            <Users className="h-5 w-5 text-[#6222cc]" />
            <div>
              <p className="text-[11px] text-muted-foreground">Total Tenants</p>
              <p className="text-lg font-bold">{totalTenantsCount}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Active</p>
              <p className="text-lg font-bold">{activeTenantsCount}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
            <Hourglass className="h-5 w-5 text-amber-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Trial</p>
              <p className="text-lg font-bold">{trialTenantsCount}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-900/50 dark:bg-blue-950/30">
            <Layers className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Paid</p>
              <p className="text-lg font-bold">{paidTenantsCount}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900/50 dark:bg-rose-950/30">
            <PauseCircle className="h-5 w-5 text-rose-600" />
            <div>
              <p className="text-[11px] text-muted-foreground">Suspended</p>
              <p className="text-lg font-bold">{suspendedTenantsCount}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-900/50 dark:bg-violet-950/30">
            <Trash2 className="h-5 w-5 text-[#6222cc]" />
            <div>
              <p className="text-[11px] text-muted-foreground">Draft / Inactive</p>
              <p className="text-lg font-bold">{draftTenantsCount}</p>
            </div>
          </div>
        </div>

        {/* Sub-view Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-border bg-card p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setView("list")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                view === "list"
                  ? "bg-[#6222cc] text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Tenants ({tenants.length})
            </button>
            <button
              type="button"
              onClick={() => setView("defaults")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                view === "defaults"
                  ? "bg-[#6222cc] text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Configuration &amp; Defaults
            </button>
          </div>

          {view === "list" && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[230px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by Tenant Name, ID, Domain or Plan..."
                  className="h-9 w-full rounded-lg border border-border bg-card pl-8 pr-3 text-xs"
                />
              </div>
              <div className="relative">
                <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6222cc]" />
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as "ALL" | "Active" | "Trial" | "Suspended"
                    )
                  }
                  className="h-9 appearance-none rounded-lg border border-border bg-card pl-8 pr-7 text-xs font-medium"
                >
                  <option value="ALL">Filters: All</option>
                  <option value="Active">Active</option>
                  <option value="Trial">Trial</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium hover:bg-muted"
              >
                <Download className="h-3.5 w-3.5 text-[#6222cc]" />
                Export
              </button>
              <button
                type="button"
                onClick={() => router.push(targetAddPath)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Tenant
              </button>
            </div>
          )}
        </div>

        {/* View 1: Tenants List */}
        {view === "list" && (
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="p-2.5">Tenant Name</th>
                    <th className="p-2.5">Tenant ID</th>
                    <th className="p-2.5">Plan</th>
                    <th className="p-2.5">Domain / URL</th>
                    <th className="p-2.5">Users</th>
                    <th className="p-2.5">Storage</th>
                    <th className="p-2.5">Valid Till</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/40">
                      <td className="p-2.5">
                        <p className="font-semibold">{t.tenantName}</p>
                        <p className="text-[11px] text-muted-foreground">{t.industry}</p>
                      </td>
                      <td className="p-2.5 font-mono text-[#6222cc]">{t.tenantId}</td>
                      <td className="p-2.5">
                        <span className="rounded-md bg-[#6222cc]/10 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]">
                          {t.plan}
                        </span>
                      </td>
                      <td className="p-2.5 text-muted-foreground">{t.domain}</td>
                      <td className="p-2.5">
                        {t.maxUsers > 0 ? t.maxUsers : "—"}
                      </td>
                      <td className="p-2.5">
                        {t.storageLimit && t.storageLimit !== "0 GB" ? t.storageLimit : "—"}
                      </td>
                      <td className="p-2.5 text-muted-foreground">
                        {t.validTill || "—"}
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            t.status === "Active"
                              ? "bg-emerald-100 text-emerald-700"
                              : t.status === "Trial"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="p-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Edit tenant"
                            aria-label={`Edit ${t.tenantName}`}
                            onClick={() => router.push(`${targetAddPath}?id=${encodeURIComponent(t.id)}`)}
                            className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Tenant settings"
                            aria-label={`Settings for ${t.tenantName}`}
                            onClick={() => {
                              setSelectedSettingsTenant(t);
                              setView("defaults");
                            }}
                            className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                          >
                            <Settings className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Tenant analytics"
                            aria-label={`Analytics for ${t.tenantName}`}
                            onClick={() => {
                              setAnalyticsTenant(t);
                              setAnalyticsUsersCount(null);
                              const slug = String(t.domain || "").split(".")[0] || undefined;
                              platformConfigApi
                                .getUsersList(/^\d+$/.test(String(t.id)) ? Number(t.id) : undefined, slug)
                                .then((res) => {
                                  const arr = Array.isArray(res) ? res : (res?.results || res?.data || []);
                                  setAnalyticsUsersCount(Array.isArray(arr) ? arr.length : 0);
                                })
                                .catch(() => setAnalyticsUsersCount(0));
                            }}
                            className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete tenant"
                            aria-label={`Delete ${t.tenantName}`}
                            onClick={() => {
                              if (window.confirm(`Delete tenant "${t.tenantName}"?`)) {
                                handleDelete(t.id);
                              }
                            }}
                            className="rounded p-1 text-muted-foreground hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>Showing 1–{filtered.length} of {tenants.length} tenants</span>
              <div className="flex items-center gap-1">
                <ChevronLeft className="h-4 w-4 opacity-50" />
                <span className="flex h-6 w-6 items-center justify-center rounded bg-[#6222cc] text-white">
                  1
                </span>
                <ChevronRight className="h-4 w-4 opacity-50" />
              </div>
            </div>
          </div>
        )}

        {/* View 2: Configuration & Defaults (Screenshot 9) */}
        {view === "defaults" && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#6222cc]/25 bg-[#6222cc]/5 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#6222cc]" />
                <span>
                  {selectedSettingsTenant ? (
                    <>
                      Configuring settings for Tenant:{" "}
                      <strong className="text-foreground">
                        {selectedSettingsTenant.tenantName}
                      </strong>{" "}
                      ({selectedSettingsTenant.tenantId})
                    </>
                  ) : (
                    "Global Tenant Configuration & Defaults"
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSettingsTenant(null);
                  setView("list");
                }}
                className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium hover:bg-muted"
              >
                Back to All Tenants
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Building2 className="h-4 w-4 text-[#6222cc]" />
                  Tenant Configuration
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-medium">Tenant Provisioning *</label>
                    <select
                      value={defaults.provisioning}
                      onChange={(e) => setDefaults({ ...defaults, provisioning: e.target.value })}
                      className="h-8 w-full rounded-lg border border-border bg-background px-2"
                    >
                      <option value="Admin Approval">Admin Approval</option>
                      <option value="Instant Auto-Provision">Instant Auto-Provision</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Tenant ID Format *</label>
                    <input
                      type="text"
                      value={defaults.idFormat}
                      onChange={(e) => setDefaults({ ...defaults, idFormat: e.target.value })}
                      className="h-8 w-full rounded-lg border border-border bg-background px-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Default Plan *</label>
                    <select
                      value={defaults.defaultPlan}
                      onChange={(e) => setDefaults({ ...defaults, defaultPlan: e.target.value })}
                      className="h-8 w-full rounded-lg border border-border bg-background px-2"
                    >
                      <option value="Free Core">Free Core</option>
                      <option value="Basic">Basic</option>
                      <option value="Professional">Professional</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Trial Period (Days)</label>
                    <input
                      type="number"
                      value={defaults.trialPeriodDays}
                      onChange={(e) =>
                        setDefaults({ ...defaults, trialPeriodDays: Number(e.target.value) || 14 })
                      }
                      className="h-8 w-full rounded-lg border border-border bg-background px-2"
                    />
                  </div>
                </div>
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span>Allow Self Registration</span>
                    <ToggleSwitch
                      checked={defaults.allowSelfReg}
                      onCheckedChange={(v) => setDefaults({ ...defaults, allowSelfReg: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Allow Plan Upgrade/Downgrade</span>
                    <ToggleSwitch
                      checked={defaults.allowPlanChange}
                      onCheckedChange={(v) => setDefaults({ ...defaults, allowPlanChange: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Auto Provision on Payment</span>
                    <ToggleSwitch
                      checked={defaults.autoProvisionOnPayment}
                      onCheckedChange={(v) =>
                        setDefaults({ ...defaults, autoProvisionOnPayment: v })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <RefreshCw className="h-4 w-4 text-[#6222cc]" />
                  Tenant Lifecycle Policies
                </h2>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span>Inactivity Period (Days)</span>
                    <input
                      type="number"
                      value={defaults.inactivityDays}
                      onChange={(e) =>
                        setDefaults({ ...defaults, inactivityDays: Number(e.target.value) || 60 })
                      }
                      className="h-8 w-20 rounded border border-border bg-background px-2 text-center"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Auto Suspend After Inactivity</span>
                    <ToggleSwitch
                      checked={defaults.autoSuspend}
                      onCheckedChange={(v) => setDefaults({ ...defaults, autoSuspend: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Auto Deactivate After (Days)</span>
                    <input
                      type="number"
                      value={defaults.autoDeactivateDays}
                      onChange={(e) =>
                        setDefaults({
                          ...defaults,
                          autoDeactivateDays: Number(e.target.value) || 180,
                        })
                      }
                      className="h-8 w-20 rounded border border-border bg-background px-2 text-center"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Data Retention After Deactivation (Days)</span>
                    <input
                      type="number"
                      value={defaults.retentionAfterDeactivation}
                      onChange={(e) =>
                        setDefaults({
                          ...defaults,
                          retentionAfterDeactivation: Number(e.target.value) || 90,
                        })
                      }
                      className="h-8 w-20 rounded border border-border bg-background px-2 text-center"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Allow Data Export Before Deactivation</span>
                    <ToggleSwitch
                      checked={defaults.allowDataExport}
                      onCheckedChange={(v) => setDefaults({ ...defaults, allowDataExport: v })}
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Tenant Limits &amp; Quotas
                </h2>
                {[
                  { key: "maxUsersPerTenant", label: "Max Users per Tenant" },
                  { key: "storagePerTenantGb", label: "Storage per Tenant (GB)" },
                  { key: "maxProductsPerTenant", label: "Max Products per Tenant" },
                  { key: "maxAddonsPerTenant", label: "Max Add-ons per Tenant" },
                  { key: "apiRateLimit", label: "API Rate Limit (requests/hour)" },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-2">
                    <span>{item.label}</span>
                    <input
                      type="number"
                      value={defaults[item.key as keyof typeof defaults] as number}
                      onChange={(e) =>
                        setDefaults({
                          ...defaults,
                          [item.key]: Number(e.target.value) || 0,
                        })
                      }
                      className="h-8 w-24 rounded border border-border bg-background px-2 text-right"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Plan &amp; Access Defaults
                </h2>
                <p className="font-medium">Default Module Access</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {["CRM", "Sales", "HRMS", "Education", "Retail", "Real Estate", "IT", "Analytics"].map(
                    (m) => (
                      <label key={m} className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={defaults.defaultModules.includes(m)}
                          onChange={() =>
                            setDefaults((prev) => ({
                              ...prev,
                              defaultModules: prev.defaultModules.includes(m)
                                ? prev.defaultModules.filter((x) => x !== m)
                                : [...prev.defaultModules, m],
                            }))
                          }
                          className="accent-[#6222cc]"
                        />
                        <span>{m}</span>
                      </label>
                    )
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Palette className="h-4 w-4 text-[#6222cc]" />
                  Tenant Branding (Defaults)
                </h2>
                <div className="flex items-center justify-between">
                  <span>Allow Tenant Branding</span>
                  <ToggleSwitch
                    checked={defaults.allowTenantBranding}
                    onCheckedChange={(v) => setDefaults({ ...defaults, allowTenantBranding: v })}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Default Theme</span>
                  <select
                    value={defaults.defaultTheme}
                    onChange={(e) => setDefaults({ ...defaults, defaultTheme: e.target.value })}
                    className="h-8 rounded border border-border bg-background px-2"
                  >
                    <option value="Pegatto (Light)">Pegatto (Light)</option>
                    <option value="Pegatto (Dark)">Pegatto (Dark)</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span>Logo Upload (Default)</span>
                  <span className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1">
                    <Upload className="h-3 w-3 text-[#6222cc]" /> Upload Logo
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Bell className="h-4 w-4 text-[#6222cc]" />
                  Tenant Notifications
                </h2>
                <div className="flex items-center justify-between">
                  <span>Send Tenant Creation Email</span>
                  <ToggleSwitch
                    checked={defaults.sendCreationEmail}
                    onCheckedChange={(v) => setDefaults({ ...defaults, sendCreationEmail: v })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Send Trial Expiry Reminder</span>
                  <ToggleSwitch
                    checked={defaults.sendTrialReminder}
                    onCheckedChange={(v) => setDefaults({ ...defaults, sendTrialReminder: v })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Send Plan Renewal Reminder</span>
                  <ToggleSwitch
                    checked={defaults.sendRenewalReminder}
                    onCheckedChange={(v) => setDefaults({ ...defaults, sendRenewalReminder: v })}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={saveDefaults}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Settings
              </button>
              <button
                type="button"
                onClick={() => toast.info("Reset tenant defaults")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-medium hover:bg-muted"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Defaults
              </button>
            </div>
          </div>
        )}
      </div>
      {/* Tenant Analytics Modal */}
      {analyticsTenant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setAnalyticsTenant(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#6222cc]" />
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Analytics — {analyticsTenant.tenantName}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    {analyticsTenant.tenantId} • {analyticsTenant.domain}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAnalyticsTenant(null)}
                className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-muted/25 p-3">
                <p className="text-[11px] text-muted-foreground">Subscription Plan</p>
                <p className="mt-1 text-sm font-bold text-foreground">{analyticsTenant.plan}</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/25 p-3">
                <p className="text-[11px] text-muted-foreground">Status</p>
                <p className="mt-1 text-sm font-bold text-foreground">{analyticsTenant.status}</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/25 p-3">
                <p className="text-[11px] text-muted-foreground">Users (Live / Limit)</p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {analyticsUsersCount === null ? "Loading..." : analyticsUsersCount} /{" "}
                  {analyticsTenant.maxUsers > 0 ? analyticsTenant.maxUsers : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/25 p-3">
                <p className="text-[11px] text-muted-foreground">Storage &amp; Valid Till</p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {analyticsTenant.storageLimit || "—"} • {analyticsTenant.validTill || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
