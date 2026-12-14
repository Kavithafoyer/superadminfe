"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Building2,
  ChevronDown,
  Database,
  Download,
  FileText,
  HardDrive,
  Info,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Shield,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";

const STORAGE_KEY = "pegatto_data_retention_policy_v1";

const TOP_TABS = [
  { label: "General Settings", href: "/general-settings", icon: Settings, active: false },
  { label: "Tenant Settings", href: "/tenant-settings", icon: Building2, active: false },
  { label: "Module Configuration", href: "/module-configuration", icon: Layers, active: false },
  { label: "User Access & Setup", href: "/user-access-setup/users", icon: Users, active: false },
  { label: "Subscription & Plans", href: "/subscription-plans", icon: Tag, active: false },
  { label: "Data & Retention", href: "/data-retention-policy", icon: Database, active: true },
];

interface RetentionRule {
  id: string;
  moduleDataType: string;
  retentionPeriod: string;
  postAction: string;
  status: "Active" | "Inactive";
}

const INITIAL_RULES: RetentionRule[] = [
  { id: "r-1", moduleDataType: "Leads & CRM Data", retentionPeriod: "7 Years", postAction: "Archive → Purge", status: "Active" },
  { id: "r-2", moduleDataType: "Student & Academic Data", retentionPeriod: "7 Years", postAction: "Archive → Purge", status: "Active" },
  { id: "r-3", moduleDataType: "Employee (HRMS) Data", retentionPeriod: "6 Years", postAction: "Archive → Purge", status: "Active" },
  { id: "r-4", moduleDataType: "Transaction & Billing Data", retentionPeriod: "8 Years", postAction: "Archive → Purge", status: "Active" },
  { id: "r-5", moduleDataType: "System & Access Logs", retentionPeriod: "2 Years", postAction: "Auto Purge", status: "Active" },
];

