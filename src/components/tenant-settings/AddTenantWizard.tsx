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
  Database,
  HardDrive,
  Layers,
  Lock,
  Mail,
  MessageCircle,
  Palette,
  Pencil,
  Plus,
  Puzzle,
  Shield,
  Star,
  Tag,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";

export const TENANT_SETTINGS_STORAGE_KEY = "pegatto_tenant_settings_v1";

export interface TenantSettingsItem {
  id: string;
  tenantName: string;
  tenantId: string;
  domain: string;
  industry: string;
  orgType: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pinCode: string;
  plan: string;
  billingCycle: string;
  planValidity: string;
  maxUsers: number;
  storageGb: number;
  storageLimit: string;
  maxProducts: number;
  maxAddons: number;
  apiRateLimit: number;
  emailSendsPerMonth: number;
  whatsappMessagesPerMonth: number;
  modules: string[];
  rolesAccess: Array<{ role: string; description: string; accessLevel: string; enabled: boolean }>;
  allowUserCreation: boolean;
  allowDataImportExport: boolean;
  allowApiAccess: boolean;
  enableSso: boolean;
  dataIsolation: boolean;
  enableAuditLogs: boolean;
  autoBackup: boolean;
  retentionDays: number;
  adminName: string;
  adminEmail: string;
  adminMobile: string;
  primaryColor: string;
  secondaryColor: string;
  theme: string;
  validTill?: string;
  status: "Active" | "Trial" | "Suspended" | "Draft";
}

export const INITIAL_TENANTS: TenantSettingsItem[] = [
  {
    id: "ten-1",
    tenantName: "Galaxy International School",
    tenantId: "TEN-EDU-0001",
    domain: "galaxyschool.in",
    industry: "Education",
    orgType: "School / Educational Institution",
    address: "No. 12, Velachery Main Road, Chennai - 600042",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    pinCode: "600042",
    plan: "Professional",
    billingCycle: "Yearly (Save 20%)",
    planValidity: "02 Dec 2026 - 01 Dec 2027",
    maxUsers: 200,
    storageGb: 100,
    storageLimit: "100 GB",
    maxProducts: 6,
    maxAddons: 20,
    apiRateLimit: 5000,
    emailSendsPerMonth: 50000,
    whatsappMessagesPerMonth: 10000,
    modules: ["Education", "IT", "Retail", "Real Estate", "People (HRMS)", "CRM (Generic)"],
    rolesAccess: [
      { role: "Tenant Admin", description: "Full access to all modules & settings", accessLevel: "Full Access", enabled: true },
      { role: "Manager", description: "Manage users, data and operations", accessLevel: "Manage", enabled: true },
      { role: "User", description: "Create, update and work on assigned data", accessLevel: "Standard", enabled: true },
      { role: "Viewer", description: "Read-only access to reports and dashboards", accessLevel: "View Only", enabled: true },
    ],
    allowUserCreation: true,
    allowDataImportExport: true,
    allowApiAccess: true,
    enableSso: false,
    dataIsolation: true,
    enableAuditLogs: true,
    autoBackup: true,
    retentionDays: 365,
    adminName: "Rakesh Kumar",
    adminEmail: "rakesh@galaxyschool.in",
    adminMobile: "+91 98400 12345",
    primaryColor: "#6A00FF",
    secondaryColor: "#E9D8FF",
    theme: "Light",
    validTill: "31 Mar 2027",
    status: "Active",
  },
  {
    id: "ten-2",
    tenantName: "Vertex IT Solutions",
    tenantId: "TEN-IT-0023",
    domain: "vertexit.com",
    industry: "IT Services",
    orgType: "Company",
    address: "Tidel Park, Chennai",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    pinCode: "600113",
    plan: "Business",
    billingCycle: "Yearly (Save 20%)",
    planValidity: "15 Feb 2026 - 15 Feb 2027",
    maxUsers: 100,
    storageGb: 50,
    storageLimit: "50 GB",
    maxProducts: 4,
    maxAddons: 10,
    apiRateLimit: 3000,
    emailSendsPerMonth: 25000,
    whatsappMessagesPerMonth: 5000,
    modules: ["IT", "CRM (Generic)"],
    rolesAccess: [
      { role: "Tenant Admin", description: "Full access to all modules & settings", accessLevel: "Full Access", enabled: true },
      { role: "Manager", description: "Manage users, data and operations", accessLevel: "Manage", enabled: true },
    ],
    allowUserCreation: true,
    allowDataImportExport: true,
    allowApiAccess: true,
    enableSso: false,
    dataIsolation: true,
    enableAuditLogs: true,
    autoBackup: true,
    retentionDays: 365,
    adminName: "Ramesh M",
    adminEmail: "ramesh@vertexit.com",
    adminMobile: "+91 98400 11223",
    primaryColor: "#6222cc",
    secondaryColor: "#e9d8ff",
    theme: "Light",
    validTill: "15 Feb 2027",
    status: "Active",
  },
  {
    id: "ten-3",
    tenantName: "Foyer Technology (Internal)",
    tenantId: "TEN-INT-0001",
    domain: "foyertech.com",
    industry: "Multiple Modules",
    orgType: "Company",
    address: "Chennai",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    pinCode: "600042",
    plan: "Enterprise",
    billingCycle: "Yearly (Save 20%)",
    planValidity: "01 Jan 2026 - 31 Dec 2027",
    maxUsers: 500,
    storageGb: 1024,
    storageLimit: "1 TB",
    maxProducts: 12,
    maxAddons: 50,
    apiRateLimit: 10000,
    emailSendsPerMonth: 100000,
    whatsappMessagesPerMonth: 25000,
    modules: ["Education", "IT", "Retail", "Real Estate", "People (HRMS)", "CRM (Generic)"],
    rolesAccess: [
      { role: "Tenant Admin", description: "Full access to all modules & settings", accessLevel: "Full Access", enabled: true },
    ],
    allowUserCreation: true,
    allowDataImportExport: true,
    allowApiAccess: true,
    enableSso: true,
    dataIsolation: true,
    enableAuditLogs: true,
    autoBackup: true,
    retentionDays: 365,
    adminName: "Admin",
    adminEmail: "admin@foyertech.com",
    adminMobile: "+91 98400 99887",
    primaryColor: "#6222cc",
    secondaryColor: "#e9d8ff",
    theme: "Light",
    validTill: "-",
    status: "Trial",
  },
];

