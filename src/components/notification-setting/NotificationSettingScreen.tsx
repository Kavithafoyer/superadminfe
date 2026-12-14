"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FileText,
  Folder,
  History,
  Layers,
  Mail,
  MessageCircle,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  Share2,
  Sliders,
  Smartphone,
  Trash2,
  Users,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { ToggleSwitch } from "@/components/branding-ui/sharedControls";
import { usePlatformTenants } from "@/hooks/usePlatformTenants";
import { platformConfigApi } from "@/service/api/platformConfigApi";

export const NOTIFICATION_EVENTS_KEY = "pegatto_notification_events_v1";

export interface NotificationEventItem {
  id: string;
  eventName: string;
  category: string;
  eventType: "System Event" | "Custom Event";
  description: string;
  triggerType: string;
  whenToTrigger: string;
  durationValue: number;
  durationUnit: "Days" | "Hours" | "Minutes";
  condition: string;
  channels: Array<"Email" | "WhatsApp" | "In-App" | "SMS">;
  template: string;
  priority: "High" | "Medium" | "Low";
  recipients: string[];
  status: "Active" | "Inactive";
}

interface TemplateItem {
  id: string;
  name: string;
  category: string;
  channels: Array<"Email" | "WhatsApp" | "SMS" | "In-App">;
  subject: string;
  body: string;
  variables: string[];
  status: "Active" | "Inactive";
  lastUpdated: string;
}

export const EVENT_CATEGORIES = [
  { name: "All Events", count: 68 },
  { name: "User & Access", count: 10 },
  { name: "Tenant Management", count: 8 },
  { name: "Subscription & Billing", count: 10 },
  { name: "Implementation & Projects", count: 8 },
  { name: "Support & Tickets", count: 7 },
  { name: "System & Compliance", count: 6 },
  { name: "Data & Retention", count: 5 },
  { name: "Integration & API", count: 6 },
  { name: "Product & Add-ons", count: 8 },
];

const TEMPLATE_CATEGORIES = [
  { name: "All Templates", count: 42 },
  { name: "Tenant & User Management", count: 8 },
  { name: "Subscription & Billing", count: 6 },
  { name: "Implementation & Projects", count: 5 },
  { name: "Support & Tickets", count: 7 },
  { name: "System Alerts & Compliance", count: 6 },
  { name: "Reports & Summaries", count: 4 },
  { name: "Custom Templates", count: 6 },
];

const INITIAL_TEMPLATES: TemplateItem[] = [
  {
    id: "tpl-1",
    name: "Tenant Welcome",
    category: "Tenant & User Management",
    channels: ["Email", "WhatsApp", "In-App"],
    subject: "Welcome to Pegatto - Your Tenant is Ready",
    body: "Hi {{AdminName}}, Your tenant {{TenantName}} has been successfully created on Pegatto. You can now invite users, assign roles and configure your settings.",
    variables: ["{{AdminName}}", "{{TenantName}}", "{{LoginURL}}"],
    status: "Active",
    lastUpdated: "02 Dec 2026, 11:20 AM by Admin",
  },
  {
    id: "tpl-2",
    name: "User Activation",
    category: "Tenant & User Management",
    channels: ["Email", "In-App"],
    subject: "Your Pegatto Account is Activated",
    body: "Hi {{UserName}}, Your Pegatto user account is now active. Sign in to get started.",
    variables: ["{{UserName}}", "{{LoginURL}}"],
    status: "Active",
    lastUpdated: "01 Dec 2026, 04:15 PM by Admin",
  },
  {
    id: "tpl-3",
    name: "Subscription Renewal",
    category: "Subscription & Billing",
    channels: ["Email", "WhatsApp", "SMS"],
    subject: "Your Subscription Renewal is Due",
    body: "Dear {{UserName}}, Your subscription for {{ProductName}} (Tenant: {{TenantName}}) will expire on {{ExpiryDate}}. Please renew to continue uninterrupted access.",
    variables: ["{{UserName}}", "{{ProductName}}", "{{TenantName}}", "{{ExpiryDate}}"],
    status: "Active",
    lastUpdated: "02 Dec 2026, 09:40 AM by Admin",
  },
  {
    id: "tpl-4",
    name: "Payment Successful",
    category: "Subscription & Billing",
    channels: ["Email", "WhatsApp"],
    subject: "Payment Received - Thank You",
    body: "Dear {{BillingContact}}, We received your payment for {{InvoiceNo}}.",
    variables: ["{{BillingContact}}", "{{InvoiceNo}}"],
    status: "Active",
    lastUpdated: "30 Nov 2026, 02:10 PM by Admin",
  },
  {
    id: "tpl-5",
    name: "Ticket Assigned",
    category: "Support & Tickets",
    channels: ["Email", "WhatsApp", "In-App"],
    subject: "Support Ticket Assigned - #{{TicketNo}}",
    body: "Ticket #{{TicketNo}} has been assigned to {{AgentName}}.",
    variables: ["{{TicketNo}}", "{{AgentName}}"],
    status: "Active",
    lastUpdated: "29 Nov 2026, 06:00 PM by Admin",
  },
];

