'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  UserCheck,
  PauseCircle,
  PlayCircle,
  UserPlus,
  Lock,
  Search,
  Plus,
  Pencil,
  Trash2,
  Settings,
  ArrowLeft,
  Save,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ToggleSwitch } from '@/components/branding-ui/sharedControls';
import type {
  PlatformUserItem,
  UserOnboardingDefaults,
  UserSetupRecord,
} from './types';

export function UserSetupTab({
  users,
  onboarding,
  setOnboarding,
  userSetups,
  setUserSetups,
  roleOptions = [],
  profileOptions = [],
  branchOptions = [],
  moduleOptions = [],
  onSaveOnboarding,
  onBack,
  onGoCreateUser,
}: {
  users: PlatformUserItem[];
  setUsers: React.Dispatch<React.SetStateAction<PlatformUserItem[]>>;
  onboarding: UserOnboardingDefaults;
  setOnboarding: React.Dispatch<React.SetStateAction<UserOnboardingDefaults>>;
  userSetups: UserSetupRecord[];
  setUserSetups: React.Dispatch<React.SetStateAction<UserSetupRecord[]>>;
  roleOptions?: string[];
  profileOptions?: string[];
  branchOptions?: string[];
  moduleOptions?: string[];
  onSaveOnboarding?: (
    asDraft?: boolean,
    nextSetups?: UserSetupRecord[],
    nextDefaults?: UserOnboardingDefaults
  ) => Promise<boolean>;
  onBack: () => void;
  onGoCreateUser: () => void;
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [profileFilter, setProfileFilter] = useState('All Access Profiles');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const [editingSetupId, setEditingSetupId] = useState<string | null>(
    userSetups[0]?.id || null
  );
  const [setupName, setSetupName] = useState<string>(
    userSetups[0]?.setupName || ''
  );

  const nonSuperAdminRoles = useMemo(
    () =>
      roleOptions.filter(
        (r) => r.trim().toLowerCase() !== 'super admin' && r.trim().toLowerCase() !== 'superadmin'
      ),
    [roleOptions]
  );

  const defaultRoleValue = useMemo(() => {
    if (
      onboarding.defaultRole &&
      onboarding.defaultRole.trim().toLowerCase() !== 'super admin' &&
      onboarding.defaultRole.trim().toLowerCase() !== 'superadmin'
    ) {
      return onboarding.defaultRole;
    }
    const userRole = nonSuperAdminRoles.find((r) => r.trim().toLowerCase() === 'user');
    return userRole || nonSuperAdminRoles[0] || 'User';
  }, [onboarding.defaultRole, nonSuperAdminRoles]);

  const filteredSetups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return userSetups.filter((s) => {
      if (roleFilter !== 'All Roles' && s.defaultRole !== roleFilter) return false;
      if (
        profileFilter !== 'All Access Profiles' &&
        s.defaultAccessProfile !== profileFilter
      ) {
        return false;
      }
      if (statusFilter !== 'All Status' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.setupName.toLowerCase().includes(q) ||
        s.defaultRole.toLowerCase().includes(q) ||
        s.defaultAccessProfile.toLowerCase().includes(q) ||
        (s.defaultBranch || '').toLowerCase().includes(q)
      );
    });
  }, [userSetups, search, roleFilter, profileFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSetups.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedSetups = filteredSetups.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleLoadSetup = (s: UserSetupRecord) => {
    setEditingSetupId(s.id);
    setSetupName(s.setupName);
    setOnboarding({
      defaultRole: s.defaultRole,
      defaultAccessProfile: s.defaultAccessProfile,
      defaultBranch: s.defaultBranch || branchOptions[0] || '',
      defaultLandingModule: s.defaultLandingModule,
      requireApproval: s.requireApproval,
      sendWelcomeEmail: s.sendWelcomeEmail,
      forcePasswordChange: s.forcePasswordChange,
      sessionTimeout: s.sessionTimeout,
      allowedLoginDevices: s.allowedLoginDevices,
    });
  };

  const handleNewSetup = () => {
    setEditingSetupId(null);
    setSetupName('');
    setOnboarding({
      defaultRole: nonSuperAdminRoles.find((r) => r.trim().toLowerCase() === 'user') || nonSuperAdminRoles[0] || 'User',
      defaultAccessProfile: profileOptions[0] || '',
      defaultBranch: branchOptions[0] || '',
      defaultLandingModule: moduleOptions[0] || 'Dashboard',
      requireApproval: true,
      sendWelcomeEmail: true,
      forcePasswordChange: true,
      sessionTimeout: '60 Minutes',
      allowedLoginDevices: 'Multiple Devices',
    });
  };

  const handleSave = async (asDraft: boolean) => {
    const resolvedName =
      setupName.trim() ||
      `${onboarding.defaultRole || 'Role'} — ${onboarding.defaultAccessProfile || 'Profile'}`;
    const record: UserSetupRecord = {
      id: editingSetupId || `setup-${Date.now()}`,
      setupName: resolvedName,
      ...onboarding,
      status: asDraft ? 'Draft' : 'Active',
      updatedAt: new Date().toLocaleDateString('en-IN'),
    };
    const exists = userSetups.some((s) => s.id === record.id);
    const nextSetups = exists
      ? userSetups.map((s) => (s.id === record.id ? record : s))
      : [record, ...userSetups];
    setUserSetups(nextSetups);
    setEditingSetupId(record.id);
    setSetupName(resolvedName);
    const ok = onSaveOnboarding
      ? await onSaveOnboarding(asDraft, nextSetups, onboarding)
      : true;
    if (ok) {
      toast.success(
        asDraft
          ? `Saved "${resolvedName}" as draft in database`
          : `Saved "${resolvedName}" in database`
      );
    } else {
      toast.error('Failed to save user setup');
    }
  };

  const handleToggleStatus = async (s: UserSetupRecord) => {
    const nextStatus: 'Active' | 'Inactive' =
      s.status === 'Active' ? 'Inactive' : 'Active';
    const nextSetups = userSetups.map((x) =>
      x.id === s.id ? { ...x, status: nextStatus } : x
    );
    setUserSetups(nextSetups);
    if (onSaveOnboarding) {
      await onSaveOnboarding(false, nextSetups, onboarding);
    }
    toast.success(
      nextStatus === 'Inactive'
        ? `Paused "${s.setupName}" (Inactive)`
        : `Activated "${s.setupName}"`
    );
  };

  const handleDeleteSetup = async (s: UserSetupRecord) => {
    const nextSetups = userSetups.filter((x) => x.id !== s.id);
    setUserSetups(nextSetups);
    if (editingSetupId === s.id) {
      setEditingSetupId(null);
      setSetupName('');
    }
    if (onSaveOnboarding) {
      await onSaveOnboarding(false, nextSetups, onboarding);
    }
    toast.success(`Deleted "${s.setupName}"`);
  };

  return (
    <div className="space-y-5">
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Setups', value: String(userSetups.length), icon: Settings, tone: '' },
          {
            label: 'Active Setups',
            value: String(userSetups.filter((s) => s.status === 'Active').length),
            icon: UserCheck,
            tone: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200',
          },
          {
            label: 'Inactive Setups',
            value: String(userSetups.filter((s) => s.status === 'Inactive').length),
            icon: PauseCircle,
            tone: 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200',
          },
          {
            label: 'Total Users',
            value: String(users.length),
            icon: Users,
            tone: '',
          },
          {
            label: 'Roles Linked',
            value: String(
              new Set(userSetups.map((s) => s.defaultRole).filter(Boolean)).size
            ),
            icon: Lock,
            tone: '',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={cn(
                'bg-card border border-border rounded-xl p-4 shadow-sm flex items-center gap-3',
                kpi.tone
              )}
            >
              <Icon className="h-5 w-5 text-[#6222cc] shrink-0" />
              <div>
                <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                <p className="text-lg font-bold text-foreground">{kpi.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Created User Setup List (8 cols) + User Onboarding & Setup (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-8 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <UserPlus className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  User Setup List ({filteredSetups.length})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Saved user onboarding &amp; setup configurations for the selected tenant.
                </p>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={handleNewSetup}
              className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              New Setup
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search setup..."
                className="pl-8 h-9 text-xs"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="All Roles">All Roles</option>
              {Array.from(
                new Set([...nonSuperAdminRoles, ...userSetups.map((s) => s.defaultRole).filter(Boolean)])
              ).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={profileFilter}
              onChange={(e) => { setProfileFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="All Access Profiles">All Access Profiles</option>
              {Array.from(
                new Set([
                  ...profileOptions,
                  ...userSetups.map((s) => s.defaultAccessProfile).filter(Boolean),
                ])
              ).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="All Status">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Draft">Draft</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="px-2 py-2 text-left font-semibold">#</th>
                  <th className="px-2 py-2 text-left font-semibold">Setup Name</th>
                  <th className="px-2 py-2 text-left font-semibold">Default Role</th>
                  <th className="px-2 py-2 text-left font-semibold">Access Profile</th>
                  <th className="px-2 py-2 text-left font-semibold">Branch</th>
                  <th className="px-2 py-2 text-left font-semibold">Session</th>
                  <th className="px-2 py-2 text-center font-semibold">Status</th>
                  <th className="px-2 py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {pagedSetups.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground">
                      No user setups created yet. Configure on the right and click &quot;Save User Setup&quot;.
                    </td>
                  </tr>
                ) : (
                  pagedSetups.map((s, idx) => (
                    <tr
                      key={s.id}
                      onClick={() => handleLoadSetup(s)}
                      className={cn(
                        'cursor-pointer',
                        editingSetupId === s.id ? 'bg-[#6222cc]/10' : 'hover:bg-muted/30'
                      )}
                    >
                      <td className="px-2 py-2.5 text-muted-foreground">{(safePage - 1) * pageSize + idx + 1}</td>
                      <td className="px-2 py-2.5 font-semibold text-foreground">
                        {s.setupName}
                      </td>
                      <td className="px-2 py-2.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {s.defaultRole}
                        </Badge>
                      </td>
                      <td className="px-2 py-2.5">{s.defaultAccessProfile || <span className="text-rose-600">Not assigned</span>}</td>
                      <td className="px-2 py-2.5 text-muted-foreground">{s.defaultBranch || branchOptions[0] || '—'}</td>
                      <td className="px-2 py-2.5 text-muted-foreground whitespace-nowrap">{s.sessionTimeout}</td>
                      <td className="px-2 py-2.5 text-center">
                        <Badge
                          variant="ghost"
                          className={cn(
                            'text-[10px] px-2 py-0 rounded-full',
                            s.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          )}
                        >
                          {s.status}
                        </Badge>
                      </td>
                      <td
                        className="px-2 py-2.5 text-right space-x-1.5 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          title={s.status === 'Active' ? 'Pause (Make Inactive)' : 'Activate'}
                          aria-label={s.status === 'Active' ? 'Pause setup' : 'Activate setup'}
                          onClick={() => handleToggleStatus(s)}
                          className="inline-flex items-center cursor-pointer align-middle"
                        >
                          {s.status === 'Active' ? (
                            <PauseCircle className="h-3.5 w-3.5 text-amber-600 hover:text-amber-700" />
                          ) : (
                            <PlayCircle className="h-3.5 w-3.5 text-emerald-600 hover:text-emerald-700" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Edit setup"
                          aria-label="Edit setup"
                          onClick={() => handleLoadSetup(s)}
                          className="inline-flex items-center cursor-pointer align-middle"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#6222cc]" />
                        </button>
                        <button
                          type="button"
                          title="Delete setup"
                          aria-label="Delete setup"
                          onClick={() => handleDeleteSetup(s)}
                          className="inline-flex items-center cursor-pointer align-middle"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-muted-foreground">
            <span>
              {pagedSetups.length} of {filteredSetups.length} setups
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setPage(pNum)}
                  className={cn(
                    'h-7 min-w-7 rounded-md px-2 text-xs font-medium transition-colors',
                    pNum === safePage
                      ? 'bg-[#6222cc] text-white'
                      : 'border border-border bg-background hover:bg-muted'
                  )}
                >
                  {pNum}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right: User Onboarding & Setup (4 cols) */}
        <section className="xl:col-span-4 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
          <div className="flex items-start gap-2.5">
            <Settings className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                User Onboarding &amp; Setup
              </h2>
              <p className="text-xs text-muted-foreground">
                Define default settings for new users.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs">Setup Name</Label>
              <Input
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                placeholder="e.g., CBS Admin Onboarding"
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs">
                Default Role <span className="text-destructive">*</span>
              </Label>
              <select
                value={defaultRoleValue}
                onChange={(e) =>
                  setOnboarding((p) => ({ ...p, defaultRole: e.target.value }))
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                {Array.from(new Set(['User', ...nonSuperAdminRoles])).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs">
                Default Branch <span className="text-destructive">*</span>
              </Label>
              <select
                value={onboarding.defaultBranch || branchOptions[0] || ''}
                onChange={(e) =>
                  setOnboarding((p) => ({ ...p, defaultBranch: e.target.value }))
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="">Select branch...</option>
                {Array.from(
                  new Set([
                    ...(onboarding.defaultBranch ? [onboarding.defaultBranch] : []),
                    ...branchOptions,
                  ])
                ).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs">
                Default Access Profile <span className="text-destructive">*</span>
              </Label>
              <select
                value={onboarding.defaultAccessProfile}
                onChange={(e) =>
                  setOnboarding((p) => ({ ...p, defaultAccessProfile: e.target.value }))
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                {Array.from(
                  new Set([
                    ...(onboarding.defaultAccessProfile
                      ? [onboarding.defaultAccessProfile]
                      : []),
                    ...profileOptions,
                  ])
                ).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs">Default Landing Module</Label>
              <select
                value={onboarding.defaultLandingModule}
                onChange={(e) =>
                  setOnboarding((p) => ({ ...p, defaultLandingModule: e.target.value }))
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                {Array.from(
                  new Set([
                    ...(onboarding.defaultLandingModule
                      ? [onboarding.defaultLandingModule]
                      : []),
                    'Dashboard',
                    ...moduleOptions,
                  ])
                ).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span>User Approval</span>
              <div className="flex items-center gap-2">
                <ToggleSwitch
                  checked={onboarding.requireApproval}
                  onCheckedChange={(v) =>
                    setOnboarding((p) => ({ ...p, requireApproval: v }))
                  }
                />
                <span className="text-[11px] text-muted-foreground">Require approval</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span>Welcome Email</span>
              <div className="flex items-center gap-2">
                <ToggleSwitch
                  checked={onboarding.sendWelcomeEmail}
                  onCheckedChange={(v) =>
                    setOnboarding((p) => ({ ...p, sendWelcomeEmail: v }))
                  }
                />
                <span className="text-[11px] text-muted-foreground">Send details</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span>Force Password Change</span>
              <div className="flex items-center gap-2">
                <ToggleSwitch
                  checked={onboarding.forcePasswordChange}
                  onCheckedChange={(v) =>
                    setOnboarding((p) => ({ ...p, forcePasswordChange: v }))
                  }
                />
                <span className="text-[11px] text-muted-foreground">On first login</span>
              </div>
            </div>

            <div className="grid grid-cols-[135px_1fr] items-center gap-2 pt-1">
              <Label className="text-xs">Session Timeout</Label>
              <div>
                <Input
                  value={onboarding.sessionTimeout}
                  readOnly
                  disabled
                  className="h-9 bg-muted/50 text-xs"
                />
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  Edited in{' '}
                  <Link href="/general-settings" className="font-medium text-[#6222cc] underline">
                    General Settings
                  </Link>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-[135px_1fr] items-center gap-2">
              <Label className="text-xs">Allowed Login Devices</Label>
              <select
                value={onboarding.allowedLoginDevices}
                onChange={(e) =>
                  setOnboarding((p) => ({ ...p, allowedLoginDevices: e.target.value }))
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="Multiple Devices">Multiple Devices</option>
                <option value="Single Device Only">Single Device Only</option>
                <option value="Trusted Corporate Devices">
                  Trusted Corporate Devices
                </option>
              </select>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
          Back to Access Profile
        </Button>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleSave(true)}
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save as Draft
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => handleSave(false)}
            className="bg-[#6222cc] hover:bg-[#521bb0] text-white font-semibold"
          >
            <Check className="h-3.5 w-3.5 mr-1.5" />
            Save User Setup
          </Button>
        </div>
      </div>
    </div>
  );
}