const STEPS = [
  { id: 1, label: "Basic Details" },
  { id: 2, label: "Plan & Limits" },
  { id: 3, label: "Access & Modules" },
  { id: 4, label: "Review & Create" },
];

const PLAN_OPTIONS = [
  {
    name: "Basic",
    subtitle: "Core features for small teams",
    price: "₹ 48,000 / year",
    effective: "₹ 38,400 / year",
    users: 50,
    storageGb: 25,
    products: 2,
    addons: 5,
    api: 1000,
    emails: 10000,
    whatsapp: 2000,
  },
  {
    name: "Professional",
    subtitle: "Advanced features for growing teams",
    price: "₹ 1,20,000 / year",
    effective: "₹ 96,000 / year",
    users: 200,
    storageGb: 100,
    products: 6,
    addons: 20,
    api: 5000,
    emails: 50000,
    whatsapp: 10000,
  },
  {
    name: "Business",
    subtitle: "Multi-department & extended limits",
    price: "₹ 2,40,000 / year",
    effective: "₹ 1,92,000 / year",
    users: 350,
    storageGb: 250,
    products: 8,
    addons: 30,
    api: 10000,
    emails: 100000,
    whatsapp: 25000,
  },
  {
    name: "Enterprise",
    subtitle: "Full platform with custom limits & SLA",
    price: "₹ 4,80,000 / year",
    effective: "₹ 3,84,000 / year",
    users: 500,
    storageGb: 500,
    products: 12,
    addons: 50,
    api: 25000,
    emails: 250000,
    whatsapp: 50000,
  },
];

const MODULE_CARDS = [
  { name: "Education", desc: "Student, Admission, Fees, Exams" },
  { name: "IT", desc: "Projects, Delivery, Resources, Scrum" },
  { name: "People (HRMS)", desc: "Employee, Payroll, Leaves, Performance" },
  { name: "Retail", desc: "POS, Inventory, Loyalty, Offers" },
  { name: "Real Estate", desc: "Leads, Booking, Payments, Handover" },
  { name: "CRM (Generic)", desc: "Leads, Sales, Marketing, Service" },
];

