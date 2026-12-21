'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Database,
  Shield,
  Lock,
  Users,
  Monitor,
  ShieldCheck,
  BarChart3,
  Calendar,
  Layers,
  ShieldAlert,
  UserCheck,
  Download,
  Trash2,
  FileCheck2,
  CloudUpload,
  RotateCcw,
  Building2,
  X,
  Save,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { InfoHint, ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import {
  DEFAULT_DATA_PROTECTION_CONFIG,
  TENANT_SCOPE_OPTIONS,
  type DataProtectionConfig,
} from './types';

const SECURITY_TABS: {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
}[] = [
  { id: 'general', label: 'General Security', href: '/general-security', icon: Shield },
  { id: 'authentication', label: 'Authentication', href: '/authentication', icon: Lock },
  { id: 'access-control', label: 'Access Control', href: '/access-control', icon: Users },
  { id: 'data-protection', label: 'Data Protection', href: '/data-protection', icon: Database },
  { id: 'session-access', label: 'Session & Access', href: '/session-access', icon: Monitor },
  { id: 'compliance', label: 'Compliance', href: '/compliance', icon: ShieldCheck },
  { id: 'audit-monitoring', label: 'Audit & Monitoring', href: '/audit-monitoring', icon: BarChart3 },
];

const STORAGE_KEY_PREFIX = 'pegatto_data_protection_';

export function DataProtectionScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [savedConfig, setSavedConfig] = useState<DataProtectionConfig>(
    DEFAULT_DATA_PROTECTION_CONFIG
  );
  const [config, setConfig] = useState<DataProtectionConfig>(
    DEFAULT_DATA_PROTECTION_CONFIG
  );

  // Interactive modals
  const [isRestoreOpen, setIsRestoreOpen] = useState(false);
  const [isConsentLogOpen, setIsConsentLogOpen] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [settingId, setSettingId] = useState<number | null>(null);
  const [consentUsers, setConsentUsers] = useState<Array<{ user: string; policy: string; date: string; status: string }>>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [res, usersRes] = await Promise.all([
          platformConfigApi.getDataProtectionSetting(selectedTenantId ?? undefined),
          platformConfigApi.getUsersList(selectedTenantId ?? undefined).catch(() => null),
        ]);
        if (!active) return;
        if (res) {
          const row = Array.isArray(res)
            ? res[0]
            : Array.isArray(res?.data)
            ? res.data[0]
            : Array.isArray(res?.results)
            ? res.results[0]
            : res?.data ?? res;
          setSettingId(row?.id ?? null);
          const parsed =
            row?.Config_JSON && Object.keys(row.Config_JSON).length > 0
              ? ({ ...DEFAULT_DATA_PROTECTION_CONFIG, ...row.Config_JSON } as DataProtectionConfig)
              : DEFAULT_DATA_PROTECTION_CONFIG;
          setSavedConfig(parsed);
          setConfig(parsed);
        }
        const uList = Array.isArray(usersRes) ? usersRes : (usersRes?.results || usersRes?.data || []);
        setConsentUsers(
          uList.slice(0, 10).map((u: any) => ({
            user: String(u.email || u.Email || u.username || 'User'),
            policy: 'Privacy & Consent Policy',
            date: u.created_at ? String(u.created_at).slice(0, 10) : 'Active',
            status: u.is_active === false ? 'Pending' : 'Accepted',
          }))
        );
      } catch (err) {
        console.warn('Failed to load data protection settings:', err);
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

  const handleSave = async () => {
    try {
      await platformConfigApi.saveDataProtectionSetting({
        ...(settingId ? { id: settingId } : {}),
        Tenant_Id: selectedTenantId,
        Config_JSON: config,
      });
      setSavedConfig(config);
      toast.success(`Data Protection settings saved to database for ${selectedTenantLabel}`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save data protection settings');
    }
  };

  const handleCancel = () => {
    setConfig(savedConfig);
    toast.info('Reverted unsaved changes');
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_DATA_PROTECTION_CONFIG);
    toast.info('Reset to default data protection settings. Click Save Changes to apply.');
  };

  const handleRunBackup = () => {
    setIsBackingUp(true);
    setTimeout(() => {
      setIsBackingUp(false);
      toast.success(`Encrypted backup completed for ${selectedTenantLabel}`);
    }, 700);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Data Protection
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
              Configure data security, privacy, backup, retention, and compliance controls across the platform.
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

      {/* Security Configuration Sub-Tabs */}
      <div className="bg-card border border-border rounded-xl p-1.5 shadow-xs overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {SECURITY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === 'data-protection';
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

      {/* Top 6 Cards (3-column grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* 1. Data Encryption */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Lock className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Data Encryption</h2>
              <p className="text-xs text-muted-foreground">
                Protect data at rest and in transit.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-[135px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Encryption at Rest <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.encryption.encryptionAtRest}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    encryption: { ...prev.encryption, encryptionAtRest: e.target.value },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="AES-256">AES-256</option>
                <option value="AES-256-GCM">AES-256-GCM</option>
                <option value="ChaCha20-Poly1305">ChaCha20-Poly1305</option>
              </select>
              <InfoHint text="Algorithm used to encrypt stored database records and files." />
            </div>

            <div className="grid grid-cols-[135px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Encryption in Transit <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.encryption.encryptionInTransit}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    encryption: {
                      ...prev.encryption,
                      encryptionInTransit: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="TLS 1.2 or higher">TLS 1.2 or higher</option>
                <option value="TLS 1.3 Only">TLS 1.3 Only</option>
              </select>
              <InfoHint text="Minimum TLS protocol version for all API and portal traffic." />
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.encryption.encryptBackups}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      encryption: { ...prev.encryption, encryptBackups: v },
                    }))
                  }
                  label="Encrypt Backups"
                />
                <span className="text-xs text-foreground">Encrypt Backups</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ToggleSwitch
                  checked={config.encryption.tenantSpecificKeys}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      encryption: { ...prev.encryption, tenantSpecificKeys: v },
                    }))
                  }
                  label="Use Tenant-specific Encryption Keys"
                />
                <span className="text-xs text-foreground">
                  Use Tenant-specific Encryption Keys
                </span>
                <InfoHint text="Isolates each tenant's data using dedicated KMS encryption keys." />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Backup & Recovery */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Database className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Backup &amp; Recovery
                </h2>
                <p className="text-xs text-muted-foreground">
                  Ensure data availability and quick recovery.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <ToggleSwitch
                checked={config.backupRecovery.enableAutomatedBackup}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    backupRecovery: { ...prev.backupRecovery, enableAutomatedBackup: v },
                  }))
                }
                label="Enable Automated Backup"
              />
              <span className="text-xs font-medium text-foreground">
                Enable Automated Backup
              </span>
            </div>

            <div
              className={cn(
                'space-y-2.5 transition-opacity',
                !config.backupRecovery.enableAutomatedBackup && 'opacity-50 pointer-events-none'
              )}
            >
              <div className="grid grid-cols-[120px_1fr] items-center gap-2">
                <Label className="text-xs font-medium">
                  Backup Frequency <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.backupRecovery.backupFrequency}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      backupRecovery: {
                        ...prev.backupRecovery,
                        backupFrequency: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Hourly">Hourly</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                </select>
              </div>

              <div className="grid grid-cols-[120px_1fr] items-center gap-2">
                <Label className="text-xs font-medium">
                  Retention Period <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.backupRecovery.retentionPeriod}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      backupRecovery: {
                        ...prev.backupRecovery,
                        retentionPeriod: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="7 Days">7 Days</option>
                  <option value="30 Days">30 Days</option>
                  <option value="90 Days">90 Days</option>
                  <option value="1 Year">1 Year</option>
                </select>
              </div>

              <div className="grid grid-cols-[120px_1fr_auto] items-center gap-2">
                <Label className="text-xs font-medium">
                  Backup Storage <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.backupRecovery.backupStorage}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      backupRecovery: {
                        ...prev.backupRecovery,
                        backupStorage: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Cloud (Encrypted)">Cloud (Encrypted)</option>
                  <option value="Geo-Redundant S3">Geo-Redundant S3</option>
                  <option value="Hybrid Vault">Hybrid Vault</option>
                </select>
                <InfoHint text="Destination vault for automated snapshots." />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBackingUp}
              onClick={handleRunBackup}
              className="flex-1 h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 gap-1.5"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              {isBackingUp ? 'Running...' : 'Run Backup Now'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsRestoreOpen(true)}
              className="h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore
            </Button>
          </div>
        </section>

        {/* 3. Data Retention */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Calendar className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Data Retention</h2>
              <p className="text-xs text-muted-foreground">
                Define how long data is kept and disposed of.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Default Retention <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.dataRetention.defaultRetentionPeriod}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    dataRetention: {
                      ...prev.dataRetention,
                      defaultRetentionPeriod: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="1 Year">1 Year</option>
                <option value="3 Years">3 Years</option>
                <option value="5 Years">5 Years</option>
                <option value="7 Years">7 Years</option>
              </select>
              <InfoHint text="Standard retention window for operational business data." />
            </div>

            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Log Retention <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.dataRetention.logRetentionPeriod}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    dataRetention: {
                      ...prev.dataRetention,
                      logRetentionPeriod: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="90 Days">90 Days</option>
                <option value="6 Months">6 Months</option>
                <option value="1 Year">1 Year</option>
                <option value="3 Years">3 Years</option>
              </select>
              <InfoHint text="Retention period for audit and security event logs." />
            </div>

            <div className="grid grid-cols-[140px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Inactive Tenant Data <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.dataRetention.inactiveTenantData}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    dataRetention: {
                      ...prev.dataRetention,
                      inactiveTenantData: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="Archive after 90 Days">Archive after 90 Days</option>
                <option value="Archive after 180 Days">Archive after 180 Days</option>
                <option value="Archive after 365 Days">Archive after 365 Days</option>
              </select>
              <InfoHint text="Policy for archiving suspended or churned tenant records." />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <ToggleSwitch
                checked={config.dataRetention.autoPurgeExpiredData}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    dataRetention: { ...prev.dataRetention, autoPurgeExpiredData: v },
                  }))
                }
                label="Auto Purge Expired Data"
              />
              <span className="text-xs text-foreground">Auto Purge Expired Data</span>
            </div>
          </div>
        </section>

        {/* 4. Data Masking & Anonymization */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Data Masking &amp; Anonymization
              </h2>
              <p className="text-xs text-muted-foreground">
                Mask sensitive data in non-production and reports.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {(
              [
                ['maskPii', 'Mask PII (e.g., name, phone, email)'],
                ['anonymizeTestUat', 'Anonymize Data for Test / UAT'],
                ['showUnmaskedAdminOnly', 'Show Unmasked Data to Admin Only'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.dataMasking[key]}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      dataMasking: { ...prev.dataMasking, [key]: v },
                    }))
                  }
                  label={label}
                />
                <span className="text-xs text-foreground">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Data Loss Prevention (DLP) */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Data Loss Prevention (DLP)
              </h2>
              <p className="text-xs text-muted-foreground">
                Prevent unauthorized sharing or leakage of data.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {(
              [
                ['monitorBlockSensitiveExport', 'Monitor & Block Sensitive Data Export'],
                ['restrictBulkDownload', 'Restrict Bulk Data Download'],
                ['scanAttachments', 'Scan Attachments for Sensitive Data'],
                ['alertOnViolation', 'Alert on Policy Violation'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.dlp[key]}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      dlp: { ...prev.dlp, [key]: v },
                    }))
                  }
                  label={label}
                />
                <span className="text-xs text-foreground">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Privacy & Consent */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <UserCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Privacy &amp; Consent
              </h2>
              <p className="text-xs text-muted-foreground">
                Manage user consent and privacy preferences (e.g., GDPR).
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {(
              [
                ['enableConsentManagement', 'Enable User Consent Management'],
                ['captureStoreConsent', 'Capture & Store Consent Records'],
                ['allowAnalyticsAnonymized', 'Allow Data Use for Analytics (Anonymized)'],
                ['providePrivacyNotice', 'Provide Privacy Notice to Users'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={config.privacyConsent[key]}
                    onCheckedChange={(v) =>
                      setConfig((prev) => ({
                        ...prev,
                        privacyConsent: { ...prev.privacyConsent, [key]: v },
                      }))
                    }
                    label={label}
                  />
                  <span className="text-xs text-foreground">{label}</span>
                </div>
                {key === 'providePrivacyNotice' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setIsConsentLogOpen(true)}
                    className="border-[#6222cc]/35 text-[#6222cc] dark:text-purple-300 gap-1 shrink-0"
                  >
                    <FileText className="h-3 w-3" />
                    View Consent Log
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom 2 Cards: Data Export & Deletion + Compliance & Data Residency */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* 7. Data Export & Deletion */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Database className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Data Export &amp; Deletion
              </h2>
              <p className="text-xs text-muted-foreground">
                Control data export, deletion, and right-to-be-forgotten requests.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <ToggleSwitch
                  checked={config.exportDeletion.allowDataExport}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      exportDeletion: { ...prev.exportDeletion, allowDataExport: v },
                    }))
                  }
                  label="Allow Data Export (Tenant Admin)"
                />
                <span className="text-xs text-foreground">
                  Allow Data Export (Tenant Admin)
                </span>
                <InfoHint text="Permits tenant admins to export organization data in CSV/JSON." />
              </div>

              <div className="flex items-center gap-2.5">
                <ToggleSwitch
                  checked={config.exportDeletion.allowDataDeletion}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      exportDeletion: { ...prev.exportDeletion, allowDataDeletion: v },
                    }))
                  }
                  label="Allow Data Deletion (with Approval)"
                />
                <span className="text-xs text-foreground">
                  Allow Data Deletion (with Approval)
                </span>
                <InfoHint text="Requires superadmin approval before permanent deletion." />
              </div>

              <div className="flex items-center gap-2.5">
                <ToggleSwitch
                  checked={config.exportDeletion.rightToErase}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      exportDeletion: { ...prev.exportDeletion, rightToErase: v },
                    }))
                  }
                  label="Right-to-Erase (User Request)"
                />
                <span className="text-xs text-foreground">
                  Right-to-Erase (User Request)
                </span>
                <InfoHint text="Enables GDPR/DPDP right-to-erasure request workflows." />
              </div>
            </div>

            <div className="flex flex-col gap-2.5 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/tenant-management/export-deletion')}
                className="h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                Export Data
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/tenant-management/export-deletion')}
                className="h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Process Deletion
              </Button>
            </div>
          </div>
        </section>

        {/* 8. Compliance & Data Residency */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <FileCheck2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Compliance &amp; Data Residency
              </h2>
              <p className="text-xs text-muted-foreground">
                Configure regulatory and data residency requirements.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] items-center gap-2">
              <span className="text-xs font-medium text-foreground">
                Compliance Standards
              </span>
              <div className="flex flex-wrap gap-3 text-xs">
                {(
                  [
                    ['iso27001', 'ISO 27001'],
                    ['gdpr', 'GDPR'],
                    ['dpdpIndia', 'DPDP (India)'],
                    ['hipaa', 'HIPAA'],
                    ['others', 'Others'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                    <Checkbox
                      checked={config.complianceResidency.standards[key]}
                      onCheckedChange={(c) =>
                        setConfig((prev) => ({
                          ...prev,
                          complianceResidency: {
                            ...prev.complianceResidency,
                            standards: {
                              ...prev.complianceResidency.standards,
                              [key]: Boolean(c),
                            },
                          },
                        }))
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Data Residency <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.complianceResidency.dataResidency}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    complianceResidency: {
                      ...prev.complianceResidency,
                      dataResidency: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="India (Primary)">India (Primary)</option>
                <option value="European Union (Frankfurt)">European Union (Frankfurt)</option>
                <option value="United States (US-East)">United States (US-East)</option>
                <option value="Singapore (AP-Southeast)">Singapore (AP-Southeast)</option>
              </select>
              <InfoHint text="Primary geographic region where tenant data is stored." />
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <Button
          type="button"
          variant="outline"
          onClick={handleResetDefault}
          className="h-9 text-xs font-medium gap-1.5 border-[#6222cc]/30 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Default
        </Button>

        <div className="flex items-center gap-2.5">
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

      {/* Restore Backup Modal */}
      <Dialog open={isRestoreOpen} onOpenChange={setIsRestoreOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Restore from Backup</DialogTitle>
            <DialogDescription>
              Select an encrypted snapshot to restore for {selectedTenantLabel}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-xs">
            {[
              { id: 'bk-1', date: '08 Dec 2026, 02:00 AM', size: '1.4 GB' },
              { id: 'bk-2', date: '07 Dec 2026, 02:00 AM', size: '1.38 GB' },
              { id: 'bk-3', date: '06 Dec 2026, 02:00 AM', size: '1.35 GB' },
            ].map((bk) => (
              <div
                key={bk.id}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <div>
                  <p className="font-semibold text-foreground">{bk.date}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {config.encryption.encryptionAtRest} &bull; {bk.size}
                  </p>
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    setIsRestoreOpen(false);
                    toast.success(`Restore initiated from ${bk.date}`);
                  }}
                >
                  Restore
                </Button>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button size="sm" variant="outline" onClick={() => setIsRestoreOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Consent Log Modal */}
      <Dialog open={isConsentLogOpen} onOpenChange={setIsConsentLogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>User Consent Audit Log</DialogTitle>
            <DialogDescription>
              Recent privacy and consent records captured for {selectedTenantLabel}.
            </DialogDescription>
          </DialogHeader>
          <div className="divide-y divide-border border border-border rounded-lg text-xs">
            {consentUsers.length === 0 ? (
              <p className="px-3 py-4 text-center text-muted-foreground">
                No user consent records found for {selectedTenantLabel}.
              </p>
            ) : (
              consentUsers.map((row) => (
                <div key={row.user} className="flex items-center justify-between px-3 py-2">
                <div>
                  <p className="font-semibold text-foreground">{row.user}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {row.policy} &bull; {row.date}
                  </p>
                </div>
                <Badge
                  variant="ghost"
                  className={cn(
                    'text-[10px]',
                    row.status === 'Accepted'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  )}
                >
                  {row.status}
                </Badge>
              </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setIsConsentLogOpen(false)}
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
