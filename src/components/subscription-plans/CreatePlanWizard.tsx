"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Database,
  FileText,
  Globe,
  HardDrive,
  Hourglass,
  Layers,
  ListChecks,
  Pencil,
  Plus,
  Save,
  Settings,
  Sliders,
  Tag,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import { useGetProductEditionsQuery } from "@/service/api/productEditionApi";
import {
  useGetProductMasterListQuery,
  useGetProductPricingListQuery,
  useSavePlanLimitMutation,
} from "@/service/api/superAdminService";
import {
  useCreateTrialConfigurationMutation,
  useGetTrialConfigurationsListQuery,
} from "@/service/api/trialConfigurationApi";
import {
  PlanFeatureRow,
  SubscriptionPlanItem,
} from "./types";

const STEPS = [
  { id: 1, label: "Plan Details" },
  { id: 2, label: "Modules & Features" },
  { id: 3, label: "Limits & Quotas" },
  { id: 4, label: "Pricing & Billing" },
  { id: 5, label: "Trial & Other Settings" },
  { id: 6, label: "Review & Create" },
];

export function CreatePlanWizard() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant } = usePlatformTenants();
  const { data: productMasterList = [] } = useGetProductMasterListQuery();
  const [step, setStep] = useState(1);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [selectedEditionId, setSelectedEditionId] = useState<string>("");
  const numericProductId = Number(selectedProductId);
  const { data: productEditions = [] } = useGetProductEditionsQuery(numericProductId, {
    skip: !selectedProductId || Number.isNaN(numericProductId),
  });
  const { data: productPricingList = [] } = useGetProductPricingListQuery(
    selectedProductId ? { Product_Id: selectedProductId } : undefined,
    { skip: !selectedProductId }
  );
  const { data: trialConfigs = [] } = useGetTrialConfigurationsListQuery(
    selectedProductId ? { Product_Id: selectedProductId } : undefined,
    { skip: !selectedProductId }
  );
  const [savePlanLimit] = useSavePlanLimitMutation();
  const [createTrialConfiguration] = useCreateTrialConfigurationMutation();
  const [allModules, setAllModules] = useState<
    Array<{
      id: string;
      name: string;
      productId?: string | number;
      productName?: string;
      features: PlanFeatureRow[];
    }>
  >([]);
  const [activeModule, setActiveModule] = useState("");
  const [moduleFeaturesByMod, setModuleFeaturesByMod] = useState<Record<string, PlanFeatureRow[]>>({});

  const [form, setForm] = useState<SubscriptionPlanItem>({
    id: `plan-${Date.now()}`,
    planName: "",
    planCode: "",
    product: "",
    edition: "" as SubscriptionPlanItem["edition"],
    description: "",
    billingCycle: "Monthly",
    priceInr: 0,
    taxGst: "18%",
    status: "Active",
    subscribedTenants: 0,
    createdOn: "",
    trialDays: 0,
    trialAccess: "Limited Features",
    allowUpgradeDowngrade: true,
    autoRenewal: true,
    requireAdminApproval: false,
    showInSelection: true,
    selectedModules: [],
    limits: {
      tenants: 0,
      usersPerTenant: 0,
      adminUsers: 0,
      externalUsers: 0,
      studentsRecords: 0,
      leadsContacts: 0,
      transactionsPerMonth: 0,
      workflows: 0,
      storageGb: "",
      maxFileSize: "",
      dbRecords: "",
      retentionPeriod: "",
      emailsPerMonth: 0,
      whatsappPerMonth: 0,
      smsPerMonth: 0,
      apiCallsPerMonth: 0,
    },
    pricingModel: "Subscription (Recurring)",
    paymentMethods: [],
    allowCoupons: true,
    allowPromoDiscounts: true,
    applyPartnerDiscount: false,
    maxDiscountPct: 0,
  });

  useEffect(() => {
    if (Array.isArray(productMasterList) && productMasterList.length > 0 && !selectedProductId) {
      const first: any = productMasterList[0];
      setSelectedProductId(String(first.id));
      setForm((prev) => ({
        ...prev,
        product: String(first.Product_Name || first.product_name || first.name || prev.product),
      }));
    }
  }, [productMasterList, selectedProductId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const modRes = await platformConfigApi.getModuleMasters();
        if (!active) return;
        const modList = Array.isArray(modRes) ? modRes : (modRes?.results || modRes?.data || []);
        const seen = new Set<string>();
        const mapped: Array<{
          id: string;
          name: string;
          productId?: string | number;
          productName?: string;
          features: PlanFeatureRow[];
        }> = [];
        const initialFeaturesMap: Record<string, PlanFeatureRow[]> = {};
        modList
          .filter((m: any) => m.Is_Active !== false && m.Status !== "Inactive")
          .forEach((m: any, idx: number) => {
            const name = String(m.Module_name || m.Module_Name || m.name || `Module ${idx + 1}`).trim();
            if (!name || seen.has(name.toLowerCase())) return;
            seen.add(name.toLowerCase());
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
            const feats: PlanFeatureRow[] = Array.isArray(m.features)
              ? m.features
                  .filter((f: any) => f && (f.Feature_Name || f.name))
                  .map((f: any) => ({
                    feature: String(f.Feature_Name || f.name).trim(),
                    description: String(f.Description || f.Feature_Name || f.name).trim(),
                    access: "Full Access",
                    included: f.Is_Active !== false,
                  }))
              : [];
            if (feats.length > 0) {
              initialFeaturesMap[name] = feats;
            }
            mapped.push({
              id: String(m.id ?? m.ModuleMasterId ?? idx),
              name,
              productId: prodId ?? undefined,
              productName: String(prodName).trim(),
              features: feats,
            });
          });
        setAllModules(mapped);
        if (Object.keys(initialFeaturesMap).length > 0) {
          setModuleFeaturesByMod((prev) => ({ ...initialFeaturesMap, ...prev }));
        }
        if (mapped.length > 0) {
          setActiveModule((prev) => (prev && mapped.some((m) => m.name === prev) ? prev : mapped[0].name));
        }
      } catch {
        // ignore if offline
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const visibleModules = (() => {
    const prodKeyword = String(form.product || "").toLowerCase().replace(/^pegatto\s+/i, "").trim();
    const filtered = allModules.filter((m) => {
      if (selectedProductId && m.productId != null && String(m.productId) === String(selectedProductId)) {
        return true;
      }
      if (prodKeyword && m.productName) {
        const pn = m.productName.toLowerCase();
        return pn.includes(prodKeyword) || prodKeyword.includes(pn);
      }
      return false;
    });
    return filtered.length > 0 ? filtered : allModules;
  })();

  const activeModuleName =
    visibleModules.some((m) => m.name === activeModule)
      ? activeModule
      : visibleModules[0]?.name || "";

  useEffect(() => {
    let active = true;
    if (!activeModuleName || moduleFeaturesByMod[activeModuleName]) return;
    (async () => {
      try {
        const res = await platformConfigApi
          .getFeatureConfiguration({ Module_Name: activeModuleName })
          .catch(() => null);
        if (!active || !res) return;
        const rawList = Array.isArray(res) ? res : (res?.results || res?.data || []);
        const rows: PlanFeatureRow[] = rawList
          .filter((f: any) => f && (f.Feature_Name || f.name))
          .map((f: any) => ({
            feature: String(f.Feature_Name || f.name).trim(),
            description: String(f.Description || `${f.Feature_Name || f.name} feature`).trim(),
            access: "Full Access",
            included: f.Is_Enabled !== false,
          }));
        if (rows.length > 0) {
          setModuleFeaturesByMod((prev) => ({ ...prev, [activeModuleName]: rows }));
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [activeModuleName, moduleFeaturesByMod]);

  const moduleFeatures = moduleFeaturesByMod[activeModuleName] || [];
  const setModuleFeatures = (updater: (prev: PlanFeatureRow[]) => PlanFeatureRow[]) => {
    if (!activeModuleName) return;
    setModuleFeaturesByMod((prev) => ({
      ...prev,
      [activeModuleName]: updater(prev[activeModuleName] || []),
    }));
  };

  // Step 4 & Step 5 extra controls
  const [proRata, setProRata] = useState(true);
  const [invoiceGen, setInvoiceGen] = useState("Automatic");
  const [paymentTerms, setPaymentTerms] = useState(15);
  const [enableOverage, setEnableOverage] = useState(true);
  const [trialUsers, setTrialUsers] = useState(10);
  const [trialRecords, setTrialRecords] = useState(1000);
  const [trialStorage, setTrialStorage] = useState(5);
  const [trialApi, setTrialApi] = useState(5000);
  const [trialWhatsapp, setTrialWhatsapp] = useState(1000);
  const [carryForward, setCarryForward] = useState(false);

  const toggleModule = (mod: string) => {
    setForm((prev) => ({
      ...prev,
      selectedModules: prev.selectedModules.includes(mod)
        ? prev.selectedModules.filter((m) => m !== mod)
        : [...prev.selectedModules, mod],
    }));
  };

  const finalPriceWithGst = Math.round(form.priceInr * 1.18);

  useEffect(() => {
    if (Array.isArray(productEditions) && productEditions.length > 0) {
      const firstEd: any = productEditions[0];
      const edName = String(firstEd.Edition_Name || firstEd.edition_name || firstEd.name || "");
      setSelectedEditionId(String(firstEd.id ?? ""));
      if (edName) {
        setForm((prev) => ({
          ...prev,
          edition: edName as SubscriptionPlanItem["edition"],
        }));
      }
    }
  }, [productEditions]);

  useEffect(() => {
    if (Array.isArray(productPricingList) && productPricingList.length > 0) {
      const match: any =
        productPricingList.find(
          (p: any) => String(p.Edition_Id ?? p.edition_id ?? "") === String(selectedEditionId)
        ) || productPricingList[0];
      const rawPrice = Number(match?.Monthly_Price ?? match?.Base_Price ?? match?.Price ?? 0);
      if (rawPrice > 0) {
        setForm((prev) => ({ ...prev, priceInr: rawPrice }));
      }
    }
  }, [productPricingList, selectedEditionId]);

  useEffect(() => {
    if (Array.isArray(trialConfigs) && trialConfigs.length > 0) {
      const t: any = trialConfigs[0];
      const days = Number(t?.Trial_Duration_Days ?? 0);
      const uLimit = Number(t?.User_Limit ?? 0);
      if (days > 0 || uLimit > 0) {
        setForm((prev) => ({
          ...prev,
          ...(days > 0 ? { trialDays: days } : {}),
        }));
      }
    }
  }, [trialConfigs]);

  const handleSave = async (asDraft = false) => {
    if (!form.planName.trim() || !form.planCode.trim()) {
      toast.error("Plan Name and Plan Code are required");
      return;
    }
    try {
      const includedFeaturesList = Object.entries(moduleFeaturesByMod)
        .flatMap(([, rows]) => rows.filter((r) => r.included).map((r) => r.feature));
      const createdPlan: any = await platformConfigApi.createSubscriptionPlan({
        Plan_Id: form.planCode.trim(),
        Plan_Name: form.planName.trim(),
        Description: form.description || form.planName.trim(),
        ...(selectedProductId ? { Product: Number(selectedProductId) } : {}),
        ...(selectedEditionId ? { ProductEdition_id: Number(selectedEditionId), ProductEdition_Name: form.edition } : {}),
        Planmonth_price: form.priceInr,
        Planyear_price: form.priceInr * 10,
        Plan_per_month: form.billingCycle !== "Yearly",
        Plan_per_year: form.billingCycle === "Yearly",
        billing_cycle: form.billingCycle.toLowerCase(),
        No_Of_Users: form.limits.usersPerTenant,
        AllocatedStorage: Number(String(form.limits.storageGb).replace(/[^0-9.]/g, "")) || 0,
        Max_Leads: form.limits.studentsRecords,
        Trialperiod: form.trialDays,
        Tax: form.taxGst,
        TaxPercentage: 18,
        TotalAmount: finalPriceWithGst,
        features: Array.from(new Set([...form.selectedModules, ...includedFeaturesList])),
        Is_Active_Flg: !asDraft && form.status === "Active",
      });

      const savedPlanPk = createdPlan?.id;
      if (savedPlanPk) {
        const limitRows = [
          { Limit_Name: "Users per Tenant", Limit_Code: "MAX_USERS", Limit_Value: form.limits.usersPerTenant, Unit: "Users" },
          { Limit_Name: "Records / Students", Limit_Code: "MAX_RECORDS", Limit_Value: form.limits.studentsRecords, Unit: "Records" },
          { Limit_Name: "Storage Quota", Limit_Code: "STORAGE_GB", Limit_Value: Number(String(form.limits.storageGb).replace(/[^0-9.]/g, "")) || 0, Unit: "GB" },
          { Limit_Name: "API Calls / Month", Limit_Code: "API_CALLS_MONTH", Limit_Value: form.limits.apiCallsPerMonth, Unit: "Calls" },
          { Limit_Name: "Emails / Month", Limit_Code: "EMAILS_MONTH", Limit_Value: form.limits.emailsPerMonth, Unit: "Emails" },
          { Limit_Name: "WhatsApp / Month", Limit_Code: "WHATSAPP_MONTH", Limit_Value: form.limits.whatsappPerMonth, Unit: "Messages" },
        ].filter((l) => l.Limit_Value > 0);
        await Promise.all(
          limitRows.map((row) =>
            savePlanLimit({
              Plan_Id: savedPlanPk,
              ...row,
              Is_Active: true,
            }).catch(() => null)
          )
        );

        if (form.trialDays > 0 && selectedProductId) {
          await createTrialConfiguration({
            Trial_Plan_Name: `${form.planName.trim()} Trial`,
            Product_Id: Number(selectedProductId),
            ...(selectedEditionId ? { Edition_Id: Number(selectedEditionId) } : {}),
            Plan_Id: savedPlanPk,
            Trial_Duration_Days: form.trialDays,
            User_Limit: form.limits.usersPerTenant,
            Storage_Limit_GB: Number(String(form.limits.storageGb).replace(/[^0-9.]/g, "")) || 0,
            Status: asDraft ? "Draft" : "Active",
            Is_Active: !asDraft,
          }).catch(() => null);
        }
      }

      toast.success(
        asDraft ? `Saved "${form.planName}" as draft in database` : `Created plan "${form.planName}" in database`
      );
      router.push("/subscription-plans");
    } catch (err: any) {
      toast.error(err?.message || "Failed to create subscription plan");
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
              <span>Plan Configuration</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">Create Plan</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Create a new subscription plan with modules, features, limits, pricing and trial settings.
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

        {/* 6-Step Stepper */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-sm xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => (step > 1 ? setStep(step - 1) : router.push("/subscription-plans"))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
              <Layers className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold">Create Plan</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {STEPS.map((s, idx) => {
              const done = step > s.id;
              const current = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  <button
                    type="button"
                    onClick={() => setStep(s.id)}
                    className="flex items-center gap-1.5 text-xs font-medium"
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        done
                          ? "bg-emerald-600 text-white"
                          : current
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
                    <div className="hidden h-px w-4 bg-border lg:block" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* STEP 1: Plan Details (Screenshot 2) */}
        {step === 1 && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-7 space-y-3">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Plan Details
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium">Plan Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Standard Plan"
                      value={form.planName}
                      onChange={(e) => setForm({ ...form, planName: e.target.value })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Plan Code *</label>
                    <input
                      type="text"
                      placeholder="e.g. PLN-STD-01"
                      value={form.planCode}
                      onChange={(e) => setForm({ ...form, planCode: e.target.value.toUpperCase() })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Product / Edition *</label>
                    <select
                      value={selectedProductId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedProductId(val);
                        const matched: any = Array.isArray(productMasterList)
                          ? productMasterList.find((p: any) => String(p.id) === val)
                          : undefined;
                        setForm({
                          ...form,
                          product: String(
                            matched?.Product_Name || matched?.product_name || matched?.name || ""
                          ),
                        });
                      }}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3"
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
                    <label className="mb-1 block font-medium">Plan Type / Edition *</label>
                    {productEditions.length === 0 ? (
                      <p className="rounded-lg border border-border bg-background px-3 py-2 text-[11px] text-muted-foreground">
                        No editions configured for this product in Product Editions.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {productEditions.map((ed: any) => {
                          const id = String(ed.id);
                          const label = String(ed.Edition_Name || ed.Edition_Code || `Edition ${ed.id}`);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => {
                                setSelectedEditionId(id);
                                setForm({ ...form, edition: label as SubscriptionPlanItem["edition"] });
                              }}
                              className={`rounded-lg px-2.5 py-1.5 font-medium ${
                                form.edition === label
                                  ? "bg-[#6222cc] text-white"
                                  : "border border-border bg-background text-muted-foreground"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-center">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-medium">Description</label>
                    <textarea
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full rounded-lg border border-border bg-background p-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Status</label>
                    <div className="flex items-center gap-2">
                      <ToggleSwitch
                        checked={form.status === "Active"}
                        onCheckedChange={(v) =>
                          setForm({ ...form, status: v ? "Active" : "Inactive" })
                        }
                      />
                      <span className="font-medium text-emerald-600">{form.status}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-5 space-y-3">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Plan Summary (Preview)
                </h2>
                <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-3 dark:border-purple-900/40 dark:bg-purple-950/20 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{form.planName}</span>
                    <span className="rounded bg-[#6222cc]/15 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]">
                      {form.edition}
                    </span>
                  </div>
                  <span className="text-base font-bold">
                    ₹ {form.priceInr.toLocaleString("en-IN")} <span className="text-xs font-normal">/ {form.billingCycle.toLowerCase()}</span>
                  </span>
                </div>
                <div className="space-y-1.5 text-emerald-700 dark:text-emerald-400">
                  {form.selectedModules.length === 0 ? (
                    <p className="text-muted-foreground">Select modules in Step 2 or below to preview included modules.</p>
                  ) : (
                    form.selectedModules.slice(0, 4).map((m) => (
                      <p key={m}>✓ {m}</p>
                    ))
                  )}
                  <p>✓ Upto {form.limits.studentsRecords.toLocaleString()} Records | Upto {form.limits.usersPerTenant} Users</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <h3 className="font-semibold">Modules &amp; Features</h3>
                {visibleModules.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">No modules found in Module Configuration.</p>
                ) : (
                  visibleModules.slice(0, 6).map((m) => (
                    <label key={m.id} className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={form.selectedModules.includes(m.name)}
                          onChange={() => toggleModule(m.name)}
                          className="accent-[#6222cc]"
                        />
                        {m.name}
                      </span>
                    </label>
                  ))
                )}
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <h3 className="font-semibold">Limits &amp; Quotas</h3>
                <div className="flex justify-between items-center">
                  <span>Students (Max) *</span>
                  <input
                    type="number"
                    value={form.limits.studentsRecords}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        limits: { ...form.limits, studentsRecords: Number(e.target.value) || 0 },
                      })
                    }
                    className="h-8 w-24 rounded border border-border bg-background px-2 text-right"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span>Users (Max) *</span>
                  <input
                    type="number"
                    value={form.limits.usersPerTenant}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        limits: { ...form.limits, usersPerTenant: Number(e.target.value) || 0 },
                      })
                    }
                    className="h-8 w-24 rounded border border-border bg-background px-2 text-right"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span>API Calls / Month</span>
                  <input
                    type="number"
                    value={form.limits.apiCallsPerMonth}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        limits: { ...form.limits, apiCallsPerMonth: Number(e.target.value) || 0 },
                      })
                    }
                    className="h-8 w-24 rounded border border-border bg-background px-2 text-right"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h3 className="font-semibold">Pricing &amp; Billing</h3>
                <div className="flex gap-3">
                  {(["Monthly", "Quarterly", "Yearly"] as const).map((bc) => (
                    <label key={bc} className="inline-flex items-center gap-1">
                      <input
                        type="radio"
                        name="billing"
                        checked={form.billingCycle === bc}
                        onChange={() => setForm({ ...form, billingCycle: bc })}
                        className="accent-[#6222cc]"
                      />
                      {bc}
                    </label>
                  ))}
                </div>
                <div className="flex justify-between items-center">
                  <span>Price (₹) *</span>
                  <input
                    type="number"
                    value={form.priceInr}
                    onChange={(e) => setForm({ ...form, priceInr: Number(e.target.value) || 0 })}
                    className="h-8 w-28 rounded border border-border bg-background px-2 text-right"
                  />
                </div>
                <div className="rounded-lg bg-purple-50/70 p-2 flex justify-between font-semibold dark:bg-purple-950/30">
                  <span>Final Price (incl. GST)</span>
                  <span className="text-[#6222cc]">₹ {finalPriceWithGst.toLocaleString("en-IN")} / mo</span>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <h3 className="font-semibold">Trial &amp; Other Settings</h3>
                <div className="flex justify-between items-center">
                  <span>Trial Period (Days)</span>
                  <input
                    type="number"
                    value={form.trialDays}
                    onChange={(e) => setForm({ ...form, trialDays: Number(e.target.value) || 14 })}
                    className="h-8 w-20 rounded border border-border bg-background px-2 text-center"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span>Allow Upgrade / Downgrade</span>
                  <ToggleSwitch
                    checked={form.allowUpgradeDowngrade}
                    onCheckedChange={(v) => setForm({ ...form, allowUpgradeDowngrade: v })}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span>Auto Renewal</span>
                  <ToggleSwitch
                    checked={form.autoRenewal}
                    onCheckedChange={(v) => setForm({ ...form, autoRenewal: v })}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span>Show in Plan Selection</span>
                  <ToggleSwitch
                    checked={form.showInSelection}
                    onCheckedChange={(v) => setForm({ ...form, showInSelection: v })}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Modules & Features (Screenshot 9) */}
        {step === 2 && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-3 space-y-2">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <Layers className="h-4 w-4 text-[#6222cc]" />
                Modules
              </h2>
              <div className="space-y-1">
                {visibleModules.length === 0 ? (
                  <p className="py-3 text-center text-[11px] text-muted-foreground">
                    No modules found for this product.
                  </p>
                ) : (
                  visibleModules.map((mod) => {
                    const checked = form.selectedModules.includes(mod.name);
                    return (
                      <div
                        key={mod.id}
                        onClick={() => setActiveModule(mod.name)}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 ${
                          activeModuleName === mod.name
                            ? "bg-[#6222cc]/10 font-semibold text-[#6222cc]"
                            : "hover:bg-muted/40"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            e.stopPropagation();
                            toggleModule(mod.name);
                          }}
                          className="accent-[#6222cc]"
                        />
                        <span>{mod.name}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-6 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <ListChecks className="h-4 w-4 text-[#6222cc]" />
                    Module Features – {activeModuleName || "Select Module"}
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Choose the features under the selected module.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setModuleFeatures((prev) => prev.map((f) => ({ ...f, included: true })))
                  }
                  className="rounded-lg border border-border px-2.5 py-1 font-medium hover:bg-muted"
                >
                  Select All Features
                </button>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="p-2">Feature</th>
                    <th className="p-2">Description</th>
                    <th className="p-2">Access</th>
                    <th className="p-2 text-right">Default</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {moduleFeatures.map((f, idx) => (
                    <tr key={f.feature}>
                      <td className="p-2 font-semibold">{f.feature}</td>
                      <td className="p-2 text-muted-foreground">{f.description}</td>
                      <td className="p-2">
                        <select
                          value={f.access}
                          onChange={(e) =>
                            setModuleFeatures((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, access: e.target.value } : row
                              )
                            )
                          }
                          className="h-7 rounded border border-border bg-background px-2"
                        >
                          <option value="Full Access">Full Access</option>
                          <option value="Create & Edit">Create &amp; Edit</option>
                          <option value="View & Upload">View &amp; Upload</option>
                          <option value="View Only">View Only</option>
                          <option value="Manage">Manage</option>
                        </select>
                      </td>
                      <td className="p-2 text-right">
                        <ToggleSwitch
                          checked={f.included}
                          onCheckedChange={(v) =>
                            setModuleFeatures((prev) =>
                              prev.map((row, i) => (i === idx ? { ...row, included: v } : row))
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-3 space-y-3">
              <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                <Layers className="h-4 w-4 text-[#6222cc]" />
                Selected Plan Summary
              </h2>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span>Modules Selected</span>
                  <strong>{form.selectedModules.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Features Enabled</span>
                  <strong>{moduleFeatures.filter((f) => f.included).length * 8}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Plan Name</span>
                  <strong>{form.planName}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Plan Type</span>
                  <span className="rounded bg-[#6222cc]/10 px-2 py-0.5 font-medium text-[#6222cc]">
                    {form.edition}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Product</span>
                  <strong>{form.product}</strong>
                </div>
              </div>
              <div className="rounded-lg bg-purple-50/70 p-3 text-[11px] dark:bg-purple-950/30">
                You have selected {form.selectedModules.length} modules for this plan.
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Limits & Quotas (Screenshot 6) */}
        {step === 3 && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:col-span-9">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Users className="h-4 w-4 text-[#6222cc]" />
                  Tenant &amp; User Limits
                </h2>
                {[
                  { key: "tenants", label: "Tenants (Accounts)" },
                  { key: "usersPerTenant", label: "Users per Tenant" },
                  { key: "adminUsers", label: "Admin Users" },
                  { key: "externalUsers", label: "External Users (Portal)" },
                ].map((r) => (
                  <div key={r.key} className="flex items-center justify-between">
                    <span>{r.label}</span>
                    <input
                      type="number"
                      value={form.limits[r.key as keyof typeof form.limits] as number}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          limits: { ...form.limits, [r.key]: Number(e.target.value) || 0 },
                        })
                      }
                      className="h-8 w-28 rounded border border-border bg-background px-2 text-right"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <ListChecks className="h-4 w-4 text-[#6222cc]" />
                  Usage Quotas
                </h2>
                {[
                  { key: "studentsRecords", label: "Students / Records" },
                  { key: "leadsContacts", label: "Leads / Contacts" },
                  { key: "transactionsPerMonth", label: "Transactions / Month" },
                  { key: "workflows", label: "Workflows / Automations" },
                ].map((r) => (
                  <div key={r.key} className="flex items-center justify-between">
                    <span>{r.label}</span>
                    <input
                      type="number"
                      value={form.limits[r.key as keyof typeof form.limits] as number}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          limits: { ...form.limits, [r.key]: Number(e.target.value) || 0 },
                        })
                      }
                      className="h-8 w-28 rounded border border-border bg-background px-2 text-right"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Database className="h-4 w-4 text-[#6222cc]" />
                  Storage &amp; Data Limits
                </h2>
                <div className="flex items-center justify-between">
                  <span>Storage per Tenant</span>
                  <input
                    type="text"
                    value={form.limits.storageGb}
                    onChange={(e) =>
                      setForm({ ...form, limits: { ...form.limits, storageGb: e.target.value } })
                    }
                    className="h-8 w-28 rounded border border-border bg-background px-2 text-right"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Max File Size (Upload)</span>
                  <input
                    type="text"
                    value={form.limits.maxFileSize}
                    onChange={(e) =>
                      setForm({ ...form, limits: { ...form.limits, maxFileSize: e.target.value } })
                    }
                    className="h-8 w-28 rounded border border-border bg-background px-2 text-right"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span>Data Retention Period</span>
                  <input
                    type="text"
                    value={form.limits.retentionPeriod}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        limits: { ...form.limits, retentionPeriod: e.target.value },
                      })
                    }
                    className="h-8 w-28 rounded border border-border bg-background px-2 text-right"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Bell className="h-4 w-4 text-[#6222cc]" />
                  Communication &amp; Integration Quotas
                </h2>
                {[
                  { key: "emailsPerMonth", label: "Emails per Month" },
                  { key: "whatsappPerMonth", label: "WhatsApp Messages / Month" },
                  { key: "smsPerMonth", label: "SMS per Month" },
                  { key: "apiCallsPerMonth", label: "API Calls per Month" },
                ].map((r) => (
                  <div key={r.key} className="flex items-center justify-between">
                    <span>{r.label}</span>
                    <input
                      type="number"
                      value={form.limits[r.key as keyof typeof form.limits] as number}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          limits: { ...form.limits, [r.key]: Number(e.target.value) || 0 },
                        })
                      }
                      className="h-8 w-28 rounded border border-border bg-background px-2 text-right"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-3 space-y-3">
              <h2 className="border-b border-border pb-2 text-sm font-semibold">Plan Summary</h2>
              <p className="font-semibold">{form.planName}</p>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span>Tenants</span><strong>{form.limits.tenants}</strong></div>
                <div className="flex justify-between"><span>Users per Tenant</span><strong>{form.limits.usersPerTenant}</strong></div>
                <div className="flex justify-between"><span>Storage</span><strong>{form.limits.storageGb}</strong></div>
                <div className="flex justify-between"><span>Emails / Month</span><strong>{form.limits.emailsPerMonth.toLocaleString()}</strong></div>
                <div className="flex justify-between"><span>API Calls / Month</span><strong>{form.limits.apiCallsPerMonth.toLocaleString()}</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Pricing & Billing (Screenshot 4) */}
        {step === 4 && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="space-y-4 xl:col-span-9">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm md:col-span-4 space-y-2">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Tag className="h-4 w-4 text-[#6222cc]" />
                    Pricing Model
                  </h2>
                  {(["Subscription (Recurring)", "One-time", "Usage-based"] as const).map((pm) => (
                    <label
                      key={pm}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 ${
                        form.pricingModel === pm ? "border-[#6222cc] bg-[#6222cc]/8" : "border-border"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pricingModel"
                        checked={form.pricingModel === pm}
                        onChange={() => setForm({ ...form, pricingModel: pm })}
                        className="accent-[#6222cc]"
                      />
                      <span className="font-medium">{pm}</span>
                    </label>
                  ))}
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm md:col-span-8 space-y-2">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Database className="h-4 w-4 text-[#6222cc]" />
                    Plan Pricing
                  </h2>
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="p-2">Billing Cycle</th>
                        <th className="p-2">Price (₹)</th>
                        <th className="p-2">Discount</th>
                        <th className="p-2">Effective Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      <tr>
                        <td className="p-2 font-medium">Monthly</td>
                        <td className="p-2">₹ {form.priceInr.toLocaleString("en-IN")}</td>
                        <td className="p-2">0%</td>
                        <td className="p-2 font-semibold">₹ {form.priceInr.toLocaleString("en-IN")} / month</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-medium">Quarterly</td>
                        <td className="p-2">₹ {(form.priceInr * 3).toLocaleString("en-IN")}</td>
                        <td className="p-2">5%</td>
                        <td className="p-2 font-semibold text-emerald-600">Save 5%</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-medium">Yearly</td>
                        <td className="p-2">₹ {(form.priceInr * 12).toLocaleString("en-IN")}</td>
                        <td className="p-2">15%</td>
                        <td className="p-2 font-semibold text-emerald-600">Save 15%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                  <h3 className="font-semibold">Billing &amp; Invoicing</h3>
                  <div className="flex justify-between"><span>Auto Renewal</span><ToggleSwitch checked={form.autoRenewal} onCheckedChange={(v) => setForm({ ...form, autoRenewal: v })} /></div>
                  <div className="flex justify-between"><span>Pro-rata Billing</span><ToggleSwitch checked={proRata} onCheckedChange={setProRata} /></div>
                  <div className="flex justify-between items-center">
                    <span>Invoice Generation</span>
                    <select value={invoiceGen} onChange={(e) => setInvoiceGen(e.target.value)} className="h-8 rounded border border-border bg-background px-2">
                      <option value="Automatic">Automatic</option>
                      <option value="Manual">Manual</option>
                    </select>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Payment Terms (Days)</span>
                    <input type="number" value={paymentTerms} onChange={(e) => setPaymentTerms(Number(e.target.value) || 15)} className="h-8 w-16 rounded border border-border bg-background px-2 text-center" />
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                  <h3 className="font-semibold">Taxes &amp; Currency</h3>
                  <p>Currency: <strong>INR (₹)</strong></p>
                  <p>Tax Type: <strong>GST</strong> | Rate: <strong>{form.taxGst}</strong></p>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                  <h3 className="font-semibold">Discounts &amp; Coupons</h3>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.allowCoupons} onChange={(e) => setForm({ ...form, allowCoupons: e.target.checked })} className="accent-[#6222cc]" /> Allow Coupons</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={form.allowPromoDiscounts} onChange={(e) => setForm({ ...form, allowPromoDiscounts: e.target.checked })} className="accent-[#6222cc]" /> Allow Promotional Discounts</label>
                  <div className="flex justify-between items-center">
                    <span>Max Discount (%)</span>
                    <input type="number" value={form.maxDiscountPct} onChange={(e) => setForm({ ...form, maxDiscountPct: Number(e.target.value) || 25 })} className="h-8 w-16 rounded border border-border bg-background px-2 text-center" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                  <h3 className="flex items-center gap-1.5 font-semibold"><CreditCard className="h-4 w-4 text-[#6222cc]" /> Payment Methods</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {["Credit / Debit Card", "UPI", "Net Banking", "Wallets (Paytm, PhonePe, etc.)"].map((pm) => (
                      <label key={pm} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={form.paymentMethods.includes(pm)}
                          onChange={() =>
                            setForm((prev) => ({
                              ...prev,
                              paymentMethods: prev.paymentMethods.includes(pm)
                                ? prev.paymentMethods.filter((x) => x !== pm)
                                : [...prev.paymentMethods, pm],
                            }))
                          }
                          className="accent-[#6222cc]"
                        />
                        {pm}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                  <h3 className="flex items-center gap-1.5 font-semibold"><Sliders className="h-4 w-4 text-[#6222cc]" /> Additional Charging (Optional)</h3>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={enableOverage} onChange={(e) => setEnableOverage(e.target.checked)} className="accent-[#6222cc]" />
                      Enable Overage / Add-on Billing
                    </label>
                    <button type="button" onClick={() => toast.info("Added overage charge rule")} className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 hover:bg-muted">
                      <Plus className="h-3 w-3 text-[#6222cc]" /> Add Charge Rule
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-3 space-y-3">
              <h2 className="border-b border-border pb-2 text-sm font-semibold">Plan Preview – Pricing &amp; Billing</h2>
              <p className="font-semibold">{form.planName}</p>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span>Billing Cycle</span><strong>{form.billingCycle}</strong></div>
                <div className="flex justify-between"><span>Plan Price</span><strong>₹ {form.priceInr.toLocaleString("en-IN")}</strong></div>
                <div className="flex justify-between"><span>Discount</span><strong>0%</strong></div>
                <div className="flex justify-between"><span>Effective Price</span><strong className="text-[#6222cc]">₹ {form.priceInr.toLocaleString("en-IN")} / mo</strong></div>
              </div>
              <div className="rounded-lg bg-emerald-50/70 p-2.5 text-emerald-700 dark:bg-emerald-950/30">
                ✓ {form.pricingModel} • Auto-renewal: {form.autoRenewal ? "Enabled" : "Disabled"}
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Trial & Other Settings (Screenshot 5) */}
        {step === 5 && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:col-span-9">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Clock className="h-4 w-4 text-[#6222cc]" />
                  Trial Configuration
                </h2>
                <div className="flex justify-between items-center">
                  <span>Trial Period *</span>
                  <input type="number" value={form.trialDays} onChange={(e) => setForm({ ...form, trialDays: Number(e.target.value) || 14 })} className="h-8 w-20 rounded border border-border bg-background px-2 text-center" />
                </div>
                <div className="flex justify-between items-center">
                  <span>Require Approval for Trial</span>
                  <ToggleSwitch checked={form.requireAdminApproval} onCheckedChange={(v) => setForm({ ...form, requireAdminApproval: v })} />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Hourglass className="h-4 w-4 text-[#6222cc]" />
                  Trial Limits
                </h2>
                <div className="flex justify-between items-center"><span>Users (Max)</span><input type="number" value={trialUsers} onChange={(e) => setTrialUsers(Number(e.target.value) || 10)} className="h-8 w-20 rounded border border-border bg-background px-2 text-right" /></div>
                <div className="flex justify-between items-center"><span>Records (Max)</span><input type="number" value={trialRecords} onChange={(e) => setTrialRecords(Number(e.target.value) || 1000)} className="h-8 w-20 rounded border border-border bg-background px-2 text-right" /></div>
                <div className="flex justify-between items-center"><span>Storage (GB)</span><input type="number" value={trialStorage} onChange={(e) => setTrialStorage(Number(e.target.value) || 5)} className="h-8 w-20 rounded border border-border bg-background px-2 text-right" /></div>
                <div className="flex justify-between items-center"><span>API Calls (Max)</span><input type="number" value={trialApi} onChange={(e) => setTrialApi(Number(e.target.value) || 5000)} className="h-8 w-20 rounded border border-border bg-background px-2 text-right" /></div>
                <div className="flex justify-between items-center"><span>WhatsApp Msgs (Max)</span><input type="number" value={trialWhatsapp} onChange={(e) => setTrialWhatsapp(Number(e.target.value) || 1000)} className="h-8 w-20 rounded border border-border bg-background px-2 text-right" /></div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Settings className="h-4 w-4 text-[#6222cc]" />
                  Other Plan Settings
                </h2>
                <div className="flex justify-between"><span>Allow Plan Upgrade</span><ToggleSwitch checked={form.allowUpgradeDowngrade} onCheckedChange={(v) => setForm({ ...form, allowUpgradeDowngrade: v })} /></div>
                <div className="flex justify-between"><span>Auto Renewal</span><ToggleSwitch checked={form.autoRenewal} onCheckedChange={(v) => setForm({ ...form, autoRenewal: v })} /></div>
                <div className="flex justify-between"><span>Carry Forward Unused Quota</span><ToggleSwitch checked={carryForward} onCheckedChange={setCarryForward} /></div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Bell className="h-4 w-4 text-[#6222cc]" />
                  Notifications
                </h2>
                <p className="text-emerald-600">✓ Trial Start Notification</p>
                <p className="text-emerald-600">✓ Trial Expiry Reminder (3 Days Before)</p>
                <p className="text-emerald-600">✓ Subscription Activation</p>
                <p className="text-emerald-600">✓ Renewal Reminder (7 Days Before)</p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <FileText className="h-4 w-4 text-[#6222cc]" />
                  Terms &amp; Policies
                </h2>
                <p>Terms &amp; Conditions: <strong>Standard T&amp;C</strong></p>
                <p>Privacy Policy: <strong>Standard Privacy Policy</strong></p>
                <p>Service Level (SLA): <strong>Standard SLA</strong></p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                  <Globe className="h-4 w-4 text-[#6222cc]" />
                  Regional &amp; Compliance
                </h2>
                <p>Default Time Zone: <strong>(GMT+05:30) India</strong></p>
                <p>Default Currency: <strong>INR (₹)</strong></p>
                <p>GST Rate: <strong>{form.taxGst}</strong></p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-3 space-y-2.5">
              <h2 className="border-b border-border pb-2 text-sm font-semibold">Plan Summary</h2>
              <p className="font-semibold">{form.planName}</p>
              <div className="flex justify-between"><span>Trial Period</span><strong>{form.trialDays} Days</strong></div>
              <div className="flex justify-between"><span>Billing Cycle</span><strong>{form.billingCycle}</strong></div>
              <div className="flex justify-between"><span>Price</span><strong>₹ {form.priceInr.toLocaleString("en-IN")}</strong></div>
              <div className="rounded-lg bg-emerald-50/70 p-2.5 text-emerald-700 dark:bg-emerald-950/30">
                ✓ Trial: Enabled ({form.trialDays} Days)
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: Review & Create (Screenshot 3) */}
        {step === 6 && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm font-semibold">{form.planName}</span>
                <span className="rounded bg-[#6222cc]/10 px-2 py-0.5 font-medium text-[#6222cc]">
                  {form.edition}
                </span>
                <span>Code: <strong>{form.planCode}</strong></span>
                <span>Product: <strong>{form.product}</strong></span>
                <span>Cycle: <strong>{form.billingCycle}</strong></span>
                <span>Trial: <strong>{form.trialDays} Days</strong></span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ready to Create
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                <div className="flex justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Plan Details</h3>
                  <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <p>Plan Name: <strong>{form.planName}</strong></p>
                <p>Plan Code: <strong>{form.planCode}</strong></p>
                <p className="text-muted-foreground">{form.description}</p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                <div className="flex justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Modules &amp; Features</h3>
                  <button type="button" onClick={() => setStep(2)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <p>Modules Selected: <strong>{form.selectedModules.length}</strong></p>
                <p>Features Enabled: <strong>{moduleFeatures.filter((f) => f.included).length * 8}</strong></p>
                <p>Add-on Ready: <strong>0</strong></p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                <div className="flex justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Limits &amp; Quotas</h3>
                  <button type="button" onClick={() => setStep(3)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <p>Tenants: <strong>{form.limits.tenants}</strong></p>
                <p>Users per Tenant: <strong>{form.limits.usersPerTenant}</strong></p>
                <p>Students / Records: <strong>{form.limits.studentsRecords.toLocaleString()}</strong></p>
                <p>Storage: <strong>{form.limits.storageGb}</strong></p>
                <p>API Calls / Month: <strong>{form.limits.apiCallsPerMonth.toLocaleString()}</strong></p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                <div className="flex justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Pricing &amp; Billing</h3>
                  <button type="button" onClick={() => setStep(4)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <p>Billing Model: <strong>{form.pricingModel}</strong></p>
                <p>Plan Price: <strong>₹ {form.priceInr.toLocaleString("en-IN")} / {form.billingCycle.toLowerCase()}</strong></p>
                <p>Payment Methods: <strong>{form.paymentMethods.join(", ")}</strong></p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                <div className="flex justify-between border-b border-border pb-2">
                  <h3 className="font-semibold">Trial &amp; Other Settings</h3>
                  <button type="button" onClick={() => setStep(5)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </div>
                <p>Trial Period: <strong>{form.trialDays} Days</strong></p>
                <p>Auto Renewal: <strong>{form.autoRenewal ? "Enabled" : "Disabled"}</strong></p>
                <p>Upgrade / Downgrade: <strong>{form.allowUpgradeDowngrade ? "Allowed" : "Locked"}</strong></p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-1.5">
                <h3 className="border-b border-border pb-2 font-semibold">Summary</h3>
                <p className="text-emerald-600">✓ Plan details configured</p>
                <p className="text-emerald-600">✓ {form.selectedModules.length} modules selected</p>
                <p className="text-emerald-600">✓ Limits and quotas defined</p>
                <p className="text-emerald-600">✓ Pricing and billing configured</p>
                <p className="text-emerald-600">✓ Trial and other settings completed</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep(step - 1) : router.push("/subscription-plans"))}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>
              {step === 1 ? "Back to Plan List" : `Back to ${STEPS[step - 2].label}`}
            </span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
            >
              <Save className="h-3.5 w-3.5 text-[#6222cc]" />
              <span>Save as Draft</span>
            </button>

            {step < 6 ? (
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
                <Check className="h-3.5 w-3.5" />
                <span>Create Plan</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
