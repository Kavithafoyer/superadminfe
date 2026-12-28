"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Flag,
  GitBranch,
  Layers,
  Pencil,
  Play,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Sliders,
  Upload,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { ModuleIconBadge } from "./ModuleConfigurationScreen";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import {
  useGetProductMasterListQuery,
  useGetRolesListQuery,
} from "@/service/api/superAdminService";
import {
  ModuleItem,
  WORKFLOW_OPTIONS,
} from "./types";

const STEPS = [
  { id: 1, label: "Module Details" },
  { id: 2, label: "Features & Configuration" },
  { id: 3, label: "Workflow & Access" },
  { id: 4, label: "Review & Save" },
];

const ACCENT_SWATCHES = ["#6222cc", "#ddd6fe", "#7dd3fc", "#86efac", "#fdba74", "#f9a8d4"];

function generateProductModuleCode(product: any, modules: any[]): string {
  const rawCode = String(product?.Product_Code || product?.product_code || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const rawName = String(product?.Product_Name || product?.product_name || product?.name || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const prefix = rawCode || rawName.slice(0, 4) || "MOD";
  const prodId = String(product?.id ?? "");
  const matching = Array.isArray(modules)
    ? modules.filter((m: any) => {
        const mProdId = typeof m?.Product_Id === "object" && m.Product_Id !== null ? m.Product_Id.id : m?.Product_Id;
        return String(mProdId ?? "") === prodId;
      })
    : [];
  let maxNum = 0;
  for (const m of matching) {
    const code = String(m?.Module_Code || m?.ModuleMasterId || "").toUpperCase();
    const match = code.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  const nextNum = Math.max(maxNum + 1, matching.length + 1);
  return `${prefix}${String(nextNum).padStart(5, "0")}`;
}

export function CreateModuleWizard() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant } = usePlatformTenants();
  const { data: productMasterList = [] } = useGetProductMasterListQuery();
  const { data: userAdminRoles = [] } = useGetRolesListQuery();
  const [step, setStep] = useState(1);
  const [workflowTab, setWorkflowTab] = useState<"workflows" | "roles" | "approvals">("workflows");
  const [newFeatureName, setNewFeatureName] = useState("");
  const [newRoleName, setNewRoleName] = useState("");
  const [availableFeatures, setAvailableFeatures] = useState<string[]>([]);
  const [roleOptions, setRoleOptions] = useState<string[]>([]);
  const [parentModuleOptions, setParentModuleOptions] = useState<string[]>([]);
  const [allModules, setAllModules] = useState<any[]>([]);
  const [isCodeManuallyEdited, setIsCodeManuallyEdited] = useState(false);

  const [form, setForm] = useState<ModuleItem>({
    id: `mod-${Date.now()}`,
    name: "",
    code: "",
    productId: "",
    productName: "",
    description: "",
    status: "Active",
    featuresCount: 0,
    displayOrder: 1,
    iconKey: "crm",
    accentColor: "#6222cc",
    enableForNewTenants: true,
    showInMainMenu: true,
    allowCustomization: true,
    includeInTrialPlan: true,
    allowDataImportExport: false,
    defaultWorkflow: WORKFLOW_OPTIONS[0] || "Standard Approval",
    parentModule: "",
    integrationRequired: "None",
    apiAccess: true,
    auditLogging: true,
    dataRetentionDays: 365,
    version: "v1.0",
    selectedFeatures: [],
    rolesAccess: [],
  });

  useEffect(() => {
    if (Array.isArray(productMasterList) && productMasterList.length > 0 && !form.productId) {
      const first: any = productMasterList[0];
      setForm((prev) => ({
        ...prev,
        productId: String(first.id),
        productName: String(first.Product_Name || first.product_name || first.name || ""),
      }));
    }
  }, [productMasterList, form.productId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [rolesRes, modsRes] = await Promise.all([
          platformConfigApi.getRolesMaster().catch(() => null),
          platformConfigApi.getModuleMasters().catch(() => null),
        ]);
        if (!active) return;
        const rawRoles = Array.isArray(rolesRes) ? rolesRes : (rolesRes?.data || rolesRes?.results || []);
        const combinedRoles = [
          ...rawRoles,
          ...(Array.isArray(userAdminRoles) ? userAdminRoles : []),
        ];
        const mappedRoles = Array.from(
          new Set(
            combinedRoles
              .filter((r: any) => r && r.Is_Active !== false)
              .map((r: any) => String(r.Role_Name || r.RoleName || r.role || r.name || "").trim())
              .filter(Boolean)
          )
        ) as string[];
        if (mappedRoles.length > 0) {
          setRoleOptions((prev) => Array.from(new Set([...mappedRoles, ...prev])));
          setForm((prev) =>
            prev.rolesAccess.length > 0 ? prev : { ...prev, rolesAccess: mappedRoles }
          );
        }

        const rawMods = Array.isArray(modsRes) ? modsRes : (modsRes?.results || modsRes?.data || []);
        setAllModules(rawMods);
        const mappedModNames = Array.from(
          new Set(
            rawMods
              .filter((m: any) => m.Is_Active !== false && m.Status !== "Inactive")
              .map((m: any) => String(m.Module_name || m.Module_Name || m.name || "").trim())
              .filter(Boolean)
          )
        ) as string[];
        setParentModuleOptions(mappedModNames);
      } catch {
        // ignore
      }
    })();
    return () => { active = false; };
  }, [userAdminRoles]);

  useEffect(() => {
    if (!form.productId || isCodeManuallyEdited || !Array.isArray(productMasterList)) return;
    const matched = productMasterList.find((p: any) => String(p.id) === String(form.productId));
    if (!matched) return;
    const autoCode = generateProductModuleCode(matched, allModules);
    setForm((prev) => (prev.code === autoCode ? prev : { ...prev, code: autoCode }));
  }, [form.productId, productMasterList, allModules, isCodeManuallyEdited]);

  useEffect(() => {
    let active = true;
    if (!form.productId) {
      setAvailableFeatures([]);
      return;
    }
    (async () => {
      try {
        const res = await platformConfigApi
          .getProductFeatures({ Product_Id: form.productId })
          .catch(() => null);
        if (!active) return;
        const list = Array.isArray(res) ? res : (res?.results || res?.data || []);
        const names = Array.from(
          new Set(
            list
              .map((f: any) => String(f?.Feature_Name || f?.name || "").trim())
              .filter(Boolean)
          )
        ) as string[];
        setAvailableFeatures(names);
      } catch {
        if (active) setAvailableFeatures([]);
      }
    })();
    return () => { active = false; };
  }, [form.productId]);

  const handleAddCustomFeature = () => {
    const trimmed = newFeatureName.trim();
    if (!trimmed) {
      toast.error("Enter a feature name");
      return;
    }
    setAvailableFeatures((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setForm((prev) => {
      const next = prev.selectedFeatures.includes(trimmed)
        ? prev.selectedFeatures
        : [...prev.selectedFeatures, trimmed];
      return { ...prev, selectedFeatures: next, featuresCount: next.length };
    });
    setNewFeatureName("");
  };

  const toggleFeature = (feat: string) => {
    setForm((prev) => {
      const exists = prev.selectedFeatures.includes(feat);
      const next = exists
        ? prev.selectedFeatures.filter((f) => f !== feat)
        : [...prev.selectedFeatures, feat];
      return { ...prev, selectedFeatures: next, featuresCount: next.length };
    });
  };

  const persistModule = async (asDraft = false) => {
    if (!form.productId) {
      toast.error("Please select a Product");
      return;
    }
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("Module Name and Module Code are required");
      return;
    }
    try {
      const createdModule = await platformConfigApi.createModuleMaster({
        Product_Id: Number(form.productId),
        Module_name: form.name.trim(),
        Module_Code: form.code.trim(),
        Description: form.description || form.name.trim(),
        Is_Active: !asDraft && form.status === "Active",
        features: form.selectedFeatures.map((f) => ({
          Feature_Name: f,
          Description: f,
          Is_Active: true,
        })),
      });
      const createdModuleId = createdModule?.id;
      const roleAccessPayload = form.rolesAccess.map((r) => ({
        role: r,
        accessLevel: r.toLowerCase().includes("admin") ? "Full Access" : "Standard",
        view: true,
        create: r.toLowerCase().includes("admin") || r.toLowerCase().includes("manager"),
        edit: r.toLowerCase().includes("admin") || r.toLowerCase().includes("manager"),
        del: r.toLowerCase().includes("admin"),
        assign: r.toLowerCase().includes("admin") || r.toLowerCase().includes("manager"),
        exp: r.toLowerCase().includes("admin") || r.toLowerCase().includes("manager"),
      }));
      await Promise.all(
        form.selectedFeatures.map((featName) =>
          platformConfigApi
            .createFeatureConfiguration({
              ...(createdModuleId ? { Module: Number(createdModuleId) } : {}),
              Module_Name: form.name.trim(),
              Feature_Name: featName,
              Is_Enabled: !asDraft,
              Is_Draft: asDraft,
              Role_Access: roleAccessPayload,
            })
            .catch(() => null)
        )
      );
      toast.success(
        asDraft ? `Saved "${form.name}" as draft in database` : `Created module "${form.name}" in database`
      );
      router.push("/module-configuration");
    } catch (err: any) {
      toast.error(err?.message || "Failed to create module in database");
    }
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
              <span>Module Configuration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">Create Module</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Create a new product module with features, workflows and access settings.
            </p>
          </div>

          <div className="relative shrink-0">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6222cc]" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-medium shadow-sm focus:border-[#6222cc] focus:outline-none"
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

        {/* Stepper Header */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => router.push("/module-configuration")}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
              <Layers className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold">Create Module</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            {STEPS.map((s, idx) => {
              const done = step > s.id;
              const current = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  <button
                    type="button"
                    onClick={() => setStep(s.id)}
                    className="flex items-center gap-2 text-xs font-medium"
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        done || current
                          ? "bg-[#6222cc] text-white"
                          : "border border-border bg-muted text-muted-foreground"
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : s.id}
                    </span>
                    <span
                      className={
                        current
                          ? "font-semibold text-[#6222cc] dark:text-purple-400"
                          : "text-muted-foreground"
                      }
                    >
                      {s.label}
                    </span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <div className="hidden h-px w-8 bg-border sm:block" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Step 1: Module Details */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Basic Details */}
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-border pb-2.5">
                <Layers className="h-4 w-4 text-[#6222cc]" />
                <div>
                  <h2 className="text-sm font-semibold">Basic Details</h2>
                  <p className="text-[11px] text-muted-foreground">
                    Define the core information for the module.
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Select Product <span className="text-rose-500">*</span>
                </label>
                <select
                  value={String(form.productId ?? "")}
                  onChange={(e) => {
                    const val = e.target.value;
                    const matched: any = Array.isArray(productMasterList)
                      ? productMasterList.find((p: any) => String(p.id) === val)
                      : undefined;
                    setIsCodeManuallyEdited(false);
                    const autoCode = matched ? generateProductModuleCode(matched, allModules) : "";
                    setForm({
                      ...form,
                      productId: val,
                      productName: String(matched?.Product_Name || matched?.product_name || matched?.name || ""),
                      code: autoCode,
                    });
                  }}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                >
                  <option value="">-- Select Product --</option>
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

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Module Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Lead Management"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-medium">
                  <span>
                    Module Code <span className="text-rose-500">*</span>
                  </span>
                  <span className="text-[10px] font-normal text-muted-foreground">
                    Auto-generated product wise
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="Auto-generated from product"
                  value={form.code}
                  onChange={(e) => {
                    setIsCodeManuallyEdited(true);
                    setForm({ ...form, code: e.target.value.toUpperCase() });
                  }}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background p-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Module Icon</label>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-[#6222cc]/10">
                    <ModuleIconBadge iconKey={form.iconKey} className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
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
                        setForm({
                          ...form,
                          iconKey: keys[(keys.indexOf(form.iconKey) + 1) % keys.length],
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                    >
                      <Upload className="h-3 w-3" />
                      Change Icon
                    </button>
                    <div className="flex items-center gap-1.5">
                      {ACCENT_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setForm({ ...form, accentColor: swatch })}
                          style={{ backgroundColor: swatch }}
                          className={`h-5 w-5 rounded-md border ${
                            form.accentColor === swatch
                              ? "ring-2 ring-[#6222cc] ring-offset-1"
                              : "border-border"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="mb-1 block text-xs font-medium">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm({ ...form, displayOrder: Number(e.target.value) || 1 })
                    }
                    className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Status</label>
                  <div className="flex h-9 items-center justify-between rounded-lg border border-border bg-background px-3">
                    <span className="text-xs font-medium text-emerald-600">{form.status}</span>
                    <ToggleSwitch
                      checked={form.status === "Active"}
                      onCheckedChange={(v) => setForm({ ...form, status: v ? "Active" : "Inactive" })}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Features & Configuration */}
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-border pb-2.5">
                <Settings className="h-4 w-4 text-[#6222cc]" />
                <div>
                  <h2 className="text-sm font-semibold">Features &amp; Configuration</h2>
                  <p className="text-[11px] text-muted-foreground">
                    Select and configure features for this module.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">
                  Select Features <span className="text-rose-500">*</span>
                </span>
                <span className="font-semibold text-[#6222cc]">
                  {form.selectedFeatures.length} selected
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newFeatureName}
                  onChange={(e) => setNewFeatureName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomFeature();
                    }
                  }}
                  placeholder="Add feature (e.g. Lead Create, Lead Delete)"
                  className="h-8 flex-1 rounded-lg border border-border bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCustomFeature}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6222cc] px-2.5 text-xs font-medium text-white hover:bg-[#531ab0]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              <div className="max-h-[190px] space-y-1.5 overflow-y-auto rounded-lg border border-border p-2.5">
                {availableFeatures.length === 0 ? (
                  <p className="py-3 text-center text-xs text-muted-foreground">
                    No existing features for this product yet. Add features above (e.g. Lead Create, Lead Delete).
                  </p>
                ) : (
                  availableFeatures.map((feat) => (
                    <label
                      key={feat}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs hover:bg-muted/50"
                    >
                      <input
                        type="checkbox"
                        checked={form.selectedFeatures.includes(feat)}
                        onChange={() => toggleFeature(feat)}
                        className="h-3.5 w-3.5 accent-[#6222cc]"
                      />
                      <span>{feat}</span>
                    </label>
                  ))
                )}
              </div>

              <div className="space-y-2.5 pt-1">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold">
                  <Settings className="h-3.5 w-3.5 text-[#6222cc]" />
                  Module Settings
                </h3>
                {[
                  {
                    label: "Enable for New Tenants",
                    value: form.enableForNewTenants,
                    onChange: (v: boolean) => setForm({ ...form, enableForNewTenants: v }),
                  },
                  {
                    label: "Allow Customization (Tenant Wise)",
                    value: form.allowCustomization,
                    onChange: (v: boolean) => setForm({ ...form, allowCustomization: v }),
                  },
                  {
                    label: "Include in Trial Plan",
                    value: form.includeInTrialPlan,
                    onChange: (v: boolean) => setForm({ ...form, includeInTrialPlan: v }),
                  },
                  {
                    label: "Allow Data Import / Export",
                    value: form.allowDataImportExport,
                    onChange: (v: boolean) => setForm({ ...form, allowDataImportExport: v }),
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between text-xs">
                    <span>{row.label}</span>
                    <ToggleSwitch checked={row.value} onCheckedChange={row.onChange} />
                  </div>
                ))}
              </div>
            </div>

            {/* Workflow & Access + Advanced Settings */}
            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2 border-b border-border pb-2.5">
                  <Users className="h-4 w-4 text-[#6222cc]" />
                  <div>
                    <h2 className="text-sm font-semibold">Workflow &amp; Access</h2>
                    <p className="text-[11px] text-muted-foreground">
                      Define workflows and role-based access for the module.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "workflows", label: "Workflows", icon: GitBranch },
                    { id: "roles", label: "Roles & Access", icon: Users },
                    { id: "approvals", label: "Approvals", icon: ShieldCheck },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setWorkflowTab(t.id as typeof workflowTab)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                          workflowTab === t.id
                            ? "bg-[#6222cc] text-white"
                            : "border border-border bg-background text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {workflowTab === "workflows" && (
                  <>
                    <div className="flex items-center justify-between gap-1 rounded-lg border border-border bg-muted/20 p-2.5 text-[11px] font-medium">
                      <span className="inline-flex flex-col items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1.5 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <Play className="h-3.5 w-3.5" />
                        Create
                      </span>
                      <span>→</span>
                      <span className="inline-flex flex-col items-center gap-1 rounded-md bg-purple-50 px-2.5 py-1.5 text-[#6222cc] dark:bg-purple-950/40 dark:text-purple-300">
                        <Settings className="h-3.5 w-3.5" />
                        Process
                      </span>
                      <span>→</span>
                      <span className="inline-flex flex-col items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1.5 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </span>
                      <span>→</span>
                      <span className="inline-flex flex-col items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1.5 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                        <Flag className="h-3.5 w-3.5" />
                        Complete
                      </span>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium">
                        Default Workflow <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={form.defaultWorkflow}
                          onChange={(e) => setForm({ ...form, defaultWorkflow: e.target.value })}
                          className="h-9 flex-1 rounded-lg border border-border bg-background px-2.5 text-xs"
                        >
                          {WORKFLOW_OPTIONS.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted"
                        >
                          <Pencil className="h-3 w-3 text-[#6222cc]" />
                          Configure Workflow
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {workflowTab === "roles" && (
                  <div className="space-y-2">
                    {roleOptions.length === 0 ? (
                      <p className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
                        No roles found in Role Master.
                      </p>
                    ) : (
                      roleOptions.map((r) => (
                        <label
                          key={r}
                          className="flex items-center justify-between rounded-lg border border-border px-3 py-1.5 text-xs"
                        >
                          <span>{r}</span>
                          <input
                            type="checkbox"
                            checked={form.rolesAccess.includes(r)}
                            onChange={() =>
                              setForm((prev) => ({
                                ...prev,
                                rolesAccess: prev.rolesAccess.includes(r)
                                  ? prev.rolesAccess.filter((item) => item !== r)
                                  : [...prev.rolesAccess, r],
                              }))
                            }
                            className="h-3.5 w-3.5 accent-[#6222cc]"
                          />
                        </label>
                      ))
                    )}
                  </div>
                )}

                {workflowTab === "approvals" && (
                  <p className="rounded-lg border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
                    Multi-level approval routing is enabled for {form.defaultWorkflow}.
                  </p>
                )}
              </div>

              {/* Advanced Settings */}
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2 border-b border-border pb-2">
                  <Sliders className="h-4 w-4 text-[#6222cc]" />
                  <div>
                    <h2 className="text-sm font-semibold">Advanced Settings</h2>
                    <p className="text-[11px] text-muted-foreground">
                      Additional configuration and integration options.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="mb-1 block font-medium">Parent Module (Optional)</label>
                    <select
                      value={form.parentModule}
                      onChange={(e) => setForm({ ...form, parentModule: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5"
                    >
                      <option value="">-- Select Module --</option>
                      {parentModuleOptions.map((pm) => (
                        <option key={pm} value={pm}>
                          {pm}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Integration Required</label>
                    <select
                      value={form.integrationRequired}
                      onChange={(e) => setForm({ ...form, integrationRequired: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5"
                    >
                      <option value="None">None</option>
                      <option value="WhatsApp / Email">WhatsApp / Email</option>
                      <option value="Payment Gateway">Payment Gateway</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span>API Access</span>
                    <ToggleSwitch
                      checked={form.apiAccess}
                      onCheckedChange={(v) => setForm({ ...form, apiAccess: v })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Data Retention (Days)</label>
                    <input
                      type="number"
                      value={form.dataRetentionDays}
                      onChange={(e) =>
                        setForm({ ...form, dataRetentionDays: Number(e.target.value) || 365 })
                      }
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span>Audit Logging</span>
                    <ToggleSwitch
                      checked={form.auditLogging}
                      onCheckedChange={(v) => setForm({ ...form, auditLogging: v })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Version</label>
                    <input
                      type="text"
                      value={form.version}
                      onChange={(e) => setForm({ ...form, version: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2, 3, 4 */}
        {step === 2 && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">
                  Features &amp; Configuration ({form.selectedFeatures.length} selected)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Add new features for {form.name || "this module"} or select existing features.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newFeatureName}
                  onChange={(e) => setNewFeatureName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomFeature();
                    }
                  }}
                  placeholder="e.g. Lead Create, Lead Delete"
                  className="h-9 min-w-[220px] rounded-lg border border-border bg-background px-3 text-xs focus:border-[#6222cc] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCustomFeature}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#6222cc] px-3 text-xs font-medium text-white hover:bg-[#531ab0]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Feature
                </button>
              </div>
            </div>
            {availableFeatures.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No features added yet. Type a feature name above (e.g. Lead Create, Lead Delete) and click Add Feature.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {availableFeatures.map((feat) => {
                  const selected = form.selectedFeatures.includes(feat);
                  return (
                    <label
                      key={feat}
                      className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 text-xs ${
                        selected
                          ? "border-[#6222cc] bg-[#6222cc]/5"
                          : "border-border bg-background"
                      }`}
                    >
                      <span className="font-medium">{feat}</span>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleFeature(feat)}
                        className="h-4 w-4 accent-[#6222cc]"
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold">Workflow &amp; Role Access</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Default Workflow</label>
                <select
                  value={form.defaultWorkflow}
                  onChange={(e) => setForm({ ...form, defaultWorkflow: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
                >
                  {WORKFLOW_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium">Allowed Roles</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRoleName}
                    onChange={(e) => setNewRoleName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const trimmed = newRoleName.trim();
                        if (!trimmed) return;
                        setRoleOptions((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                        setForm((prev) => ({
                          ...prev,
                          rolesAccess: prev.rolesAccess.includes(trimmed)
                            ? prev.rolesAccess
                            : [...prev.rolesAccess, trimmed],
                        }));
                        setNewRoleName("");
                      }
                    }}
                    placeholder="Add role (e.g. Tenant Admin)"
                    className="h-8 flex-1 rounded-lg border border-border bg-background px-2.5 text-xs focus:border-[#6222cc] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newRoleName.trim();
                      if (!trimmed) return;
                      setRoleOptions((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
                      setForm((prev) => ({
                        ...prev,
                        rolesAccess: prev.rolesAccess.includes(trimmed)
                          ? prev.rolesAccess
                          : [...prev.rolesAccess, trimmed],
                      }));
                      setNewRoleName("");
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6222cc] px-2.5 text-xs font-medium text-white hover:bg-[#531ab0]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {roleOptions.map((r) => (
                    <label
                      key={r}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={form.rolesAccess.includes(r)}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            rolesAccess: prev.rolesAccess.includes(r)
                              ? prev.rolesAccess.filter((item) => item !== r)
                              : [...prev.rolesAccess, r],
                          }))
                        }
                        className="accent-[#6222cc]"
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-sm font-semibold">Review &amp; Save Module</h2>
                <p className="text-xs text-muted-foreground">
                  Confirm all details before creating this module.
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700">
                Ready to Create
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
              <div className="rounded-lg border border-border p-3 space-y-1">
                <p className="font-semibold text-[#6222cc]">Basic Details</p>
                <p>Product: {form.productName || "—"}</p>
                <p>Name: {form.name}</p>
                <p>Code: {form.code}</p>
                <p>Status: {form.status}</p>
                <p>Order: {form.displayOrder}</p>
              </div>
              <div className="rounded-lg border border-border p-3 space-y-1">
                <p className="font-semibold text-[#6222cc]">Features &amp; Settings</p>
                <p>Selected Features ({form.selectedFeatures.length}): {form.selectedFeatures.join(", ") || "None"}</p>
                <p>New Tenants: {form.enableForNewTenants ? "Yes" : "No"}</p>
                <p>Trial Plan: {form.includeInTrialPlan ? "Yes" : "No"}</p>
                <p>API Access: {form.apiAccess ? "Enabled" : "Disabled"}</p>
              </div>
              <div className="rounded-lg border border-border p-3 space-y-1">
                <p className="font-semibold text-[#6222cc]">Workflow &amp; Access</p>
                <p>Default Workflow: {form.defaultWorkflow}</p>
                <p>Roles: {form.rolesAccess.join(", ")}</p>
                <p>Retention: {form.dataRetentionDays} days</p>
                <p>Version: {form.version}</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <button
            type="button"
            onClick={() =>
              step > 1 ? setStep(step - 1) : router.push("/module-configuration")
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
          >
            {step > 1 ? (
              <>
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </>
            ) : (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => persistModule(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
            >
              <Save className="h-3.5 w-3.5 text-[#6222cc]" />
              <span>Save as Draft</span>
            </button>
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <span>Next: {STEPS[step].label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => persistModule(false)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save Module</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
