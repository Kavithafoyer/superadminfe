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
  Copy,
  Database,
  Download,
  Filter,
  GitBranch,
  GraduationCap,
  Laptop,
  Layers,
  ListChecks,
  MoreHorizontal,
  Palette,
  PauseCircle,
  Pencil,
  Plus,
  Puzzle,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  Trash2,
  Upload,
  Users,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import { useGetProductMasterListQuery } from "@/service/api/superAdminService";
import {
  ModuleItem,
  WORKFLOW_OPTIONS,
} from "./types";

const PLATFORM_TABS = [
  { label: "General Settings", href: "/general-settings", icon: Settings, active: false },
  { label: "Tenant Settings", href: "/tenant-settings", icon: Building2, active: false },
  { label: "Module Configuration", href: "/module-configuration", icon: Layers, active: true },
  { label: "Feature Controls", href: "/feature-configuration", icon: Puzzle, active: false },
  { label: "Branding & UI", href: "/branding-ui", icon: Palette, active: false },
  { label: "Email & Notifications", href: "/notification-setting", icon: Bell, active: false },
  { label: "Security & Access", href: "/user-access-setup/users", icon: Shield, active: false },
  { label: "Data & Retention", href: "/data-retention-policy", icon: Database, active: false },
  { label: "Other Settings", href: "/system-parameters", icon: MoreHorizontal, active: false },
];

export function ModuleIconBadge({
  iconKey,
  className = "h-5 w-5",
}: {
  iconKey: ModuleItem["iconKey"];
  className?: string;
}) {
  switch (iconKey) {
    case "education":
      return <GraduationCap className={`${className} text-[#6222cc] dark:text-purple-400`} />;
    case "it":
      return <Laptop className={`${className} text-blue-600 dark:text-blue-400`} />;
    case "hr":
      return <Users className={`${className} text-violet-600 dark:text-violet-400`} />;
    case "retail":
      return <ShoppingCart className={`${className} text-amber-600 dark:text-amber-400`} />;
    case "realestate":
      return <Building2 className={`${className} text-cyan-600 dark:text-cyan-400`} />;
    case "crm":
    default:
      return <BarChart3 className={`${className} text-indigo-600 dark:text-indigo-400`} />;
  }
}

