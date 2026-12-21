'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Settings2,
  Database,
  Hash,
  Sliders,
  Calendar,
  Mail,
  CloudUpload,
  Gauge,
  Layers,
  BarChart3,
  Building2,
  MapPin,
  Coins,
  Languages,
  Clock,
  CalendarDays,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  X,
  Save,
  Users,
  Code2,
  ShieldCheck,
  Trash2,
  Monitor,
  Plug,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import {
  DEFAULT_SYSTEM_PARAMETERS,
  TENANT_SCOPE_OPTIONS,
  type MasterDataGroup,
  type NumberingRule,
  type SystemParametersConfig,
} from './types';

const STORAGE_KEY_PREFIX = 'pegatto_system_params_';

const MASTER_DATA_ICONS: Record<string, React.ElementType> = {
  'industry-types': Building2,
  'countries-states': MapPin,
  currencies: Coins,
  languages: Languages,
  'time-zones': Clock,
  'holiday-calendar': CalendarDays,
};

const PLATFORM_CONFIG_TABS: {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
}[] = [
  { id: 'general', label: 'General Settings', href: '/settings', icon: ShieldCheck },
  { id: 'tenant', label: 'Tenant Settings', href: '/tenant-management/settings', icon: Users },
  { id: 'subscription', label: 'Subscription & Plans', href: '/subscriptions/plans', icon: Layers },
  { id: 'system-parameters', label: 'System Parameters', href: '/system-parameters', icon: Settings2 },
  { id: 'security', label: 'Security Configuration', href: '/authentication', icon: Monitor },
  { id: 'integrations', label: 'Integrations', href: '/integrations/registry', icon: Plug },
  { id: 'platform-settings', label: 'Platform Settings', href: '/settings/preferences', icon: Settings },
];

