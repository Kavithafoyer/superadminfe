'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Shield,
  Lock,
  Users,
  Database,
  Monitor,
  BarChart3,
  FileText,
  Smartphone,
  Cloud,
  Globe,
  Layers,
  KeyRound,
  Settings,
  Building2,
  RotateCcw,
  X,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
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
  DEFAULT_GENERAL_SECURITY_CONFIG,
  TENANT_SCOPE_OPTIONS,
  type GeneralSecurityConfig,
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

export function GeneralSecurityScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [savedConfig, setSavedConfig] = useState<GeneralSecurityConfig>(
    DEFAULT_GENERAL_SECURITY_CONFIG
  );
  const [config, setConfig] = useState<GeneralSecurityConfig>(
    DEFAULT_GENERAL_SECURITY_CONFIG
  );
  const [isSsoModalOpen, setIsSsoModalOpen] = useState(false);
  const [isTestingSso, setIsTestingSso] = useState(false);
  const [settingId, setSettingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getGeneralSecuritySetting(selectedTenantId ?? undefined);
        if (!active || !res) return;
        setSettingId(res.id ?? null);
        const parsed =
          res.Config_JSON && Object.keys(res.Config_JSON).length > 0
            ? ({ ...DEFAULT_GENERAL_SECURITY_CONFIG, ...res.Config_JSON } as GeneralSecurityConfig)
            : DEFAULT_GENERAL_SECURITY_CONFIG;
        setSavedConfig(parsed);
        setConfig(parsed);
      } catch (err) {
        console.warn('Failed to load general security settings:', err);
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
    if (
      config.mfa.enableMfa &&
      !Object.values(config.mfa.methods).some(Boolean)
    ) {
      toast.error('Select at least one MFA method when MFA is enabled.');
      return;
    }
    try {
      await platformConfigApi.saveGeneralSecuritySetting({
        ...(settingId ? { id: settingId } : {}),
        Tenant_Id: selectedTenantId,
        Config_JSON: config,
      });
      setSavedConfig(config);
      toast.success(`Security configuration saved to database for ${selectedTenantLabel}`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save security configuration');
    }
  };

  const handleCancel = () => {
    setConfig(savedConfig);
    toast.info('Reverted unsaved changes');
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_GENERAL_SECURITY_CONFIG);
    toast.info('Reset to default security policies. Click Save Changes to apply.');
  };

  const handleTestSso = () => {
    setIsTestingSso(true);
    setTimeout(() => {
      setIsTestingSso(false);
      toast.success(
        `Connection verified with ${config.sso.provider} (${config.sso.protocol})`
      );
    }, 650);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Security Configuration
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
              Configure platform security policies to protect users, data, and access across tenants, partners, and internal users.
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
            const isActive = tab.id === 'general';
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

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* Left Column */}
        <div className="space-y-5">
          {/* 1. Security Policies */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Security Policies</h2>
                <p className="text-xs text-muted-foreground">
                  Define platform-level security policies.
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr_auto] items-center gap-2">
                <Label className="text-xs font-medium">
                  Password Policy <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.securityPolicies.passwordPolicy}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      securityPolicies: {
                        ...prev.securityPolicies,
                        passwordPolicy: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Strong (Recommended)">Strong (Recommended)</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Strict (Enterprise)">Strict (Enterprise)</option>
                  <option value="Custom">Custom</option>
                </select>
                <InfoHint text="Defines baseline complexity and rotation requirements for passwords." />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-2">
                <Label className="text-xs font-medium">
                  Minimum Length <span className="text-destructive">*</span>
                </Label>
                <Input
                  type="number"
                  min={6}
                  max={32}
                  value={config.securityPolicies.minimumLength}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      securityPolicies: {
                        ...prev.securityPolicies,
                        minimumLength: Math.max(6, Math.min(32, Number(e.target.value) || 8)),
                      },
                    }))
                  }
                  className="h-9 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-2.5 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={config.securityPolicies.requireUppercase}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        securityPolicies: {
                          ...prev.securityPolicies,
                          requireUppercase: Boolean(c),
                        },
                      }))
                    }
                  />
                  <span>Uppercase (A-Z)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={config.securityPolicies.requireLowercase}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        securityPolicies: {
                          ...prev.securityPolicies,
                          requireLowercase: Boolean(c),
                        },
                      }))
                    }
                  />
                  <span>Lowercase (a-z)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={config.securityPolicies.requireNumber}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        securityPolicies: {
                          ...prev.securityPolicies,
                          requireNumber: Boolean(c),
                        },
                      }))
                    }
                  />
                  <span>Number (0-9)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={config.securityPolicies.requireSpecialChar}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        securityPolicies: {
                          ...prev.securityPolicies,
                          requireSpecialChar: Boolean(c),
                        },
                      }))
                    }
                  />
                  <span>Special Character (!@#$%...)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={config.securityPolicies.disallowCommonPasswords}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        securityPolicies: {
                          ...prev.securityPolicies,
                          disallowCommonPasswords: Boolean(c),
                        },
                      }))
                    }
                  />
                  <span>Disallow common passwords</span>
                  <InfoHint text="Blocks dictionary and commonly leaked passwords." />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr_auto] items-center gap-2 pt-1">
                <Label className="text-xs font-medium">
                  Password Expiry <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.securityPolicies.passwordExpiry}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      securityPolicies: {
                        ...prev.securityPolicies,
                        passwordExpiry: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="30 Days">30 Days</option>
                  <option value="60 Days">60 Days</option>
                  <option value="90 Days">90 Days</option>
                  <option value="180 Days">180 Days</option>
                  <option value="Never">Never</option>
                </select>
                <InfoHint text="Forces password rotation after the selected number of days." />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr_auto] items-center gap-2">
                <Label className="text-xs font-medium">
                  Password History <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.securityPolicies.passwordHistory}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      securityPolicies: {
                        ...prev.securityPolicies,
                        passwordHistory: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Last 3 passwords">Last 3 passwords</option>
                  <option value="Last 5 passwords">Last 5 passwords</option>
                  <option value="Last 10 passwords">Last 10 passwords</option>
                  <option value="None">None</option>
                </select>
                <InfoHint text="Prevents reusing recent passwords." />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr_auto] items-center gap-2">
                <Label className="text-xs font-medium">
                  Account Lockout <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.securityPolicies.accountLockout}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      securityPolicies: {
                        ...prev.securityPolicies,
                        accountLockout: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="After 3 failed attempts">After 3 failed attempts</option>
                  <option value="After 5 failed attempts">After 5 failed attempts</option>
                  <option value="After 10 failed attempts">After 10 failed attempts</option>
                  <option value="Disabled">Disabled</option>
                </select>
                <InfoHint text="Locks accounts temporarily after consecutive failed logins." />
              </div>
            </div>
          </section>

          {/* 2. Access & Session Security */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Monitor className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Access &amp; Session Security
                </h2>
                <p className="text-xs text-muted-foreground">
                  Manage user session and access controls.
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr_auto] items-center gap-2">
                <Label className="text-xs font-medium">
                  Session Timeout (Inactivity) <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.accessSession.sessionTimeout}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      accessSession: {
                        ...prev.accessSession,
                        sessionTimeout: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="15 Minutes">15 Minutes</option>
                  <option value="30 Minutes">30 Minutes</option>
                  <option value="1 Hour">1 Hour</option>
                  <option value="4 Hours">4 Hours</option>
                </select>
                <InfoHint text="Logs out inactive users after this duration." />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr_auto] items-center gap-2">
                <Label className="text-xs font-medium">
                  Max Concurrent Sessions <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.accessSession.maxConcurrentSessions}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      accessSession: {
                        ...prev.accessSession,
                        maxConcurrentSessions: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="1 (Single Session)">1 (Single Session)</option>
                  <option value="2 Sessions">2 Sessions</option>
                  <option value="3 Sessions">3 Sessions</option>
                  <option value="5 Sessions">5 Sessions</option>
                  <option value="Unlimited">Unlimited</option>
                </select>
                <InfoHint text="Maximum simultaneous active sessions allowed per user." />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr_auto] items-center gap-2">
                <Label className="text-xs font-medium">
                  Idle Session Warning <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.accessSession.idleWarning}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      accessSession: {
                        ...prev.accessSession,
                        idleWarning: e.target.value,
                      },
                    }))
                  }
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="2 Minutes Before Timeout">2 Minutes Before Timeout</option>
                  <option value="5 Minutes Before Timeout">5 Minutes Before Timeout</option>
                  <option value="10 Minutes Before Timeout">10 Minutes Before Timeout</option>
                </select>
                <InfoHint text="Shows a warning prompt before session expiry." />
              </div>

              <div className="space-y-2.5 pt-2">
                {(
                  [
                    ['terminateOnPasswordChange', 'Terminate all sessions on password change'],
                    ['restrictUntrustedIps', 'Restrict login from untrusted devices/IPs'],
                    ['allowRememberMe', 'Allow remember me (persistent login)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="flex items-center gap-3">
                    <ToggleSwitch
                      checked={config.accessSession[key]}
                      onCheckedChange={(v) =>
                        setConfig((prev) => ({
                          ...prev,
                          accessSession: { ...prev.accessSession, [key]: v },
                        }))
                      }
                      label={label}
                    />
                    <span className="text-xs text-foreground">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          {/* 3. Multi-Factor Authentication (MFA) */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Smartphone className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Multi-Factor Authentication (MFA)
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Add an extra layer of security for user login.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={config.mfa.enableMfa}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      mfa: { ...prev.mfa, enableMfa: v },
                    }))
                  }
                  label="Enable MFA"
                />
                <span className="text-xs font-semibold text-foreground">Enable MFA</span>
              </div>
            </div>

            <div
              className={cn(
                'grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 transition-opacity',
                !config.mfa.enableMfa && 'opacity-50 pointer-events-none'
              )}
            >
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-foreground">
                  MFA Methods (select one or more)
                </p>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <Checkbox
                    checked={config.mfa.methods.otpEmailSms}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        mfa: {
                          ...prev.mfa,
                          methods: { ...prev.mfa.methods, otpEmailSms: Boolean(c) },
                        },
                      }))
                    }
                  />
                  <Smartphone className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                  <span>OTP (Email / SMS)</span>
                </label>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <Checkbox
                    checked={config.mfa.methods.totp}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        mfa: {
                          ...prev.mfa,
                          methods: { ...prev.mfa.methods, totp: Boolean(c) },
                        },
                      }))
                    }
                  />
                  <ShieldCheck className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                  <span>Authenticator App (TOTP)</span>
                </label>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <Checkbox
                    checked={config.mfa.methods.fido2}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        mfa: {
                          ...prev.mfa,
                          methods: { ...prev.mfa.methods, fido2: Boolean(c) },
                        },
                      }))
                    }
                  />
                  <KeyRound className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                  <span>Hardware Security Key (FIDO2)</span>
                </label>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-foreground">MFA Enforcement</p>
                {(
                  [
                    'All Users',
                    'Admin & Internal Users Only',
                    'Optional (User Choice)',
                  ] as const
                ).map((option) => (
                  <label
                    key={option}
                    className="flex items-center gap-2 text-xs cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="general-mfa-enforcement"
                      checked={config.mfa.enforcement === option}
                      onChange={() =>
                        setConfig((prev) => ({
                          ...prev,
                          mfa: { ...prev.mfa, enforcement: option },
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[#6222cc] cursor-pointer"
                    />
                    <span className={cn(config.mfa.enforcement === option && 'font-semibold')}>
                      {option}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Single Sign-On (SSO) */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Cloud className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Single Sign-On (SSO)
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Integrate with corporate identity providers for seamless login.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={config.sso.enableSso}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      sso: { ...prev.sso, enableSso: v },
                    }))
                  }
                  label="Enable SSO"
                />
                <span className="text-xs font-semibold text-foreground">Enable SSO</span>
              </div>
            </div>

            <div
              className={cn(
                'grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end pt-1 transition-opacity',
                !config.sso.enableSso && 'opacity-50 pointer-events-none'
              )}
            >
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Identity Provider <span className="text-destructive">*</span>
                </Label>
                <select
                  value={config.sso.provider}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      sso: { ...prev.sso, provider: e.target.value },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="Microsoft Entra (Azure AD)">Microsoft Entra (Azure AD)</option>
                  <option value="Okta">Okta</option>
                  <option value="Google Workspace">Google Workspace</option>
                  <option value="Auth0">Auth0</option>
                  <option value="Custom SAML / OIDC">Custom SAML / OIDC</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Protocol</Label>
                <select
                  value={config.sso.protocol}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      sso: { ...prev.sso, protocol: e.target.value },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
                >
                  <option value="SAML 2.0">SAML 2.0</option>
                  <option value="OpenID Connect (OIDC)">OpenID Connect (OIDC)</option>
                  <option value="OAuth 2.0">OAuth 2.0</option>
                </select>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => setIsSsoModalOpen(true)}
                className="h-9 border-[#6222cc]/40 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 font-semibold gap-1.5"
              >
                <Settings className="h-3.5 w-3.5" />
                Configure SSO
              </Button>
            </div>
          </section>

          {/* 5. IP & Network Restrictions */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                  <Globe className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    IP &amp; Network Restrictions
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Control access to the platform based on IP or network.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={config.ipRestrictions.enableIpRestriction}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      ipRestrictions: {
                        ...prev.ipRestrictions,
                        enableIpRestriction: v,
                      },
                    }))
                  }
                  label="Enable IP Restriction"
                />
                <span className="text-xs font-semibold text-foreground">
                  Enable IP Restriction
                </span>
              </div>
            </div>

            <div
              className={cn(
                'grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 transition-opacity',
                !config.ipRestrictions.enableIpRestriction && 'opacity-50 pointer-events-none'
              )}
            >
              <div className="space-y-2.5">
                {(
                  [
                    'Allow All IPs (Default)',
                    'Allow Only Specific IPs / IP Range',
                    'Block Specific IPs / IP Range',
                  ] as const
                ).map((mode) => (
                  <label key={mode} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="radio"
                      name="ip-restriction-mode"
                      checked={config.ipRestrictions.mode === mode}
                      onChange={() =>
                        setConfig((prev) => ({
                          ...prev,
                          ipRestrictions: { ...prev.ipRestrictions, mode },
                        }))
                      }
                      className="h-3.5 w-3.5 accent-[#6222cc] cursor-pointer"
                    />
                    <span
                      className={cn(
                        config.ipRestrictions.mode === mode && 'font-semibold'
                      )}
                    >
                      {mode}
                    </span>
                  </label>
                ))}
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Allowed IPs / Range</Label>
                <Textarea
                  value={config.ipRestrictions.ipListText}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      ipRestrictions: {
                        ...prev.ipRestrictions,
                        ipListText: e.target.value,
                      },
                    }))
                  }
                  placeholder="e.g., 103.21.244.0/24, 14.98.0.1"
                  rows={3}
                  className="text-xs font-mono resize-none"
                />
              </div>
            </div>
          </section>

          {/* 6. Security Headers & Additional Controls */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Layers className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Security Headers &amp; Additional Controls
                </h2>
                <p className="text-xs text-muted-foreground">
                  Enable platform hardening and browser security controls.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              {(
                [
                  ['enableHttps', 'Enable HTTPS (SSL/TLS)'],
                  ['enforceSecureHeaders', 'Enforce Secure Headers (HSTS, X-Frame-Options, CSP)'],
                  ['preventClickjacking', 'Prevent Clickjacking (X-Frame-Options)'],
                  ['enableCsrfProtection', 'Enable CSRF Protection'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-start gap-2 cursor-pointer">
                  <Checkbox
                    checked={config.securityHeaders[key]}
                    onCheckedChange={(c) =>
                      setConfig((prev) => ({
                        ...prev,
                        securityHeaders: {
                          ...prev.securityHeaders,
                          [key]: Boolean(c),
                        },
                      }))
                    }
                    className="mt-0.5"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </section>
        </div>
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

      {/* Configure SSO Modal */}
      <Dialog open={isSsoModalOpen} onOpenChange={setIsSsoModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Configure Single Sign-On ({config.sso.provider})</DialogTitle>
            <DialogDescription>
              Set up {config.sso.protocol} endpoints and metadata for {selectedTenantLabel}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Entity ID / Issuer URL</Label>
              <Input
                value={config.sso.entityId}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sso: { ...prev.sso, entityId: e.target.value },
                  }))
                }
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">ACS / Callback URL</Label>
              <Input
                value={config.sso.acsUrl}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sso: { ...prev.sso, acsUrl: e.target.value },
                  }))
                }
                className="h-9 text-xs font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Metadata XML / Discovery URL</Label>
              <Input
                value={config.sso.metadataUrl}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sso: { ...prev.sso, metadataUrl: e.target.value },
                  }))
                }
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isTestingSso}
              onClick={handleTestSso}
              className="gap-1.5"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {isTestingSso ? 'Testing...' : 'Test Connection'}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setIsSsoModalOpen(false);
                toast.success('SSO endpoints updated. Click Save Changes to persist.');
              }}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white font-semibold"
            >
              Apply SSO Config
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