export function ModuleConfigurationScreen() {
  const router = useRouter();
  const { data: productMasterList = [] } = useGetProductMasterListQuery();
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [viewMode, setViewMode] = useState<"table" | "split">("table");
  const [selectedId, setSelectedId] = useState<string>("");
  const [detailTab, setDetailTab] = useState<
    "details" | "features" | "workflows" | "access" | "settings"
  >("details");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "Active" | "Inactive">("ALL");
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [draft, setDraft] = useState<ModuleItem | null>(null);
  const [dbFeatures, setDbFeatures] = useState<string[]>([]);
  const [dbRoles, setDbRoles] = useState<string[]>([]);
  const [tenantSysConfig, setTenantSysConfig] = useState<Record<string, any>>({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const tenantIdParam = selectedTenantId ?? undefined;
        const [resSettled, featSettled, roleSettled, globalSysSettled, tenantSysSettled] = await Promise.allSettled([
          platformConfigApi.getModuleMasters(),
          platformConfigApi.getProductFeatures(),
          platformConfigApi.getRolesMaster(tenantIdParam),
          platformConfigApi.getSystemParameterSetting(),
          tenantIdParam ? platformConfigApi.getSystemParameterSetting(tenantIdParam) : Promise.resolve(null),
        ]);
        if (!active) return;

        const res = resSettled.status === "fulfilled" ? resSettled.value : [];
        const featRes = featSettled.status === "fulfilled" ? featSettled.value : [];
        const roleRes = roleSettled.status === "fulfilled" ? roleSettled.value : [];
        const globalSysRes = globalSysSettled.status === "fulfilled" ? globalSysSettled.value : null;
        const tenantSysRes = tenantSysSettled.status === "fulfilled" ? tenantSysSettled.value : null;

        const featList = Array.isArray(featRes) ? featRes : (featRes?.results || featRes?.data || []);
        const allFeatureNames = Array.from(
          new Set(
            featList
              .map((f: any) => String(f?.Feature_Name || f?.name || "").trim())
              .filter(Boolean)
          )
        ) as string[];
        setDbFeatures(allFeatureNames);

        const roleList = Array.isArray(roleRes) ? roleRes : (roleRes?.results || roleRes?.data || []);
        const allRoleNames = Array.from(
          new Set(
            roleList
              .map((r: any) => String(r?.Role_Name || r?.RoleName || r?.name || "").trim())
              .filter(Boolean)
          )
        ) as string[];
        setDbRoles(allRoleNames);

        const globalCfg = globalSysRes?.Config_JSON || globalSysRes?.data?.Config_JSON || {};
        const tenantCfg = tenantSysRes?.Config_JSON || tenantSysRes?.data?.Config_JSON || {};
        const activeSysCfg = tenantIdParam ? tenantCfg : globalCfg;
        setTenantSysConfig(activeSysCfg);

        const globalOverrides: Record<string, any> = globalCfg?.module_overrides || {};
        const tenantOverrides: Record<string, any> = tenantCfg?.module_overrides || {};

        const list = Array.isArray(res) ? res : (res?.results || res?.data || []);
        const mapped: ModuleItem[] = list.map((m: any, idx: number) => {
          const id = String(m.id ?? m.ModuleMasterId ?? idx);
          const name = m.Module_name || m.Module_Name || m.name || `Module ${idx + 1}`;
          const lower = String(name).toLowerCase();
          const iconKey: ModuleItem["iconKey"] = lower.includes("edu")
            ? "education"
            : lower.includes("it")
              ? "it"
              : lower.includes("hr") || lower.includes("people")
                ? "hr"
                : lower.includes("retail")
                  ? "retail"
                  : lower.includes("real")
                    ? "realestate"
                    : "crm";
          const dbFeatureNames = Array.isArray(m.features)
            ? m.features
                .map((f: any) => String(f?.Feature_Name || f?.name || "").trim())
                .filter(Boolean)
            : [];
          const prodId =
            typeof m.Product_Id === "object" && m.Product_Id !== null
              ? m.Product_Id.id
              : m.Product_Id;
          const prodName =
            m.product_name ||
            (typeof m.Product_Id === "object" && m.Product_Id !== null
              ? m.Product_Id.Product_Name
              : "") ||
            "";
          const ov = {
            ...(globalOverrides[id] || globalOverrides[name] || {}),
            ...(tenantIdParam ? (tenantOverrides[id] || tenantOverrides[name] || {}) : {}),
          };
          const baseStatus = m.Is_Active === false || m.Status === "Inactive" ? "Inactive" : "Active";
          return {
            id,
            name,
            code: m.Module_Code || m.ModuleMasterId || `MOD-${idx + 1}`,
            productId: prodId ?? "",
            productName: String(prodName).trim(),
            description: m.Description || m.Module_Description || `${name} (${m.organization_name || "Platform"})`,
            status: ov.status || baseStatus,
            featuresCount: Number(
              ov.selectedFeatures?.length ??
                m.feature_count ??
                (dbFeatureNames.length > 0 ? dbFeatureNames.length : (Array.isArray(m.submodules) ? m.submodules.length : 0))
            ),
            displayOrder: Number(ov.displayOrder ?? m.Display_Order ?? idx + 1),
            iconKey,
            accentColor: ov.accentColor || "#6222cc",
            enableForNewTenants: ov.enableForNewTenants ?? true,
            showInMainMenu: ov.showInMainMenu ?? true,
            allowCustomization: ov.allowCustomization ?? true,
            includeInTrialPlan: ov.includeInTrialPlan ?? true,
            allowDataImportExport: ov.allowDataImportExport ?? true,
            defaultWorkflow: ov.defaultWorkflow || WORKFLOW_OPTIONS[0] || "Standard",
            parentModule: ov.parentModule || "None",
            integrationRequired: ov.integrationRequired || "None",
            apiAccess: ov.apiAccess ?? true,
            auditLogging: ov.auditLogging ?? true,
            dataRetentionDays: Number(ov.dataRetentionDays ?? 365),
            version: ov.version || "1.0.0",
            selectedFeatures: Array.isArray(ov.selectedFeatures) ? ov.selectedFeatures : dbFeatureNames,
            rolesAccess: Array.isArray(ov.rolesAccess)
              ? ov.rolesAccess
              : allRoleNames.length > 0
                ? allRoleNames.slice(0, 2)
                : [],
          };
        });
        setModules(mapped);
        if (mapped.length > 0) {
          setSelectedId(mapped[0].id);
          setDraft(mapped[0]);
        }
      } catch (err) {
        console.error("Failed to load module masters:", err);
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedTenantId]);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules.filter((m) => {
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || m.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [modules, search, statusFilter]);

  const stats = useMemo(() => {
    const total = modules.length;
    const active = modules.filter((m) => m.status === "Active").length;
    const inactive = total - active;
    const totalFeatures = modules.reduce((acc, m) => acc + m.featuresCount, 0);
    const customized = modules.filter((m) => m.allowCustomization).length;
    return { total, active, inactive, totalFeatures, customized };
  }, [modules]);

  const selectModule = (item: ModuleItem, openSplit = false) => {
    setSelectedId(item.id);
    setDraft(item);
    if (openSplit) setViewMode("split");
  };

  const handleDuplicate = (item: ModuleItem) => {
    const copy: ModuleItem = {
      ...item,
      id: `mod-${Date.now()}`,
      name: `${item.name} (Copy)`,
      code: `${item.code}2`,
      displayOrder: modules.length + 1,
    };
    setModules((prev) => [...prev, copy]);
    toast.success(`Duplicated "${item.name}"`);
  };

  const handleDelete = async (item: ModuleItem) => {
    try {
      await platformConfigApi.deleteModuleMaster(item.id);
      const remaining = modules.filter((m) => m.id !== item.id);
      setModules(remaining);
      if (selectedId === item.id) {
        const next = remaining[0] || null;
        setSelectedId(next?.id || "");
        setDraft(next);
      }
      toast.success(`Deleted module "${item.name}" from database`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete module");
    }
  };

  const handleSaveDraft = async () => {
    if (!draft) return;
    try {
      const isGlobal = selectedTenantId === null;
      if (isGlobal) {
        await platformConfigApi.updateModuleMaster({
          id: Number(draft.id),
          Module_name: draft.name,
          Module_Code: draft.code,
          Description: draft.description,
          Is_Active: draft.status === "Active",
          ...(draft.productId ? { Product_Id: Number(draft.productId) } : { Product_Id: null }),
        });
      }

      const existingOverrides = tenantSysConfig?.module_overrides || {};
      const nextOverrides = {
        ...existingOverrides,
        [draft.id]: {
          name: draft.name,
          code: draft.code,
          status: draft.status,
          displayOrder: draft.displayOrder,
          accentColor: draft.accentColor,
          enableForNewTenants: draft.enableForNewTenants,
          showInMainMenu: draft.showInMainMenu,
          allowCustomization: draft.allowCustomization,
          includeInTrialPlan: draft.includeInTrialPlan,
          allowDataImportExport: draft.allowDataImportExport,
          defaultWorkflow: draft.defaultWorkflow,
          parentModule: draft.parentModule,
          integrationRequired: draft.integrationRequired,
          apiAccess: draft.apiAccess,
          auditLogging: draft.auditLogging,
          dataRetentionDays: draft.dataRetentionDays,
          version: draft.version,
          selectedFeatures: draft.selectedFeatures,
          rolesAccess: draft.rolesAccess,
        },
      };
      const nextCfg = { ...tenantSysConfig, module_overrides: nextOverrides };
      await platformConfigApi.saveSystemParameterSetting({
        Tenant_Id: isGlobal ? null : selectedTenantId,
        Config_JSON: nextCfg,
      });
      setTenantSysConfig(nextCfg);
      setModules((prev) => prev.map((m) => (m.id === draft.id ? { ...draft, featuresCount: draft.selectedFeatures.length } : m)));
      toast.success(
        isGlobal
          ? `Saved global configuration for "${draft.name}" in database`
          : `Saved tenant configuration for "${draft.name}" in database`
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to save module changes");
    }
  };

  const handleResetDraft = () => {
    const original = modules.find((m) => m.id === selectedId);
    if (original) {
      setDraft(original);
      toast.info("Reverted unsaved changes");
    }
  };

  const handleExportCsv = () => {
    const header = "Module Name,Module Code,Description,Status,Features,Display Order";
    const rows = filteredModules.map(
      (m) =>
        `"${m.name}","${m.code}","${m.description}","${m.status}",${m.featuresCount},${m.displayOrder}`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pegatto-modules.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported module list to CSV");
  };

  const toggleSelectAll = () => {
    if (selectedRows.length === filteredModules.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(filteredModules.map((m) => m.id));
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-5 text-foreground md:px-6">
      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* Breadcrumb + Tenant Scope */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
              <span>System Administration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span>Platform Configuration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">Module Configuration</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Configure product modules, features, workflows, and access for the Pegatto platform.
            </p>
          </div>

          <div className="relative shrink-0">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6222cc] dark:text-purple-400" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select Tenant"
              className="h-9 appearance-none rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-medium text-foreground shadow-sm focus:border-[#6222cc] focus:outline-none"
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

        {/* Platform Configuration 8-Tab Strip */}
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

        {/* Header + KPI Cards */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-400">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-foreground">
                {viewMode === "split" ? `Modules (${modules.length})` : "Module Configuration"}
              </h1>
              <p className="text-xs text-muted-foreground">
                Manage product modules, create new modules, and configure their status, features, workflows and access.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:flex lg:items-center">
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2 shadow-sm">
              <Layers className="h-5 w-5 text-[#6222cc] dark:text-purple-400" />
              <div>
                <p className="text-[11px] text-muted-foreground">Total Modules</p>
                <p className="text-base font-bold">{stats.total}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-[11px] text-muted-foreground">Active</p>
                <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">
                  {stats.active}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 dark:border-rose-900/50 dark:bg-rose-950/30">
              <PauseCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
              <div>
                <p className="text-[11px] text-muted-foreground">Inactive</p>
                <p className="text-base font-bold text-rose-700 dark:text-rose-300">
                  {stats.inactive}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 dark:border-blue-900/50 dark:bg-blue-950/30">
              <Puzzle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-[11px] text-muted-foreground">Total Features</p>
                <p className="text-base font-bold text-blue-700 dark:text-blue-300">
                  {stats.totalFeatures}
                </p>
              </div>
            </div>
            {viewMode === "split" && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 dark:border-amber-900/50 dark:bg-amber-950/30">
                <Wrench className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Customized</p>
                  <p className="text-base font-bold text-amber-700 dark:text-amber-300">
                    {stats.customized}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Content: Table View vs Split View */}
        <div
          className={`grid gap-4 ${
            viewMode === "split" ? "grid-cols-1 xl:grid-cols-12" : "grid-cols-1"
          }`}
        >
          {/* Left / Full Module Table Card */}
          <div
            className={`rounded-xl border border-border bg-card p-4 shadow-sm ${
              viewMode === "split" ? "xl:col-span-7" : ""
            }`}
          >
            {/* Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by module name, code or description..."
                  className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-[#6222cc] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6222cc]" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as "ALL" | "Active" | "Inactive")}
                    aria-label="Filter status"
                    className="h-9 appearance-none rounded-lg border border-border bg-background pl-8 pr-7 text-xs font-medium text-foreground focus:border-[#6222cc] focus:outline-none"
                  >
                    <option value="ALL">Filters: All</option>
                    <option value="Active">Active Only</option>
                    <option value="Inactive">Inactive Only</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === "table" ? "split" : "table")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <Settings className="h-3.5 w-3.5 text-[#6222cc]" />
                  <span>{viewMode === "table" ? "Configure Split View" : "Full Table View"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <Download className="h-3.5 w-3.5 text-[#6222cc]" />
                  <span>Export</span>
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/module-configuration/create")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{viewMode === "split" ? "Add Module" : "Create Module"}</span>
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="w-8 p-2.5">
                      <input
                        type="checkbox"
                        checked={
                          filteredModules.length > 0 &&
                          selectedRows.length === filteredModules.length
                        }
                        onChange={toggleSelectAll}
                        aria-label="Select all modules"
                        className="h-3.5 w-3.5 accent-[#6222cc]"
                      />
                    </th>
                    {viewMode === "table" && <th className="p-2.5 font-semibold">#</th>}
                    <th className="p-2.5 font-semibold">Module Name</th>
                    {viewMode === "table" && <th className="p-2.5 font-semibold">Module Code</th>}
                    <th className="p-2.5 font-semibold">Description</th>
                    <th className="p-2.5 font-semibold">Status</th>
                    <th className="p-2.5 font-semibold">Features</th>
                    {viewMode === "table" && <th className="p-2.5 font-semibold">Display Order</th>}
                    <th className="p-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredModules.map((item, idx) => {
                    const isSelected = viewMode === "split" && selectedId === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => selectModule(item)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-[#6222cc]/8 dark:bg-purple-950/30"
                            : "hover:bg-muted/40"
                        }`}
                      >
                        <td className="p-2.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedRows.includes(item.id)}
                            onChange={() =>
                              setSelectedRows((prev) =>
                                prev.includes(item.id)
                                  ? prev.filter((id) => id !== item.id)
                                  : [...prev, item.id]
                              )
                            }
                            aria-label={`Select ${item.name}`}
                            className="h-3.5 w-3.5 accent-[#6222cc]"
                          />
                        </td>
                        {viewMode === "table" && (
                          <td className="p-2.5 font-medium text-muted-foreground">{idx + 1}</td>
                        )}
                        <td className="p-2.5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 dark:bg-purple-950/50">
                              <ModuleIconBadge iconKey={item.iconKey} className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">{item.name}</p>
                              {viewMode === "split" && (
                                <span className="text-[11px] font-medium text-[#6222cc] dark:text-purple-400">
                                  {item.code}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        {viewMode === "table" && (
                          <td className="p-2.5">
                            <span className="inline-flex rounded-md bg-[#6222cc]/10 px-2 py-0.5 text-[11px] font-semibold text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-300">
                              {item.code}
                            </span>
                          </td>
                        )}
                        <td className="max-w-[260px] p-2.5 text-muted-foreground">
                          {item.description}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              item.status === "Active"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            }`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {item.status}
                          </span>
                        </td>
                        <td className="p-2.5 font-semibold text-[#6222cc] dark:text-purple-400">
                          {item.featuresCount}
                        </td>
                        {viewMode === "table" && (
                          <td className="p-2.5 text-muted-foreground">{item.displayOrder}</td>
                        )}
                        <td className="p-2.5" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => selectModule(item, true)}
                              title="Edit in split view"
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-[#6222cc]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                selectModule(item, true);
                                setDetailTab("features");
                              }}
                              title="Configure features"
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-[#6222cc]"
                            >
                              <Settings className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicate(item)}
                              title="Duplicate module"
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-[#6222cc]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              title="Delete module"
                              className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                Showing 1–{filteredModules.length} of {modules.length} modules
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#6222cc] font-semibold text-white">
                  1
                </span>
                <button
                  type="button"
                  disabled
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background opacity-50"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <span className="rounded-md border border-border bg-background px-2 py-1 font-medium text-foreground">
                  10
                </span>
              </div>
            </div>
          </div>

          {/* Right Split Configuration Panel */}
          {viewMode === "split" && draft && (
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-5">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6222cc]/10 dark:bg-purple-950/60">
                    <ModuleIconBadge iconKey={draft.iconKey} className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">{draft.name}</h2>
                    <p className="text-[11px] text-muted-foreground">
                      Configure module details, features, workflows and access settings.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      draft.status === "Active"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                    }`}
                  >
                    {draft.status}
                  </span>
                  <ToggleSwitch
                    checked={draft.status === "Active"}
                    onCheckedChange={(v) =>
                      setDraft((prev) => (prev ? { ...prev, status: v ? "Active" : "Inactive" } : null))
                    }
                  />
                </div>
              </div>

              {/* 5 Inner Tabs */}
              <div className="mt-3 flex flex-wrap gap-1 border-b border-border pb-2.5">
                {[
                  { id: "details", label: "Module Details", icon: Layers },
                  { id: "features", label: `Features (${draft.featuresCount})`, icon: ListChecks },
                  { id: "workflows", label: "Workflows", icon: GitBranch },
                  { id: "access", label: "Access & Roles", icon: Users },
                  { id: "settings", label: "Settings", icon: Settings },
                ].map((t) => {
                  const TabIcon = t.icon;
                  const active = detailTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDetailTab(t.id as typeof detailTab)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                        active
                          ? "bg-[#6222cc] text-white"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <TabIcon className="h-3.5 w-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab Body */}
              {detailTab === "details" && (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium">
                        Module Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Status</label>
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            status: e.target.value as "Active" | "Inactive",
                          })
                        }
                        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">
                        Module Code <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={draft.code}
                        onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Display Order</label>
                      <input
                        type="number"
                        min={1}
                        value={draft.displayOrder}
                        onChange={(e) =>
                          setDraft({ ...draft, displayOrder: Number(e.target.value) || 1 })
                        }
                        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">Linked Product</label>
                      <select
                        value={String(draft.productId ?? "")}
                        onChange={(e) => {
                          const val = e.target.value;
                          const matched: any = Array.isArray(productMasterList)
                            ? productMasterList.find((p: any) => String(p.id) === val)
                            : undefined;
                          setDraft({
                            ...draft,
                            productId: val,
                            productName: matched?.Product_Name || matched?.product_name || matched?.name || "",
                          });
                        }}
                        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                      >
                        <option value="">-- Unassigned (All Products) --</option>
                        {Array.isArray(productMasterList) &&
                          productMasterList.map((p: any) => {
                            const pName = p.Product_Name || p.product_name || p.name || `Product ${p.id}`;
                            const pCode = p.Product_Code || p.product_code || "";
                            return (
                              <option key={String(p.id)} value={String(p.id)}>
                                {pCode ? `${pName} (${pCode})` : pName}
                              </option>
                            );
                          })}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">Description</label>
                      <textarea
                        rows={2}
                        value={draft.description}
                        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                        className="w-full rounded-lg border border-border bg-background p-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Module Icon</label>
                      <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#6222cc]/10">
                          <ModuleIconBadge iconKey={draft.iconKey} className="h-4 w-4" />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const keys: ModuleItem["iconKey"][] = [
                              "education",
                              "it",
                              "hr",
                              "retail",
                              "realestate",
                              "crm",
                            ];
                            const next = keys[(keys.indexOf(draft.iconKey) + 1) % keys.length];
                            setDraft({ ...draft, iconKey: next });
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted"
                        >
                          <Upload className="h-3 w-3" />
                          Change
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/20 p-3">
                    <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold">
                      <Settings className="h-3.5 w-3.5 text-[#6222cc]" />
                      Key Configuration
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span>Enable for New Tenants</span>
                        <ToggleSwitch
                          checked={draft.enableForNewTenants}
                          onCheckedChange={(v) => setDraft({ ...draft, enableForNewTenants: v })}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span>Show in Main Menu</span>
                        <ToggleSwitch
                          checked={draft.showInMainMenu}
                          onCheckedChange={(v) => setDraft({ ...draft, showInMainMenu: v })}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span>Allow Customization</span>
                        <ToggleSwitch
                          checked={draft.allowCustomization}
                          onCheckedChange={(v) => setDraft({ ...draft, allowCustomization: v })}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span>Include in Trial Plan</span>
                        <ToggleSwitch
                          checked={draft.includeInTrialPlan}
                          onCheckedChange={(v) => setDraft({ ...draft, includeInTrialPlan: v })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {detailTab === "features" && (
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      Toggle features enabled inside <strong>{draft.name}</strong>.
                    </p>
                    <Link
                      href="/feature-configuration"
                      className="text-xs font-medium text-[#6222cc] hover:underline"
                    >
                      Open Feature Configuration →
                    </Link>
                  </div>
                  <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
                    {Array.from(new Set([...dbFeatures, ...draft.selectedFeatures])).length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">
                        No features found in database for this module.
                      </p>
                    ) : (
                      Array.from(new Set([...dbFeatures, ...draft.selectedFeatures])).map((feat) => {
                        const checked = draft.selectedFeatures.includes(feat);
                        return (
                          <label
                            key={feat}
                            className="flex cursor-pointer items-center justify-between rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted/40"
                          >
                            <span>{feat}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setDraft((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        selectedFeatures: checked
                                          ? prev.selectedFeatures.filter((f) => f !== feat)
                                          : [...prev.selectedFeatures, feat],
                                      }
                                    : null
                                )
                              }
                              className="h-3.5 w-3.5 accent-[#6222cc]"
                            />
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {detailTab === "workflows" && (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Default Workflow</label>
                    <select
                      value={draft.defaultWorkflow}
                      onChange={(e) => setDraft({ ...draft, defaultWorkflow: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                    >
                      {WORKFLOW_OPTIONS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/20 p-3 text-xs">
                    {["Create", "Process", "Approve", "Complete"].map((step, i, arr) => (
                      <React.Fragment key={step}>
                        <span className="rounded-md border border-border bg-card px-3 py-1.5 font-medium">
                          {step}
                        </span>
                        {i < arr.length - 1 && <span className="text-muted-foreground">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {detailTab === "access" && (
                <div className="mt-4 space-y-2">
                  {Array.from(new Set([...dbRoles, ...draft.rolesAccess])).length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      No roles found in database for the selected scope.
                    </p>
                  ) : (
                    Array.from(new Set([...dbRoles, ...draft.rolesAccess])).map(
                      (role) => {
                        const active = draft.rolesAccess.includes(role);
                      return (
                        <div
                          key={role}
                          className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
                        >
                          <span className="font-medium">{role}</span>
                          <ToggleSwitch
                            checked={active}
                            onCheckedChange={(v) =>
                              setDraft((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      rolesAccess: v
                                        ? [...prev.rolesAccess, role]
                                        : prev.rolesAccess.filter((r) => r !== role),
                                    }
                                  : null
                              )
                            }
                          />
                        </div>
                      );
                    }
                  ))}
                </div>
              )}

              {detailTab === "settings" && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
                    <span>API Access</span>
                    <ToggleSwitch
                      checked={draft.apiAccess}
                      onCheckedChange={(v) => setDraft({ ...draft, apiAccess: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
                    <span>Audit Logging</span>
                    <ToggleSwitch
                      checked={draft.auditLogging}
                      onCheckedChange={(v) => setDraft({ ...draft, auditLogging: v })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Data Retention (Days)</label>
                    <input
                      type="number"
                      value={draft.dataRetentionDays}
                      onChange={(e) =>
                        setDraft({ ...draft, dataRetentionDays: Number(e.target.value) || 365 })
                      }
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-medium hover:bg-muted"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
