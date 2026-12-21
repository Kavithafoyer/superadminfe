'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Monitor,
  Shield,
  Lock,
  Users,
  Database,
  ShieldCheck,
  BarChart3,
  Layers,
  Laptop,
  MapPin,
  Clock,
  Building2,
  Power,
  RotateCcw,
  X,
  Save,
  ArrowRight,
  Plus,
  Trash2,
  UserCheck,
  ShieldAlert,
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
import { InfoHint, ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import {
  DEFAULT_SESSION_ACCESS_CONFIG,
  INITIAL_ACTIVE_SESSIONS,
  TENANT_SCOPE_OPTIONS,
  type ActiveSessionItem,
  type SessionAccessConfig,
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

const STORAGE_KEY_PREFIX = 'pegatto_session_access_';

export function SessionAccessScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [savedConfig, setSavedConfig] = useState<SessionAccessConfig>(
    DEFAULT_SESSION_ACCESS_CONFIG
  );
  const [config, setConfig] = useState<SessionAccessConfig>(
    DEFAULT_SESSION_ACCESS_CONFIG
  );
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);

  // Modals
  const [isDevicesOpen, setIsDevicesOpen] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceOwner, setNewDeviceOwner] = useState('');

  const [isIpAllowlistOpen, setIsIpAllowlistOpen] = useState(false);
  const [newIpLabel, setNewIpLabel] = useState('');
  const [newIpCidr, setNewIpCidr] = useState('');

  const [isAllSessionsOpen, setIsAllSessionsOpen] = useState(false);
  const [settingId, setSettingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getSessionAccessSetting(selectedTenantId ?? undefined);
        if (!active || !res) return;
        setSettingId(res.id ?? null);
        const parsed =
          res.Config_JSON && Object.keys(res.Config_JSON).length > 0
            ? ({ ...DEFAULT_SESSION_ACCESS_CONFIG, ...res.Config_JSON } as SessionAccessConfig)
            : DEFAULT_SESSION_ACCESS_CONFIG;
        setSavedConfig(parsed);
        setConfig(parsed);
        setSessions(Array.isArray(res.Active_Sessions) ? res.Active_Sessions : []);
      } catch (err) {
        console.warn('Failed to load session access settings:', err);
        if (active) {
          setSavedConfig(DEFAULT_SESSION_ACCESS_CONFIG);
          setConfig(DEFAULT_SESSION_ACCESS_CONFIG);
          setSessions([]);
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

  const handleSave = async () => {
    try {
      await platformConfigApi.saveSessionAccessSetting({
        ...(settingId ? { id: settingId } : {}),
        Tenant_Id: selectedTenantId,
        Config_JSON: config,
        Active_Sessions: sessions,
      });
      setSavedConfig(config);
      toast.success(`Session & Access rules saved to database for ${selectedTenantLabel}`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save session & access rules');
    }
  };

  const handleCancel = () => {
    setConfig(savedConfig);
    toast.info('Reverted unsaved changes');
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_SESSION_ACCESS_CONFIG);
    toast.info('Reset to default session & access rules. Click Save Changes to apply.');
  };

  const handleTerminateSession = (session: ActiveSessionItem) => {
    setSessions((prev) => prev.filter((s) => s.id !== session.id));
    toast.success(`Terminated active session for ${session.user}`);
  };

  const handleAddDevice = () => {
    if (!newDeviceName.trim() || !newDeviceOwner.trim()) {
      toast.error('Device name and owner email are required');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      deviceLocation: {
        ...prev.deviceLocation,
        trustedDevices: [
          ...prev.deviceLocation.trustedDevices,
          {
            id: `dev-${Date.now()}`,
            name: newDeviceName.trim(),
            os: 'Windows 11 / Chrome',
            owner: newDeviceOwner.trim(),
            lastSeen: 'Just now',
          },
        ],
      },
    }));
    setNewDeviceName('');
    setNewDeviceOwner('');
    toast.success('Trusted device added');
  };

  const handleAddIp = () => {
    if (!newIpLabel.trim() || !newIpCidr.trim()) {
      toast.error('Label and IP/CIDR are required');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      deviceLocation: {
        ...prev.deviceLocation,
        ipAllowlist: [
          ...prev.deviceLocation.ipAllowlist,
          {
            id: `ip-${Date.now()}`,
            label: newIpLabel.trim(),
            cidr: newIpCidr.trim(),
            addedAt: new Date().toISOString().slice(0, 10),
          },
        ],
      },
    }));
    setNewIpLabel('');
    setNewIpCidr('');
    toast.success('IP allowlist entry added');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300 border border-[#6222cc]/15">
            <Monitor className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Session &amp; Access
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
              Configure user sessions, access limits, device controls, and concurrent login rules.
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
            const isActive = tab.id === 'session-access';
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

      {/* Top 4 Policy Cards (2x2 Grid) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* 1. Session Management */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Session Management</h2>
              <p className="text-xs text-muted-foreground">
                Define session behavior and timeouts for platform users.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Session Timeout (Inactivity) <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.sessionManagement.inactivityTimeout}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sessionManagement: {
                      ...prev.sessionManagement,
                      inactivityTimeout: e.target.value,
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
              <InfoHint text="Logs out users after this period of inactivity." />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Absolute Session Timeout <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.sessionManagement.absoluteTimeout}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sessionManagement: {
                      ...prev.sessionManagement,
                      absoluteTimeout: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="4 Hours">4 Hours</option>
                <option value="8 Hours">8 Hours</option>
                <option value="12 Hours">12 Hours</option>
                <option value="24 Hours">24 Hours</option>
              </select>
              <InfoHint text="Maximum total duration of a single session regardless of activity." />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Idle Session Warning <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.sessionManagement.idleWarning}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sessionManagement: {
                      ...prev.sessionManagement,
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
              <InfoHint text="When to prompt the user before their session expires." />
            </div>

            <div className="space-y-2.5 pt-2">
              {(
                [
                  ['showCountdown', 'Show session timeout countdown to users'],
                  ['autoLogoutOnTimeout', 'Auto logout on timeout'],
                  ['invalidateOnPasswordChange', 'Invalidate all sessions on password change'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={config.sessionManagement[key]}
                    onCheckedChange={(v) =>
                      setConfig((prev) => ({
                        ...prev,
                        sessionManagement: { ...prev.sessionManagement, [key]: v },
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

        {/* 2. Concurrent Access Control */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Laptop className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Concurrent Access Control
              </h2>
              <p className="text-xs text-muted-foreground">
                Manage simultaneous logins and device access.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Max Concurrent Sessions per User <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.concurrentAccess.maxConcurrentSessions}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    concurrentAccess: {
                      ...prev.concurrentAccess,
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
              <InfoHint text="Maximum simultaneous active sessions allowed per user account." />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr_auto] items-center gap-2">
              <Label className="text-xs font-medium">
                Login Strategy on Limit <span className="text-destructive">*</span>
              </Label>
              <select
                value={config.concurrentAccess.loginStrategy}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    concurrentAccess: {
                      ...prev.concurrentAccess,
                      loginStrategy: e.target.value,
                    },
                  }))
                }
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="Block New Login">Block New Login</option>
                <option value="Terminate Oldest Session">Terminate Oldest Session</option>
                <option value="Prompt User to Choose">Prompt User to Choose</option>
              </select>
              <InfoHint text="Action taken when a user exceeds the concurrent session limit." />
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.concurrentAccess.allowAdminOverride}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      concurrentAccess: { ...prev.concurrentAccess, allowAdminOverride: v },
                    }))
                  }
                  label="Allow admin override for concurrent login"
                />
                <span className="text-xs text-foreground">
                  Allow admin override for concurrent login
                </span>
              </div>
              <div className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.concurrentAccess.terminateOldestAutomatically}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      concurrentAccess: {
                        ...prev.concurrentAccess,
                        terminateOldestAutomatically: v,
                      },
                    }))
                  }
                  label="Terminate oldest session automatically"
                />
                <span className="text-xs text-foreground">
                  Terminate oldest session automatically
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Device & Location Access */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Monitor className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Device &amp; Location Access
              </h2>
              <p className="text-xs text-muted-foreground">
                Control access based on devices, locations, and IP conditions.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
            <div className="space-y-2.5">
              {(
                [
                  ['restrictTrustedDevices', 'Restrict access to trusted devices only'],
                  ['enforceIpAllowlist', 'Enforce IP allowlist (Corporate / Office)'],
                  ['blockHighRiskLocations', 'Block access from high-risk locations'],
                  ['requireReauthNewDevice', 'Require re-authentication on new device'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={config.deviceLocation[key]}
                    onCheckedChange={(v) =>
                      setConfig((prev) => ({
                        ...prev,
                        deviceLocation: { ...prev.deviceLocation, [key]: v },
                      }))
                    }
                    label={label}
                  />
                  <span className="text-xs text-foreground">{label}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDevicesOpen(true)}
                className="h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 gap-1.5"
              >
                <Laptop className="h-3.5 w-3.5" />
                Manage Trusted Devices ({config.deviceLocation.trustedDevices.length})
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsIpAllowlistOpen(true)}
                className="h-9 text-xs font-semibold border-[#6222cc]/35 text-[#6222cc] hover:bg-[#6222cc]/5 dark:text-purple-300 gap-1.5"
              >
                <MapPin className="h-3.5 w-3.5" />
                Manage IP Allowlist ({config.deviceLocation.ipAllowlist.length})
              </Button>
            </div>
          </div>
        </section>

        {/* 4. Account Access Controls */}
        <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <Users className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Account Access Controls
              </h2>
              <p className="text-xs text-muted-foreground">
                Additional security rules for user access.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_190px] gap-4 items-start">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.accountAccess.lockAfterFailedAttempts}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      accountAccess: {
                        ...prev.accountAccess,
                        lockAfterFailedAttempts: v,
                      },
                    }))
                  }
                  label="Lock user account after failed login attempts"
                />
                <span className="text-xs text-foreground">
                  Lock user account after failed login attempts
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <ToggleSwitch
                  checked={config.accountAccess.requireReauthSensitive}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      accountAccess: {
                        ...prev.accountAccess,
                        requireReauthSensitive: v,
                      },
                    }))
                  }
                  label="Require re-authentication for sensitive actions"
                />
                <span className="text-xs text-foreground">
                  Require re-authentication for sensitive actions
                </span>
                <InfoHint text="Prompts for password/MFA before changing roles, API keys, or billing." />
              </div>

              <div className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.accountAccess.forceLogoutRoleChange}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      accountAccess: {
                        ...prev.accountAccess,
                        forceLogoutRoleChange: v,
                      },
                    }))
                  }
                  label="Force logout on role or permission change"
                />
                <span className="text-xs text-foreground">
                  Force logout on role or permission change
                </span>
              </div>

              <div className="flex items-center gap-3">
                <ToggleSwitch
                  checked={config.accountAccess.disableInactiveUsers}
                  onCheckedChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      accountAccess: {
                        ...prev.accountAccess,
                        disableInactiveUsers: v,
                      },
                    }))
                  }
                  label="Disable login for inactive users"
                />
                <span className="text-xs text-foreground">
                  Disable login for inactive users
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">
                    Max Failed Attempts <span className="text-destructive">*</span>
                  </Label>
                  <InfoHint text="Failed attempts allowed before temporary account lock." />
                </div>
                <select
                  disabled={!config.accountAccess.lockAfterFailedAttempts}
                  value={config.accountAccess.maxFailedAttempts}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      accountAccess: {
                        ...prev.accountAccess,
                        maxFailedAttempts: Number(e.target.value),
                      },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium disabled:opacity-50"
                >
                  {[3, 5, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">
                    Account Lock Duration <span className="text-destructive">*</span>
                  </Label>
                  <InfoHint text="How long the user account remains locked." />
                </div>
                <select
                  disabled={!config.accountAccess.lockAfterFailedAttempts}
                  value={config.accountAccess.accountLockDuration}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      accountAccess: {
                        ...prev.accountAccess,
                        accountLockDuration: e.target.value,
                      },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium disabled:opacity-50"
                >
                  <option value="15 Minutes">15 Minutes</option>
                  <option value="30 Minutes">30 Minutes</option>
                  <option value="1 Hour">1 Hour</option>
                  <option value="24 Hours">24 Hours</option>
                </select>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Active Sessions + Access Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Active Sessions (7 cols) */}
        <section className="xl:col-span-7 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
                <Clock className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">Active Sessions</h2>
                <p className="text-xs text-muted-foreground">
                  View and manage live user sessions.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsAllSessionsOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6222cc] dark:text-purple-300 hover:underline cursor-pointer"
            >
              <span>View All Sessions</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 pr-3 text-left font-semibold">User</th>
                  <th className="py-2 pr-3 text-left font-semibold">Device</th>
                  <th className="py-2 pr-3 text-left font-semibold">IP Address</th>
                  <th className="py-2 pr-3 text-left font-semibold">Login Time</th>
                  <th className="py-2 pr-3 text-left font-semibold">Last Activity</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sessions.slice(0, 2).map((s) => (
                  <tr key={s.id} className="hover:bg-muted/30">
                    <td className="py-2.5 pr-3 font-medium text-foreground whitespace-nowrap">
                      {s.user}
                    </td>
                    <td className="py-2.5 pr-3 text-foreground whitespace-nowrap">
                      {s.device}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-muted-foreground whitespace-nowrap">
                      {s.ipAddress}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground whitespace-nowrap">
                      {s.loginTime}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground whitespace-nowrap">
                      {s.lastActivity}
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => handleTerminateSession(s)}
                        className="border-[#6222cc]/30 text-[#6222cc] hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40 dark:text-purple-300 gap-1"
                      >
                        <Power className="h-3 w-3" />
                        Terminate
                      </Button>
                    </td>
                  </tr>
                ))}
                {sessions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-muted-foreground">
                      No active sessions remaining.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Access Summary (5 cols) */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:text-purple-300">
              <BarChart3 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Access Summary</h2>
              <p className="text-xs text-muted-foreground">
                Session and access status (last 24 hours).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: 'Active Sessions', value: String(sessions.length), icon: Monitor },
              { label: 'Trusted Devices', value: String(config.deviceLocation.trustedDevices.length), icon: UserCheck },
              { label: 'Allowlisted IPs', value: String(config.deviceLocation.ipAllowlist.length), icon: ShieldAlert },
              { label: 'Max Failed Attempts', value: String(config.accountAccess.maxFailedAttempts), icon: Lock },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-xl border border-border bg-muted/25 p-3 text-center space-y-1"
                >
                  <Icon className="h-4 w-4 mx-auto text-[#6222cc] dark:text-purple-400" />
                  <p className="text-base font-bold text-foreground">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    {stat.label}
                  </p>
                </div>
              );
            })}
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

      {/* Manage Trusted Devices Modal */}
      <Dialog open={isDevicesOpen} onOpenChange={setIsDevicesOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage Trusted Devices</DialogTitle>
            <DialogDescription>
              Approve or revoke corporate devices permitted to access {selectedTenantLabel}.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
            <Input
              value={newDeviceName}
              onChange={(e) => setNewDeviceName(e.target.value)}
              placeholder="Device name"
              className="h-9 text-xs"
            />
            <Input
              value={newDeviceOwner}
              onChange={(e) => setNewDeviceOwner(e.target.value)}
              placeholder="Owner email"
              className="h-9 text-xs"
            />
            <Button
              type="button"
              size="sm"
              onClick={handleAddDevice}
              className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add
            </Button>
          </div>

          <div className="divide-y divide-border border border-border rounded-lg max-h-56 overflow-y-auto">
            {config.deviceLocation.trustedDevices.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between px-3 py-2 text-xs gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{d.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {d.owner} &bull; {d.os}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      deviceLocation: {
                        ...prev.deviceLocation,
                        trustedDevices: prev.deviceLocation.trustedDevices.filter(
                          (item) => item.id !== d.id
                        ),
                      },
                    }))
                  }
                  aria-label={`Revoke ${d.name}`}
                  className="text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setIsDevicesOpen(false)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage IP Allowlist Modal */}
      <Dialog open={isIpAllowlistOpen} onOpenChange={setIsIpAllowlistOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage IP Allowlist</DialogTitle>
            <DialogDescription>
              Restrict corporate and administrative logins to approved IP ranges.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
            <Input
              value={newIpLabel}
              onChange={(e) => setNewIpLabel(e.target.value)}
              placeholder="Location label"
              className="h-9 text-xs"
            />
            <Input
              value={newIpCidr}
              onChange={(e) => setNewIpCidr(e.target.value)}
              placeholder="IP / CIDR (e.g. 49.207.12.0/24)"
              className="h-9 text-xs font-mono"
            />
            <Button
              type="button"
              size="sm"
              onClick={handleAddIp}
              className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add
            </Button>
          </div>

          <div className="divide-y divide-border border border-border rounded-lg max-h-56 overflow-y-auto">
            {config.deviceLocation.ipAllowlist.map((ip) => (
              <div
                key={ip.id}
                className="flex items-center justify-between px-3 py-2 text-xs gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{ip.label}</p>
                  <p className="text-[11px] font-mono text-muted-foreground">{ip.cidr}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      deviceLocation: {
                        ...prev.deviceLocation,
                        ipAllowlist: prev.deviceLocation.ipAllowlist.filter(
                          (item) => item.id !== ip.id
                        ),
                      },
                    }))
                  }
                  aria-label={`Remove ${ip.label}`}
                  className="text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setIsIpAllowlistOpen(false)}
              className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View All Sessions Modal */}
      <Dialog open={isAllSessionsOpen} onOpenChange={setIsAllSessionsOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>All Active Sessions ({sessions.length})</DialogTitle>
            <DialogDescription>
              Live authenticated sessions across {selectedTenantLabel}.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-x-auto max-h-72 overflow-y-auto border border-border rounded-lg">
            <table className="w-full text-xs">
              <thead className="bg-muted/40">
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 px-3 text-left font-semibold">User</th>
                  <th className="py-2 px-3 text-left font-semibold">Device</th>
                  <th className="py-2 px-3 text-left font-semibold">IP Address</th>
                  <th className="py-2 px-3 text-left font-semibold">Last Activity</th>
                  <th className="py-2 px-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 px-3 font-medium">{s.user}</td>
                    <td className="py-2 px-3">{s.device}</td>
                    <td className="py-2 px-3 font-mono text-muted-foreground">{s.ipAddress}</td>
                    <td className="py-2 px-3 text-muted-foreground">{s.lastActivity}</td>
                    <td className="py-2 px-3 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => handleTerminateSession(s)}
                        className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      >
                        Terminate
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <DialogFooter>
            <Button
              size="sm"
              onClick={() => setIsAllSessionsOpen(false)}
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