const FEATURE_TABS = ["CRM", "Education", "IT", "Retail", "Real Estate", "People"];
const MODULE_FEATURES = [
  "Lead Management",
  "Contact Management",
  "Sales Pipeline",
  "Marketing & Campaigns",
  "Task & Activity Management",
  "Service / Ticket Management",
  "Reports & Dashboards",
  "API Access",
];

export function AddTenantWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedTenantScope, setSelectedTenantScope] = useState("Foyer Technology Pvt. Ltd.");
  const [activeFeatureTab, setActiveFeatureTab] = useState("CRM");
  const [enabledFeatures, setEnabledFeatures] = useState<string[]>([
    "Lead Management",
    "Contact Management",
    "Sales Pipeline",
    "Marketing & Campaigns",
    "Task & Activity Management",
    "Service / Ticket Management",
    "Reports & Dashboards",
  ]);

  const [form, setForm] = useState<TenantSettingsItem>({
    ...INITIAL_TENANTS[0],
    id: `ten-${Date.now()}`,
    tenantName: "",
    tenantId: "",
    domain: "",
    address: "",
    city: "",
    state: "",
    pinCode: "",
    adminName: "",
    adminEmail: "",
    adminMobile: "",
    modules: [],
  });

  useEffect(() => {
    const p = PLAN_OPTIONS.find((x) => x.name === form.plan);
    if (p) {
      setForm((prev) => ({
        ...prev,
        maxUsers: p.users,
        storageGb: p.storageGb,
        storageLimit: `${p.storageGb} GB`,
        maxProducts: p.products,
        maxAddons: p.addons,
        apiRateLimit: p.api,
        emailSendsPerMonth: p.emails,
        whatsappMessagesPerMonth: p.whatsapp,
      }));
    }
  }, [form.plan]);

  const toggleModule = (mod: string) => {
    setForm((prev) => ({
      ...prev,
      modules: prev.modules.includes(mod)
        ? prev.modules.filter((m) => m !== mod)
        : [...prev.modules, mod],
    }));
  };

  const selectedPlanObj =
    PLAN_OPTIONS.find((p) => p.name === form.plan) ?? PLAN_OPTIONS[1];

  const handleSave = async (asDraft = false) => {
    if (!form.tenantName.trim() || !form.adminEmail.trim()) {
      toast.error("Tenant Name and Admin Email are required");
      return;
    }
    try {
      await platformConfigApi.createPlatformTenant({
        Tenant_Name: form.tenantName,
        Tenant_Code: form.tenantId,
        Domain_URL: form.domain,
        Industry_Edition: form.industry,
        Organization_Type: form.orgType,
        Address: form.address,
        City: form.city,
        State: form.state,
        Country: form.country,
        PIN_Code: form.pinCode,
        Admin_Name: form.adminName,
        Admin_Email: form.adminEmail,
        Admin_Mobile: form.adminMobile,
        Plan_Name: form.plan,
        Billing_Cycle: form.billingCycle,
        Max_Users: form.maxUsers,
        Storage_Limit_GB: form.storageGb,
        Max_Products: form.maxProducts,
        Max_Addons: form.maxAddons,
        Module_Access: form.modules,
        Branding_Primary_Color: form.primaryColor,
        Branding_Secondary_Color: form.secondaryColor,
        Branding_Theme: form.theme,
        Current_Step: step,
        Is_Draft: asDraft,
        Status: asDraft ? "Draft" : "Active",
      });
    } catch {
      // Fallback to localStorage if offline
    }
    try {
      const raw = window.localStorage.getItem(TENANT_SETTINGS_STORAGE_KEY);
      const list: TenantSettingsItem[] = raw ? JSON.parse(raw) : INITIAL_TENANTS;
      const entry: TenantSettingsItem = {
        ...form,
        id: `ten-${Date.now()}`,
        storageLimit: `${form.storageGb} GB`,
        status: asDraft ? "Draft" : "Active",
      };
      window.localStorage.setItem(TENANT_SETTINGS_STORAGE_KEY, JSON.stringify([entry, ...list]));
    } catch {
      // ignore
    }
    toast.success(
      asDraft ? `Saved "${form.tenantName}" as draft` : `Created tenant "${form.tenantName}"`
    );
    router.push("/tenant-settings");
  };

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
              <span>Tenant Settings</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">Add Tenant</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Create a new tenant (organization) on the Pegatto platform with plan, access, storage and branding settings.
            </p>
          </div>

          <div className="relative shrink-0">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6222cc]" />
            <select
              value={selectedTenantScope}
              onChange={(e) => setSelectedTenantScope(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-medium shadow-sm"
            >
              <option value="Foyer Technology Pvt. Ltd.">Tenant: Foyer Technology Pvt. Ltd.</option>
              <option value="Galaxy International School">Tenant: Galaxy International School</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>

        {/* Stepper Header */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => (step > 1 ? setStep(step - 1) : router.push("/tenant-settings"))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
              <Building2 className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold">Add Tenant</h1>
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

        {/* Step 1: Basic Details */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3 text-xs">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Building2 className="h-4 w-4 text-[#6222cc]" />
                  Organization Details
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium">Tenant Name *</label>
                    <input
                      type="text"
                      value={form.tenantName}
                      onChange={(e) => setForm({ ...form, tenantName: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Tenant ID *</label>
                    <input
                      type="text"
                      value={form.tenantId}
                      onChange={(e) => setForm({ ...form, tenantId: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Domain / URL *</label>
                    <input
                      type="text"
                      value={form.domain}
                      onChange={(e) => setForm({ ...form, domain: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Industry / Edition *</label>
                    <select
                      value={form.industry}
                      onChange={(e) => setForm({ ...form, industry: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    >
                      <option value="Education">Education</option>
                      <option value="IT (Projects)">IT (Projects)</option>
                      <option value="People (HRMS)">People (HRMS)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3 text-xs">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Shield className="h-4 w-4 text-[#6222cc]" />
                  Primary Administrator
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={form.adminName}
                    onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                    placeholder="Admin Name"
                    className="h-9 rounded-lg border border-border bg-background px-3"
                  />
                  <input
                    type="email"
                    value={form.adminEmail}
                    onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                    placeholder="Email"
                    className="h-9 rounded-lg border border-border bg-background px-3"
                  />
                  <input
                    type="text"
                    value={form.adminMobile}
                    onChange={(e) => setForm({ ...form, adminMobile: e.target.value })}
                    placeholder="Mobile"
                    className="h-9 rounded-lg border border-border bg-background px-3"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3 text-xs">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Tag className="h-4 w-4 text-[#6222cc]" />
                  Plan &amp; Resource Limits
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value })}
                    className="h-9 rounded-lg border border-border bg-background px-3"
                  >
                    {PLAN_OPTIONS.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={form.billingCycle}
                    onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
                    className="h-9 rounded-lg border border-border bg-background px-3"
                  >
                    <option value="Yearly (Save 20%)">Yearly (Save 20%)</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
                <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                  <div className="rounded-lg border border-border p-2">
                    <p className="text-[10px] text-muted-foreground">Max Users</p>
                    <p className="font-bold">{form.maxUsers}</p>
                  </div>
                  <div className="rounded-lg border border-border p-2">
                    <p className="text-[10px] text-muted-foreground">Storage</p>
                    <p className="font-bold">{form.storageGb} GB</p>
                  </div>
                  <div className="rounded-lg border border-border p-2">
                    <p className="text-[10px] text-muted-foreground">Products</p>
                    <p className="font-bold">{form.maxProducts}</p>
                  </div>
                  <div className="rounded-lg border border-border p-2">
                    <p className="text-[10px] text-muted-foreground">Add-ons</p>
                    <p className="font-bold">{form.maxAddons}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3 text-xs">
                <h2 className="flex items-center gap-2 border-b border-border pb-2 text-sm font-semibold">
                  <Palette className="h-4 w-4 text-[#6222cc]" />
                  Branding (Optional)
                </h2>
                <div className="grid grid-cols-3 gap-3">
                  <div className="flex h-9 items-center gap-2 rounded-lg border border-border px-2">
                    <input
                      type="color"
                      value={form.primaryColor}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                      className="h-5 w-5 border-0 bg-transparent p-0"
                    />
                    <span className="font-mono">{form.primaryColor}</span>
                  </div>
                  <div className="flex h-9 items-center gap-2 rounded-lg border border-border px-2">
                    <input
                      type="color"
                      value={form.secondaryColor}
                      onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                      className="h-5 w-5 border-0 bg-transparent p-0"
                    />
                    <span className="font-mono">{form.secondaryColor}</span>
                  </div>
                  <select
                    value={form.theme}
                    onChange={(e) => setForm({ ...form, theme: e.target.value })}
                    className="h-9 rounded-lg border border-border bg-background px-2"
                  >
                    <option value="Light">Light</option>
                    <option value="Dark">Dark</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Plan & Limits (Screenshot 5) */}
        {step === 2 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 text-xs">
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Star className="h-4 w-4 text-[#6222cc]" />
                  Subscription Plan <span className="text-rose-500">*</span>
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {PLAN_OPTIONS.map((p) => {
                    const active = form.plan === p.name;
                    return (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setForm({ ...form, plan: p.name })}
                        className={`flex flex-col items-center rounded-xl border p-3 text-center transition-all ${
                          active
                            ? "border-[#6222cc] bg-[#6222cc]/8 shadow-sm"
                            : "border-border bg-background hover:bg-muted/40"
                        }`}
                      >
                        <Star
                          className={`mb-1.5 h-5 w-5 ${
                            active ? "text-[#6222cc]" : "text-muted-foreground"
                          }`}
                        />
                        <p className="text-sm font-semibold">{p.name}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{p.subtitle}</p>
                        <span
                          className={`mt-2 h-3.5 w-3.5 rounded-full border-2 ${
                            active ? "border-[#6222cc] bg-[#6222cc]" : "border-border"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium">Billing Cycle *</label>
                    <select
                      value={form.billingCycle}
                      onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    >
                      <option value="Yearly (Save 20%)">Yearly (Save 20%)</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Plan Validity *</label>
                    <input
                      type="text"
                      value={form.planValidity}
                      onChange={(e) => setForm({ ...form, planValidity: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border border-purple-200 bg-purple-50/60 p-3 dark:border-purple-900/40 dark:bg-purple-950/20 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Plan Price</p>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold">{selectedPlanObj.price}</span>
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        20% Off
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Effective Price</p>
                    <p className="text-base font-bold text-[#6222cc]">{selectedPlanObj.effective}</p>
                    <p className="text-[10px] text-muted-foreground">(Excl. applicable taxes)</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Star className="h-4 w-4 text-[#6222cc]" />
                  Plan Features (Summary)
                </h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    "CRM & Lead Management",
                    "Automation & Workflows",
                    "API Access",
                    "Standard Support",
                    "User & Role Management",
                    "Reports & Analytics",
                    "Email & WhatsApp Integration",
                    "Data Backup & Retention",
                  ].map((f) => (
                    <span key={f} className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{f}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-5 space-y-3">
              <div className="border-b border-border pb-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Usage Limits
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Set maximum limits for this tenant (as per selected plan).
                </p>
              </div>
              {[
                { key: "maxUsers", label: "Users *", icon: Users },
                { key: "storageGb", label: "Storage (GB) *", icon: HardDrive },
                { key: "maxProducts", label: "Products (Modules) *", icon: Layers },
                { key: "maxAddons", label: "Add-ons *", icon: Puzzle },
                { key: "apiRateLimit", label: "API Rate Limit (Requests/Hour)", icon: Database },
                { key: "emailSendsPerMonth", label: "Email Sends / Month", icon: Mail },
                { key: "whatsappMessagesPerMonth", label: "WhatsApp Messages / Month", icon: MessageCircle },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.key} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 font-medium">
                      <Icon className="h-4 w-4 text-[#6222cc]" />
                      {row.label}
                    </span>
                    <input
                      type="number"
                      value={form[row.key as keyof TenantSettingsItem] as number}
                      onChange={(e) =>
                        setForm({ ...form, [row.key]: Number(e.target.value) || 0 })
                      }
                      className="h-9 w-36 rounded-lg border border-border bg-background px-3 text-right"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Access & Modules (Screenshot 8) */}
        {step === 3 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 text-xs">
            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Layers className="h-4 w-4 text-[#6222cc]" />
                    Module Selection
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Choose the products/modules to enable for this tenant.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {MODULE_CARDS.map((m) => {
                    const checked = form.modules.includes(m.name);
                    return (
                      <label
                        key={m.name}
                        className={`cursor-pointer rounded-xl border p-3 transition-all ${
                          checked
                            ? "border-[#6222cc] bg-[#6222cc]/6"
                            : "border-border bg-background"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{m.name}</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleModule(m.name)}
                            className="h-3.5 w-3.5 accent-[#6222cc]"
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">{m.desc}</p>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Shield className="h-4 w-4 text-[#6222cc]" />
                    Module-wise Feature Access
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Control feature access within selected modules.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {FEATURE_TABS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setActiveFeatureTab(t)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                        activeFeatureTab === t
                          ? "bg-[#6222cc] text-white"
                          : "border border-border bg-background text-muted-foreground"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {MODULE_FEATURES.map((feat) => (
                    <label key={feat} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={enabledFeatures.includes(feat)}
                        onChange={() =>
                          setEnabledFeatures((prev) =>
                            prev.includes(feat)
                              ? prev.filter((f) => f !== feat)
                              : [...prev, feat]
                          )
                        }
                        className="accent-[#6222cc]"
                      />
                      <span>{feat}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                      <Users className="h-4 w-4 text-[#6222cc]" />
                      Role &amp; Access Control
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Define user roles and permissions for this tenant.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        rolesAccess: [
                          ...prev.rolesAccess,
                          {
                            role: `Custom Role ${prev.rolesAccess.length + 1}`,
                            description: "Custom tenant role",
                            accessLevel: "Standard",
                            enabled: true,
                          },
                        ],
                      }))
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium hover:bg-muted"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#6222cc]" />
                    Add Role
                  </button>
                </div>

                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                      <th className="p-2">Role</th>
                      <th className="p-2">Description</th>
                      <th className="p-2">Access Level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {form.rolesAccess.map((r, i) => (
                      <tr key={r.role}>
                        <td className="p-2 font-semibold">
                          <label className="inline-flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={r.enabled}
                              onChange={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  rolesAccess: prev.rolesAccess.map((item, idx) =>
                                    idx === i ? { ...item, enabled: !item.enabled } : item
                                  ),
                                }))
                              }
                              className="accent-[#6222cc]"
                            />
                            {r.role}
                          </label>
                        </td>
                        <td className="p-2 text-muted-foreground">{r.description}</td>
                        <td className="p-2">
                          <select
                            value={r.accessLevel}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                rolesAccess: prev.rolesAccess.map((item, idx) =>
                                  idx === i ? { ...item, accessLevel: e.target.value } : item
                                ),
                              }))
                            }
                            className="h-7 rounded border border-border bg-background px-2"
                          >
                            <option value="Full Access">Full Access</option>
                            <option value="Manage">Manage</option>
                            <option value="Standard">Standard</option>
                            <option value="View Only">View Only</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Shield className="h-4 w-4 text-[#6222cc]" />
                    Additional Access Settings
                  </h2>
                  {[
                    { key: "allowUserCreation", label: "Allow Tenant User Creation" },
                    { key: "allowDataImportExport", label: "Allow Data Import / Export" },
                    { key: "allowApiAccess", label: "Allow API Access (Tenant Level)" },
                    { key: "enableSso", label: "Enable SSO (SAML/OAuth)" },
                  ].map((row) => (
                    <div key={row.key} className="flex items-center justify-between">
                      <span>{row.label}</span>
                      <ToggleSwitch
                        checked={form[row.key as keyof TenantSettingsItem] as boolean}
                        onCheckedChange={(v) => setForm({ ...form, [row.key]: v })}
                      />
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Lock className="h-4 w-4 text-[#6222cc]" />
                    Data &amp; Security
                  </h2>
                  {[
                    { key: "dataIsolation", label: "Data Isolation (Tenant Wise)" },
                    { key: "enableAuditLogs", label: "Enable Audit Logs" },
                    { key: "autoBackup", label: "Data Backup (Auto)" },
                  ].map((row) => (
                    <div key={row.key} className="flex items-center justify-between">
                      <span>{row.label}</span>
                      <ToggleSwitch
                        checked={form[row.key as keyof TenantSettingsItem] as boolean}
                        onCheckedChange={(v) => setForm({ ...form, [row.key]: v })}
                      />
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span>Retention Period (Days)</span>
                    <input
                      type="number"
                      value={form.retentionDays}
                      onChange={(e) =>
                        setForm({ ...form, retentionDays: Number(e.target.value) || 365 })
                      }
                      className="h-8 w-20 rounded border border-border bg-background px-2 text-center"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Create (Screenshot 11) */}
        {step === 4 && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
              <div>
                <h2 className="text-sm font-semibold">Review &amp; Create</h2>
                <p className="text-muted-foreground">
                  Review the tenant configuration details below. Click &apos;Create Tenant&apos; to provision the tenant with the selected settings.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-700">
                  Ready to Create
                </span>
                <span className="rounded-full bg-purple-100 px-3 py-1 font-medium text-[#6222cc]">
                  Review your configuration before creating.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Organization Details</h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <p>Tenant Name: <strong>{form.tenantName}</strong></p>
                <p>Tenant ID: <strong>{form.tenantId}</strong></p>
                <p>Domain / URL: <strong className="text-[#6222cc]">{form.domain}</strong></p>
                <p>Organization Type: <strong>{form.orgType}</strong></p>
                <p>Address: <strong>{form.address}</strong></p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Subscription Plan</h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <div className="rounded-lg bg-[#6222cc]/10 px-3 py-2 font-semibold text-[#6222cc]">
                  {form.plan}
                </div>
                <p>Billing Cycle: <strong>{form.billingCycle}</strong></p>
                <p>Plan Validity: <strong>{form.planValidity}</strong></p>
                <p>Effective Price: <strong className="text-[#6222cc]">{selectedPlanObj.effective}</strong></p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Usage Limits</h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <p>Max Users: <strong>{form.maxUsers}</strong></p>
                <p>Storage: <strong>{form.storageGb} GB</strong></p>
                <p>Products (Modules): <strong>{form.maxProducts}</strong></p>
                <p>Add-ons: <strong>{form.maxAddons}</strong></p>
                <p>API Rate Limit: <strong>{form.apiRateLimit.toLocaleString()} requests/hour</strong></p>
                <p>Email Sends / Month: <strong>{form.emailSendsPerMonth.toLocaleString()}</strong></p>
                <p>WhatsApp / Month: <strong>{form.whatsappMessagesPerMonth.toLocaleString()}</strong></p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Enabled Modules</h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {form.modules.map((m) => (
                    <span key={m} className="inline-flex items-center gap-1.5 rounded border border-border px-2 py-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#6222cc]" />
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Roles &amp; Access</h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                {form.rolesAccess
                  .filter((r) => r.enabled)
                  .map((r) => (
                    <div key={r.role} className="flex justify-between">
                      <span>✓ {r.role}</span>
                      <strong>{r.accessLevel}</strong>
                    </div>
                  ))}
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Branding &amp; Additional Settings</h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <p>Theme: <strong>{form.theme}</strong> | Primary: <strong>{form.primaryColor}</strong></p>
                <p className="text-emerald-600">✓ Allow Tenant User Creation</p>
                <p className="text-emerald-600">✓ Data Backup (Auto)</p>
                <p className="text-emerald-600">✓ API Access (Tenant Level)</p>
                <p className="text-emerald-600">✓ Data Isolation (Tenant Wise)</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep(step - 1) : router.push("/tenant-settings"))}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
          >
            {step > 1 ? (
              <>
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back: {STEPS[step - 2].label}</span>
              </>
            ) : (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
              >
                Save as Draft
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
              >
                <Pencil className="h-3.5 w-3.5 text-[#6222cc]" />
                Edit Details
              </button>
            )}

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
                onClick={() => handleSave(false)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create Tenant</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