export function SystemParametersScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [savedConfig, setSavedConfig] = useState<SystemParametersConfig>(
    DEFAULT_SYSTEM_PARAMETERS
  );
  const [config, setConfig] = useState<SystemParametersConfig>(
    DEFAULT_SYSTEM_PARAMETERS
  );

  // Master Data modal
  const [activeMasterGroup, setActiveMasterGroup] = useState<MasterDataGroup | null>(null);
  const [newMasterItem, setNewMasterItem] = useState('');

  // Numbering Rule modal
  const [editingRule, setEditingRule] = useState<NumberingRule | null>(null);
  const [isNewRule, setIsNewRule] = useState(false);

  // Email Templates modal
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [settingId, setSettingId] = useState<number | null>(null);
  const [rawConfigJson, setRawConfigJson] = useState<Record<string, any>>({});

  const extractSysRow = (res: any) =>
    Array.isArray(res)
      ? res[0]
      : Array.isArray(res?.data)
      ? res.data[0]
      : Array.isArray(res?.results)
      ? res.results[0]
      : res?.data ?? res;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined);
        const row = extractSysRow(res);
        if (!active) return;
        setSettingId(row?.id ?? null);
        const rawCfg =
          row?.Config_JSON && typeof row.Config_JSON === 'object' ? row.Config_JSON : {};
        setRawConfigJson(rawCfg);
        const parsed =
          rawCfg && Object.keys(rawCfg).length > 0
            ? ({ ...DEFAULT_SYSTEM_PARAMETERS, ...rawCfg } as SystemParametersConfig)
            : DEFAULT_SYSTEM_PARAMETERS;
        setSavedConfig(parsed);
        setConfig(parsed);
      } catch (err) {
        console.warn('Failed to load system parameters:', err);
        if (active) {
          setSettingId(null);
          setRawConfigJson({});
          setSavedConfig(DEFAULT_SYSTEM_PARAMETERS);
          setConfig(DEFAULT_SYSTEM_PARAMETERS);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedTenantId]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(savedConfig),
    [config, savedConfig]
  );

  const selectedTenantLabel = selectedTenant;

  const activePreferencesCount = useMemo(
    () => Object.values(config.preferences).filter(Boolean).length,
    [config.preferences]
  );

  const totalMasterEntriesCount = useMemo(
    () => config.masterData.reduce((acc, g) => acc + g.items.length, 0),
    [config.masterData]
  );

  const handleSave = async () => {
    try {
      const latestRes = await platformConfigApi
        .getSystemParameterSetting(selectedTenantId ?? undefined)
        .catch(() => null);
      const latestRow = extractSysRow(latestRes);
      const latestRawCfg =
        latestRow?.Config_JSON && typeof latestRow.Config_JSON === 'object'
          ? latestRow.Config_JSON
          : rawConfigJson;
      const mergedConfig = {
        ...latestRawCfg,
        ...config,
      };
      const saved = await platformConfigApi.saveSystemParameterSetting({
        ...(latestRow?.id ?? settingId ? { id: latestRow?.id ?? settingId } : {}),
        ...(selectedTenantId ? { Tenant_Id: selectedTenantId } : {}),
        Config_JSON: mergedConfig,
      });
      const savedRow = extractSysRow(saved);
      setSettingId(savedRow?.id ?? latestRow?.id ?? settingId ?? null);
      setRawConfigJson(mergedConfig);
      setSavedConfig(config);
      toast.success(`System parameters saved to database for ${selectedTenantLabel}`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save system parameters');
    }
  };

  const handleCancel = () => {
    setConfig(savedConfig);
    toast.info('Reverted unsaved changes');
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_SYSTEM_PARAMETERS);
    toast.info('Reset to default system parameters. Click Save Changes to apply.');
  };

  const openAddRule = () => {
    setIsNewRule(true);
    setEditingRule({
      id: `rule-${Date.now()}`,
      entity: '',
      prefix: '',
      format: 'ENT-#####',
      nextNo: 'ENT-00001',
    });
  };

  const openEditRule = (rule: NumberingRule) => {
    setIsNewRule(false);
    setEditingRule({ ...rule });
  };

  const handleSaveRule = () => {
    if (!editingRule) return;
    if (!editingRule.entity.trim() || !editingRule.prefix.trim()) {
      toast.error('Entity name and prefix are required');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      numberingRules: isNewRule
        ? [...prev.numberingRules, editingRule]
        : prev.numberingRules.map((r) => (r.id === editingRule.id ? editingRule : r)),
    }));
    toast.success(
      isNewRule
        ? `Added numbering rule for ${editingRule.entity}`
        : `Updated numbering rule for ${editingRule.entity}`
    );
    setEditingRule(null);
  };

  const handleAddMasterEntry = () => {
    if (!activeMasterGroup || !newMasterItem.trim()) return;
    const trimmed = newMasterItem.trim();
    const updatedGroup: MasterDataGroup = {
      ...activeMasterGroup,
      items: [...activeMasterGroup.items, trimmed],
    };
    setActiveMasterGroup(updatedGroup);
    setConfig((prev) => ({
      ...prev,
      masterData: prev.masterData.map((g) =>
        g.id === updatedGroup.id ? updatedGroup : g
      ),
    }));
    setNewMasterItem('');
    toast.success(`Added "${trimmed}" to ${activeMasterGroup.label}`);
  };

  const handleRemoveMasterEntry = (index: number) => {
    if (!activeMasterGroup) return;
    const updatedGroup: MasterDataGroup = {
      ...activeMasterGroup,
      items: activeMasterGroup.items.filter((_, i) => i !== index),
    };
    setActiveMasterGroup(updatedGroup);
    setConfig((prev) => ({
      ...prev,
      masterData: prev.masterData.map((g) =>
        g.id === updatedGroup.id ? updatedGroup : g
      ),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <Settings2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                System Parameters
              </h1>
              {hasUnsavedChanges && (
                <Badge
                  variant="ghost"
                  className="bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 text-[11px]"
                >
                  Unsaved Changes
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Configure core platform parameters, master data, and default settings used across all products and tenants.
            </p>
          </div>
        </div>

        {/* Tenant Scope Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            <Building2 className="h-4 w-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <select
              value={selectedTenant}
              onChange={(e) => setSelectedTenant(e.target.value)}
              aria-label="Select tenant scope"
              className="h-9 rounded-lg border border-border bg-card pl-9 pr-8 text-xs font-semibold text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {tenantList.map((t) => (
                <option key={t} value={t}>
                  Tenant: {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Platform Configuration Horizontal Navigation Tabs */}
      <div className="bg-card border border-border rounded-xl p-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {PLATFORM_CONFIG_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === 'system-parameters';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => !isActive && router.push(tab.href)}
                className={cn(
                  'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'bg-[#6222cc] text-white font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 1 & Row 2: 4-Column Responsive Grid of Parameter Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* 1. Master Data */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Database className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Master Data</h2>
                <p className="text-xs text-muted-foreground">
                  Maintain common reference data.
                </p>
              </div>
            </div>

            <div className="divide-y divide-border/70">
              {config.masterData.map((group) => {
                const Icon = MASTER_DATA_ICONS[group.id] || Database;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setActiveMasterGroup(group)}
                    className="flex items-center justify-between w-full py-2.5 px-1.5 text-xs font-medium text-foreground hover:bg-muted/50 rounded-md transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 text-[#6222cc] dark:text-purple-400 shrink-0" />
                      <span className="truncate">{group.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0 text-muted-foreground">
                      <span className="text-[11px] font-semibold">{group.items.length}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. Numbering & Codes */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Hash className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Numbering &amp; Codes
                </h2>
                <p className="text-xs text-muted-foreground">
                  Define auto-numbering and code formats.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground text-[11px]">
                    <th className="py-1.5 pr-2 text-left font-semibold">Entity</th>
                    <th className="py-1.5 pr-2 text-left font-semibold">Prefix</th>
                    <th className="py-1.5 pr-2 text-left font-semibold">Format</th>
                    <th className="py-1.5 pr-2 text-left font-semibold">Next No.</th>
                    <th className="py-1.5 w-6" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {config.numberingRules.map((rule) => (
                    <tr key={rule.id} className="hover:bg-muted/30">
                      <td className="py-2 pr-2 font-medium text-foreground whitespace-nowrap">{rule.entity}</td>
                      <td className="py-2 pr-2 font-mono text-muted-foreground whitespace-nowrap">{rule.prefix}</td>
                      <td className="py-2 pr-2 font-mono text-muted-foreground whitespace-nowrap">{rule.format}</td>
                      <td className="py-2 pr-2 font-mono text-foreground whitespace-nowrap">{rule.nextNo}</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => openEditRule(rule)}
                          aria-label={`Edit ${rule.entity} rule`}
                          className="text-[#6222cc] dark:text-purple-400 hover:opacity-75 cursor-pointer"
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

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openAddRule}
            className="w-full h-9 text-xs font-semibold border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Numbering Rule
          </Button>
        </section>

        {/* 3. System Preferences */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Sliders className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">System Preferences</h2>
              <p className="text-xs text-muted-foreground">
                Set platform-wide default behaviors.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {(
              [
                ['multiTenantMode', 'Enable Multi-Tenant Mode'],
                ['auditLogging', 'Enable Audit Logging'],
                ['notificationsEmailWhatsapp', 'Enable Notifications (Email/WhatsApp)'],
                ['dataMaskingPii', 'Enable Data Masking (PII)'],
                ['selfTenantRegistration', 'Allow Self-Tenant Registration'],
                ['showPartnerOption', 'Show Partner Option to Tenants'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.preferences[key]}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, [key]: v },
                    }))
                  }
                  label={label}
                />
                <span className="text-xs text-foreground">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Date, Time & Localization */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Calendar className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Date, Time &amp; Localization
              </h2>
              <p className="text-xs text-muted-foreground">
                Configure date, time, and regional formats.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Default Time Zone <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.localization.timeZone}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    localization: { ...prev.localization, timeZone: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="(GMT+05:30) India (IST)">(GMT+05:30) India (IST)</option>
                <option value="UTC">UTC (Coordinated Universal Time)</option>
                <option value="(GMT-05:00) Eastern Time">(GMT-05:00) Eastern Time</option>
                <option value="(GMT+04:00) Dubai (GST)">(GMT+04:00) Dubai (GST)</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Date Format <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.localization.dateFormat}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    localization: { ...prev.localization, dateFormat: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="DD MMM YYYY (03 Dec 2026)">DD MMM YYYY (03 Dec 2026)</option>
                <option value="YYYY-MM-DD (2026-12-03)">YYYY-MM-DD (2026-12-03)</option>
                <option value="DD/MM/YYYY (03/12/2026)">DD/MM/YYYY (03/12/2026)</option>
                <option value="MM/DD/YYYY (12/03/2026)">MM/DD/YYYY (12/03/2026)</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Time Format <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.localization.timeFormat}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    localization: { ...prev.localization, timeFormat: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="12 Hour (hh:mm AM/PM)">12 Hour (hh:mm AM/PM)</option>
                <option value="24 Hour (HH:mm)">24 Hour (HH:mm)</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Default Language <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.localization.defaultLanguage}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    localization: { ...prev.localization, defaultLanguage: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="English (India)">English (India)</option>
                <option value="English (US)">English (US)</option>
                <option value="Hindi">Hindi</option>
                <option value="Spanish">Spanish</option>
              </select>
            </div>
          </div>
        </section>

        {/* 5. Email & Notification Parameters */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Email &amp; Notification Parameters
                </h2>
                <p className="text-xs text-muted-foreground">
                  Configure system email, SMS, and in-app notifications.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  SMTP Provider <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.emailParams.smtpProvider}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      emailParams: { ...prev.emailParams, smtpProvider: e.target.value },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="GoDaddy (SMTP)">GoDaddy (SMTP)</option>
                  <option value="Amazon SES">Amazon SES</option>
                  <option value="SendGrid">SendGrid</option>
                  <option value="Mailgun">Mailgun</option>
                  <option value="Custom SMTP">Custom SMTP</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  From Email <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="email"
                  value={config.emailParams.fromEmail}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      emailParams: { ...prev.emailParams, fromEmail: e.target.value },
                    }))
                  }
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">
                  From Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={config.emailParams.fromName}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      emailParams: { ...prev.emailParams, fromName: e.target.value },
                    }))
                  }
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsTemplatesOpen(true)}
            className="w-full h-9 text-xs font-semibold border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 gap-1.5"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Configure Templates ({config.emailParams.templateCount})
          </Button>
        </section>

        {/* 6. File & Storage Settings */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <CloudUpload className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                File &amp; Storage Settings
              </h2>
              <p className="text-xs text-muted-foreground">
                Define file upload, storage, and size limits.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Storage Type <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.fileStorage.storageType}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    fileStorage: { ...prev.fileStorage, storageType: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="Cloud (S3 / Object Storage)">Cloud (S3 / Object Storage)</option>
                <option value="Azure Blob Storage">Azure Blob Storage</option>
                <option value="Google Cloud Storage">Google Cloud Storage</option>
                <option value="Local Server Storage">Local Server Storage</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Max File Size (per file) <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.fileStorage.maxFileSize}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    fileStorage: { ...prev.fileStorage, maxFileSize: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="25 MB">25 MB</option>
                <option value="50 MB">50 MB</option>
                <option value="100 MB">100 MB</option>
                <option value="250 MB">250 MB</option>
                <option value="500 MB">500 MB</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Allowed File Types <span className="text-destructive">*</span>
              </Label>
              <Input
                value={config.fileStorage.allowedFileTypes}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    fileStorage: { ...prev.fileStorage, allowedFileTypes: e.target.value },
                  }))
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                File Retention <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.fileStorage.fileRetention}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    fileStorage: { ...prev.fileStorage, fileRetention: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="1 Year">1 Year</option>
                <option value="3 Years">3 Years</option>
                <option value="5 Years">5 Years</option>
                <option value="7 Years">7 Years</option>
                <option value="Indefinite">Indefinite</option>
              </select>
            </div>
          </div>
        </section>

        {/* 7. API & System Limits */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Gauge className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                API &amp; System Limits
              </h2>
              <p className="text-xs text-muted-foreground">
                Set platform usage and rate limits.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="space-y-1">
              <Label className="text-xs font-medium">
                API Rate Limit (per minute) <span className="text-destructive">*</span>
              </Label>
              <Input
                value={config.apiLimits.apiRateLimit}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    apiLimits: { ...prev.apiLimits, apiRateLimit: e.target.value },
                  }))
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Max API Keys per Tenant <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                min={1}
                max={100}
                value={config.apiLimits.maxApiKeysPerTenant}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    apiLimits: {
                      ...prev.apiLimits,
                      maxApiKeysPerTenant: Math.max(1, Number(e.target.value) || 1),
                    },
                  }))
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Default Session Timeout <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.apiLimits.defaultSessionTimeout}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    apiLimits: { ...prev.apiLimits, defaultSessionTimeout: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="15 Minutes">15 Minutes</option>
                <option value="30 Minutes">30 Minutes</option>
                <option value="1 Hour">1 Hour</option>
                <option value="4 Hours">4 Hours</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">
                Max Concurrent Logins <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.apiLimits.maxConcurrentLogins}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    apiLimits: { ...prev.apiLimits, maxConcurrentLogins: e.target.value },
                  }))
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="1">1</option>
                <option value="3">3</option>
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="Unlimited">Unlimited</option>
              </select>
            </div>
          </div>
        </section>

        {/* 8. Other Parameters */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Other Parameters</h2>
              <p className="text-xs text-muted-foreground">
                Additional platform control parameters.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {(
              [
                ['enableProductTrialDefault', 'Enable Product Trial by Default'],
                ['allowAddonPurchaseOnline', 'Allow Add-on Purchase Online'],
                ['autoProvisionModulesOnPlanChange', 'Auto Provision Modules on Plan Change'],
                ['enableSystemAnnouncements', 'Enable System Announcements'],
                ['enableUsageQuotaMonitoring', 'Enable Usage & Quota Monitoring'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.otherParams[key]}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      otherParams: { ...prev.otherParams, [key]: v },
                    }))
                  }
                  label={label}
                />
                <span className="text-xs text-foreground">{label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Summary + Action Bar */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_auto] gap-4 items-center">
        {/* System Parameter Summary */}
        <section className="bg-card border border-border rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                System Parameter Summary
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Quick overview of key platform configurations.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              {
                label: 'Master Lists',
                val: `${totalMasterEntriesCount}`,
                icon: Users,
              },
              {
                label: 'Numbering Rules',
                val: `${config.numberingRules.length}`,
                icon: Code2,
              },
              {
                label: 'System Preferences',
                val: `${activePreferencesCount}`,
                icon: Sliders,
              },
              {
                label: 'Email Templates',
                val: `${config.emailParams.templateCount}`,
                icon: Mail,
              },
              {
                label: 'Max File Size',
                val: config.fileStorage.maxFileSize,
                icon: CloudUpload,
              },
              {
                label: 'Security Limits',
                val: config.apiLimits.maxConcurrentLogins,
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-lg border border-border bg-muted/25 px-3 py-2 flex items-center gap-2.5"
                >
                  <Icon className="h-4 w-4 text-[#6222cc] dark:text-purple-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{item.val}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{item.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 bg-card border border-border rounded-xl px-4 py-3.5 shadow-sm">
          <Button
            type="button"
            variant="outline"
            onClick={handleResetDefault}
            className="h-9 text-xs font-medium gap-1.5 border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Default
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={!hasUnsavedChanges}
            className="h-9 text-xs font-medium gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </Button>

          <Button
            type="button"
            onClick={handleSave}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold px-4 gap-1.5 shadow-xs"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Master Data Quick Viewer / Editor Modal */}
      <Dialog
        open={Boolean(activeMasterGroup)}
        onOpenChange={(o) => !o && setActiveMasterGroup(null)}
      >
        <DialogContent className="sm:max-w-md">
          {activeMasterGroup && (
            <>
              <DialogHeader>
                <DialogTitle>{activeMasterGroup.label}</DialogTitle>
                <DialogDescription>
                  View or add reference entries for {activeMasterGroup.label}.
                </DialogDescription>
              </DialogHeader>

              <div className="flex items-center gap-2">
                <Input
                  value={newMasterItem}
                  onChange={(e) => setNewMasterItem(e.target.value)}
                  placeholder={`Add new ${activeMasterGroup.label.toLowerCase()} entry...`}
                  className="h-9 text-xs"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddMasterEntry();
                    }
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddMasterEntry}
                  className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add
                </Button>
              </div>

              <div className="max-h-56 overflow-y-auto divide-y divide-border border border-border rounded-lg">
                {activeMasterGroup.items.map((item, idx) => (
                  <div
                    key={`${item}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <span className="text-foreground">{item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMasterEntry(idx)}
                      aria-label={`Remove ${item}`}
                      className="text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setActiveMasterGroup(null)}
                  className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                >
                  Done
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Numbering Rule Modal */}
      <Dialog
        open={Boolean(editingRule)}
        onOpenChange={(o) => !o && setEditingRule(null)}
      >
        <DialogContent className="sm:max-w-md">
          {editingRule && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {isNewRule ? 'Add Numbering Rule' : `Edit Rule: ${editingRule.entity}`}
                </DialogTitle>
                <DialogDescription>
                  Configure prefix, format pattern, and next auto-generated number.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Entity Name</Label>
                  <Input
                    value={editingRule.entity}
                    onChange={(e) =>
                      setEditingRule({ ...editingRule, entity: e.target.value })
                    }
                    placeholder="e.g. Invoice"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-medium">Prefix</Label>
                    <Input
                      value={editingRule.prefix}
                      onChange={(e) =>
                        setEditingRule({
                          ...editingRule,
                          prefix: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="e.g. INV"
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-medium">Format</Label>
                    <Input
                      value={editingRule.format}
                      onChange={(e) =>
                        setEditingRule({ ...editingRule, format: e.target.value })
                      }
                      placeholder="INV-#####"
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Next Number</Label>
                  <Input
                    value={editingRule.nextNo}
                    onChange={(e) =>
                      setEditingRule({ ...editingRule, nextNo: e.target.value })
                    }
                    placeholder="INV-00001"
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setEditingRule(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveRule}
                  className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                >
                  Save Rule
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Configure Templates Modal */}
      <Dialog open={isTemplatesOpen} onOpenChange={setIsTemplatesOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>System Notification Templates</DialogTitle>
            <DialogDescription>
              Active email, SMS, and WhatsApp notification templates ({config.emailParams.templateCount} configured).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-xs">
            {[
              'Tenant Welcome & Onboarding',
              'Subscription Activation',
              'Invoice & Payment Receipt',
              'Password Reset & OTP',
              'Trial Expiry Reminder',
              'Plan Upgrade Confirmation',
            ].map((name) => (
              <div
                key={name}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <span className="font-medium text-foreground">{name}</span>
                <Badge
                  variant="ghost"
                  className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[10px]"
                >
                  Active
                </Badge>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setIsTemplatesOpen(false)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
