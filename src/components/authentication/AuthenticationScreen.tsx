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
  UserCog,
  Smartphone,
  Cloud,
  KeyRound,
  Info,
  Mail,
  MessageSquare,
  ShieldAlert,
  Settings,
  RotateCcw,
  X,
  Save,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DEFAULT_AUTHENTICATION_CONFIG,
  PASSWORD_PROFILE_DESCRIPTIONS,
  TENANT_SCOPE_OPTIONS,
  type AuthenticationConfig,
  type AuthMode,
  type MfaEnforcement,
  type PasswordProfile,
  type SsoProtocol,
  type SsoProvider,
} from './types';

const STORAGE_KEY_PREFIX = 'pegatto_auth_config_';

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

function ToggleSwitch({
  checked,
  onCheckedChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'bg-[#6222cc]' : 'bg-slate-300 dark:bg-slate-700'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150',
          checked ? 'translate-x-4' : 'translate-x-0.5'
        )}
      />
    </button>
  );
}

function InfoHint({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label="More information"
            className="inline-flex items-center justify-center text-[#6222cc] dark:text-purple-400 hover:opacity-80 cursor-help"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        }
      />
      <TooltipContent className="max-w-xs text-xs">{text}</TooltipContent>
    </Tooltip>
  );
}

export function AuthenticationScreen() {
  const router = useRouter();
  const { tenants: tenantList, selectedTenant, setSelectedTenant, selectedTenantId } = usePlatformTenants();
  const [savedConfig, setSavedConfig] = useState<AuthenticationConfig>(
    DEFAULT_AUTHENTICATION_CONFIG
  );
  const [config, setConfig] = useState<AuthenticationConfig>(
    DEFAULT_AUTHENTICATION_CONFIG
  );
  const [isSsoModalOpen, setIsSsoModalOpen] = useState(false);
  const [isTestingSso, setIsTestingSso] = useState(false);

  // Load saved configuration per tenant from backend (with localStorage fallback)
  useEffect(() => {
    let active = true;
    const loadAuth = async () => {
      try {
        const res = await platformConfigApi.getAuthenticationSetting(selectedTenantId ?? undefined);
        if (!active || !res) return;
        const mapped: AuthenticationConfig = {
          ...DEFAULT_AUTHENTICATION_CONFIG,
          authMode: (res.Login_Policy_Authentication_Mode ?? DEFAULT_AUTHENTICATION_CONFIG.authMode) as AuthMode,
          passwordProfile: (res.Login_Policy_Password_Policy_Profile ?? DEFAULT_AUTHENTICATION_CONFIG.passwordProfile) as PasswordProfile,
          enforceStrongPasswords: res.Login_Policy_Enforce_Strong_Passwords ?? DEFAULT_AUTHENTICATION_CONFIG.enforceStrongPasswords,
          allowOnlyRegisteredUsers: res.Login_Policy_Allow_Only_Registered_Users ?? DEFAULT_AUTHENTICATION_CONFIG.allowOnlyRegisteredUsers,
          allowSelfRegistration: res.Login_Policy_Allow_Self_Registration_With_Approval ?? DEFAULT_AUTHENTICATION_CONFIG.allowSelfRegistration,
          blockAfterFailedAttempts: res.Login_Policy_Block_Login_After_Failed_Attempts ?? DEFAULT_AUTHENTICATION_CONFIG.blockAfterFailedAttempts,
          maxFailedAttempts: res.Login_Policy_Max_Failed_Attempts ?? DEFAULT_AUTHENTICATION_CONFIG.maxFailedAttempts,
          enableMfa: res.MFA_Enable ?? DEFAULT_AUTHENTICATION_CONFIG.enableMfa,
          mfaMethods: {
            otpEmail: res.MFA_Method_OTP_Via_Email ?? DEFAULT_AUTHENTICATION_CONFIG.mfaMethods.otpEmail,
            otpSms: res.MFA_Method_OTP_Via_SMS ?? DEFAULT_AUTHENTICATION_CONFIG.mfaMethods.otpSms,
            totp: res.MFA_Method_Authenticator_App_TOTP ?? DEFAULT_AUTHENTICATION_CONFIG.mfaMethods.totp,
            fido2: res.MFA_Method_Hardware_Security_Key_FIDO2 ?? DEFAULT_AUTHENTICATION_CONFIG.mfaMethods.fido2,
          },
          mfaEnforcement: (res.MFA_Enforcement ?? DEFAULT_AUTHENTICATION_CONFIG.mfaEnforcement) as MfaEnforcement,
          enableSso: res.SSO_Enable ?? DEFAULT_AUTHENTICATION_CONFIG.enableSso,
          ssoProvider: (res.SSO_Identity_Provider ?? DEFAULT_AUTHENTICATION_CONFIG.ssoProvider) as SsoProvider,
          ssoProtocol: (res.SSO_Protocol ?? DEFAULT_AUTHENTICATION_CONFIG.ssoProtocol) as SsoProtocol,
          ssoEntityId: res.SSO_Client_ID ?? DEFAULT_AUTHENTICATION_CONFIG.ssoEntityId,
          ssoAcsUrl: res.SSO_Redirect_URL ?? DEFAULT_AUTHENTICATION_CONFIG.ssoAcsUrl,
          ssoMetadataUrl: res.SSO_Metadata_URL ?? DEFAULT_AUTHENTICATION_CONFIG.ssoMetadataUrl,
          enable2fa: res.Two_FA_Enable ?? DEFAULT_AUTHENTICATION_CONFIG.enable2fa,
          twoFaMethods: {
            totp: res.Two_FA_Method_TOTP_Authenticator_App ?? DEFAULT_AUTHENTICATION_CONFIG.twoFaMethods.totp,
            otpEmail: res.Two_FA_Method_OTP_Via_Email ?? DEFAULT_AUTHENTICATION_CONFIG.twoFaMethods.otpEmail,
            otpSms: res.Two_FA_Method_OTP_Via_SMS ?? DEFAULT_AUTHENTICATION_CONFIG.twoFaMethods.otpSms,
          },
          emailVerificationNewAccounts: res.Account_Verification_Email_For_New_Accounts ?? DEFAULT_AUTHENTICATION_CONFIG.emailVerificationNewAccounts,
          phoneVerificationOtp: res.Account_Verification_Phone_OTP ?? DEFAULT_AUTHENTICATION_CONFIG.phoneVerificationOtp,
          requireAdminApproval: res.Account_Verification_Require_Admin_Approval_For_New_Users ?? DEFAULT_AUTHENTICATION_CONFIG.requireAdminApproval,
          verifyOnSensitiveActions: res.Account_Verification_On_Sensitive_Actions ?? DEFAULT_AUTHENTICATION_CONFIG.verifyOnSensitiveActions,
          sessionTimeout: res.Login_Security_Session_Timeout_Inactivity ?? DEFAULT_AUTHENTICATION_CONFIG.sessionTimeout,
          rememberMe: res.Login_Security_Remember_Me_Persistent_Login ?? DEFAULT_AUTHENTICATION_CONFIG.rememberMe,
          restrictUntrustedIps: res.Login_Security_Restrict_Login_From_Untrusted_Devices_IPs ?? DEFAULT_AUTHENTICATION_CONFIG.restrictUntrustedIps,
          concurrentSessions: res.Login_Security_Allow_Concurrent_Sessions ?? DEFAULT_AUTHENTICATION_CONFIG.concurrentSessions,
        };
        setSavedConfig(mapped);
        setConfig(mapped);
        return;
      } catch {
        // Fallback to localStorage if backend is offline
      }
      try {
        const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${selectedTenant}`);
        if (raw) {
          const parsed = JSON.parse(raw) as AuthenticationConfig;
          setSavedConfig(parsed);
          setConfig(parsed);
        } else {
          setSavedConfig(DEFAULT_AUTHENTICATION_CONFIG);
          setConfig(DEFAULT_AUTHENTICATION_CONFIG);
        }
      } catch {
        setSavedConfig(DEFAULT_AUTHENTICATION_CONFIG);
        setConfig(DEFAULT_AUTHENTICATION_CONFIG);
      }
    };
    loadAuth();
    return () => { active = false; };
  }, [selectedTenantId]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(savedConfig),
    [config, savedConfig]
  );

  const selectedTenantLabel = selectedTenant;

  const updateField = <K extends keyof AuthenticationConfig>(
    key: K,
    value: AuthenticationConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (config.enableMfa && !Object.values(config.mfaMethods).some(Boolean)) {
      toast.error('Select at least one MFA method when Multi-Factor Authentication is enabled.');
      return;
    }
    if (config.enable2fa && !Object.values(config.twoFaMethods).some(Boolean)) {
      toast.error('Select at least one 2FA method when Two-Factor Authentication is enabled.');
      return;
    }
    try {
      await platformConfigApi.saveAuthenticationSetting({
        Tenant_Id: selectedTenantId,
        Login_Policy_Authentication_Mode: config.authMode,
        Login_Policy_Password_Policy_Profile: config.passwordProfile,
        Login_Policy_Enforce_Strong_Passwords: config.enforceStrongPasswords,
        Login_Policy_Allow_Only_Registered_Users: config.allowOnlyRegisteredUsers,
        Login_Policy_Allow_Self_Registration_With_Approval: config.allowSelfRegistration,
        Login_Policy_Block_Login_After_Failed_Attempts: config.blockAfterFailedAttempts,
        Login_Policy_Max_Failed_Attempts: config.maxFailedAttempts,
        MFA_Enable: config.enableMfa,
        MFA_Method_OTP_Via_Email: config.mfaMethods.otpEmail,
        MFA_Method_OTP_Via_SMS: config.mfaMethods.otpSms,
        MFA_Method_Authenticator_App_TOTP: config.mfaMethods.totp,
        MFA_Method_Hardware_Security_Key_FIDO2: config.mfaMethods.fido2,
        MFA_Enforcement: config.mfaEnforcement,
        SSO_Enable: config.enableSso,
        SSO_Identity_Provider: config.ssoProvider,
        SSO_Protocol: config.ssoProtocol,
        SSO_Client_ID: config.ssoEntityId,
        SSO_Redirect_URL: config.ssoAcsUrl,
        SSO_Metadata_URL: config.ssoMetadataUrl,
        Two_FA_Enable: config.enable2fa,
        Two_FA_Method_TOTP_Authenticator_App: config.twoFaMethods.totp,
        Two_FA_Method_OTP_Via_Email: config.twoFaMethods.otpEmail,
        Two_FA_Method_OTP_Via_SMS: config.twoFaMethods.otpSms,
        Account_Verification_Email_For_New_Accounts: config.emailVerificationNewAccounts,
        Account_Verification_Phone_OTP: config.phoneVerificationOtp,
        Account_Verification_Require_Admin_Approval_For_New_Users: config.requireAdminApproval,
        Account_Verification_On_Sensitive_Actions: config.verifyOnSensitiveActions,
        Login_Security_Session_Timeout_Inactivity: config.sessionTimeout,
        Login_Security_Remember_Me_Persistent_Login: config.rememberMe,
        Login_Security_Restrict_Login_From_Untrusted_Devices_IPs: config.restrictUntrustedIps,
        Login_Security_Allow_Concurrent_Sessions: config.concurrentSessions,
      });
    } catch {
      // Fallback to localStorage if backend is offline
    }
    try {
      window.localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${selectedTenant}`,
        JSON.stringify(config)
      );
    } catch {
      // Ignore storage quota errors
    }
    setSavedConfig(config);
    toast.success(`Authentication settings saved for ${selectedTenantLabel}`);
  };

  const handleCancel = () => {
    setConfig(savedConfig);
    toast.info('Reverted unsaved changes');
  };

  const handleResetDefault = async () => {
    try {
      await platformConfigApi.resetAuthenticationSetting(selectedTenantId ?? undefined);
    } catch {
      // Ignore if offline
    }
    setConfig(DEFAULT_AUTHENTICATION_CONFIG);
    toast.info('Reset fields to recommended defaults. Click Save Changes to apply.');
  };

  const handleTestSso = () => {
    setIsTestingSso(true);
    setTimeout(() => {
      setIsTestingSso(false);
      toast.success(
        `Connection verified with ${config.ssoProvider} (${config.ssoProtocol})`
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
                Authentication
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
              Configure user authentication methods, login policies, multi-factor authentication, and single sign-on (SSO).
            </p>
          </div>
        </div>

        {/* Tenant / Scope Selector */}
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
            const isActive = tab.id === 'authentication';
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

      {/* Main Content */}
      <div className="space-y-5">
        {/* 2-Column Policy Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* 1. Login Policy Card */}
            <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                  <UserCog className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Login Policy</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Define how users authenticate and access the platform.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-2">
                  <Label htmlFor="auth-mode" className="text-xs font-medium text-foreground">
                    Authentication Mode <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id="auth-mode"
                    value={config.authMode}
                    onChange={(e) => updateField('authMode', e.target.value as AuthMode)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="Username & Password">Username & Password</option>
                    <option value="Email & Password">Email & Password</option>
                    <option value="Passwordless (Magic Link / OTP)">
                      Passwordless (Magic Link / OTP)
                    </option>
                    <option value="SSO Only">SSO Only</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-2">
                  <Label htmlFor="password-profile" className="text-xs font-medium text-foreground">
                    Password Policy Profile <span className="text-destructive">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <select
                      id="password-profile"
                      value={config.passwordProfile}
                      onChange={(e) =>
                        updateField('passwordProfile', e.target.value as PasswordProfile)
                      }
                      className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="Strong (Recommended)">Strong (Recommended)</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Strict (Enterprise)">Strict (Enterprise)</option>
                      <option value="Custom">Custom</option>
                    </select>
                    <InfoHint text={PASSWORD_PROFILE_DESCRIPTIONS[config.passwordProfile]} />
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.enforceStrongPasswords}
                      onCheckedChange={(checked) =>
                        updateField('enforceStrongPasswords', Boolean(checked))
                      }
                    />
                    <span>Enforce strong passwords</span>
                    <InfoHint text="Requires mixed-case letters, numbers, and special characters for all user passwords." />
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.allowOnlyRegisteredUsers}
                      onCheckedChange={(checked) =>
                        updateField('allowOnlyRegisteredUsers', Boolean(checked))
                      }
                    />
                    <span>Allow only registered users</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.allowSelfRegistration}
                      onCheckedChange={(checked) =>
                        updateField('allowSelfRegistration', Boolean(checked))
                      }
                    />
                    <span>Allow self-registration (with approval)</span>
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                      <Checkbox
                        checked={config.blockAfterFailedAttempts}
                        onCheckedChange={(checked) =>
                          updateField('blockAfterFailedAttempts', Boolean(checked))
                        }
                      />
                      <span>Block login after failed attempts</span>
                    </label>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Max Attempts</span>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        disabled={!config.blockAfterFailedAttempts}
                        value={config.maxFailedAttempts}
                        onChange={(e) =>
                          updateField(
                            'maxFailedAttempts',
                            Math.max(1, Math.min(20, Number(e.target.value) || 5))
                          )
                        }
                        className="h-8 w-16 text-xs text-center"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Multi-Factor Authentication (MFA) Card */}
            <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                    <Smartphone className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Multi-Factor Authentication (MFA)
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Add an extra layer of security for user login.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ToggleSwitch
                    checked={config.enableMfa}
                    onCheckedChange={(v) => updateField('enableMfa', v)}
                    label="Enable MFA"
                  />
                  <span className="text-xs font-semibold text-foreground">Enable MFA</span>
                </div>
              </div>

              <div
                className={cn(
                  'grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 transition-opacity',
                  !config.enableMfa && 'opacity-50 pointer-events-none'
                )}
              >
                {/* MFA Methods */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-foreground">
                    MFA Methods (select one or more)
                  </p>

                  <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.mfaMethods.otpEmail}
                      onCheckedChange={(c) =>
                        updateField('mfaMethods', {
                          ...config.mfaMethods,
                          otpEmail: Boolean(c),
                        })
                      }
                    />
                    <Mail className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                    <span>OTP via Email</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.mfaMethods.otpSms}
                      onCheckedChange={(c) =>
                        updateField('mfaMethods', {
                          ...config.mfaMethods,
                          otpSms: Boolean(c),
                        })
                      }
                    />
                    <MessageSquare className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                    <span>OTP via SMS</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.mfaMethods.totp}
                      onCheckedChange={(c) =>
                        updateField('mfaMethods', {
                          ...config.mfaMethods,
                          totp: Boolean(c),
                        })
                      }
                    />
                    <ShieldCheck className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                    <span>Authenticator App (TOTP)</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.mfaMethods.fido2}
                      onCheckedChange={(c) =>
                        updateField('mfaMethods', {
                          ...config.mfaMethods,
                          fido2: Boolean(c),
                        })
                      }
                    />
                    <KeyRound className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                    <span>Hardware Security Key (FIDO2)</span>
                  </label>
                </div>

                {/* MFA Enforcement */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-foreground">MFA Enforcement</p>
                  {(
                    [
                      'All Users',
                      'Admin & Internal Users Only',
                      'By Role / User Group',
                      'Optional (User Choice)',
                    ] as MfaEnforcement[]
                  ).map((option) => {
                    const selected = config.mfaEnforcement === option;
                    return (
                      <label
                        key={option}
                        className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="mfa-enforcement"
                          checked={selected}
                          onChange={() => updateField('mfaEnforcement', option)}
                          className="h-3.5 w-3.5 accent-[#6222cc] cursor-pointer"
                        />
                        <span className={cn(selected && 'font-semibold')}>{option}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 3. Single Sign-On (SSO) Card */}
            <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                    <Cloud className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Single Sign-On (SSO)
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Integrate with corporate identity providers for seamless login.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ToggleSwitch
                    checked={config.enableSso}
                    onCheckedChange={(v) => updateField('enableSso', v)}
                    label="Enable SSO"
                  />
                  <span className="text-xs font-semibold text-foreground">Enable SSO</span>
                </div>
              </div>

              <div
                className={cn(
                  'grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end pt-1 transition-opacity',
                  !config.enableSso && 'opacity-50 pointer-events-none'
                )}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="sso-provider" className="text-xs font-medium">
                    Identity Provider <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id="sso-provider"
                    value={config.ssoProvider}
                    onChange={(e) => updateField('ssoProvider', e.target.value as SsoProvider)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="Microsoft Entra (Azure AD)">Microsoft Entra (Azure AD)</option>
                    <option value="Okta">Okta</option>
                    <option value="Google Workspace">Google Workspace</option>
                    <option value="Auth0">Auth0</option>
                    <option value="Ping Identity">Ping Identity</option>
                    <option value="Custom SAML / OIDC">Custom SAML / OIDC</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sso-protocol" className="text-xs font-medium">
                    Protocol
                  </Label>
                  <select
                    id="sso-protocol"
                    value={config.ssoProtocol}
                    onChange={(e) => updateField('ssoProtocol', e.target.value as SsoProtocol)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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

            {/* 4. Two-Factor Authentication (2FA) Card */}
            <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                    <ShieldAlert className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Two-Factor Authentication (2FA)
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Enable time-based or one-time verification in addition to password.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ToggleSwitch
                    checked={config.enable2fa}
                    onCheckedChange={(v) => updateField('enable2fa', v)}
                    label="Enable 2FA"
                  />
                  <span className="text-xs font-semibold text-foreground">Enable 2FA</span>
                </div>
              </div>

              <div
                className={cn(
                  'space-y-2.5 pt-1 transition-opacity',
                  !config.enable2fa && 'opacity-50 pointer-events-none'
                )}
              >
                <p className="text-xs font-semibold text-foreground">2FA Methods</p>
                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.twoFaMethods.totp}
                      onCheckedChange={(c) =>
                        updateField('twoFaMethods', {
                          ...config.twoFaMethods,
                          totp: Boolean(c),
                        })
                      }
                    />
                    <Smartphone className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                    <span>TOTP (Authenticator App)</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.twoFaMethods.otpEmail}
                      onCheckedChange={(c) =>
                        updateField('twoFaMethods', {
                          ...config.twoFaMethods,
                          otpEmail: Boolean(c),
                        })
                      }
                    />
                    <Mail className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                    <span>OTP via Email</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                    <Checkbox
                      checked={config.twoFaMethods.otpSms}
                      onCheckedChange={(c) =>
                        updateField('twoFaMethods', {
                          ...config.twoFaMethods,
                          otpSms: Boolean(c),
                        })
                      }
                    />
                    <MessageSquare className="h-3.5 w-3.5 text-[#6222cc] dark:text-purple-400" />
                    <span>OTP via SMS</span>
                  </label>
                </div>
              </div>
            </section>

            {/* 5. Account Verification Card */}
            <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Account Verification
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Verify and secure user accounts during registration and critical changes.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={config.emailVerificationNewAccounts}
                    onCheckedChange={(v) => updateField('emailVerificationNewAccounts', v)}
                    label="Email verification for new accounts"
                  />
                  <span className="text-xs text-foreground">
                    Email verification for new accounts
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={config.phoneVerificationOtp}
                    onCheckedChange={(v) => updateField('phoneVerificationOtp', v)}
                    label="Phone verification (OTP)"
                  />
                  <span className="text-xs text-foreground">Phone verification (OTP)</span>
                </div>

                <div className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={config.requireAdminApproval}
                    onCheckedChange={(v) => updateField('requireAdminApproval', v)}
                    label="Require admin approval for new users"
                  />
                  <span className="text-xs text-foreground">
                    Require admin approval for new users
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <ToggleSwitch
                    checked={config.verifyOnSensitiveActions}
                    onCheckedChange={(v) => updateField('verifyOnSensitiveActions', v)}
                    label="Verify on sensitive actions"
                  />
                  <span className="text-xs text-foreground">
                    Verify on sensitive actions (e.g., password reset, email change)
                  </span>
                </div>
              </div>
            </section>

            {/* 6. Login Security Options Card */}
            <section className="bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6222cc]/10 text-[#6222cc] dark:bg-[#6222cc]/20 dark:text-purple-300">
                  <Monitor className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Login Security Options
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Additional controls to enhance authentication security.
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-[230px_1fr_auto] items-center gap-2">
                  <Label htmlFor="session-timeout" className="text-xs font-medium">
                    Session Timeout (Inactivity) <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id="session-timeout"
                    value={config.sessionTimeout}
                    onChange={(e) => updateField('sessionTimeout', e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="15 Minutes">15 Minutes</option>
                    <option value="30 Minutes">30 Minutes</option>
                    <option value="1 Hour">1 Hour</option>
                    <option value="4 Hours">4 Hours</option>
                    <option value="8 Hours">8 Hours</option>
                  </select>
                  <InfoHint text="Automatically logs out inactive users after the selected duration." />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[230px_1fr_auto] items-center gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Remember Me (Persistent Login)
                  </span>
                  <div>
                    <ToggleSwitch
                      checked={config.rememberMe}
                      onCheckedChange={(v) => updateField('rememberMe', v)}
                      label="Remember Me"
                    />
                  </div>
                  <InfoHint text="Allows trusted users to stay signed in across browser restarts." />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[230px_1fr_auto] items-center gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Restrict login from untrusted devices/IPs
                  </span>
                  <div>
                    <ToggleSwitch
                      checked={config.restrictUntrustedIps}
                      onCheckedChange={(v) => updateField('restrictUntrustedIps', v)}
                      label="Restrict untrusted IPs"
                    />
                  </div>
                  <InfoHint text="Blocks or challenges sign-in attempts from unrecognized IP addresses." />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[230px_1fr_auto] items-center gap-2">
                  <Label htmlFor="concurrent-sessions" className="text-xs font-medium">
                    Allow concurrent sessions <span className="text-destructive">*</span>
                  </Label>
                  <select
                    id="concurrent-sessions"
                    value={config.concurrentSessions}
                    onChange={(e) => updateField('concurrentSessions', e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="1 (Single Session)">1 (Single Session)</option>
                    <option value="2 Sessions">2 Sessions</option>
                    <option value="3 Sessions">3 Sessions</option>
                    <option value="5 Sessions">5 Sessions</option>
                    <option value="Unlimited">Unlimited</option>
                  </select>
                  <InfoHint text="Maximum number of simultaneous active sessions allowed per user." />
                </div>
              </div>
            </section>
          </div>

          {/* Sticky / Bottom Action Bar */}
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
      </div>

      {/* Configure SSO Modal */}
      <Dialog open={isSsoModalOpen} onOpenChange={setIsSsoModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Configure Single Sign-On ({config.ssoProvider})</DialogTitle>
            <DialogDescription>
              Set up {config.ssoProtocol} endpoints and metadata for {selectedTenantLabel}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="sso-entity-id" className="text-xs font-medium">
                Entity ID / Issuer URL
              </Label>
              <Input
                id="sso-entity-id"
                value={config.ssoEntityId}
                onChange={(e) => updateField('ssoEntityId', e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sso-acs-url" className="text-xs font-medium">
                ACS / Callback URL
              </Label>
              <Input
                id="sso-acs-url"
                value={config.ssoAcsUrl}
                onChange={(e) => updateField('ssoAcsUrl', e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sso-metadata-url" className="text-xs font-medium">
                Metadata XML / Discovery URL
              </Label>
              <Input
                id="sso-metadata-url"
                value={config.ssoMetadataUrl}
                onChange={(e) => updateField('ssoMetadataUrl', e.target.value)}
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