export const INITIAL_EVENTS: NotificationEventItem[] = [
  {
    id: "evt-1",
    eventName: "User Created",
    category: "User & Access",
    eventType: "System Event",
    description: "Notify new user when an account is provisioned.",
    triggerType: "Event Based (Immediate)",
    whenToTrigger: "When a new user is created",
    durationValue: 0,
    durationUnit: "Minutes",
    condition: "Active users only",
    channels: ["Email", "In-App"],
    template: "Welcome User",
    priority: "Medium",
    recipients: ["New User", "Tenant Admin"],
    status: "Active",
  },
  {
    id: "evt-2",
    eventName: "Tenant Approved",
    category: "Tenant Management",
    eventType: "System Event",
    description: "Send onboarding confirmation when a tenant is approved.",
    triggerType: "Event Based (Immediate)",
    whenToTrigger: "When a tenant is approved",
    durationValue: 0,
    durationUnit: "Minutes",
    condition: "",
    channels: ["Email", "WhatsApp", "In-App"],
    template: "Tenant Approved Confirmation",
    priority: "High",
    recipients: ["Primary Admin"],
    status: "Active",
  },
  {
    id: "evt-3",
    eventName: "Subscription Expiry Reminder",
    category: "Subscription & Billing",
    eventType: "System Event",
    description: "Send reminder to tenant users before subscription expiry.",
    triggerType: "Time Based (Scheduled)",
    whenToTrigger: "Before expiry",
    durationValue: 7,
    durationUnit: "Days",
    condition: "Trigger only for active subscriptions.",
    channels: ["Email", "WhatsApp", "In-App"],
    template: "Subscription Expiry Reminder",
    priority: "High",
    recipients: ["Tenant Admin", "Billing Contact"],
    status: "Active",
  },
  {
    id: "evt-4",
    eventName: "Payment Successful",
    category: "Subscription & Billing",
    eventType: "System Event",
    description: "Send invoice receipt on successful payment.",
    triggerType: "Event Based (Immediate)",
    whenToTrigger: "On successful payment",
    durationValue: 0,
    durationUnit: "Minutes",
    condition: "",
    channels: ["Email"],
    template: "Payment Receipt",
    priority: "Medium",
    recipients: ["Billing Contact"],
    status: "Active",
  },
];

type MainTab =
  | "general"
  | "templates"
  | "events"
  | "channels"
  | "delivery"
  | "logs";

