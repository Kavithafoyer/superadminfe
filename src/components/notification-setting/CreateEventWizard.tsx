"use client";

import React, { useState } from "react";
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

export function CreateEventWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedTenant, setSelectedTenant] = useState("Foyer Technology Pvt. Ltd.");

  const [form, setForm] = useState<NotificationEventItem>({
    id: `evt-${Date.now()}`,
    eventName: "Subscription Expiry Reminder",
    category: "Subscription & Billing",
    eventType: "System Event",
    description: "Send reminder to tenant users before subscription expiry.",
    triggerType: "Data/Action Based (Record Event)",
    whenToTrigger: "Subscription Expiry",
    durationValue: 7,
    durationUnit: "Days",
    condition: "Trigger only for active subscriptions.",
    channels: ["Email", "WhatsApp", "In-App"],
    template: "Subscription Expiry Reminder",
    priority: "High",
    recipients: ["Tenant Admin", "Billing Contact"],
    status: "Active",
  });

  // Step 2: Trigger Condition Builder state (Screenshot 1)
  const [triggerScope, setTriggerScope] = useState("All Tenants");
  const [appliesToModule, setAppliesToModule] = useState("Subscription & Billing");
  const [conditions, setConditions] = useState<TriggerRuleRow[]>([
    { id: "c-1", field: "Subscription Status", operator: "Equals", value: "Active", logical: "AND" },
    { id: "c-2", field: "Days to Expiry", operator: "Less Than or Equal To", value: "7", logical: "AND" },
    { id: "c-3", field: "Auto Renewal", operator: "Equals", value: "No", logical: "" },
  ]);

  // Step 3: Notification Action state (Screenshot 2)
  const [actionType, setActionType] = useState("Send Notification");
  const [recipientMode, setRecipientMode] = useState<"Role Based" | "User Based" | "Dynamic" | "Custom List">("Role Based");
  const [sendOnce, setSendOnce] = useState(true);
  const [enableReminder, setEnableReminder] = useState(false);
  const [addToHistory, setAddToHistory] = useState(true);
  const [subject, setSubject] = useState("Your Pegatto subscription will expire in {{Days}} days");
  const [messageBody, setMessageBody] = useState(
    'Dear {{RecipientName}},\n\nYour {{ProductName}} subscription for tenant "{{TenantName}}" will expire on {{ExpiryDate}} (in {{Days}} days). Please renew it to continue uninterrupted access to all features.\n\n[Renew Now]'
  );
  const [actionLink, setActionLink] = useState("https://app.pegatto.in/renew");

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
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="h-9 w-full rounded-lg border border-border bg-background px-3"
                  >
                    {EVENT_CATEGORIES.filter((c) => c.name !== "All Events").map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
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
                <select
                  value={form.whenToTrigger}
                  onChange={(e) => setForm({ ...form, whenToTrigger: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                >
                  <option value="Subscription Expiry">Subscription Expiry</option>
                  <option value="User Created">User Created</option>
                  <option value="Tenant Approved">Tenant Approved</option>
                  <option value="Payment Failed">Payment Failed</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium">Applies To Module *</label>
                <select
                  value={appliesToModule}
                  onChange={(e) => setAppliesToModule(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                >
                  <option value="Subscription & Billing">Subscription &amp; Billing</option>
                  <option value="Tenant Management">Tenant Management</option>
                  <option value="User & Access">User &amp; Access</option>
                </select>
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
                      <select
                        value={c.field}
                        onChange={(e) =>
                          setConditions((prev) =>
                            prev.map((row) =>
                              row.id === c.id ? { ...row, field: e.target.value } : row
                            )
                          )
                        }
                        className="col-span-3 h-8 rounded border border-border bg-background px-2"
                      >
                        <option value="Subscription Status">Subscription Status</option>
                        <option value="Days to Expiry">Days to Expiry</option>
                        <option value="Auto Renewal">Auto Renewal</option>
                      </select>
                      <select
                        value={c.operator}
                        onChange={(e) =>
                          setConditions((prev) =>
                            prev.map((row) =>
                              row.id === c.id ? { ...row, operator: e.target.value } : row
                            )
                          )
                        }
                        className="col-span-3 h-8 rounded border border-border bg-background px-2"
                      >
                        <option value="Equals">Equals</option>
                        <option value="Less Than or Equal To">Less Than or Equal To</option>
                        <option value="Not Equals">Not Equals</option>
                      </select>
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
                        className="col-span-2 h-8 rounded border border-border bg-background px-2"
                      />
                      <select
                        value={c.logical}
                        onChange={(e) =>
                          setConditions((prev) =>
                            prev.map((row) =>
                              row.id === c.id
                                ? { ...row, logical: e.target.value as TriggerRuleRow["logical"] }
                                : row
                            )
                          )
                        }
                        className="col-span-2 h-8 rounded border border-border bg-background px-2"
                      >
                        <option value="AND">AND</option>
                        <option value="OR">OR</option>
                        <option value="">--</option>
                      </select>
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

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => toast.info("Added condition group")}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-3 font-medium hover:bg-muted"
                  >
                    + Add Group ( )
                  </button>
                  <span className="text-[11px] text-muted-foreground">
                    Condition: ({conditions.map((_, i) => i + 1).join(" AND ")})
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
                {(["Role Based", "User Based", "Dynamic", "Custom List"] as const).map((mode) => (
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
                    <input
                      type="text"
                      defaultValue={mode === "Role Based" ? "Tenant Admin, Billing Contact" : ""}
                      placeholder={`Select ${mode}...`}
                      className="h-8 w-52 rounded border border-border bg-background px-2.5"
                    />
                  </div>
                ))}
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
                  <div className="sm:col-span-4 rounded-lg border border-border bg-muted/20 p-2.5 space-y-1.5">
                    <p className="font-semibold">Insert Variable</p>
                    <div className="flex flex-wrap gap-1.5">
                      {VARIABLE_CHIPS.map((v) => (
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
                    {subject.replace("{{Days}}", String(form.durationValue))}
                  </p>
                  <p className="text-muted-foreground">
                    Dear John,
                    <br />
                    Your Pegatto Education subscription for tenant &quot;ABC School&quot; will expire on 09 Dec 2026 (in {form.durationValue} days). Please renew it to continue uninterrupted access to all features.
                  </p>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white"
                  >
                    Renew Now
                  </button>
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
