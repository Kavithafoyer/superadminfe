"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  IndianRupee,
  Layers,
  ListChecks,
  PauseCircle,
  Pencil,
  Plus,
  Save,
  Search,
  Settings,
  Shield,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import {
  SubscriptionPlanItem,
} from "./types";

const TOP_TABS = [
  { label: "Product Configuration", href: "/products/configuration", icon: Layers, active: false },
  { label: "Plan Configuration", href: "/subscription-plans", icon: Shield, active: true },
  { label: "Pricing & Billing", href: "/products/pricing", icon: Tag, active: false },
  { label: "Trial Configuration", href: "/products/trial-configuration", icon: Clock, active: false },
  { label: "Discounts & Coupons", href: "/subscriptions/discounts-coupons", icon: Tag, active: false },
  { label: "Subscription Lifecycle", href: "/subscriptions/lifecycle", icon: Clock, active: false },
];

export function SubscriptionPlansConfigScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [plans, setPlans] = useState<SubscriptionPlanItem[]>([]);
  const [viewMode, setViewMode] = useState<"list" | "split">("list");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [detailTab, setDetailTab] = useState<"features" | "pricing" | "trial" | "other">("features");
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("ALL");
  const [editionFilter, setEditionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [tenantSysConfig, setTenantSysConfig] = useState<Record<string, any>>({});
  const rawPlansRef = React.useRef<any[] | null>(null);

  const mapPlanRecord = (
    p: any,
    idx: number,
    globalOverrides: Record<string, any> = {},
    tenantOverrides: Record<string, any> = {}
  ): SubscriptionPlanItem => {
    const id = String(p.id ?? p.Plan_Id ?? idx);
    const ov = {
      ...(globalOverrides[id] || {}),
      ...(tenantOverrides[id] || {}),
    };
    return {
      id,
      planName: ov.planName || p.Plan_Name || p.Plan_name || p.Description || p.product_name || `Plan ${idx + 1}`,
      planCode: p.Plan_Id || `PLN-${idx + 1}`,
      product: ov.product || p.Product_Name || p.product_name || p.product_code || "—",
      edition: (ov.edition || p.ProductEdition_Name || p.Edition || "Standard") as SubscriptionPlanItem["edition"],
      description: ov.description ?? p.Description ?? "",
      billingCycle:
        ov.billingCycle ||
        (String(p.billing_cycle || "").toLowerCase() === "quarterly"
          ? "Quarterly"
          : p.Plan_per_year && !p.Plan_per_month
            ? "Yearly"
            : "Monthly"),
      priceInr: Number(ov.priceInr ?? p.Planmonth_price ?? p.Plan_price ?? 0),
      taxGst: String(ov.taxGst ?? p.Tax ?? "18%"),
      status:
        ov.status ||
        (p.Is_Active_Flg === false || p.Is_Active === false || p.Status === "Inactive"
          ? "Inactive"
          : "Active"),
      subscribedTenants: Number(p.Subscribed_Tenants ?? 0),
      createdOn: String(p.Created_Date || ""),
      trialDays: Number(ov.trialDays ?? p.Trialperiod ?? p.Trial_Days ?? 0),
      trialAccess: String(ov.trialAccess ?? p.Trial_Access ?? "Limited Features"),
      allowUpgradeDowngrade: ov.allowUpgradeDowngrade ?? p.Allow_Upgrade_Downgrade ?? true,
      autoRenewal: ov.autoRenewal ?? p.Auto_Renewal ?? true,
      requireAdminApproval: ov.requireAdminApproval ?? p.Require_Admin_Approval ?? false,
      showInSelection: ov.showInSelection ?? p.Show_In_Selection ?? true,
      limits: {
        tenants: Number(ov.limits?.tenants ?? p.Max_Tenants ?? 0),
        usersPerTenant: Number(ov.limits?.usersPerTenant ?? p.No_Of_Users ?? p.Max_Users ?? p.Max_users ?? 0),
        adminUsers: Number(ov.limits?.adminUsers ?? p.Max_Admin_Users ?? 0),
        externalUsers: Number(ov.limits?.externalUsers ?? p.Max_External_Users ?? 0),
        studentsRecords: Number(ov.limits?.studentsRecords ?? p.Max_Leads ?? p.Max_Records ?? 0),
        leadsContacts: Number(ov.limits?.leadsContacts ?? p.Max_Leads ?? 0),
        transactionsPerMonth: Number(ov.limits?.transactionsPerMonth ?? p.Max_Transactions ?? 0),
        workflows: Number(ov.limits?.workflows ?? p.Max_Workflows ?? 0),
        storageGb: String(ov.limits?.storageGb ?? p.AllocatedStorage ?? p.Storage_Limit_GB ?? p.Max_Storage_GB ?? ""),
        maxFileSize: String(ov.limits?.maxFileSize ?? p.Max_File_Size ?? ""),
        dbRecords: String(ov.limits?.dbRecords ?? p.Max_DB_Records ?? ""),
        retentionPeriod: String(ov.limits?.retentionPeriod ?? p.Retention_Period ?? ""),
        emailsPerMonth: Number(ov.limits?.emailsPerMonth ?? p.Email_Sends_Per_Month ?? 0),
        whatsappPerMonth: Number(ov.limits?.whatsappPerMonth ?? p.WhatsApp_Messages_Per_Month ?? 0),
        smsPerMonth: Number(ov.limits?.smsPerMonth ?? p.SMS_Per_Month ?? 0),
        apiCallsPerMonth: Number(ov.limits?.apiCallsPerMonth ?? p.API_Calls_Per_Month ?? 0),
      },
      pricingModel: "Subscription (Recurring)",
      paymentMethods: [],
      allowCoupons: true,
      allowPromoDiscounts: true,
      applyPartnerDiscount: false,
      maxDiscountPct: Number(p.Discount_Percent ?? 0),
      selectedModules: Array.isArray(ov.selectedModules)
        ? ov.selectedModules
        : Array.isArray(p.features)
          ? p.features.map((f: any) => (typeof f === "string" ? f : f?.Feature_Name || f?.name || "")).filter(Boolean)
          : [],
    };
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const tenantIdParam = selectedTenantId ?? undefined;
        const [resSettled, globalSysSettled, tenantSysSettled] = await Promise.allSettled([
          rawPlansRef.current ? Promise.resolve(rawPlansRef.current) : platformConfigApi.getSubscriptionPlans(),
          platformConfigApi.getSystemParameterSetting(),
          tenantIdParam ? platformConfigApi.getSystemParameterSetting(tenantIdParam) : Promise.resolve(null),
        ]);
        if (!active) return;

        const res = resSettled.status === "fulfilled" ? resSettled.value : [];
        const globalSysRes = globalSysSettled.status === "fulfilled" ? globalSysSettled.value : null;
        const tenantSysRes = tenantSysSettled.status === "fulfilled" ? tenantSysSettled.value : null;

        const globalCfg = globalSysRes?.Config_JSON || globalSysRes?.data?.Config_JSON || {};
        const tenantCfg = tenantSysRes?.Config_JSON || tenantSysRes?.data?.Config_JSON || {};
        setTenantSysConfig(tenantIdParam ? tenantCfg : globalCfg);

        const globalOverrides: Record<string, any> = globalCfg?.plan_config?.plan_overrides || {};
        const tenantOverrides: Record<string, any> = tenantIdParam ? (tenantCfg?.plan_config?.plan_overrides || {}) : {};

        const list = Array.isArray(res) ? res : (res?.results || res?.data || []);
        if (list.length > 0) rawPlansRef.current = list;
        const mapped: SubscriptionPlanItem[] = list.map((p: any, idx: number) =>
          mapPlanRecord(p, idx, globalOverrides, tenantOverrides)
        );
        setPlans(mapped);
        if (mapped.length > 0) setSelectedPlanId(mapped[0].id);
      } catch (err) {
        console.error("Failed to load subscription plans:", err);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedTenantId]);

  const persistPlans = (next: SubscriptionPlanItem[]) => {
    setPlans(next);
  };

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      const matchesQ =
        !q ||
        p.planName.toLowerCase().includes(q) ||
        p.product.toLowerCase().includes(q) ||
        p.edition.toLowerCase().includes(q) ||
        p.planCode.toLowerCase().includes(q);
      const matchesProduct = productFilter === "ALL" || p.product === productFilter;
      const matchesEdition = editionFilter === "ALL" || p.edition === editionFilter;
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      return matchesQ && matchesProduct && matchesEdition && matchesStatus;
    });
  }, [plans, search, productFilter, editionFilter, statusFilter]);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? plans[0] ?? null,
    [plans, selectedPlanId]
  );

  const updateSelectedPlan = (patch: Partial<SubscriptionPlanItem>) => {
    if (!selectedPlan) return;
    persistPlans(
      plans.map((p) => (p.id === selectedPlan.id ? { ...p, ...patch } : p))
    );
  };

  const handleDuplicate = async (plan: SubscriptionPlanItem) => {
    try {
      await platformConfigApi.createSubscriptionPlan({
        Plan_Id: `${plan.planCode}_COPY`,
        Description: `${plan.planName} Copy`,
        Planmonth_price: plan.priceInr,
        Planyear_price: plan.priceInr * 10,
        Plan_per_month: plan.billingCycle !== "Yearly",
        Plan_per_year: plan.billingCycle === "Yearly",
      });
      const res = await platformConfigApi.getSubscriptionPlans();
      const list = Array.isArray(res) ? res : (res?.results || res?.data || []);
      setPlans(list.map((p: any, idx: number) => mapPlanRecord(p, idx)));
      toast.success(`Duplicated "${plan.planName}" in database`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to duplicate plan");
    }
  };

  const handleDelete = async (plan: SubscriptionPlanItem) => {
    if (plans.length <= 1) return;
    try {
      await platformConfigApi.deleteSubscriptionPlan(plan.id);
      persistPlans(plans.filter((p) => p.id !== plan.id));
      toast.success(`Deleted "${plan.planName}" from database`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete plan");
    }
  };

  const handleExport = () => {
    const header = "Plan Name,Product,Edition,Billing Cycle,Price (INR),Status,Subscribed Tenants";
    const rows = filteredPlans.map(
      (p) =>
        `"${p.planName}","${p.product}","${p.edition}","${p.billingCycle}",${p.priceInr},"${p.status}",${p.subscribedTenants}`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pegatto-subscription-plans.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported plans CSV");
  };

  const handleSavePlan = async (asDraft = false) => {
    if (!selectedPlan) return;
    try {
      const isGlobal = selectedTenantId === null;
      if (isGlobal) {
        await platformConfigApi.updateSubscriptionPlan({
          id: Number(selectedPlan.id),
          Plan_Name: selectedPlan.planName,
          Description: selectedPlan.description,
          Planmonth_price: selectedPlan.priceInr,
          Planyear_price: selectedPlan.priceInr * 10,
          Plan_per_month: selectedPlan.billingCycle !== "Yearly",
          Plan_per_year: selectedPlan.billingCycle === "Yearly",
          Trialperiod: selectedPlan.trialDays,
          Is_Active_Flg: asDraft ? false : selectedPlan.status === "Active",
        });
      }

      const existingPlanCfg = tenantSysConfig?.plan_config || {};
      const nextPlanCfg = {
        ...existingPlanCfg,
        active_plan_id: selectedPlan.id,
        active_plan_name: selectedPlan.planName,
        is_draft: asDraft,
        plan_overrides: {
          ...(existingPlanCfg.plan_overrides || {}),
          [selectedPlan.id]: {
            planName: selectedPlan.planName,
            product: selectedPlan.product,
            edition: selectedPlan.edition,
            description: selectedPlan.description,
            billingCycle: selectedPlan.billingCycle,
            priceInr: selectedPlan.priceInr,
            taxGst: selectedPlan.taxGst,
            status: asDraft ? "Inactive" : selectedPlan.status,
            trialDays: selectedPlan.trialDays,
            trialAccess: selectedPlan.trialAccess,
            allowUpgradeDowngrade: selectedPlan.allowUpgradeDowngrade,
            autoRenewal: selectedPlan.autoRenewal,
            requireAdminApproval: selectedPlan.requireAdminApproval,
            showInSelection: selectedPlan.showInSelection,
            limits: selectedPlan.limits,
            selectedModules: selectedPlan.selectedModules,
          },
        },
      };
      const nextCfg = { ...tenantSysConfig, plan_config: nextPlanCfg };
      await platformConfigApi.saveSystemParameterSetting({
        Tenant_Id: isGlobal ? null : selectedTenantId,
        Config_JSON: nextCfg,
      });
      setTenantSysConfig(nextCfg);
      toast.success(
        isGlobal
          ? `Saved global plan "${selectedPlan.planName}"${asDraft ? " as draft" : ""} in database`
          : `Saved tenant plan configuration for "${selectedPlan.planName}" in database`
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to save plan configuration");
    }
  };

  const activeCount = plans.filter((p) => p.status === "Active").length;
  const inactiveCount = plans.length - activeCount;
  const totalSubscribed = plans.reduce((acc, p) => acc + p.subscribedTenants, 0);
  const dynamicMrr = plans.reduce((acc, p) => acc + p.priceInr * p.subscribedTenants, 0);
  const dynamicArr = dynamicMrr * 12;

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
              <span>Subscription &amp; Plans</span>
              {viewMode === "list" && (
                <>
                  <span className="text-muted-foreground">&gt;</span>
                  <span className="text-[#6222cc] dark:text-purple-400">Plan List</span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {viewMode === "list"
                ? "View, search and manage all subscription plans across products and editions."
                : "Configure subscription plans, pricing, trial, and billing rules for all Pegatto products."}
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

        {/* KPI Cards + View Toggle */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold">
                {viewMode === "list" ? "Plan List" : "Subscription Plans"}
              </h1>
              <p className="text-xs text-muted-foreground">
                All subscription plans for Pegatto products.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 lg:flex lg:items-center">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-sm">
              <Layers className="h-4 w-4 text-[#6222cc]" />
              <div>
                <p className="text-[10px] text-muted-foreground">Total Plans</p>
                <p className="text-sm font-bold">{plans.length}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <div>
                <p className="text-[10px] text-muted-foreground">Active Plans</p>
                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  {activeCount}
                </p>
              </div>
            </div>
            {viewMode === "list" && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 dark:border-rose-900/50 dark:bg-rose-950/30">
                <PauseCircle className="h-4 w-4 text-rose-600" />
                <div>
                  <p className="text-[10px] text-muted-foreground">Inactive Plans</p>
                  <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
                    {inactiveCount}
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 dark:border-blue-900/50 dark:bg-blue-950/30">
              <Users className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-[10px] text-muted-foreground">Subscribed Tenants</p>
                <p className="text-sm font-bold text-blue-700 dark:text-blue-300">
                  {totalSubscribed}
                </p>
              </div>
            </div>
            {viewMode === "split" && (
              <>
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 dark:border-amber-900/50 dark:bg-amber-950/30">
                  <IndianRupee className="h-4 w-4 text-amber-600" />
                  <div>
                    <p className="text-[10px] text-muted-foreground">MRR</p>
                    <p className="text-sm font-bold">₹ {dynamicMrr.toLocaleString("en-IN")}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-purple-200 bg-purple-50/70 px-3 py-2 dark:border-purple-900/50 dark:bg-purple-950/30">
                  <IndianRupee className="h-4 w-4 text-[#6222cc]" />
                  <div>
                    <p className="text-[10px] text-muted-foreground">ARR</p>
                    <p className="text-sm font-bold">₹ {dynamicArr.toLocaleString("en-IN")}</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className={`grid gap-4 ${viewMode === "split" ? "grid-cols-1 xl:grid-cols-12" : "grid-cols-1"}`}>
          <div className={`rounded-xl border border-border bg-card p-4 shadow-sm ${viewMode === "split" ? "xl:col-span-7" : ""}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by plan name, product, edition or plan code..."
                  className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {viewMode === "list" && (
                  <>
                    <select
                      value={productFilter}
                      onChange={(e) => setProductFilter(e.target.value)}
                      className="h-9 rounded-lg border border-border bg-background px-2.5"
                    >
                      <option value="ALL">All Products</option>
                      <option value="Pegatto Education">Pegatto Education</option>
                      <option value="Pegatto IT">Pegatto IT</option>
                      <option value="Pegatto People">Pegatto People</option>
                      <option value="Pegatto Retail">Pegatto Retail</option>
                    </select>
                    <select
                      value={editionFilter}
                      onChange={(e) => setEditionFilter(e.target.value)}
                      className="h-9 rounded-lg border border-border bg-background px-2.5"
                    >
                      <option value="ALL">All Editions</option>
                      <option value="Basic">Basic</option>
                      <option value="Standard">Standard</option>
                      <option value="Professional">Professional</option>
                      <option value="Enterprise">Enterprise</option>
                    </select>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="h-9 rounded-lg border border-border bg-background px-2.5"
                    >
                      <option value="ALL">All Status</option>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === "list" ? "split" : "list")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 font-medium hover:bg-muted"
                >
                  <Settings className="h-3.5 w-3.5 text-[#6222cc]" />
                  {viewMode === "list" ? "Split Detail View" : "Full Plan List"}
                </button>

                {viewMode === "list" && (
                  <button
                    type="button"
                    onClick={handleExport}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 font-medium hover:bg-muted"
                  >
                    <Download className="h-3.5 w-3.5 text-[#6222cc]" />
                    Export
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => router.push("/subscription-plans/create")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 font-medium text-white shadow-sm hover:bg-[#521bb0]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Plan
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="p-2.5">#</th>
                    <th className="p-2.5">Plan Name</th>
                    <th className="p-2.5">Product</th>
                    {viewMode === "list" && <th className="p-2.5">Edition</th>}
                    <th className="p-2.5">Billing</th>
                    <th className="p-2.5">Price (₹)</th>
                    <th className="p-2.5">Status</th>
                    {viewMode === "list" && <th className="p-2.5">Subscribed Tenants</th>}
                    {viewMode === "list" && <th className="p-2.5">Created On</th>}
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredPlans.map((p, idx) => (
                    <tr
                      key={p.id}
                      onClick={() => {
                        setSelectedPlanId(p.id);
                      }}
                      className={`cursor-pointer ${
                        viewMode === "split" && selectedPlan?.id === p.id
                          ? "bg-[#6222cc]/8"
                          : "hover:bg-muted/40"
                      }`}
                    >
                      <td className="p-2.5 text-muted-foreground">{idx + 1}</td>
                      <td className="p-2.5 font-semibold">{p.planName}</td>
                      <td className="p-2.5 text-muted-foreground">{p.product}</td>
                      {viewMode === "list" && (
                        <td className="p-2.5">
                          <span className="rounded-md bg-[#6222cc]/10 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]">
                            {p.edition}
                          </span>
                        </td>
                      )}
                      <td className="p-2.5">{p.billingCycle}</td>
                      <td className="p-2.5 font-semibold">{p.priceInr.toLocaleString("en-IN")}</td>
                      <td className="p-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            p.status === "Active"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      {viewMode === "list" && (
                        <td className="p-2.5 font-semibold text-[#6222cc]">{p.subscribedTenants}</td>
                      )}
                      {viewMode === "list" && (
                        <td className="p-2.5 text-muted-foreground">{p.createdOn}</td>
                      )}
                      <td className="p-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          {viewMode === "list" && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPlanId(p.id);
                                setViewMode("split");
                              }}
                              className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPlanId(p.id);
                              setViewMode("split");
                            }}
                            className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p)}
                            className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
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

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>Showing {filteredPlans.length === 0 ? 0 : 1}–{filteredPlans.length} of {plans.length} plans</span>
              <div className="flex items-center gap-1">
                <ChevronLeft className="h-4 w-4 opacity-50" />
                <span className="flex h-6 w-6 items-center justify-center rounded bg-[#6222cc] text-white">
                  1
                </span>
                <ChevronRight className="h-4 w-4 opacity-50" />
              </div>
            </div>
          </div>

          {/* Right Plan Details Panel in Split View (Screenshot 10) */}
          {viewMode === "split" && selectedPlan && (
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-5 space-y-4 text-xs">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Plan Details
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Configure plan information, features, limits and pricing.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium">Plan Name *</label>
                  <input
                    type="text"
                    value={selectedPlan.planName}
                    onChange={(e) => updateSelectedPlan({ planName: e.target.value })}
                    className="h-9 w-full rounded-lg border border-border bg-background px-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Product *</label>
                  <input
                    type="text"
                    value={selectedPlan.product}
                    onChange={(e) => updateSelectedPlan({ product: e.target.value })}
                    className="h-9 w-full rounded-lg border border-border bg-background px-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Edition</label>
                  <select
                    value={selectedPlan.edition}
                    onChange={(e) =>
                      updateSelectedPlan({
                        edition: e.target.value as SubscriptionPlanItem["edition"],
                      })
                    }
                    className="h-9 w-full rounded-lg border border-border bg-background px-2.5"
                  >
                    <option value="Basic">Basic</option>
                    <option value="Standard">Standard</option>
                    <option value="Professional">Professional</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Billing Cycle *</label>
                  <select
                    value={selectedPlan.billingCycle}
                    onChange={(e) =>
                      updateSelectedPlan({
                        billingCycle: e.target.value as SubscriptionPlanItem["billingCycle"],
                      })
                    }
                    className="h-9 w-full rounded-lg border border-border bg-background px-2.5"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
                {[
                  { id: "features", label: "Features & Limits", icon: ListChecks },
                  { id: "pricing", label: "Pricing", icon: Tag },
                  { id: "trial", label: "Trial & Upgrade", icon: Clock },
                  { id: "other", label: "Other Settings", icon: Settings },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDetailTab(t.id as typeof detailTab)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                        detailTab === t.id
                          ? "bg-[#6222cc] text-white"
                          : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {detailTab === "features" && (
                <div className="space-y-2.5">
                  {[
                    { name: "Student Management", limit: `Upto ${selectedPlan.limits.studentsRecords.toLocaleString()} Students` },
                    { name: "Parent & Student Portal", limit: `Upto ${selectedPlan.limits.externalUsers.toLocaleString()} Users` },
                    { name: "Timetable & Attendance", limit: "Unlimited" },
                    { name: "Analytics & Reports", limit: "Standard" },
                    { name: "AI Performance Prediction", limit: "Included" },
                  ].map((item) => (
                    <div key={item.name} className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5">
                      <span className="font-medium">{item.name}</span>
                      <div className="flex items-center gap-2">
                        <ToggleSwitch checked={true} onCheckedChange={() => {}} />
                        <span className="rounded border border-border bg-background px-2 py-1 text-[11px]">
                          {item.limit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {detailTab === "pricing" && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-medium">Price (₹)</label>
                    <input
                      type="number"
                      value={selectedPlan.priceInr}
                      onChange={(e) =>
                        updateSelectedPlan({ priceInr: Number(e.target.value) || 0 })
                      }
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Auto Renewal</span>
                    <ToggleSwitch
                      checked={selectedPlan.autoRenewal}
                      onCheckedChange={(v) => updateSelectedPlan({ autoRenewal: v })}
                    />
                  </div>
                </div>
              )}

              {detailTab === "trial" && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-medium">Trial Period (Days)</label>
                    <input
                      type="number"
                      value={selectedPlan.trialDays}
                      onChange={(e) =>
                        updateSelectedPlan({ trialDays: Number(e.target.value) || 14 })
                      }
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Allow Plan Upgrade / Downgrade</span>
                    <ToggleSwitch
                      checked={selectedPlan.allowUpgradeDowngrade}
                      onCheckedChange={(v) => updateSelectedPlan({ allowUpgradeDowngrade: v })}
                    />
                  </div>
                </div>
              )}

              {detailTab === "other" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span>Show in Plan Selection</span>
                    <ToggleSwitch
                      checked={selectedPlan.showInSelection}
                      onCheckedChange={(v) => updateSelectedPlan({ showInSelection: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Require Admin Approval</span>
                    <ToggleSwitch
                      checked={selectedPlan.requireAdminApproval}
                      onCheckedChange={(v) => updateSelectedPlan({ requireAdminApproval: v })}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => router.push("/platform-configuration")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 font-medium hover:bg-muted"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Platform Configuration
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSavePlan(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 font-medium hover:bg-muted"
                  >
                    <Save className="h-3.5 w-3.5 text-[#6222cc]" />
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePlan(false)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 font-medium text-white hover:bg-[#521bb0]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save Plan
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
