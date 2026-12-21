"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Copy,
  Database,
  Eye,
  FileText,
  Filter,
  GitBranch,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  Pencil,
  Plus,
  Save,
  Settings,
  Trash2,
  Webhook,
  Workflow,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";
import {
  EVENT_CATEGORIES,
  NotificationEventItem,
} from "./NotificationSettingScreen";

const STEPS = [
  { id: 1, label: "Event Details" },
  { id: 2, label: "Trigger Condition" },
  { id: 3, label: "Notification Action" },
  { id: 4, label: "Review & Create" },
];

interface TriggerRuleRow {
  id: string;
  field: string;
  operator: string;
  value: string;
  logical: "AND" | "OR" | "";
}

const VARIABLE_CHIPS = [
  "{{RecipientName}}",
  "{{TenantName}}",
  "{{ProductName}}",
  "{{ExpiryDate}}",
  "{{Days}}",
];

function EditableComboSelect({
  value,
  options,
  onChange,
  placeholder,
  className = "",
}: {
  value: string;
  options: string[];
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [filterMode, setFilterMode] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setFilterMode(false);
      }
    };
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, []);

  const filtered =
    filterMode && value.trim()
      ? options.filter((o) => o.toLowerCase().includes(value.toLowerCase()))
      : options;
  const list = filtered.length > 0 ? filtered : options;

  return (
    <div ref={ref} className={`relative ${className}`}>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onFocus={() => {
          setOpen(true);
          setFilterMode(false);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setFilterMode(true);
        }}
        className="h-9 w-full rounded-lg border border-border bg-background pl-3 pr-8 text-xs focus:border-[#6222cc] focus:outline-none"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Toggle options"
        onClick={() => {
          setOpen((p) => !p);
          setFilterMode(false);
        }}
        className="absolute right-0 top-0 flex h-9 w-8 items-center justify-center text-muted-foreground hover:text-foreground"
      >
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-border bg-card py-1 text-xs shadow-lg"
        >
          {list.map((opt) => (
            <li
              key={opt}
              role="option"
              aria-selected={opt === value}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(opt);
                setOpen(false);
                setFilterMode(false);
              }}
              className={`cursor-pointer px-3 py-1.5 hover:bg-muted ${
                opt === value ? "bg-[#6222cc]/10 font-semibold text-[#6222cc]" : ""
              }`}
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CreateEventWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();

  // Dynamic DB-backed option lists
  const [categoryOptions, setCategoryOptions] = useState<string[]>(
    EVENT_CATEGORIES.filter((c) => c.name !== "All Events").map((c) => c.name)
  );
  const [triggerEventOptions, setTriggerEventOptions] = useState<string[]>([]);
  const [moduleOptions, setModuleOptions] = useState<string[]>([]);
  const [roleOptions, setRoleOptions] = useState<string[]>([]);
  const [userOptions, setUserOptions] = useState<string[]>([]);
  const [variableChips, setVariableChips] = useState<string[]>(VARIABLE_CHIPS);
  const [newVariable, setNewVariable] = useState("");

  const [form, setForm] = useState<NotificationEventItem>({
    id: `evt-${Date.now()}`,
    eventName: "",
    category: "",
    eventType: "Custom Event",
    description: "",
    triggerType: "Data/Action Based (Record Event)",
    whenToTrigger: "",
    durationValue: 0,
    durationUnit: "Days",
    condition: "",
    channels: ["Email", "In-App"],
    template: "",
    priority: "Medium",
    recipients: [],
    status: "Active",
  });

  // Step 2: Trigger Condition Builder state
  const [triggerScope, setTriggerScope] = useState("Selected Tenant");
  const [appliesToModule, setAppliesToModule] = useState("");
  const [conditions, setConditions] = useState<TriggerRuleRow[]>([]);
  const [conditionGroups, setConditionGroups] = useState<Array<{ id: string; logic: "AND" | "OR"; rows: TriggerRuleRow[] }>>([]);

  // Step 3: Notification Action state
  const [actionType, setActionType] = useState("Send Notification");
  const [recipientMode, setRecipientMode] = useState<"Role Based" | "User Based" | "Dynamic" | "Custom List">("Role Based");
  const [recipientValues, setRecipientValues] = useState<Record<string, string>>({
    "Role Based": "",
    "User Based": "",
    "Dynamic": "Record Owner",
    "Custom List": "",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [modsRes, evsRes, profsRes, usersRes, sysRes] = await Promise.allSettled([
          platformConfigApi.getModuleMasters(),
          platformConfigApi.getNotificationEvents(),
          platformConfigApi.getAccessProfiles(selectedTenantId ?? undefined),
          platformConfigApi.getUsersList(selectedTenantId ?? undefined),
          platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined),
        ]);
        if (!active) return;
        if (modsRes.status === "fulfilled") {
          const list = Array.isArray(modsRes.value) ? modsRes.value : (modsRes.value?.results || modsRes.value?.data || []);
          const names = Array.from(new Set(list.map((m: any) => String(m.Module_Name || m.module_name || m.name || "").trim()).filter(Boolean))) as string[];
          setModuleOptions(names);
        }
        if (evsRes.status === "fulfilled") {
          const list = Array.isArray(evsRes.value) ? evsRes.value : (evsRes.value?.results || evsRes.value?.data || []);
          const names = Array.from(new Set(list.map((e: any) => String(e.event_name || e.event_code || "").trim()).filter(Boolean))) as string[];
          setTriggerEventOptions(names);
        }
        if (profsRes.status === "fulfilled") {
          const list = Array.isArray(profsRes.value) ? profsRes.value : (profsRes.value?.results || profsRes.value?.data || []);
          const names = Array.from(new Set(list.map((p: any) => String(p.Profile_Name || p.name || "").trim()).filter(Boolean))) as string[];
          setRoleOptions(names);
        }
        if (usersRes.status === "fulfilled") {
          const list = Array.isArray(usersRes.value) ? usersRes.value : (usersRes.value?.results || usersRes.value?.data || []);
          const emails = Array.from(new Set(list.map((u: any) => String(u.email || u.Email || u.username || "").trim()).filter(Boolean))) as string[];
          setUserOptions(emails);
        }
        if (sysRes.status === "fulfilled") {
          const rawSys = sysRes.value;
          const sysRow = Array.isArray(rawSys) ? rawSys[0] : Array.isArray(rawSys?.data) ? rawSys.data[0] : Array.isArray(rawSys?.results) ? rawSys.results[0] : rawSys?.data ?? rawSys;
          const n = sysRow?.Config_JSON?.notifications;
          if (n && Array.isArray(n.customTplCategories) && n.customTplCategories.length > 0) {
            setCategoryOptions((prev) => Array.from(new Set([...prev, ...n.customTplCategories])));
          }
        }
      } catch {
        // ignore
      }
    })();
    return () => { active = false; };
  }, [selectedTenantId]);
  const [sendOnce, setSendOnce] = useState(true);
  const [enableReminder, setEnableReminder] = useState(false);
  const [addToHistory, setAddToHistory] = useState(true);
  const [subject, setSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [actionLink, setActionLink] = useState("");

  const toggleChannel = (ch: NotificationEventItem["channels"][number]) => {
    setForm((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((c) => c !== ch)
        : [...prev.channels, ch],
    }));
  };

  const handleSave = async (asDraft = false) => {
    if (!form.eventName.trim()) {
      toast.error("Event Name is required");
      return;
    }
    const slug = form.eventName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    try {
      await platformConfigApi.createNotificationEvent({
        event_code: `${slug}_${Date.now().toString().slice(-4)}`,
        event_name: form.eventName.trim(),
        app_name: form.category || "CRMSuperAdmin",
        model_name: form.whenToTrigger || "Platform",
        is_active: !asDraft && form.status === "Active",
      });
      const rawSys = await platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined);
      const sysRes = Array.isArray(rawSys) ? rawSys[0] : Array.isArray(rawSys?.data) ? rawSys.data[0] : Array.isArray(rawSys?.results) ? rawSys.results[0] : rawSys?.data ?? rawSys;
      const cfg = (sysRes?.Config_JSON && typeof sysRes.Config_JSON === "object" ? sysRes.Config_JSON : {}) as Record<string, any>;
      const prevNotif = (cfg.notifications && typeof cfg.notifications === "object" ? cfg.notifications : {}) as Record<string, any>;
      const prevEvents = Array.isArray(prevNotif.customEvents) ? prevNotif.customEvents : [];
      const prevActivityLogs = Array.isArray(prevNotif.activityLogs) ? prevNotif.activityLogs : [];
      const newLogEntry = {
        id: `log-${Date.now()}`,
        title: asDraft ? `Draft Event: ${form.eventName.trim()}` : `Created Event: ${form.eventName.trim()}`,
        message: `Saved event "${form.eventName.trim()}" (${form.category || "System & Compliance"}) for tenant "${selectedTenant}"`,
        channel: form.channels.join(", ") || "In-App",
        status: asDraft ? "Draft" : "Active",
        created_at: new Date().toISOString(),
      };
      await platformConfigApi.saveSystemParameterSetting({
        ...(sysRes?.id ? { id: sysRes.id } : {}),
        ...(selectedTenantId ? { Tenant_Id: selectedTenantId } : {}),
        Config_JSON: {
          ...cfg,
          notifications: {
            ...prevNotif,
            activityLogs: [newLogEntry, ...prevActivityLogs].slice(0, 100),
            customEvents: [
              {
                ...form,
                category: form.category || "System & Compliance",
                appliesToModule,
                triggerScope,
                conditions,
                conditionGroups,
                actionType,
                recipientMode,
                recipientValues,
                subject,
                messageBody,
                actionLink,
                sendOnce,
                enableReminder,
                addToHistory,
                tenant: selectedTenant,
                isDraft: asDraft,
              },
              ...prevEvents,
            ],
          },
        },
      });
      toast.success(
        asDraft
          ? `Saved "${form.eventName}" as draft in database`
          : `Created event "${form.eventName}" in database`
      );
      router.push("/notification-setting");
    } catch (err: any) {
      toast.error(err?.message || "Failed to create notification event");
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
              <span>Notification Setting</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-[#6222cc] dark:text-purple-400">Create Event</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Define a system event, set trigger conditions and configure the notification to be sent.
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

        {/* Stepper Header */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => (step > 1 ? setStep(step - 1) : router.push("/notification-setting"))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
              <Zap className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold">Create Event</h1>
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

        {/* STEP 1: Event Details */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 text-xs">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-6 space-y-3">
              <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                <FileText className="h-4 w-4 text-[#6222cc]" />
                1. Event Details
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium">Event Name *</label>
                  <input
                    type="text"
                    value={form.eventName}
                    onChange={(e) => setForm({ ...form, eventName: e.target.value })}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Category *</label>
                  <EditableComboSelect
                    value={form.category}
                    options={categoryOptions}
                    onChange={(val) => setForm({ ...form, category: val })}
                    placeholder="Type or select category"
                  />
                </div>
              </div>
              <div className="flex gap-6 pt-1">
                {(["System Event", "Custom Event"] as const).map((t) => (
                  <label key={t} className="inline-flex items-center gap-1.5">
                    <input
                      type="radio"
                      name="eventType"
                      checked={form.eventType === t}
                      onChange={() => setForm({ ...form, eventType: t })}
                      className="accent-[#6222cc]"
                    />
                    {t}
                  </label>
                ))}
              </div>
              <div>
                <label className="mb-1 block font-medium">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background p-2.5"
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="font-medium">Status</span>
                <ToggleSwitch
                  checked={form.status === "Active"}
                  onCheckedChange={(v) => setForm({ ...form, status: v ? "Active" : "Inactive" })}
                />
                <span className="font-medium text-emerald-600">{form.status}</span>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-6 space-y-3">
              <h2 className="flex items-center gap-1.5 border-b border-border pb-2 text-sm font-semibold">
                <Eye className="h-4 w-4 text-[#6222cc]" />
                Template Preview
              </h2>
              <div className="rounded-xl border border-border bg-background p-4 space-y-2.5">
                <p className="font-bold text-sm text-[#6222cc]">Pegatto™</p>
                <p className="text-sm font-semibold">{form.template}</p>
                <p className="text-muted-foreground whitespace-pre-line">
                  {messageBody}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Trigger Condition (Screenshot 1) */}
        {step === 2 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 text-xs">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-5 space-y-3">
              <div className="border-b border-border pb-2">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Zap className="h-4 w-4 text-[#6222cc]" />
                  Trigger Setup
                </h2>
                <p className="text-[11px] text-muted-foreground">Choose what will trigger this event.</p>
              </div>

              <div>
                <label className="mb-1.5 block font-medium">Trigger Type *</label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: "Time Based (Scheduled)", icon: CalendarClock },
                    { label: "Data/Action Based (Record Event)", icon: Database },
                    { label: "Workflow Based (Status Change)", icon: GitBranch },
                    { label: "System Based (Platform Event)", icon: Settings },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = form.triggerType === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setForm({ ...form, triggerType: item.label })}
                        className={`flex flex-col items-center rounded-xl border p-2.5 text-center ${
                          active
                            ? "border-[#6222cc] bg-[#6222cc]/8 text-[#6222cc]"
                            : "border-border bg-background text-muted-foreground hover:bg-muted/40"
                        }`}
                      >
                        <Icon className="mb-1 h-4 w-4" />
                        <span className="text-[11px] font-medium leading-tight">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium">Trigger Event *</label>
                <EditableComboSelect
                  value={form.whenToTrigger}
                  options={triggerEventOptions}
                  onChange={(val) => setForm({ ...form, whenToTrigger: val })}
                  placeholder="Type or select trigger event"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium">Applies To Module *</label>
                <EditableComboSelect
                  value={appliesToModule}
                  options={moduleOptions}
                  onChange={setAppliesToModule}
                  placeholder="Type or select module"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-medium">Trigger Scope *</label>
                <div className="space-y-1.5">
                  {["All Tenants", "Specific Tenants", "Specific Plans", "Specific Users"].map(
                    (scope) => (
                      <label key={scope} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={triggerScope === scope}
                          onChange={() => setTriggerScope(scope)}
                          className="accent-[#6222cc]"
                        />
                        <span>{scope}</span>
                      </label>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                      <Filter className="h-4 w-4 text-[#6222cc]" />
                      Trigger Condition Builder
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Define the conditions under which this event should trigger.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConditions((prev) => [
                        ...prev,
                        {
                          id: `c-${Date.now()}`,
                          field: "Subscription Status",
                          operator: "Equals",
                          value: "Active",
                          logical: "AND",
                        },
                      ])
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-3 font-medium hover:bg-muted"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#6222cc]" />
                    Add Condition
                  </button>
                </div>

                <div className="space-y-2">
                  {conditions.map((c, idx) => (
                    <div key={c.id} className="grid grid-cols-12 items-center gap-2">
                      <span className="col-span-1 text-center text-muted-foreground">{idx + 1}</span>
                      <div className="col-span-3">
                        <EditableComboSelect
                          value={c.field}
                          options={["Subscription Status", "Days to Expiry", "Auto Renewal", "Tenant Status", "Plan Tier"]}
                          onChange={(val) =>
                            setConditions((prev) =>
                              prev.map((row) => (row.id === c.id ? { ...row, field: val } : row))
                            )
                          }
                          placeholder="Field"
                        />
                      </div>
                      <div className="col-span-3">
                        <EditableComboSelect
                          value={c.operator}
                          options={["Equals", "Not Equals", "Less Than or Equal To", "Greater Than", "Contains"]}
                          onChange={(val) =>
                            setConditions((prev) =>
                              prev.map((row) => (row.id === c.id ? { ...row, operator: val } : row))
                            )
                          }
                          placeholder="Operator"
                        />
                      </div>
                      <input
                        type="text"
                        value={c.value}
                        onChange={(e) =>
                          setConditions((prev) =>
                            prev.map((row) =>
                              row.id === c.id ? { ...row, value: e.target.value } : row
                            )
                          )
                        }
                        className="col-span-2 h-9 rounded-lg border border-border bg-background px-2"
                      />
                      <div className="col-span-2">
                        <EditableComboSelect
                          value={c.logical}
                          options={["AND", "OR", "--"]}
                          onChange={(val) =>
                            setConditions((prev) =>
                              prev.map((row) =>
                                row.id === c.id
                                  ? { ...row, logical: (val === "--" ? "" : val) as TriggerRuleRow["logical"] }
                                  : row
                              )
                            )
                          }
                          placeholder="Logic"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConditions((prev) => prev.filter((row) => row.id !== c.id))
                        }
                        className="col-span-1 flex justify-center text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {conditionGroups.map((grp, gIdx) => (
                  <div key={grp.id} className="rounded-lg border border-dashed border-[#6222cc]/40 bg-[#6222cc]/5 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#6222cc]">Group {gIdx + 1} ({grp.logic})</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setConditionGroups((prev) =>
                              prev.map((g) =>
                                g.id === grp.id
                                  ? {
                                      ...g,
                                      rows: [
                                        ...g.rows,
                                        { id: `gr-${Date.now()}`, field: "Tenant Status", operator: "Equals", value: "Active", logical: "" },
                                      ],
                                    }
                                  : g
                              )
                            )
                          }
                          className="rounded border border-border bg-background px-2 py-0.5 text-[11px] hover:bg-muted"
                        >
                          + Row
                        </button>
                        <button
                          type="button"
                          onClick={() => setConditionGroups((prev) => prev.filter((g) => g.id !== grp.id))}
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {grp.rows.map((gr) => (
                      <div key={gr.id} className="grid grid-cols-12 items-center gap-2">
                        <input
                          type="text"
                          value={gr.field}
                          onChange={(e) =>
                            setConditionGroups((prev) =>
                              prev.map((g) =>
                                g.id === grp.id
                                  ? { ...g, rows: g.rows.map((r) => (r.id === gr.id ? { ...r, field: e.target.value } : r)) }
                                  : g
                              )
                            )
                          }
                          placeholder="Field"
                          className="col-span-4 h-8 rounded border border-border bg-background px-2"
                        />
                        <input
                          type="text"
                          value={gr.operator}
                          onChange={(e) =>
                            setConditionGroups((prev) =>
                              prev.map((g) =>
                                g.id === grp.id
                                  ? { ...g, rows: g.rows.map((r) => (r.id === gr.id ? { ...r, operator: e.target.value } : r)) }
                                  : g
                              )
                            )
                          }
                          placeholder="Operator"
                          className="col-span-4 h-8 rounded border border-border bg-background px-2"
                        />
                        <input
                          type="text"
                          value={gr.value}
                          onChange={(e) =>
                            setConditionGroups((prev) =>
                              prev.map((g) =>
                                g.id === grp.id
                                  ? { ...g, rows: g.rows.map((r) => (r.id === gr.id ? { ...r, value: e.target.value } : r)) }
                                  : g
                              )
                            )
                          }
                          placeholder="Value"
                          className="col-span-3 h-8 rounded border border-border bg-background px-2"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setConditionGroups((prev) =>
                              prev.map((g) =>
                                g.id === grp.id ? { ...g, rows: g.rows.filter((r) => r.id !== gr.id) } : g
                              )
                            )
                          }
                          className="col-span-1 flex justify-center text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ))}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConditionGroups((prev) => [
                        ...prev,
                        {
                          id: `grp-${Date.now()}`,
                          logic: "OR",
                          rows: [{ id: `gr-${Date.now()}`, field: "Tenant Status", operator: "Equals", value: "Active", logical: "" }],
                        },
                      ]);
                      toast.success("Added condition group");
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-3 font-medium hover:bg-muted"
                  >
                    + Add Group ( )
                  </button>
                  <span className="text-[11px] text-muted-foreground">
                    Condition: ({conditions.map((_, i) => i + 1).join(" AND ")})
                    {conditionGroups.length > 0 && ` OR (${conditionGroups.length} group)`}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Eye className="h-4 w-4 text-[#6222cc]" />
                  Condition Preview
                </h2>
                <div className="rounded-lg bg-muted/30 p-3">
                  Trigger this event when:{" "}
                  <strong>
                    {conditions
                      .map((c) => `${c.field} is ${c.value}`)
                      .join(" AND ")}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Notification Action (Screenshot 2) */}
        {step === 3 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 text-xs">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-5 space-y-3">
              <div className="border-b border-border pb-2">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Bell className="h-4 w-4 text-[#6222cc]" />
                  Notification Action Setup
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Configure how and what notification will be sent when the trigger condition is met.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block font-medium">Action Type *</label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {[
                    { label: "Send Notification", icon: Mail },
                    { label: "Create Task", icon: ClipboardList },
                    { label: "Update Record", icon: Pencil },
                    { label: "Call Webhook", icon: Webhook },
                    { label: "Run Workflow", icon: Workflow },
                  ].map((a) => {
                    const Icon = a.icon;
                    const active = actionType === a.label;
                    return (
                      <button
                        key={a.label}
                        type="button"
                        onClick={() => setActionType(a.label)}
                        className={`flex flex-col items-center rounded-xl border p-2 text-center ${
                          active
                            ? "border-[#6222cc] bg-[#6222cc]/8 text-[#6222cc]"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                      >
                        <Icon className="mb-1 h-4 w-4" />
                        <span className="text-[10px] font-medium leading-tight">{a.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-medium">Notification Channels *</label>
                <div className="flex flex-wrap gap-3">
                  {(["Email", "WhatsApp", "In-App", "SMS"] as const).map((ch) => (
                    <label key={ch} className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={form.channels.includes(ch)}
                        onChange={() => toggleChannel(ch)}
                        className="accent-[#6222cc]"
                      />
                      <span>{ch}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block font-medium">Recipients *</label>
                {(["Role Based", "User Based", "Dynamic", "Custom List"] as const).map((mode) => {
                  const opts =
                    mode === "Role Based"
                      ? roleOptions
                      : mode === "User Based"
                      ? userOptions
                      : mode === "Dynamic"
                      ? ["Record Owner", "Tenant Admin", "Assigned Manager"]
                      : [];
                  return (
                    <div key={mode} className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          name="recipientMode"
                          checked={recipientMode === mode}
                          onChange={() => setRecipientMode(mode)}
                          className="accent-[#6222cc]"
                        />
                        <span>{mode}</span>
                      </label>
                      <EditableComboSelect
                        value={recipientValues[mode] || ""}
                        options={opts}
                        onChange={(val) =>
                          setRecipientValues((prev) => ({ ...prev, [mode]: val }))
                        }
                        placeholder={`Type or select ${mode}...`}
                        className="w-52"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2 pt-1">
                <p className="font-semibold">Additional Options</p>
                <div className="flex items-center justify-between">
                  <span>Send only once per event</span>
                  <ToggleSwitch checked={sendOnce} onCheckedChange={setSendOnce} />
                </div>
                <div className="flex items-center justify-between">
                  <span>Enable reminder (if no action taken)</span>
                  <ToggleSwitch checked={enableReminder} onCheckedChange={setEnableReminder} />
                </div>
                <div className="flex items-center justify-between">
                  <span>Add to notification history &amp; audit log</span>
                  <ToggleSwitch checked={addToHistory} onCheckedChange={setAddToHistory} />
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                      <FileText className="h-4 w-4 text-[#6222cc]" />
                      Notification Content
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Define the message that will be sent to recipients.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push("/notification-setting")}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 font-medium hover:bg-muted"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#6222cc]" />
                    Create Template
                  </button>
                </div>

                <div>
                  <label className="mb-1 block font-medium">Subject *</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <label className="mb-1 block font-medium">Message *</label>
                    <textarea
                      rows={5}
                      value={messageBody}
                      onChange={(e) => setMessageBody(e.target.value)}
                      className="w-full rounded-lg border border-border bg-background p-2.5"
                    />
                  </div>
                  <div className="sm:col-span-4 rounded-lg border border-border bg-muted/20 p-2.5 space-y-2">
                    <p className="font-semibold">Insert Variable</p>
                    <div className="flex flex-wrap gap-1.5">
                      {variableChips.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setMessageBody((prev) => `${prev} ${v}`)}
                          className="rounded bg-[#6222cc]/10 px-2 py-0.5 font-mono text-[11px] text-[#6222cc] hover:bg-[#6222cc]/20"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-1 pt-1">
                      <input
                        type="text"
                        value={newVariable}
                        onChange={(e) => setNewVariable(e.target.value)}
                        placeholder="Add {{Var}}"
                        className="h-7 flex-1 rounded border border-border bg-background px-2 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const raw = newVariable.trim();
                          if (!raw) return;
                          const formatted = raw.startsWith("{{") ? raw : `{{${raw}}}`;
                          if (!variableChips.includes(formatted)) {
                            setVariableChips((prev) => [...prev, formatted]);
                          }
                          setNewVariable("");
                        }}
                        className="h-7 rounded bg-[#6222cc] px-2 text-[11px] text-white"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-medium">Action Link (Optional)</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6222cc]" />
                      <input
                        type="text"
                        value={actionLink}
                        onChange={(e) => setActionLink(e.target.value)}
                        className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(actionLink);
                        toast.success("Copied action link");
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-muted"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-2">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Eye className="h-4 w-4 text-[#6222cc]" />
                  Notification Preview
                </h2>
                <div className="rounded-xl border border-border bg-background p-4 space-y-2">
                  <p className="font-bold text-sm text-[#6222cc]">Pegatto™</p>
                  <p className="font-semibold">
                    {subject
                      .replace(/\{\{Days\}\}/g, String(form.durationValue))
                      .replace(/\{\{TenantName\}\}/g, selectedTenant)}
                  </p>
                  <p className="text-muted-foreground whitespace-pre-line">
                    {messageBody
                      .replace(/\{\{RecipientName\}\}/g, recipientValues[recipientMode] || "Admin")
                      .replace(/\{\{TenantName\}\}/g, selectedTenant)
                      .replace(/\{\{ProductName\}\}/g, appliesToModule)
                      .replace(/\{\{Days\}\}/g, String(form.durationValue))
                      .replace(/\{\{ExpiryDate\}\}/g, new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }))}
                  </p>
                  {actionLink.trim() && (
                    <button
                      type="button"
                      className="inline-flex h-8 items-center rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white"
                    >
                      Open Action Link
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Review & Create */}
        {step === 4 && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-sm font-semibold">Review &amp; Create Event</h2>
                <p className="text-muted-foreground">Verify event details, trigger conditions, and notification actions.</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-700">
                Ready to Create
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-border p-3 space-y-1">
                <p className="font-semibold text-[#6222cc]">1. Event Details</p>
                <p>Name: {form.eventName}</p>
                <p>Category: {form.category}</p>
                <p>Type: {form.eventType}</p>
              </div>
              <div className="rounded-lg border border-border p-3 space-y-1">
                <p className="font-semibold text-[#6222cc]">2. Trigger Condition</p>
                <p>Type: {form.triggerType}</p>
                <p>Scope: {triggerScope}</p>
                <p>Conditions: {conditions.length} rules</p>
              </div>
              <div className="rounded-lg border border-border p-3 space-y-1">
                <p className="font-semibold text-[#6222cc]">3. Notification Action</p>
                <p>Action: {actionType}</p>
                <p>Channels: {form.channels.join(", ")}</p>
                <p>Priority: {form.priority}</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <button
            type="button"
            onClick={() => router.push("/notification-setting")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
          >
            <X className="h-3.5 w-3.5" />
            <span>Cancel</span>
          </button>

          <div className="flex items-center gap-2.5">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSave(false)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Create Event</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium hover:bg-muted"
            >
              <Save className="h-3.5 w-3.5 text-[#6222cc]" />
              <span>Save as Draft</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
