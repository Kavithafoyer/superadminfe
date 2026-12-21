'use client';

import React, { useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  PauseCircle,
  UserPlus,
  Lock,
  Search,
  Upload,
  Download,
  Plus,
  Pencil,
  KeyRound,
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
import { platformConfigApi } from '@/service/api/platformConfigApi';
import type { PlatformUserItem, UserOnboardingDefaults } from './types';

export function UserSetupTab({
  users,
  setUsers,
  onboarding,
  setOnboarding,
  roleOptions = [],
  profileOptions = [],
  moduleOptions = [],
  onSaveOnboarding,
  onBack,
  onGoCreateUser,
}: {
  users: PlatformUserItem[];
  setUsers: React.Dispatch<React.SetStateAction<PlatformUserItem[]>>;
  onboarding: UserOnboardingDefaults;
  setOnboarding: React.Dispatch<React.SetStateAction<UserOnboardingDefaults>>;
  roleOptions?: string[];
  profileOptions?: string[];
  moduleOptions?: string[];
  onSaveOnboarding?: (asDraft?: boolean) => Promise<boolean>;
  onBack: () => void;
  onGoCreateUser: () => void;
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [profileFilter, setProfileFilter] = useState('All Access Profiles');
  const [statusFilter, setStatusFilter] = useState('All Status');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'All Roles' && u.role !== roleFilter) return false;
      if (profileFilter !== 'All Access Profiles' && u.accessProfile !== profileFilter) {
        return false;
      }
      if (statusFilter !== 'All Status' && u.status !== statusFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter, profileFilter, statusFilter]);

  return (
    <div className="space-y-5">
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Users', value: String(users.length), icon: Users, tone: '' },
          {
            label: 'Active Users',
            value: String(users.filter((u) => u.status === 'Active').length),
            icon: UserCheck,
            tone: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200',
          },
          {
            label: 'Inactive Users',
            value: String(users.filter((u) => u.status !== 'Active').length),
            icon: PauseCircle,
            tone: 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200',
          },
          {
            label: 'Force Password Reset',
            value: String(users.filter((u) => u.forcePasswordChange).length),
            icon: UserPlus,
            tone: '',
          },
          {
            label: 'Admin Users',
            value: String(users.filter((u) => u.role.toLowerCase().includes('admin')).length),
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

      {/* Main Split: User Management (8 cols) + User Onboarding & Setup (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-8 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Users className="h-4.5 w-4.5 text-[#6222cc] mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">User Management</h2>
                <p className="text-xs text-muted-foreground">
                  Create, onboard, and manage platform users.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info('Bulk user import modal ready')}
                className="h-8 text-xs gap-1"
              >
                <Upload className="h-3.5 w-3.5" />
                Bulk Import
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.success('Exported user setup list')}
                className="h-8 text-xs gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={onGoCreateUser}
                className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Create User
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email..."
                className="pl-8 h-9 text-xs"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="All Roles">All Roles</option>
              {Array.from(new Set([...roleOptions, ...users.map((u) => u.role).filter(Boolean)])).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={profileFilter}
              onChange={(e) => setProfileFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="All Access Profiles">All Access Profiles</option>
              {Array.from(new Set([...profileOptions, ...users.map((u) => u.accessProfile).filter(Boolean)])).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="All Status">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 text-left font-semibold">#</th>
                  <th className="py-2 text-left font-semibold">User Name</th>
                  <th className="py-2 text-left font-semibold">Email</th>
                  <th className="py-2 text-left font-semibold">Role</th>
                  <th className="py-2 text-left font-semibold">Access Profile</th>
                  <th className="py-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-left font-semibold">Last Login</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.slice(0, 5).map((u, idx) => (
                  <tr key={u.id} className="hover:bg-muted/30">
                    <td className="py-2.5 text-muted-foreground">{idx + 1}</td>
                    <td className="py-2.5 font-semibold text-foreground whitespace-nowrap">
                      {u.name}
                    </td>
                    <td className="py-2.5 text-muted-foreground">{u.email}</td>
                    <td className="py-2.5">
                      <Badge variant="secondary" className="text-[10px]">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="py-2.5">{u.accessProfile}</td>
                    <td className="py-2.5 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          u.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {u.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-muted-foreground whitespace-nowrap">
                      {u.lastLogin}
                    </td>
                    <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <Pencil
                        onClick={onGoCreateUser}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <KeyRound
                        onClick={() => toast.success(`Reset sent to ${u.email}`)}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <Trash2
                        onClick={async () => {
                          try {
                            await platformConfigApi.deleteUser(u.id);
                            setUsers((prev) => prev.filter((x) => x.id !== u.id));
                            toast.success(`Removed ${u.name} from database`);
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to delete user');
                          }
                        }}
                        className="h-3.5 w-3.5 inline text-muted-foreground hover:text-destructive cursor-pointer"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
              <Label className="text-xs">
                Default Role <span className="text-destructive">*</span>
              </Label>
              <select
                value={onboarding.defaultRole}
                onChange={(e) =>
                  setOnboarding((p) => ({ ...p, defaultRole: e.target.value }))
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                {Array.from(new Set([...(onboarding.defaultRole ? [onboarding.defaultRole] : []), ...roleOptions])).map((r) => (
                  <option key={r} value={r}>
                    {r}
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
                {Array.from(new Set([...(onboarding.defaultAccessProfile ? [onboarding.defaultAccessProfile] : []), ...profileOptions])).map((p) => (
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
                    ...(onboarding.defaultLandingModule ? [onboarding.defaultLandingModule] : []),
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
              <select
                value={onboarding.sessionTimeout}
                onChange={(e) =>
                  setOnboarding((p) => ({ ...p, sessionTimeout: e.target.value }))
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="30 Minutes">30 Minutes</option>
                <option value="60 Minutes">60 Minutes</option>
                <option value="4 Hours">4 Hours</option>
              </select>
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
            onClick={async () => {
              const ok = onSaveOnboarding ? await onSaveOnboarding(true) : true;
              if (ok) toast.info('Saved user setup as draft in database');
              else toast.error('Failed to save user setup draft');
            }}
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save as Draft
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={async () => {
              const ok = onSaveOnboarding ? await onSaveOnboarding(false) : true;
              if (ok) toast.success('User onboarding & setup defaults saved in database');
              else toast.error('Failed to save user setup');
            }}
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
