"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

export function NotificationSettingScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MainTab>("general");
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [events, setEvents] = useState<NotificationEventItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All Events");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<NotificationEventItem | null>(null);
  const [sysParamId, setSysParamId] = useState<number | null>(null);
  const [sysParamConfig, setSysParamConfig] = useState<Record<string, any>>({});

  // Custom Template Categories + Modals
  const [customTplCategories, setCustomTplCategories] = useState<string[]>([]);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateDraft, setTemplateDraft] = useState<TemplateItem>({
    id: "",
    name: "",
    category: "Tenant & User Management",
    channels: ["Email", "In-App"],
    subject: "",
    body: "",
    variables: ["{{UserName}}"],
    status: "Active",
    lastUpdated: "Just now",
  });

  // Channel Config & Delivery Rules & Logs
  const [channelConfig, setChannelConfig] = useState({
    smtpHost: "smtp.gmail.com",
    smtpPort: "587",
    fromEmail: "noreply@pegatto.in",
    whatsappProvider: "Meta Cloud API",
    whatsappSender: "",
    smsGateway: "Twilio",
    smsSenderId: "PEGATO",
    pushProvider: "Firebase FCM",
  });
  const [deliveryRules, setDeliveryRules] = useState({
    maxRetries: 3,
    retryDelayMinutes: 5,
    enableQuietHours: false,
    quietStart: "22:00",
    quietEnd: "07:00",
    digestMode: "Instant",
  });
  const [feedLogs, setFeedLogs] = useState<any[]>([]);
  const [logsSearch, setLogsSearch] = useState("");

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

  const saveNotificationConfig = async (overrides: Record<string, any> = {}, successMsg = "Notification settings saved to database") => {
    try {
      const latestRes = await platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined);
      const latestCfg = (latestRes?.Config_JSON && typeof latestRes.Config_JSON === "object"
        ? latestRes.Config_JSON
        : sysParamConfig) as Record<string, any>;
      const recordId = latestRes?.id ?? sysParamId;
      const nextNotif = {
        prefs,
        channelsState,
        defaultRecipients,
        notifTypes,
        templates,
        customTplCategories,
        channelConfig,
        deliveryRules,
        ...overrides,
      };
      const nextConfigJson = {
        ...latestCfg,
        notifications: nextNotif,
      };
      const saved = await platformConfigApi.saveSystemParameterSetting({
        ...(recordId ? { id: recordId } : {}),
        Tenant_Id: selectedTenantId,
        Config_JSON: nextConfigJson,
      });
      setSysParamId(saved?.id ?? recordId ?? null);
      setSysParamConfig(saved?.Config_JSON ?? nextConfigJson);
      toast.success(successMsg);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save notification settings to database");
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [evRes, sysRes, feedRes] = await Promise.allSettled([
          platformConfigApi.getNotificationEvents(),
          platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined),
          platformConfigApi.getNotificationFeed(),
        ]);
        if (!active) return;
        if (evRes.status === "fulfilled") {
          const res = evRes.value;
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
          setEvents(mapped);
        }
        if (sysRes.status === "fulfilled" && sysRes.value) {
          setSysParamId(sysRes.value.id ?? null);
          const cfg = (sysRes.value.Config_JSON && typeof sysRes.value.Config_JSON === "object"
            ? sysRes.value.Config_JSON
            : {}) as Record<string, any>;
          setSysParamConfig(cfg);
          const n = cfg.notifications;
          if (n && typeof n === "object") {
            if (n.prefs) setPrefs((p) => ({ ...p, ...n.prefs }));
            if (Array.isArray(n.channelsState)) setChannelsState(n.channelsState);
            if (Array.isArray(n.defaultRecipients)) setDefaultRecipients(n.defaultRecipients);
            if (Array.isArray(n.notifTypes)) setNotifTypes(n.notifTypes);
            if (Array.isArray(n.templates)) setTemplates(n.templates);
            if (Array.isArray(n.customTplCategories)) setCustomTplCategories(n.customTplCategories);
            if (n.channelConfig) setChannelConfig((c) => ({ ...c, ...n.channelConfig }));
            if (n.deliveryRules) setDeliveryRules((d) => ({ ...d, ...n.deliveryRules }));
          }
        }
        if (feedRes.status === "fulfilled") {
          const fList = Array.isArray(feedRes.value)
            ? feedRes.value
            : (feedRes.value?.results || feedRes.value?.data || []);
          setFeedLogs(Array.isArray(fList) ? fList : []);
        }
      } catch (err) {
        console.error("Failed to load notification settings:", err);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedTenantId]);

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

  const dynamicTemplateCategories = useMemo(() => {
    const baseNames = TEMPLATE_CATEGORIES.map((c) => c.name);
    const tplCatNames = templates.map((t) => t.category).filter(Boolean);
    const allNames = Array.from(new Set([...baseNames, ...customTplCategories, ...tplCatNames]));
    return allNames.map((name) => ({
      name,
      count:
        name === "All Templates"
          ? templates.length
          : templates.filter((t) => t.category === name).length,
    }));
  }, [templates, customTplCategories]);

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
                      <input
                        type="text"
                        list="retention-unit-options"
                        value={prefs.retentionUnit}
                        onChange={(e) => setPrefs({ ...prefs, retentionUnit: e.target.value })}
                        className="h-8 w-24 rounded border border-border bg-background px-2 text-xs"
                      />
                      <datalist id="retention-unit-options">
                        <option value="Days" />
                        <option value="Months" />
                        <option value="Years" />
                      </datalist>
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
                onClick={() => void saveNotificationConfig({}, "Saved notification general settings to database")}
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
                onClick={() => {
                  setNewCategoryName("");
                  setCategoryModalOpen(true);
                }}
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
                        setTemplateDraft({
                          id: `tpl-${Date.now()}`,
                          name: "",
                          category: selectedTplCat === "All Templates" ? "Custom Templates" : selectedTplCat,
                          channels: ["Email", "In-App"],
                          subject: "",
                          body: "Hello {{UserName}}, ",
                          variables: ["{{UserName}}"],
                          status: "Active",
                          lastUpdated: new Date().toLocaleString(),
                        });
                        setTemplateModalOpen(true);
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
                                title="Edit template"
                                onClick={() => {
                                  setSelectedTpl(tpl);
                                  setTemplateDraft({ ...tpl });
                                  setTemplateModalOpen(true);
                                }}
                                className="rounded p-1 hover:bg-muted hover:text-[#6222cc]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete template"
                                onClick={async () => {
                                  const nextTemplates = templates.filter((x) => x.id !== tpl.id);
                                  setTemplates(nextTemplates);
                                  if (selectedTpl?.id === tpl.id) setSelectedTpl(nextTemplates[0] ?? null);
                                  await saveNotificationConfig(
                                    { templates: nextTemplates },
                                    `Deleted "${tpl.name}" from database`
                                  );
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

        {/* Channel Configuration */}
        {activeTab === "channels" && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4 text-xs">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Share2 className="h-4 w-4 text-[#6222cc]" />
              Channel Configuration (SMTP, WhatsApp Business, SMS, Push)
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium">SMTP Host</label>
                <input
                  type="text"
                  value={channelConfig.smtpHost}
                  onChange={(e) => setChannelConfig({ ...channelConfig, smtpHost: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">SMTP Port</label>
                <input
                  type="text"
                  value={channelConfig.smtpPort}
                  onChange={(e) => setChannelConfig({ ...channelConfig, smtpPort: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">From Email</label>
                <input
                  type="email"
                  value={channelConfig.fromEmail}
                  onChange={(e) => setChannelConfig({ ...channelConfig, fromEmail: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">WhatsApp Provider</label>
                <input
                  type="text"
                  list="wa-provider-list"
                  value={channelConfig.whatsappProvider}
                  onChange={(e) => setChannelConfig({ ...channelConfig, whatsappProvider: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
                <datalist id="wa-provider-list">
                  <option value="Meta Cloud API" />
                  <option value="Twilio WhatsApp" />
                  <option value="Gupshup" />
                </datalist>
              </div>
              <div>
                <label className="mb-1 block font-medium">SMS Gateway</label>
                <input
                  type="text"
                  list="sms-gateway-list"
                  value={channelConfig.smsGateway}
                  onChange={(e) => setChannelConfig({ ...channelConfig, smsGateway: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
                <datalist id="sms-gateway-list">
                  <option value="Twilio" />
                  <option value="MSG91" />
                  <option value="AWS SNS" />
                </datalist>
              </div>
              <div>
                <label className="mb-1 block font-medium">SMS Sender ID</label>
                <input
                  type="text"
                  value={channelConfig.smsSenderId}
                  onChange={(e) => setChannelConfig({ ...channelConfig, smsSenderId: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void saveNotificationConfig({}, "Channel configuration saved to database")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </div>
          </div>
        )}

        {/* Delivery Rules */}
        {activeTab === "delivery" && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4 text-xs">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#6222cc]" />
              Delivery Rules &amp; Retry Policies
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block font-medium">Max Retry Attempts</label>
                <input
                  type="number"
                  value={deliveryRules.maxRetries}
                  onChange={(e) => setDeliveryRules({ ...deliveryRules, maxRetries: Number(e.target.value) || 0 })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Retry Delay (Minutes)</label>
                <input
                  type="number"
                  value={deliveryRules.retryDelayMinutes}
                  onChange={(e) => setDeliveryRules({ ...deliveryRules, retryDelayMinutes: Number(e.target.value) || 1 })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Digest / Batch Mode</label>
                <input
                  type="text"
                  list="digest-mode-list"
                  value={deliveryRules.digestMode}
                  onChange={(e) => setDeliveryRules({ ...deliveryRules, digestMode: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
                <datalist id="digest-mode-list">
                  <option value="Instant" />
                  <option value="Hourly Digest" />
                  <option value="Daily Summary" />
                </datalist>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3 md:col-span-3">
                <div>
                  <p className="font-semibold">Enable Quiet Hours</p>
                  <p className="text-[11px] text-muted-foreground">Pause non-urgent notifications during off-hours ({deliveryRules.quietStart} – {deliveryRules.quietEnd})</p>
                </div>
                <ToggleSwitch
                  checked={deliveryRules.enableQuietHours}
                  onCheckedChange={(v) => setDeliveryRules({ ...deliveryRules, enableQuietHours: v })}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void saveNotificationConfig({}, "Delivery rules saved to database")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </div>
          </div>
        )}

        {/* Logs & History */}
        {activeTab === "logs" && (
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <History className="h-4 w-4 text-[#6222cc]" />
                Notification Logs &amp; Delivery History ({feedLogs.length})
              </h2>
              <input
                type="text"
                value={logsSearch}
                onChange={(e) => setLogsSearch(e.target.value)}
                placeholder="Search notification logs..."
                className="h-8 w-64 rounded-lg border border-border bg-background px-3"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="p-2">Title / Event</th>
                    <th className="p-2">Message</th>
                    <th className="p-2">Channel</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {feedLogs
                    .filter((item) => {
                      const q = logsSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        String(item.title || item.subject || "").toLowerCase().includes(q) ||
                        String(item.message || item.body || "").toLowerCase().includes(q)
                      );
                    })
                    .slice(0, 25)
                    .map((item, idx) => (
                      <tr key={item.id ?? idx}>
                        <td className="p-2 font-semibold">{item.title || item.subject || item.event_name || "Notification"}</td>
                        <td className="p-2 text-muted-foreground max-w-[360px] truncate">{item.message || item.body || "—"}</td>
                        <td className="p-2">{item.channel || "In-App"}</td>
                        <td className="p-2">
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            {item.is_read ? "Read" : (item.status || "Delivered")}
                          </span>
                        </td>
                        <td className="p-2 text-muted-foreground">{item.created_at ? new Date(item.created_at).toLocaleString() : "—"}</td>
                      </tr>
                    ))}
                  {feedLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-muted-foreground">
                        No notification delivery logs found in database yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Create Category Modal */}
        <Dialog open={categoryModalOpen} onOpenChange={setCategoryModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create Template Category</DialogTitle>
              <DialogDescription>Add a new category to organize notification templates.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <label className="block font-medium">Category Name *</label>
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g. Onboarding Alerts"
                className="h-9 w-full rounded-lg border border-border bg-background px-3"
              />
            </div>
            <DialogFooter>
              <button type="button" onClick={() => setCategoryModalOpen(false)} className="h-8 rounded-lg border border-border px-3 text-xs">Cancel</button>
              <button
                type="button"
                onClick={async () => {
                  const trimmed = newCategoryName.trim();
                  if (!trimmed) {
                    toast.error("Category name is required");
                    return;
                  }
                  const nextCats = Array.from(new Set([...customTplCategories, trimmed]));
                  setCustomTplCategories(nextCats);
                  setSelectedTplCat(trimmed);
                  setCategoryModalOpen(false);
                  await saveNotificationConfig({ customTplCategories: nextCats }, `Category "${trimmed}" saved to database`);
                }}
                className="h-8 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white"
              >
                Save Category
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create / Edit Template Modal */}
        <Dialog open={templateModalOpen} onOpenChange={setTemplateModalOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {templates.some((t) => t.id === templateDraft.id)
                  ? "Edit Notification Template"
                  : "Create Notification Template"}
              </DialogTitle>
              <DialogDescription>Save template to the database for {selectedTenant}.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium">Template Name *</label>
                  <input
                    type="text"
                    value={templateDraft.name}
                    onChange={(e) => setTemplateDraft({ ...templateDraft, name: e.target.value })}
                    placeholder="e.g. Welcome Email"
                    className="h-9 w-full rounded-lg border border-border bg-background px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Category *</label>
                  <EditableComboSelect
                    value={templateDraft.category}
                    options={dynamicTemplateCategories
                      .filter((c) => c.name !== "All Templates")
                      .map((c) => c.name)}
                    onChange={(val) => setTemplateDraft({ ...templateDraft, category: val })}
                    placeholder="Type or select category"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium">Channels *</label>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {(["Email", "WhatsApp", "SMS", "In-App"] as const).map((ch) => (
                      <label key={ch} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={templateDraft.channels.includes(ch)}
                          onChange={() => {
                            const exists = templateDraft.channels.includes(ch);
                            setTemplateDraft({
                              ...templateDraft,
                              channels: exists
                                ? templateDraft.channels.filter((c) => c !== ch)
                                : [...templateDraft.channels, ch],
                            });
                          }}
                          className="accent-[#6222cc]"
                        />
                        <span>{ch}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Status</label>
                  <EditableComboSelect
                    value={templateDraft.status}
                    options={["Active", "Inactive"]}
                    onChange={(val) =>
                      setTemplateDraft({
                        ...templateDraft,
                        status: val === "Inactive" ? "Inactive" : "Active",
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium">Subject *</label>
                <input
                  type="text"
                  value={templateDraft.subject}
                  onChange={(e) => setTemplateDraft({ ...templateDraft, subject: e.target.value })}
                  placeholder="Notification subject line"
                  className="h-9 w-full rounded-lg border border-border bg-background px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Message Body *</label>
                <textarea
                  rows={3}
                  value={templateDraft.body}
                  onChange={(e) => setTemplateDraft({ ...templateDraft, body: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background p-2.5"
                />
              </div>
            </div>
            <DialogFooter>
              <button type="button" onClick={() => setTemplateModalOpen(false)} className="h-8 rounded-lg border border-border px-3 text-xs">Cancel</button>
              <button
                type="button"
                onClick={async () => {
                  if (!templateDraft.name.trim() || !templateDraft.subject.trim()) {
                    toast.error("Template Name and Subject are required");
                    return;
                  }
                  if (templateDraft.channels.length === 0) {
                    toast.error("Select at least one notification channel");
                    return;
                  }
                  const updatedDraft: TemplateItem = {
                    ...templateDraft,
                    lastUpdated: new Date().toLocaleString(),
                  };
                  const exists = templates.some((t) => t.id === updatedDraft.id);
                  const nextTemplates = exists
                    ? templates.map((t) => (t.id === updatedDraft.id ? updatedDraft : t))
                    : [updatedDraft, ...templates];
                  setTemplates(nextTemplates);
                  setSelectedTpl(updatedDraft);
                  setSelectedTplCat("All Templates");
                  setTemplateModalOpen(false);
                  await saveNotificationConfig(
                    { templates: nextTemplates },
                    `Template "${updatedDraft.name}" saved to database`
                  );
                }}
                className="h-8 rounded-lg bg-[#6222cc] px-4 text-xs font-medium text-white"
              >
                Save Template
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