export function DataRetentionPolicyScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant } = usePlatformTenants();
  const [policy, setPolicy] = useState({
    businessRetention: "7 Years",
    systemLogsRetention: "2 Years",
    auditLogsRetention: "5 Years",
    deletedDataRecycle: "90 Days",
    autoBackup: true,
    backupFrequency: "Daily",
    backupRetention: "30 Days",
    backupStorage: "Cloud (AWS S3)",
    pointInTimeRecovery: true,
    encryptAtRest: true,
    encryptInTransit: true,
    anonymizeOnDeletion: true,
    gdprErasure: false,
    dataExport: false,
  });
  const [rules, setRules] = useState<RetentionRule[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.policy) setPolicy(parsed.policy);
        if (Array.isArray(parsed.rules)) setRules(parsed.rules);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSave = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ policy, rules }));
    } catch {
      // ignore
    }
    toast.success("Data & Retention policy saved");
  };

  const handleExportPolicy = () => {
    const blob = new Blob([JSON.stringify({ policy, rules }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pegatto-data-retention-policy.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported retention policy JSON");
  };

  const handleAddRule = () => {
    const next: RetentionRule = {
      id: `r-${Date.now()}`,
      moduleDataType: `Custom Data Rule ${rules.length + 1}`,
      retentionPeriod: "5 Years",
      postAction: "Archive → Purge",
      status: "Active",
    };
    setRules((prev) => [...prev, next]);
    toast.success("Added new retention rule");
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
              <span className="text-[#6222cc] dark:text-purple-400">Data &amp; Retention</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Configure data retention policies, backup, archival, and data lifecycle for tenants across the platform.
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

        {/* Top Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-sm">
          {TOP_TABS.map((t) => {
            const Icon = t.icon;
            return (
              <Link
                key={t.label}
                href={t.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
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

        {/* Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold">Data &amp; Retention</h1>
              <p className="text-xs text-muted-foreground">
                Manage data lifecycle, retention periods, backup, archival, and deletion policies.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportPolicy}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-medium hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5 text-[#6222cc]" />
              Export Policy
            </button>
            <button
              type="button"
              onClick={() => router.push("/data-retention-policy/create-rule")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Retention Rule
            </button>
          </div>
        </div>

        {/* Top 3 Cards */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 text-xs">
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <Settings className="h-4 w-4 text-[#6222cc]" />
                Retention Policy (Global Default)
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Set default retention periods for all tenants.
              </p>
            </div>
            {[
              { key: "businessRetention", label: "Business Data Retention *", opts: ["3 Years", "5 Years", "7 Years", "10 Years"] },
              { key: "systemLogsRetention", label: "System Logs Retention", opts: ["1 Year", "2 Years", "5 Years"] },
              { key: "auditLogsRetention", label: "Audit Logs Retention", opts: ["2 Years", "5 Years", "7 Years"] },
              { key: "deletedDataRecycle", label: "Deleted Data (Recycle Bin)", opts: ["30 Days", "60 Days", "90 Days"] },
            ].map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-2">
                <span className="font-medium">{row.label}</span>
                <select
                  value={policy[row.key as keyof typeof policy] as string}
                  onChange={(e) => setPolicy({ ...policy, [row.key]: e.target.value })}
                  className="h-8 w-32 rounded-lg border border-border bg-background px-2"
                >
                  {row.opts.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-4">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <Layers className="h-4 w-4 text-[#6222cc]" />
                Data Lifecycle
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Define what happens to data over time.
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 text-center">
              <div className="flex-1 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <Database className="mx-auto mb-1 h-5 w-5 text-emerald-600" />
                <p className="font-semibold">Active</p>
                <p className="text-[11px] text-muted-foreground">(0 – 2 Years)</p>
              </div>
              <span className="text-muted-foreground">→</span>
              <div className="flex-1 rounded-xl border border-purple-200 bg-purple-50/70 p-3 dark:border-purple-900/50 dark:bg-purple-950/30">
                <Archive className="mx-auto mb-1 h-5 w-5 text-[#6222cc]" />
                <p className="font-semibold">Archive</p>
                <p className="text-[11px] text-muted-foreground">(2 – 7 Years)</p>
              </div>
              <span className="text-muted-foreground">→</span>
              <div className="flex-1 rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900/50 dark:bg-rose-950/30">
                <Trash2 className="mx-auto mb-1 h-5 w-5 text-rose-600" />
                <p className="font-semibold">Purge</p>
                <p className="text-[11px] text-muted-foreground">(After 7 Years)</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <HardDrive className="h-4 w-4 text-[#6222cc]" />
                Backup &amp; Recovery
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Configure automated backups and restore options.
              </p>
            </div>
            <div className="flex items-center justify-between">
              <span>Automatic Backup</span>
              <ToggleSwitch
                checked={policy.autoBackup}
                onCheckedChange={(v) => setPolicy({ ...policy, autoBackup: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <span>Backup Frequency</span>
              <select
                value={policy.backupFrequency}
                onChange={(e) => setPolicy({ ...policy, backupFrequency: e.target.value })}
                className="h-8 w-36 rounded-lg border border-border bg-background px-2"
              >
                <option value="Daily">Daily</option>
                <option value="Hourly">Hourly</option>
                <option value="Weekly">Weekly</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <span>Retention of Backups</span>
              <select
                value={policy.backupRetention}
                onChange={(e) => setPolicy({ ...policy, backupRetention: e.target.value })}
                className="h-8 w-36 rounded-lg border border-border bg-background px-2"
              >
                <option value="30 Days">30 Days</option>
                <option value="60 Days">60 Days</option>
                <option value="90 Days">90 Days</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <span>Backup Storage</span>
              <select
                value={policy.backupStorage}
                onChange={(e) => setPolicy({ ...policy, backupStorage: e.target.value })}
                className="h-8 w-36 rounded-lg border border-border bg-background px-2"
              >
                <option value="Cloud (AWS S3)">Cloud (AWS S3)</option>
                <option value="Google Cloud Storage">Google Cloud Storage</option>
                <option value="Azure Blob">Azure Blob</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <span>Point-in-Time Recovery</span>
              <ToggleSwitch
                checked={policy.pointInTimeRecovery}
                onCheckedChange={(v) => setPolicy({ ...policy, pointInTimeRecovery: v })}
              />
            </div>
          </div>
        </div>

        {/* Bottom 3 Cards */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 text-xs">
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-3 space-y-2.5">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <Shield className="h-4 w-4 text-[#6222cc]" />
                Data Protection &amp; Compliance
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Configure data privacy and regulatory settings.
              </p>
            </div>
            {[
              { key: "encryptAtRest", label: "Enable Data Encryption (at Rest)" },
              { key: "encryptInTransit", label: "Enable Data Encryption (in Transit)" },
              { key: "anonymizeOnDeletion", label: "Pseudonymize / Anonymize Data (on Deletion)" },
              { key: "gdprErasure", label: "GDPR Data Erasure (Right to be Forgotten)" },
              { key: "dataExport", label: "Data Export (Tenant & User)" },
            ].map((row) => (
              <label key={row.key} className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={policy[row.key as keyof typeof policy] as boolean}
                  onChange={() =>
                    setPolicy({
                      ...policy,
                      [row.key]: !(policy[row.key as keyof typeof policy] as boolean),
                    })
                  }
                  className="accent-[#6222cc]"
                />
                <span>{row.label}</span>
              </label>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-6 space-y-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <FileText className="h-4 w-4 text-[#6222cc]" />
                Retention Rules
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Define module-wise or data-type-wise retention and actions.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="p-2">#</th>
                    <th className="p-2">Module / Data Type</th>
                    <th className="p-2">Retention Period</th>
                    <th className="p-2">Post Retention Action</th>
                    <th className="p-2">Status</th>
                    <th className="p-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rules.map((r, i) => (
                    <tr key={r.id}>
                      <td className="p-2 text-muted-foreground">{i + 1}</td>
                      <td className="p-2 font-semibold">{r.moduleDataType}</td>
                      <td className="p-2">{r.retentionPeriod}</td>
                      <td className="p-2 text-muted-foreground">{r.postAction}</td>
                      <td className="p-2">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          {r.status}
                        </span>
                      </td>
                      <td className="p-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toast.info(`Editing "${r.moduleDataType}"`)}
                            className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setRules((prev) => prev.filter((item) => item.id !== r.id))
                            }
                            className="rounded p-1 hover:text-rose-600"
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
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-3 space-y-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <Database className="h-4 w-4 text-[#6222cc]" />
                Storage &amp; Usage
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Current data usage and retention impact.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-[8px] border-[#6222cc] text-center">
                <span className="text-xs font-bold">420 GB</span>
                <span className="text-[10px] text-muted-foreground">Used</span>
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex justify-between">
                  <span>Active Data</span>
                  <strong>280 GB (67%)</strong>
                </div>
                <div className="flex justify-between">
                  <span>Archived Data</span>
                  <strong>110 GB (26%)</strong>
                </div>
                <div className="flex justify-between">
                  <span>Backups</span>
                  <strong>30 GB (7%)</strong>
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-purple-50/70 p-2.5 dark:bg-purple-950/30">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6222cc]" />
              <div>
                <p className="font-semibold">Upcoming Data Actions</p>
                <p className="text-[11px] text-muted-foreground">
                  12.5 GB of data will be archived in 15 days (Leads, Logs).
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <button
            type="button"
            onClick={() => toast.info("Reset retention policy to defaults")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#6222cc]" />
            Reset to Default
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toast.info("Discarded unsaved changes")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