export function NotificationSettingScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MainTab>("general");
  const { tenants: tenantList, selectedTenant, setSelectedTenant } = usePlatformTenants();
  const [events, setEvents] = useState<NotificationEventItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All Events");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<NotificationEventItem | null>(null);

  // General Settings states (Screenshot 3)
  const [prefs, setPrefs] = useState({
    enableNotifications: true,
    allowTenantOverrides: true,
    enableInApp: true,
    realtimeWebPwa: true,
    retentionDays: 90,
    retentionUnit: "Days",
  });
  const [channelsState, setChannelsState] = useState([
    { name: "Email", enabled: true, status: "Configured" },
    { name: "WhatsApp", enabled: true, status: "Configured" },
    { name: "SMS", enabled: false, status: "Not Configured" },
    { name: "In-App (Bell)", enabled: true, status: "Configured" },
    { name: "Push (Mobile)", enabled: true, status: "Configured" },
  ]);
  const [defaultRecipients, setDefaultRecipients] = useState([
    { label: "Platform Admins", checked: true },
    { label: "Tenant Admins", checked: true },
    { label: "Product Admins", checked: true },
    { label: "Implementation Partners", checked: false },
    { label: "Users (All or by Role)", checked: true },
  ]);
  const [notifTypes, setNotifTypes] = useState([
    { name: "Tenant & User Management", email: true, wa: true, sms: false, inApp: true, push: true, status: "Active" },
    { name: "Subscription & Billing", email: true, wa: true, sms: false, inApp: true, push: true, status: "Active" },
    { name: "Implementation & Projects", email: true, wa: false, sms: false, inApp: true, push: true, status: "Active" },
    { name: "Support & Tickets", email: true, wa: true, sms: true, inApp: true, push: true, status: "Active" },
    { name: "System Alerts & Compliance", email: true, wa: false, sms: false, inApp: true, push: true, status: "Active" },
    { name: "Reports & Summaries", email: true, wa: false, sms: false, inApp: true, push: false, status: "Active" },
  ]);

  // Templates states (Screenshot 4)
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [selectedTplCat, setSelectedTplCat] = useState("All Templates");
  const [tplSearch, setTplSearch] = useState("");
  const [selectedTpl, setSelectedTpl] = useState<TemplateItem | null>(null);
  const [previewChannel, setPreviewChannel] = useState<"Email" | "WhatsApp" | "SMS" | "In-App">("Email");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getNotificationEvents();
        if (!active) return;
        const list = Array.isArray(res) ? res : (res?.results || res?.data || []);
        const mapped: NotificationEventItem[] = list.map((ev: any, idx: number) => ({
          id: String(ev.id ?? ev.event_code ?? idx),
          eventName: ev.event_name || ev.event_code || `Event ${idx + 1}`,
          category: ev.app_name || "System & Compliance",
          eventType: "System Event",
          description: `${ev.event_name || ev.event_code} (${ev.model_name || "Platform"})`,
          triggerType: "Instant",
          whenToTrigger: ev.model_name || "Immediately on event",
          durationValue: 0,
          durationUnit: "Minutes",
          condition: "Always",
          channels: ["Email", "In-App"],
          template: "Default Template",
          priority: "Medium",
          recipients: ["Super Admin"],
          status: ev.is_active === false ? "Inactive" : "Active",
        }));
        if (mapped.length > 0) setEvents(mapped);
      } catch (err) {
        console.error("Failed to load notification events:", err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const dynamicEventCategories = useMemo(
    () =>
      EVENT_CATEGORIES.map((cat) => ({
        name: cat.name,
        count:
          cat.name === "All Events"
            ? events.length
            : events.filter((e) => e.category === cat.name).length,
      })),
    [events]
  );

  const dynamicTemplateCategories = useMemo(
    () =>
      TEMPLATE_CATEGORIES.map((cat) => ({
        name: cat.name,
        count:
          cat.name === "All Templates"
            ? templates.length
            : templates.filter((t) => t.category === cat.name).length,
      })),
    [templates]
  );

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      const matchesCat =
        selectedCategory === "All Events" || e.category === selectedCategory;
      const matchesQ =
        !q ||
        e.eventName.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.whenToTrigger.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [events, selectedCategory, search]);

  const filteredTemplates = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    return templates.filter((t) => {
      const matchesCat =
        selectedTplCat === "All Templates" || t.category === selectedTplCat;
      const matchesQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [templates, selectedTplCat, tplSearch]);

  const persistEvents = (next: NotificationEventItem[]) => {
    setEvents(next);
  };

  const handleSaveEditing = async () => {
    if (!editing) return;
    const isNumericId = /^\d+$/.test(String(editing.id));
    try {
      if (isNumericId) {
        await platformConfigApi.updateNotificationEvent(editing.id, {
          event_name: editing.eventName,
          app_name: editing.category,
          model_name: editing.whenToTrigger || "Platform",
          is_active: editing.status === "Active",
        });
      } else {
        await platformConfigApi.createNotificationEvent({
          event_code: editing.eventName.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
          event_name: editing.eventName,
          app_name: editing.category,
          model_name: editing.whenToTrigger || "Platform",
          is_active: editing.status === "Active",
        });
      }
      const exists = events.some((e) => e.id === editing.id);
      const next = exists
        ? events.map((e) => (e.id === editing.id ? editing : e))
        : [...events, editing];
      persistEvents(next);
      toast.success(`Saved event "${editing.eventName}" to database`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save notification event");
    }
  };

  const toggleChannel = (ch: NotificationEventItem["channels"][number]) => {
    setEditing((prev) =>
      prev
        ? {
            ...prev,
            channels: prev.channels.includes(ch)
              ? prev.channels.filter((c) => c !== ch)
              : [...prev.channels, ch],
          }
        : null
    );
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
              <span className="text-[#6222cc] dark:text-purple-400">Notification Setting</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Configure notification preferences, channels, templates and delivery rules for platform, tenant and user communications.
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

        {/* Title */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc]">
            <Bell className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold">Notification Setting</h1>
        </div>

        {/* 6-Tab Strip */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1.5 shadow-sm">
          {[
            { id: "general", label: "General Settings", icon: Settings },
            { id: "templates", label: "Templates", icon: FileText },
            { id: "events", label: "Events & Triggers", icon: Zap },
            { id: "channels", label: "Channel Configuration", icon: Share2 },
            { id: "delivery", label: "Delivery Rules", icon: Sliders },
            { id: "logs", label: "Logs & History", icon: History },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as MainTab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#6222cc] text-white shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: General Settings (Screenshot 3) */}
        {activeTab === "general" && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-4 space-y-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Settings className="h-4 w-4 text-[#6222cc]" />
                    Notification Preferences
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Set default notification behavior for the platform.
                  </p>
                </div>
                <div className="space-y-2.5">
                  {[
                    { key: "enableNotifications", label: "Enable Notifications" },
                    { key: "allowTenantOverrides", label: "Allow Tenant Overrides" },
                    { key: "enableInApp", label: "Enable In-App Notifications" },
                    { key: "realtimeWebPwa", label: "Real-time Notifications (Web/PWA)" },
                  ].map((row) => (
                    <div key={row.key} className="flex items-center justify-between">
                      <span>{row.label}</span>
                      <ToggleSwitch
                        checked={prefs[row.key as keyof typeof prefs] as boolean}
                        onCheckedChange={(v) => setPrefs({ ...prefs, [row.key]: v })}
                      />
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span>Notification Retention</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={prefs.retentionDays}
                        onChange={(e) =>
                          setPrefs({ ...prefs, retentionDays: Number(e.target.value) || 90 })
                        }
                        className="h-8 w-16 rounded border border-border bg-background px-2 text-center"
                      />
                      <select
                        value={prefs.retentionUnit}
                        onChange={(e) => setPrefs({ ...prefs, retentionUnit: e.target.value })}
                        className="h-8 rounded border border-border bg-background px-2"
                      >
                        <option value="Days">Days</option>
                        <option value="Months">Months</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-5 space-y-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Share2 className="h-4 w-4 text-[#6222cc]" />
                    Notification Channels
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Choose and configure the notification delivery channels.
                  </p>
                </div>
                <div className="space-y-2">
                  {channelsState.map((ch, idx) => (
                    <div key={ch.name} className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={ch.enabled}
                          onChange={() =>
                            setChannelsState((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, enabled: !item.enabled } : item
                              )
                            )
                          }
                          className="accent-[#6222cc]"
                        />
                        {ch.name}
                      </label>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            ch.status === "Configured"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {ch.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab("channels")}
                          className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] hover:bg-muted"
                        >
                          <Settings className="h-3 w-3 text-[#6222cc]" />
                          Configure
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-3 space-y-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Users className="h-4 w-4 text-[#6222cc]" />
                    Default Recipients
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Set who should receive notifications by default.
                  </p>
                </div>
                <div className="space-y-2.5">
                  {defaultRecipients.map((r, i) => (
                    <label key={r.label} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={r.checked}
                        onChange={() =>
                          setDefaultRecipients((prev) =>
                            prev.map((item, idx) =>
                              idx === i ? { ...item, checked: !item.checked } : item
                            )
                          )
                        }
                        className="accent-[#6222cc]"
                      />
                      <span>{r.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-7 space-y-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Mail className="h-4 w-4 text-[#6222cc]" />
                    Notification Types
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Manage platform notification categories.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                        <th className="p-2">Notification Type</th>
                        <th className="p-2 text-center">Email</th>
                        <th className="p-2 text-center">WhatsApp</th>
                        <th className="p-2 text-center">SMS</th>
                        <th className="p-2 text-center">In-App</th>
                        <th className="p-2 text-center">Push</th>
                        <th className="p-2">Status</th>
                        <th className="p-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {notifTypes.map((row, idx) => (
                        <tr key={row.name}>
                          <td className="p-2 font-medium">{row.name}</td>
                          {(["email", "wa", "sms", "inApp", "push"] as const).map((k) => (
                            <td key={k} className="p-2 text-center">
                              <input
                                type="checkbox"
                                checked={row[k]}
                                onChange={() =>
                                  setNotifTypes((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, [k]: !item[k] } : item
                                    )
                                  )
                                }
                                className="accent-[#6222cc]"
                              />
                            </td>
                          ))}
                          <td className="p-2">
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              {row.status}
                            </span>
                          </td>
                          <td className="p-2">
                            <button
                              type="button"
                              onClick={() => setActiveTab("templates")}
                              className="text-[#6222cc] hover:underline"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                      <FileText className="h-4 w-4 text-[#6222cc]" />
                      Template Preview
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Preview and manage notification templates.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("templates")}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3 text-[#6222cc]" />
                    Edit Template
                  </button>
                </div>
                <p className="font-semibold">Subscription Renewal Reminder</p>
                <p className="text-muted-foreground">
                  <strong>Subject:</strong> Your Pegatto subscription is due for renewal
                </p>
                <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                  <p>
                    Dear {"{{UserName}}"},
                    <br />
                    Your subscription for {"{{ProductName}}"} (Tenant: {"{{TenantName}}"}) will expire on {"{{ExpiryDate}}"}. Please renew to continue uninterrupted access.
                  </p>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center rounded-lg bg-[#6222cc] px-3.5 text-xs font-medium text-white"
                  >
                    Renew Now
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => toast.success("Saved notification general settings")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white shadow-sm hover:bg-[#521bb0]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: Templates (Screenshot 4) */}
        {activeTab === "templates" && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 text-xs">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-3 space-y-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Template Categories
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Organize and manage notification templates.
                </p>
              </div>
              <div className="space-y-1">
                {dynamicTemplateCategories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedTplCat(cat.name)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 font-medium ${
                      selectedTplCat === cat.name
                        ? "bg-[#6222cc]/10 text-[#6222cc]"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Folder className="h-3.5 w-3.5" />
                      {cat.name}
                    </span>
                    <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                      {cat.count}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => toast.info("Create Category dialog")}
                className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-border font-medium hover:bg-muted"
              >
                <Plus className="h-3.5 w-3.5 text-[#6222cc]" />
                Create Category
              </button>
            </div>

            <div className="space-y-4 xl:col-span-9">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                      <Mail className="h-4 w-4 text-[#6222cc]" />
                      Notification Templates
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Create, edit and manage templates for email, WhatsApp, SMS and in-app notifications.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative min-w-[220px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <input
                        type="text"
                        value={tplSearch}
                        onChange={(e) => setTplSearch(e.target.value)}
                        placeholder="Search template (name, subject, category)..."
                        className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const created: TemplateItem = {
                          id: `tpl-${Date.now()}`,
                          name: `Custom Template ${templates.length + 1}`,
                          category: "Custom Templates",
                          channels: ["Email", "In-App"],
                          subject: "Custom Notification Subject",
                          body: "Hello {{UserName}}, this is a custom notification.",
                          variables: ["{{UserName}}"],
                          status: "Active",
                          lastUpdated: "Just now",
                        };
                        setTemplates((prev) => [created, ...prev]);
                        setSelectedTpl(created);
                        toast.success(`Created "${created.name}"`);
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#6222cc] px-3.5 font-medium text-white hover:bg-[#521bb0]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create Template
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                        <th className="p-2">Template Name</th>
                        <th className="p-2">Category</th>
                        <th className="p-2">Channels</th>
                        <th className="p-2">Subject (Email/SMS)</th>
                        <th className="p-2">Status</th>
                        <th className="p-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredTemplates.map((tpl) => (
                        <tr
                          key={tpl.id}
                          onClick={() => setSelectedTpl(tpl)}
                          className={`cursor-pointer ${
                            selectedTpl?.id === tpl.id
                              ? "bg-[#6222cc]/8"
                              : "hover:bg-muted/40"
                          }`}
                        >
                          <td className="p-2 font-semibold">{tpl.name}</td>
                          <td className="p-2 text-muted-foreground">{tpl.category}</td>
                          <td className="p-2">
                            <div className="flex items-center gap-1.5">
                              {tpl.channels.includes("Email") && (
                                <Mail className="h-3.5 w-3.5 text-[#6222cc]" />
                              )}
                              {tpl.channels.includes("WhatsApp") && (
                                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                              {tpl.channels.includes("SMS") && (
                                <MessageSquare className="h-3.5 w-3.5 text-amber-600" />
                              )}
                              {tpl.channels.includes("In-App") && (
                                <Bell className="h-3.5 w-3.5 text-indigo-600" />
                              )}
                            </div>
                          </td>
                          <td className="p-2 text-muted-foreground">{tpl.subject}</td>
                          <td className="p-2">
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              {tpl.status}
                            </span>
                          </td>
                          <td className="p-2 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedTpl(tpl)}
                                className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const dup = { ...tpl, id: `tpl-${Date.now()}`, name: `${tpl.name} Copy` };
                                  setTemplates((prev) => [...prev, dup]);
                                  toast.success(`Duplicated "${tpl.name}"`);
                                }}
                                className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (templates.length <= 1) return;
                                  setTemplates((prev) => prev.filter((x) => x.id !== tpl.id));
                                  toast.success(`Deleted "${tpl.name}"`);
                                }}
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

              {selectedTpl && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-1.5 font-semibold">
                      <Eye className="h-4 w-4 text-[#6222cc]" />
                      Template Preview : {selectedTpl.name}
                    </h3>
                    <div className="flex gap-1">
                      {(["Email", "WhatsApp", "SMS", "In-App"] as const).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setPreviewChannel(c)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                            previewChannel === c
                              ? "bg-[#6222cc] text-white"
                              : "border border-border bg-background text-muted-foreground"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-muted-foreground">
                    <strong>Subject:</strong> {selectedTpl.subject}
                  </p>
                  <div className="rounded-lg border border-border bg-background p-3.5 space-y-2">
                    <p className="font-bold text-[#6222cc]">Pegatto™ ({previewChannel})</p>
                    <p className="text-muted-foreground">{selectedTpl.body}</p>
                    <button
                      type="button"
                      className="inline-flex h-8 items-center rounded-lg bg-[#6222cc] px-3.5 text-xs font-medium text-white"
                    >
                      Go to Tenant
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-5 space-y-2.5">
                  <h3 className="border-b border-border pb-2 font-semibold">Template Details</h3>
                  <p>Category: <strong>{selectedTpl.category}</strong></p>
                  <p>Available Channels: <strong>{selectedTpl.channels.join(", ")}</strong></p>
                  <div>
                    <p className="mb-1">Variables (Placeholders):</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedTpl.variables.map((v) => (
                        <span
                          key={v}
                          className="rounded bg-[#6222cc]/10 px-2 py-0.5 font-mono text-[11px] text-[#6222cc]"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p>Last Updated: <strong>{selectedTpl.lastUpdated}</strong></p>
                </div>
              </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Events & Triggers (Screenshot 8 from previous batch) */}
        {activeTab === "events" && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm xl:col-span-3 space-y-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  Event Categories
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Browse event categories and their triggers.
                </p>
              </div>
              <div className="space-y-1">
                {dynamicEventCategories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
                      selectedCategory === cat.name
                        ? "bg-[#6222cc]/10 text-[#6222cc]"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                      {cat.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 xl:col-span-9">
              <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <Zap className="h-4 w-4 text-[#6222cc]" />
                    Event &amp; Trigger Configuration
                  </h2>
                  <div className="flex items-center gap-2">
                    <div className="relative min-w-[210px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search events..."
                        className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => router.push("/notification-setting/create-event")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 text-xs font-medium text-white hover:bg-[#521bb0]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create Event
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                        <th className="p-2">Event Name</th>
                        <th className="p-2">Category</th>
                        <th className="p-2">Trigger Condition</th>
                        <th className="p-2">Channels</th>
                        <th className="p-2">Status</th>
                        <th className="p-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredEvents.map((ev) => (
                        <tr
                          key={ev.id}
                          onClick={() => setEditing(ev)}
                          className={`cursor-pointer ${
                            editing?.id === ev.id ? "bg-[#6222cc]/8" : "hover:bg-muted/40"
                          }`}
                        >
                          <td className="p-2 font-semibold">{ev.eventName}</td>
                          <td className="p-2 text-muted-foreground">{ev.category}</td>
                          <td className="p-2 text-muted-foreground">{ev.whenToTrigger}</td>
                          <td className="p-2">
                            <div className="flex items-center gap-1.5">
                              {ev.channels.includes("Email") && <Mail className="h-3.5 w-3.5 text-[#6222cc]" />}
                              {ev.channels.includes("WhatsApp") && <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />}
                              {ev.channels.includes("In-App") && <Bell className="h-3.5 w-3.5 text-indigo-600" />}
                              {ev.channels.includes("SMS") && <MessageSquare className="h-3.5 w-3.5 text-amber-600" />}
                            </div>
                          </td>
                          <td className="p-2">
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              {ev.status}
                            </span>
                          </td>
                          <td className="p-2 text-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => {
                                persistEvents(events.filter((x) => x.id !== ev.id));
                                toast.success(`Deleted "${ev.eventName}"`);
                              }}
                              className="rounded p-1 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border bg-card p-3 shadow-sm text-xs">
                <span className="text-muted-foreground">
                  Selected Event: <strong className="text-foreground">{editing?.eventName ?? "None"}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleChannel("SMS")}
                    className="rounded-lg border border-border px-3 py-1.5 hover:bg-muted"
                  >
                    Toggle SMS
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEditing}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#6222cc] px-3.5 py-1.5 font-medium text-white hover:bg-[#521bb0]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Event
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Remaining tabs: Channel Configuration, Delivery Rules, Logs & History */}
        {(activeTab === "channels" || activeTab === "delivery" || activeTab === "logs") && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4 text-xs">
            <h2 className="text-sm font-semibold capitalize flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#6222cc]" />
              {activeTab === "channels" && "Channel Configuration (SMTP, WhatsApp Business, SMS, Push)"}
              {activeTab === "delivery" && "Delivery Rules & Retry Policies"}
              {activeTab === "logs" && "Notification Logs & Delivery History"}
            </h2>
            <p className="text-muted-foreground">
              All notification channels and delivery rules are active and synchronized with Events &amp; Templates.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => toast.success("Saved configuration")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
