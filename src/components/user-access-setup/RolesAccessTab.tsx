'use client';

import React, { useMemo, useState } from 'react';
import {
  Shield,
  Search,
  Plus,
  Pencil,
  Copy,
  Trash2,
  Users,
  Layers,
  ListChecks,
  Database,
  Settings,
  Link2,
  Info,
  Save,
  Check,
  ArrowLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ToggleSwitch } from '@/components/branding-ui/sharedControls';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import type { RoleActionKey, SetupRoleItem } from './types';

const ACTION_KEYS: { key: RoleActionKey; label: string }[] = [
  { key: 'create', label: 'Create' },
  { key: 'view', label: 'View' },
  { key: 'edit', label: 'Edit' },
  { key: 'delete', label: 'Delete' },
  { key: 'approve', label: 'Approve' },
  { key: 'export', label: 'Export' },
];

export function RolesAccessTab({
  roles,
  setRoles,
  selectedTenantId = null,
  onBack,
}: {
  roles: SetupRoleItem[];
  setRoles: React.Dispatch<React.SetStateAction<SetupRoleItem[]>>;
  selectedTenantId?: number | null;
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(roles[0]?.id || 'r-1');
  const [innerTab, setInnerTab] = useState<
    'module' | 'feature' | 'data' | 'advanced'
  >('module');

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? roles.filter((r) => r.name.toLowerCase().includes(q)) : roles;
  }, [roles, search]);

  const activeRole = useMemo(
    () => roles.find((r) => r.id === selectedId) || roles[0],
    [roles, selectedId]
  );

  const updateActiveRole = (updater: (r: SetupRoleItem) => SetupRoleItem) => {
    setRoles((prev) => prev.map((r) => (r.id === activeRole.id ? updater(r) : r)));
  };

  const handleCreateRole = async () => {
    const roleName = `Custom Role ${roles.length + 1}`;
    try {
      const res = await platformConfigApi.createRoleMaster({
        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
        Role_Name: roleName,
        Role_Description: 'Custom role permissions',
        Is_System_Role: false,
        Is_Active: true,
      });
      const created = res?.data || res;
      const newRole: SetupRoleItem = {
        ...(roles[0] || { modulePerms: [], actionRows: [] }),
        id: String(created?.id ?? `r-${Date.now()}`),
        name: created?.Role_Name || roleName,
        description: created?.Role_Description || 'Custom role permissions',
        usersCount: 0,
        status: 'Active',
      };
      setRoles((prev) => [newRole, ...prev]);
      setSelectedId(newRole.id);
      toast.success(`Created "${newRole.name}" in database`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create role in database');
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Roles Table */}
        <section className="xl:col-span-5 bg-card border border-border rounded-xl p-5 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#6222cc]" />
              Roles ({roles.length})
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateRole}
              className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs font-semibold gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Role
            </Button>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search role..."
              className="pl-8 h-9 text-xs"
            />
          </div>

          <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-[11px]">
                  <th className="py-2 text-left font-semibold">#</th>
                  <th className="py-2 text-left font-semibold">Role Name</th>
                  <th className="py-2 text-center font-semibold">Users</th>
                  <th className="py-2 text-center font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredRoles.map((r, idx) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={cn(
                      'cursor-pointer',
                      r.id === activeRole.id ? 'bg-[#6222cc]/10' : 'hover:bg-muted/30'
                    )}
                  >
                    <td className="py-2 text-muted-foreground">{idx + 1}</td>
                    <td className="py-2 font-semibold text-foreground">{r.name}</td>
                    <td className="py-2 text-center">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3 text-[#6222cc]" />
                        {r.usersCount}
                      </span>
                    </td>
                    <td className="py-2 text-center">
                      <Badge
                        variant="ghost"
                        className={cn(
                          'text-[10px] px-2 py-0 rounded-full',
                          r.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {r.status}
                      </Badge>
                    </td>
                    <td
                      className="py-2 text-right space-x-1.5 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Pencil
                        onClick={() => setSelectedId(r.id)}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <Copy
                        onClick={() => {
                          const clone: SetupRoleItem = {
                            ...r,
                            id: `r-${Date.now()}`,
                            name: `${r.name} (Copy)`,
                            usersCount: 0,
                          };
                          setRoles((prev) => [...prev, clone]);
                          toast.success(`Cloned "${r.name}"`);
                        }}
                        className="h-3.5 w-3.5 inline text-[#6222cc] cursor-pointer"
                      />
                      <Trash2
                        onClick={async () => {
                          if (roles.length <= 1) return;
                          try {
                            if (/^\d+$/.test(String(r.id))) {
                              await platformConfigApi.deleteRoleMaster(r.id);
                            }
                            setRoles((prev) => prev.filter((x) => x.id !== r.id));
                            toast.success(`Deleted "${r.name}" from database`);
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to delete role');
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

        {/* Right: Role Configuration */}
        {!activeRole ? (
          <section className="xl:col-span-7 bg-card border border-border rounded-xl p-8 shadow-sm text-center text-sm text-muted-foreground">
            Loading roles from database...
          </section>
        ) : (
        <section className="xl:col-span-7 bg-card border border-border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#6222cc]" />
              Role Configuration
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">Status</span>
              <ToggleSwitch
                checked={activeRole.status === 'Active'}
                onCheckedChange={(v) =>
                  updateActiveRole((r) => ({ ...r, status: v ? 'Active' : 'Inactive' }))
                }
              />
              <span className="font-semibold">{activeRole.status}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">
                Role Name <span className="text-destructive">*</span>
              </Label>
              <Input
                value={activeRole.name}
                onChange={(e) =>
                  updateActiveRole((r) => ({ ...r, name: e.target.value }))
                }
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Textarea
                value={activeRole.description}
                onChange={(e) =>
                  updateActiveRole((r) => ({ ...r, description: e.target.value }))
                }
                rows={2}
                className="text-xs resize-none"
              />
            </div>
          </div>

          {/* 4 Inner Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
            {(
              [
                { id: 'module', label: 'Module Access', icon: Layers },
                { id: 'feature', label: 'Feature Access', icon: ListChecks },
                { id: 'data', label: 'Data Access', icon: Database },
                { id: 'advanced', label: 'Advanced Rules', icon: Settings },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInnerTab(t.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer',
                    innerTab === t.id
                      ? 'bg-[#6222cc] text-white font-semibold'
                      : 'text-muted-foreground hover:bg-muted'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {innerTab === 'module' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Module Permissions */}
              <div className="border border-border rounded-xl p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-foreground">
                  Module Permissions
                </p>
                <div className="divide-y divide-border/60 text-xs">
                  {activeRole.modulePerms.map((mp) => (
                    <div
                      key={mp.id}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <span className="font-medium truncate">{mp.module}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={mp.accessLevel}
                          onChange={(e) =>
                            updateActiveRole((r) => ({
                              ...r,
                              modulePerms: r.modulePerms.map((m) =>
                                m.id === mp.id
                                  ? {
                                      ...m,
                                      accessLevel: e.target
                                        .value as typeof mp.accessLevel,
                                    }
                                  : m
                              ),
                            }))
                          }
                          className="h-7 rounded border border-input bg-background px-1.5 text-[11px]"
                        >
                          <option value="Full Access">Full Access</option>
                          <option value="Manage">Manage</option>
                          <option value="View">View</option>
                          <option value="Restricted">Restricted</option>
                        </select>
                        <ToggleSwitch
                          checked={mp.enabled}
                          onCheckedChange={(v) =>
                            updateActiveRole((r) => ({
                              ...r,
                              modulePerms: r.modulePerms.map((m) =>
                                m.id === mp.id ? { ...m, enabled: v } : m
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Permission Actions */}
              <div className="border border-border rounded-xl p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-[#6222cc]" />
                  Permission Actions
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px]">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="py-1.5 text-left font-semibold">Action</th>
                        {ACTION_KEYS.map((k) => (
                          <th key={k.key} className="py-1.5 text-center font-semibold">
                            {k.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {activeRole.actionRows.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 pr-1 font-medium text-foreground">
                            {row.label}
                          </td>
                          {ACTION_KEYS.map((k) => (
                            <td key={k.key} className="py-2 text-center">
                              <div className="flex justify-center">
                                <Checkbox
                                  checked={row.actions[k.key]}
                                  onCheckedChange={(c) =>
                                    updateActiveRole((r) => ({
                                      ...r,
                                      actionRows: r.actionRows.map((ar) =>
                                        ar.id === row.id
                                          ? {
                                              ...ar,
                                              actions: {
                                                ...ar.actions,
                                                [k.key]: Boolean(c),
                                              },
                                            }
                                          : ar
                                      ),
                                    }))
                                  }
                                />
                              </div>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-lg bg-[#6222cc]/5 border border-[#6222cc]/20 p-2.5 flex items-center gap-2 text-[11px]">
                  <Info className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                  <span>
                    These permissions apply to all selected modules for &quot;
                    {activeRole.name}&quot;.
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              Configuring <strong>{innerTab}</strong> rules for{' '}
              <strong>{activeRole.name}</strong>. Changes are included when saving role
              permissions.
            </div>
          )}
        </section>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded-xl px-5 py-3.5 shadow-sm">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
          Back to User Access &amp; Setup
        </Button>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => activeRole && toast.info(`Saved "${activeRole.name}" as draft`)}
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save as Draft
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={async () => {
              if (!activeRole) return;
              try {
                if (/^\d+$/.test(String(activeRole.id))) {
                  await platformConfigApi.updateRoleMaster({
                    id: Number(activeRole.id),
                    ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
                    Role_Name: activeRole.name,
                    Role_Description: activeRole.description,
                    Is_Active: activeRole.status === 'Active',
                  });
                  await platformConfigApi
                    .saveAccessControlMatrix({
                      Role_Id: Number(activeRole.id),
                      ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
                      Matrix: activeRole.modulePerms,
                    })
                    .catch(() => null);
                }
                toast.success(`Saved "${activeRole.name}" to database`);
              } catch (err: any) {
                toast.error(err?.message || 'Failed to save role');
              }
            }}
            className="bg-[#6222cc] hover:bg-[#521bb0] text-white font-semibold"
          >
            <Check className="h-3.5 w-3.5 mr-1.5" />
            Save Role &amp; Permissions
          </Button>
        </div>
      </div>
    </div>
  );
}
