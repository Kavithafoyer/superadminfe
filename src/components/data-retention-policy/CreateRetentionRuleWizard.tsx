"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  Bell,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Database,
  Download,
  EyeOff,
  FileText,
  Info,
  Layers,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Settings,
  Shield,
  Target,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import type { RetentionRule } from "./DataRetentionPolicyScreen";

const STEPS = [
  { id: 1, label: "Rule Details" },
  { id: 2, label: "Scope & Data" },
  { id: 3, label: "Retention Settings" },
  { id: 4, label: "Post Action" },
  { id: 5, label: "Review & Create" },
];

export function CreateRetentionRuleWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams?.get("editId") || null;

  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } =
    usePlatformTenants();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingModules, setLoadingModules] = useState(true);
  const [existingConfigJson, setExistingConfigJson] = useState<Record<string, any>>({});
  const [existingRules, setExistingRules] = useState<RetentionRule[]>([]);
  const [availableModules, setAvailableModules] = useState<string[]>([]);
  const [availableDataTypes, setAvailableDataTypes] = useState<string[]>([]);
  const [customDataType, setCustomDataType] = useState("");

  // Rule state across all 5 steps
  const [ruleName, setRuleName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");
  const [applyTo, setApplyTo] = useState<
    "All Tenants (Global)" | "Selected Tenants" | "Selected Business Units / Locations"
  >("Selected Tenants");
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [selectedDataTypes, setSelectedDataTypes] = useState<string[]>([]);

  // Step 3: Retention & Archival & Purge & Exceptions
  const [activePeriod, setActivePeriod] = useState(3);
  const [activeUnit, setActiveUnit] = useState("Years");
  const [archivePeriod, setArchivePeriod] = useState(4);
  const [archiveUnit, setArchiveUnit] = useState("Years");
  const [enableArchival, setEnableArchival] = useState(true);
  const [compressArchive, setCompressArchive] = useState(true);
  const [coldStorage, setColdStorage] = useState(false);
  const [archiveStorage, setArchiveStorage] = useState("Cloud (AWS S3)");
  const [archiveFormat, setArchiveFormat] = useState("Original (with metadata)");
  const [enablePurge, setEnablePurge] = useState(true);
  const [autoPurge, setAutoPurge] = useState(true);
  const [secureDelete, setSecureDelete] = useState(false);
  const [purgeBatchSize, setPurgeBatchSize] = useState("10,000");
  const [runSchedule, setRunSchedule] = useState("Daily");
  const [runTime, setRunTime] = useState("02:00 AM");
  const [retainLegalHold, setRetainLegalHold] = useState(true);
  const [excludeFinancialHr, setExcludeFinancialHr] = useState(true);
  const [retainCompliance, setRetainCompliance] = useState(false);
  const [manualOverride, setManualOverride] = useState(false);

  // Step 4: Post Action
  const [postActionType, setPostActionType] = useState<
    "Move to Archive" | "Delete Permanently" | "Notify Users" | "Export Data" | "Anonymize Data" | "Run Custom Script"
  >("Move to Archive");
  const [archiveRetentionYears, setArchiveRetentionYears] = useState(7);
  const [afterArchiveAction, setAfterArchiveAction] = useState("Delete after Archive Period");
  const [deleteTiming, setDeleteTiming] = useState<"Delete Immediately" | "Delete After">("Delete Immediately");
  const [notifyAdmins, setNotifyAdmins] = useState(true);
  const [notifyUsers, setNotifyUsers] = useState(true);
  const [notifTemplate, setNotifTemplate] = useState("Retention Action Notice");
  const [sendBeforeDays, setSendBeforeDays] = useState(7);
  const [sendAfterDays, setSendAfterDays] = useState(1);
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifInApp, setNotifInApp] = useState(true);
  const [notifSms, setNotifSms] = useState(false);
  const [createAuditLog, setCreateAuditLog] = useState(true);

  const totalYears = activePeriod + archivePeriod;

  const toggleModule = (mod: string) => {
    setSelectedModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const toggleDataType = (dt: string) => {
    setSelectedDataTypes((prev) =>
      prev.includes(dt) ? prev.filter((d) => d !== dt) : [...prev, dt]
    );
  };

  useEffect(() => {
    let mounted = true;
    setLoadingModules(true);
    const loadModules = async () => {
      try {
        const modRes: any = await platformConfigApi.getModuleMasters();
        const modList: any[] = Array.isArray(modRes?.data)
          ? modRes.data
          : Array.isArray(modRes?.results)
          ? modRes.results
          : Array.isArray(modRes)
          ? modRes
          : [];
        const names = Array.from(
          new Set(
            modList
              .map((m) => String(m?.Module_Name || m?.module_name || m?.name || "").trim())
              .filter(Boolean)
          )
        );
        if (mounted) setAvailableModules(names);
      } catch {
        if (mounted) setAvailableModules([]);
      } finally {
        if (mounted) setLoadingModules(false);
      }
    };
    void loadModules();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadTenantRules = async () => {
      setLoadingInitial(true);
      try {
        const sysRes: any = await platformConfigApi.getSystemParameterSetting(
          selectedTenantId ?? undefined
        );
        const row = Array.isArray(sysRes)
          ? sysRes[0]
          : Array.isArray(sysRes?.data)
          ? sysRes.data[0]
          : Array.isArray(sysRes?.results)
          ? sysRes.results[0]
          : sysRes?.data ?? sysRes;
        const cfg: Record<string, any> =
          row?.Config_JSON && typeof row.Config_JSON === "object" ? row.Config_JSON : {};
        const rulesList: RetentionRule[] = Array.isArray(cfg.data_retention_rules)
          ? cfg.data_retention_rules
          : [];
        if (!mounted) return;
        setExistingConfigJson(cfg);
        setExistingRules(rulesList);

        const derivedTypes = Array.from(
          new Set(
            rulesList.flatMap((r) =>
              Array.isArray(r.selectedDataTypes) ? r.selectedDataTypes : []
            )
          )
        );
        setAvailableDataTypes((prev) => Array.from(new Set([...prev, ...derivedTypes])));

        if (editId) {
          const found = rulesList.find((r) => r.id === editId);
          if (found) {
            setRuleName(found.moduleDataType || "");
            setDescription(found.description || "");
            setStatus(found.status || "Active");
            if (
              found.applyTo === "All Tenants (Global)" ||
              found.applyTo === "Selected Tenants" ||
              found.applyTo === "Selected Business Units / Locations"
            ) {
              setApplyTo(found.applyTo);
            }
            if (Array.isArray(found.selectedModules)) setSelectedModules(found.selectedModules);
            if (Array.isArray(found.selectedDataTypes)) {
              setSelectedDataTypes(found.selectedDataTypes);
              setAvailableDataTypes((prev) =>
                Array.from(new Set([...prev, ...(found.selectedDataTypes || [])]))
              );
            }
            if (typeof found.activePeriod === "number") setActivePeriod(found.activePeriod);
            if (found.activeUnit) setActiveUnit(found.activeUnit);
            if (typeof found.archivePeriod === "number") setArchivePeriod(found.archivePeriod);
            if (found.archiveUnit) setArchiveUnit(found.archiveUnit);
            if (found.postActionType) setPostActionType(found.postActionType as any);
          }
        }
      } catch {
        if (mounted) {
          setExistingConfigJson({});
          setExistingRules([]);
        }
      } finally {
        if (mounted) setLoadingInitial(false);
      }
    };
    void loadTenantRules();
    return () => {
      mounted = false;
    };
  }, [selectedTenantId, editId]);

  const handleAddCustomDataType = () => {
    const val = customDataType.trim();
    if (!val) return;
    setAvailableDataTypes((prev) => (prev.includes(val) ? prev : [...prev, val]));
    setSelectedDataTypes((prev) => (prev.includes(val) ? prev : [...prev, val]));
    setCustomDataType("");
  };

  const handleCreateRule = async () => {
    if (!ruleName.trim()) {
      toast.error("Rule Name is required");
      return;
    }
    setSaving(true);
    try {
      const rulePayload: RetentionRule = {
        id: editId || `r-${Date.now()}`,
        moduleDataType: ruleName.trim(),
        description: description.trim(),
        retentionPeriod: `${totalYears} ${activeUnit}`,
        postAction: postActionType === "Move to Archive" ? "Archive → Purge" : postActionType,
        status,
        applyTo,
        selectedModules,
        selectedDataTypes,
        activePeriod,
        activeUnit,
        archivePeriod,
        archiveUnit,
        postActionType,
      };
      const nextRules = editId
        ? existingRules.map((r) => (r.id === editId ? rulePayload : r))
        : [rulePayload, ...existingRules];

      await platformConfigApi.saveSystemParameterSetting({
        ...(selectedTenantId ? { Tenant_Id: selectedTenantId } : {}),
        Config_JSON: {
          ...existingConfigJson,
          data_retention_rules: nextRules,
        },
      });
      toast.success(
        editId
          ? `Updated retention rule "${ruleName}" in database`
          : `Created retention rule "${ruleName}" in database`
      );
      router.push("/data-retention-policy");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save retention rule to database");
    } finally {
      setSaving(false);
    }
  };

  const RuleSummarySidebar = () => (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5 text-xs">
      <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
        <FileText className="h-4 w-4 text-[#6222cc]" />
        Rule Summary
      </h2>
      <div className="space-y-1.5">
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Rule Name</span>
          <strong className="text-right">{ruleName}</strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Scope</span>
          <strong className="text-right">{applyTo}</strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Modules</span>
          <strong className="text-right">{selectedModules.join(", ") || "None"}</strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Data Types</span>
          <strong className="text-right">{selectedDataTypes.length} selected</strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Active Period</span>
          <strong>
            0 – {activePeriod} {activeUnit}
          </strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Archive Period</span>
          <strong>
            {activePeriod} – {totalYears} {archiveUnit}
          </strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Post Action</span>
          <strong className="text-right">{postActionType}</strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Status</span>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            {status}
          </span>
        </div>
      </div>
    </div>
  );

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
              <span>Data &amp; Retention</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">
                Create Retention Rule
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Define a data retention rule to automatically archive or purge data based on your policy.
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

        {/* 5-Step Stepper */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
              <Database className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold">Create Retention Rule</h1>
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
                    <div className="hidden h-px w-6 bg-border sm:block" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* STEP 1: Rule Details (Screenshot 3) */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:col-span-9">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <FileText className="h-4 w-4 text-[#6222cc]" />
                  1. Rule Details
                </h2>
                <div>
                  <label className="mb-1 block font-medium">Rule Name *</label>
                  <input
                    type="text"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Description</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background p-2.5"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-medium">Status</span>
                  <ToggleSwitch
                    checked={status === "Active"}
                    onCheckedChange={(v) => setStatus(v ? "Active" : "Inactive")}
                  />
                  <span className="font-medium text-emerald-600">{status}</span>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Target className="h-4 w-4 text-[#6222cc]" />
                  2. Scope &amp; Data
                </h2>
                <div className="flex flex-wrap gap-4">
                  {(["All Tenants (Global)", "Selected Tenants"] as const).map((opt) => (
                    <label key={opt} className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="radio"
                        name="applyTo"
                        checked={applyTo === opt}
                        onChange={() => setApplyTo(opt)}
                        className="accent-[#6222cc]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                <div>
                  <label className="mb-1 block font-medium">Modules *</label>
                  <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-background p-2">
                    {["Students", "Admissions", "Academic Records"].map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full bg-[#6222cc]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#6222cc]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Data Type *</label>
                  <select className="h-9 w-full rounded-lg border border-border bg-background px-3">
                    <option>All Data (Module Records, Files &amp; Attachments)</option>
                    <option>Module Records Only</option>
                    <option>Files &amp; Attachments Only</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Calendar className="h-4 w-4 text-[#6222cc]" />
                  3. Retention Settings
                </h2>
                <div className="flex items-center justify-between gap-2">
                  <span>Retention Period (Active) *</span>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      value={activePeriod}
                      onChange={(e) => setActivePeriod(Number(e.target.value) || 1)}
                      className="h-8 w-16 rounded border border-border bg-background px-2 text-center"
                    />
                    <select
                      value={activeUnit}
                      onChange={(e) => setActiveUnit(e.target.value)}
                      className="h-8 rounded border border-border bg-background px-2"
                    >
                      <option value="Years">Years</option>
                      <option value="Months">Months</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Archive Period *</span>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      value={archivePeriod}
                      onChange={(e) => setArchivePeriod(Number(e.target.value) || 1)}
                      className="h-8 w-16 rounded border border-border bg-background px-2 text-center"
                    />
                    <select
                      value={archiveUnit}
                      onChange={(e) => setArchiveUnit(e.target.value)}
                      className="h-8 rounded border border-border bg-background px-2"
                    >
                      <option value="Years">Years</option>
                      <option value="Months">Months</option>
                    </select>
                  </div>
                </div>
                <div className="rounded-lg bg-purple-50/70 p-2.5 dark:bg-purple-950/30">
                  Total Lifecycle: <strong>{totalYears} Years</strong> (Active: 0 – {activePeriod} Years | Archived: {activePeriod} – {totalYears} Years)
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Settings className="h-4 w-4 text-[#6222cc]" />
                  4. Post Action
                </h2>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={enableArchival}
                    onChange={(e) => setEnableArchival(e.target.checked)}
                    className="accent-[#6222cc]"
                  />
                  <span>Move data to Archive</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={compressArchive}
                    onChange={(e) => setCompressArchive(e.target.checked)}
                    className="accent-[#6222cc]"
                  />
                  <span>Compress archived data (optional)</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={enablePurge}
                    onChange={(e) => setEnablePurge(e.target.checked)}
                    className="accent-[#6222cc]"
                  />
                  <span>Permanently delete data after {totalYears} years</span>
                </label>
              </div>
            </div>

            <div className="xl:col-span-3">
              <RuleSummarySidebar />
            </div>
          </div>
        )}

        {/* STEP 2: Scope & Data (Screenshot 4) */}
        {step === 2 && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="space-y-4 xl:col-span-9">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm md:col-span-5 space-y-2.5">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Layers className="h-4 w-4 text-[#6222cc]" />
                    2.1 Select Scope
                  </h2>
                  {(
                    [
                      "All Tenants (Global)",
                      "Selected Tenants",
                      "Selected Business Units / Locations",
                    ] as const
                  ).map((sc) => (
                    <label key={sc} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="scopeOpt"
                        checked={applyTo === sc}
                        onChange={() => setApplyTo(sc)}
                        className="accent-[#6222cc]"
                      />
                      <span>{sc}</span>
                    </label>
                  ))}
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm md:col-span-7 space-y-2.5">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Layers className="h-4 w-4 text-[#6222cc]" />
                    2.2 Select Module(s)
                  </h2>
                  {availableModules.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {loadingModules ? "Loading modules from database..." : "No modules found in Module Master."}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {availableModules.map((mod) => {
                        const active = selectedModules.includes(mod);
                        return (
                          <button
                            key={mod}
                            type="button"
                            onClick={() => toggleModule(mod)}
                            className={`rounded-xl border p-2.5 text-center font-medium ${
                              active
                                ? "border-[#6222cc] bg-[#6222cc]/10 text-[#6222cc]"
                                : "border-border bg-background text-muted-foreground"
                            }`}
                          >
                            {mod}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Database className="h-4 w-4 text-[#6222cc]" />
                  2.3 Select or Add Data Type(s)
                </h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customDataType}
                    onChange={(e) => setCustomDataType(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomDataType();
                      }
                    }}
                    placeholder="Type a data type (e.g. Student Records, Leads, Invoices)..."
                    className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomDataType}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#6222cc] px-3 text-xs font-medium text-[#6222cc] hover:bg-[#6222cc]/10"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
                {availableDataTypes.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Add a data type above or select modules to associate with this retention rule.
                  </p>
                ) : (
                  <div className="divide-y divide-border rounded-lg border border-border">
                    {availableDataTypes.map((dtName) => (
                      <label
                        key={dtName}
                        className="flex cursor-pointer items-center gap-2 p-2.5 hover:bg-muted/30"
                      >
                        <input
                          type="checkbox"
                          checked={selectedDataTypes.includes(dtName)}
                          onChange={() => toggleDataType(dtName)}
                          className="accent-[#6222cc]"
                        />
                        <span className="font-medium">{dtName}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="xl:col-span-3">
              <RuleSummarySidebar />
            </div>
          </div>
        )}

        {/* STEP 3: Retention Settings (Screenshot 5) */}
        {step === 3 && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:col-span-9">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Calendar className="h-4 w-4 text-[#6222cc]" />
                  3.1 Retention Periods
                </h2>
                <div className="flex justify-between items-center">
                  <span>Active Period *</span>
                  <input
                    type="number"
                    value={activePeriod}
                    onChange={(e) => setActivePeriod(Number(e.target.value) || 1)}
                    className="h-8 w-20 rounded border border-border bg-background px-2 text-center"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span>Archive Period *</span>
                  <input
                    type="number"
                    value={archivePeriod}
                    onChange={(e) => setArchivePeriod(Number(e.target.value) || 1)}
                    className="h-8 w-20 rounded border border-border bg-background px-2 text-center"
                  />
                </div>
                <div className="rounded-lg bg-purple-50/70 p-2.5 dark:bg-purple-950/30">
                  Total Lifecycle: <strong>{totalYears} Years</strong>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Archive className="h-4 w-4 text-[#6222cc]" />
                  3.2 Archival Settings
                </h2>
                <label className="flex items-center gap-2"><input type="checkbox" checked={enableArchival} onChange={(e) => setEnableArchival(e.target.checked)} className="accent-[#6222cc]" /> Enable Archival</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={compressArchive} onChange={(e) => setCompressArchive(e.target.checked)} className="accent-[#6222cc]" /> Compress archived data (reduce storage)</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={coldStorage} onChange={(e) => setColdStorage(e.target.checked)} className="accent-[#6222cc]" /> Move to cold storage (AWS S3 / Glacier)</label>
                <div className="flex justify-between items-center">
                  <span>Archive Storage *</span>
                  <select value={archiveStorage} onChange={(e) => setArchiveStorage(e.target.value)} className="h-8 rounded border border-border bg-background px-2">
                    <option value="Cloud (AWS S3)">Cloud (AWS S3)</option>
                    <option value="Google Cloud Storage">Google Cloud Storage</option>
                  </select>
                </div>
                <div className="flex justify-between items-center">
                  <span>Archive Format</span>
                  <select value={archiveFormat} onChange={(e) => setArchiveFormat(e.target.value)} className="h-8 rounded border border-border bg-background px-2">
                    <option value="Original (with metadata)">Original (with metadata)</option>
                    <option value="Compressed (ZIP)">Compressed (ZIP)</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Trash2 className="h-4 w-4 text-[#6222cc]" />
                  3.3 Purge Settings
                </h2>
                <label className="flex items-center gap-2"><input type="checkbox" checked={enablePurge} onChange={(e) => setEnablePurge(e.target.checked)} className="accent-[#6222cc]" /> Enable Purge (Permanent Deletion)</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={autoPurge} onChange={(e) => setAutoPurge(e.target.checked)} className="accent-[#6222cc]" /> Run purge automatically after archive period</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={secureDelete} onChange={(e) => setSecureDelete(e.target.checked)} className="accent-[#6222cc]" /> Secure delete (overwrite data)</label>
                <div className="flex justify-between items-center">
                  <span>Purge Batch Size</span>
                  <input type="text" value={purgeBatchSize} onChange={(e) => setPurgeBatchSize(e.target.value)} className="h-8 w-24 rounded border border-border bg-background px-2 text-right" />
                </div>
                <div className="flex justify-between items-center">
                  <span>Run Schedule</span>
                  <div className="flex gap-1.5">
                    <select value={runSchedule} onChange={(e) => setRunSchedule(e.target.value)} className="h-8 rounded border border-border bg-background px-2">
                      <option value="Daily">Daily</option>
                      <option value="Weekly">Weekly</option>
                    </select>
                    <input type="text" value={runTime} onChange={(e) => setRunTime(e.target.value)} className="h-8 w-20 rounded border border-border bg-background px-2 text-center" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Shield className="h-4 w-4 text-[#6222cc]" />
                  3.4 Exceptions &amp; Controls
                </h2>
                <label className="flex items-center gap-2"><input type="checkbox" checked={retainLegalHold} onChange={(e) => setRetainLegalHold(e.target.checked)} className="accent-[#6222cc]" /> Retain flagged / legal hold data (do not delete)</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={excludeFinancialHr} onChange={(e) => setExcludeFinancialHr(e.target.checked)} className="accent-[#6222cc]" /> Exclude Financial Records &amp; HR Records</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={retainCompliance} onChange={(e) => setRetainCompliance(e.target.checked)} className="accent-[#6222cc]" /> Retain data for compliance (GDPR, ISO, Audit)</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={manualOverride} onChange={(e) => setManualOverride(e.target.checked)} className="accent-[#6222cc]" /> Allow manual override (Admin only)</label>
              </div>
            </div>

            <div className="xl:col-span-3">
              <RuleSummarySidebar />
            </div>
          </div>
        )}

        {/* STEP 4: Post Action (Screenshots 2 & 7) */}
        {step === 4 && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-4 space-y-2">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Zap className="h-4 w-4 text-[#6222cc]" />
                  Post Action Options
                </h2>
                {[
                  { id: "Move to Archive", desc: "Move data to archive storage for long-term retention.", icon: Archive },
                  { id: "Delete Permanently", desc: "Permanently delete the data.", icon: Trash2 },
                  { id: "Notify Users", desc: "Send notifications before action is taken.", icon: Mail },
                  { id: "Export Data", desc: "Export data to a file (CSV/Excel).", icon: Download },
                  { id: "Anonymize Data", desc: "Mask personal or sensitive information.", icon: EyeOff },
                  { id: "Run Custom Script", desc: "Execute a custom script or webhook.", icon: Code2 },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = postActionType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPostActionType(opt.id as typeof postActionType)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left ${
                        active ? "border-[#6222cc] bg-[#6222cc]/8" : "border-border bg-background"
                      }`}
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#6222cc]" />
                      <div>
                        <p className="font-semibold">{opt.id}</p>
                        <p className="text-[11px] text-muted-foreground">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-4 space-y-3">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Settings className="h-4 w-4 text-[#6222cc]" />
                  Action Configuration
                </h2>
                <div>
                  <label className="mb-1 block font-medium">Archive Destination</label>
                  <select value={archiveStorage} onChange={(e) => setArchiveStorage(e.target.value)} className="h-9 w-full rounded-lg border border-border bg-background px-3">
                    <option value="Cloud Storage (AWS S3)">Cloud Storage (AWS S3)</option>
                    <option value="Google Cloud Storage">Google Cloud Storage</option>
                  </select>
                </div>
                <div className="flex gap-4">
                  {(["Original (with metadata)", "Compressed (ZIP)"] as const).map((fmt) => (
                    <label key={fmt} className="inline-flex items-center gap-1.5">
                      <input type="radio" name="fmt" checked={archiveFormat === fmt} onChange={() => setArchiveFormat(fmt)} className="accent-[#6222cc]" />
                      {fmt}
                    </label>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span>Archive Retention Period</span>
                  <input type="number" value={archiveRetentionYears} onChange={(e) => setArchiveRetentionYears(Number(e.target.value) || 7)} className="h-8 w-20 rounded border border-border bg-background px-2 text-center" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">After Archive Action</label>
                  <select value={afterArchiveAction} onChange={(e) => setAfterArchiveAction(e.target.value)} className="h-9 w-full rounded-lg border border-border bg-background px-3">
                    <option value="Delete after Archive Period">Delete after Archive Period</option>
                    <option value="Retain Indefinitely">Retain Indefinitely</option>
                  </select>
                </div>
                <div className="flex gap-4 pt-1">
                  {(["Delete Immediately", "Delete After"] as const).map((dt) => (
                    <label key={dt} className="inline-flex items-center gap-1.5">
                      <input type="radio" name="delTiming" checked={deleteTiming === dt} onChange={() => setDeleteTiming(dt)} className="accent-[#6222cc]" />
                      {dt}
                    </label>
                  ))}
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-purple-50/70 p-2.5 dark:bg-purple-950/30">
                  <Info className="h-4 w-4 text-[#6222cc]" />
                  <span>Data will be processed under {postActionType} after retention ends.</span>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-4 space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Bell className="h-4 w-4 text-[#6222cc]" />
                  Notification Settings
                </h2>
                <label className="flex items-center gap-2"><input type="checkbox" checked={notifyAdmins} onChange={(e) => setNotifyAdmins(e.target.checked)} className="accent-[#6222cc]" /> Notify Admins</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={notifyUsers} onChange={(e) => setNotifyUsers(e.target.checked)} className="accent-[#6222cc]" /> Notify Users (Tenant Admins)</label>
                <div>
                  <label className="mb-1 block font-medium">Notification Template</label>
                  <select value={notifTemplate} onChange={(e) => setNotifTemplate(e.target.value)} className="h-9 w-full rounded-lg border border-border bg-background px-3">
                    <option value="Retention Action Notice">Retention Action Notice</option>
                    <option value="Data Retention Action Completed">Data Retention Action Completed</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block">Send Before Action (Days)</label>
                    <input type="number" value={sendBeforeDays} onChange={(e) => setSendBeforeDays(Number(e.target.value) || 7)} className="h-8 w-full rounded border border-border bg-background px-2" />
                  </div>
                  <div>
                    <label className="mb-1 block">Send After Action (Days)</label>
                    <input type="number" value={sendAfterDays} onChange={(e) => setSendAfterDays(Number(e.target.value) || 1)} className="h-8 w-full rounded border border-border bg-background px-2" />
                  </div>
                </div>
                <div className="flex gap-4 pt-1">
                  <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={notifEmail} onChange={(e) => setNotifEmail(e.target.checked)} className="accent-[#6222cc]" /> Email</label>
                  <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={notifInApp} onChange={(e) => setNotifInApp(e.target.checked)} className="accent-[#6222cc]" /> In-App</label>
                  <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={notifSms} onChange={(e) => setNotifSms(e.target.checked)} className="accent-[#6222cc]" /> SMS</label>
                </div>
                <label className="flex items-center gap-2 pt-1"><input type="checkbox" checked={createAuditLog} onChange={(e) => setCreateAuditLog(e.target.checked)} className="accent-[#6222cc]" /> Create Audit Log</label>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
              <strong>Post Action Summary:</strong> {postActionType} via {archiveStorage} ({archiveFormat}), retain archive for {archiveRetentionYears} years. Notify Admins and Users.
            </div>
          </div>
        )}

        {/* STEP 5: Review & Create (Screenshot 1) */}
        {step === 5 && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="space-y-4 xl:col-span-9">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                  <div className="flex justify-between border-b border-border pb-2">
                    <h3 className="font-semibold">1. Rule Details</h3>
                    <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <p>Rule Name: <strong>{ruleName}</strong></p>
                  <p className="text-muted-foreground">{description}</p>
                  <p>Status: <strong className="text-emerald-600">{status}</strong></p>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                  <div className="flex justify-between border-b border-border pb-2">
                    <h3 className="font-semibold">2. Scope &amp; Data</h3>
                    <button type="button" onClick={() => setStep(2)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <p>Apply To: <strong>{applyTo}</strong></p>
                  <p>Modules: <strong>{selectedModules.join(", ")}</strong></p>
                  <p>Data Types: <strong>{selectedDataTypes.length} selected</strong></p>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                  <div className="flex justify-between border-b border-border pb-2">
                    <h3 className="font-semibold">3. Retention Settings</h3>
                    <button type="button" onClick={() => setStep(3)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <p>Retention (Active): <strong>{activePeriod} {activeUnit}</strong></p>
                  <p>Archive Period: <strong>{archivePeriod} {archiveUnit}</strong></p>
                  <div className="rounded bg-purple-50/70 p-2 dark:bg-purple-950/30">
                    Total Lifecycle: <strong>{totalYears} Years</strong>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                  <div className="flex justify-between border-b border-border pb-2">
                    <h3 className="font-semibold">4. Post Action</h3>
                    <button type="button" onClick={() => setStep(4)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  </div>
                  <p className="text-emerald-600">✓ {postActionType}</p>
                  <p className="text-emerald-600">✓ {compressArchive ? "Compress archived data" : "Standard archival"}</p>
                  <p className="text-emerald-600">✓ {enablePurge ? "Permanently delete after archive" : "Retain archive"}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-3 shadow-sm">
                <Info className="h-4 w-4 text-[#6222cc]" />
                <span>
                  <strong>What happens next?</strong> The rule will be created and activated. Data will be archived after {activePeriod} years and purged after {totalYears} years as configured.
                </span>
              </div>
            </div>

            <div className="xl:col-span-3">
              <RuleSummarySidebar />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <button
            type="button"
            onClick={() => router.push("/data-retention-policy")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
          >
            <X className="h-3.5 w-3.5" />
            <span>Cancel</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep(step - 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <span>Next: {STEPS[step].label}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleCreateRule}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0] disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>{saving ? "Saving..." : editId ? "Update Rule" : "Create Rule"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
