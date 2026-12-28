'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Shield,
  Search,
  Plus,
  Pencil,
  Trash2,
  Users,
  Layers,
  ListChecks,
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
import { WritableSelect } from '@/components/ui/WritableSelect';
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
  selectedTenantDb = undefined,
  defaultCreatedById = undefined,
  moduleOptions = [],
  featureOptions = [],
  onBack,
}: {
  roles: SetupRoleItem[];
  setRoles: React.Dispatch<React.SetStateAction<SetupRoleItem[]>>;
  selectedTenantId?: number | null;
  selectedTenantDb?: string;
  defaultCreatedById?: string | number;
  moduleOptions?: string[];
  featureOptions?: string[];
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(roles[0]?.id || 'r-1');
  const [innerTab, setInnerTab] = useState<'module' | 'feature'>('module');
  const [featurePerms, setFeaturePerms] = useState<Record<string, { enabled: boolean; level: string }>>({});

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? roles.filter((r) => r.name.toLowerCase().includes(q)) : roles;
  }, [roles, search]);

  const activeRole = useMemo(
    () => roles.find((r) => r.id === selectedId) || roles[0],
    [roles, selectedId]
  );

  useEffect(() => {
    setFeaturePerms(activeRole?.featurePerms || {});
  }, [activeRole?.id, activeRole?.featurePerms]);

  const updateActiveRole = (updater: (r: SetupRoleItem) => SetupRoleItem) => {
    setRoles((prev) => prev.map((r) => (r.id === activeRole.id ? updater(r) : r)));
  };

  const handleCreateRole = () => {
    const newRole: SetupRoleItem = {
      id: `new-${Date.now()}`,
      name: '',
      description: '',
      usersCount: 0,
      status: 'Active',
      modulePerms:
        roles[0]?.modulePerms?.length
          ? roles[0].modulePerms.map((m) => ({ ...m }))
          : moduleOptions.map((modName, mIdx) => ({
              id: `rmp-new-${mIdx}`,
              module: modName,
              accessLevel: 'View' as const,
              enabled: true,
            })),
      actionRows:
        roles[0]?.actionRows?.length
          ? roles[0].actionRows.map((a) => ({ ...a, actions: { ...a.actions } }))
          : [
              {
                id: 'act-new-1',
                label: 'Module Actions',
                actions: {
                  create: true,
                  view: true,
                  edit: true,
                  delete: false,
                  approve: false,
                  export: true,
                },
              },
            ],
    };
    setRoles((prev) => [newRole, ...prev]);
    setSelectedId(newRole.id);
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
                      <Trash2
                        onClick={async () => {
                          try {
                            if (/^\d+$/.test(String(r.id))) {
                              await platformConfigApi.deleteRoleMaster(r.id, selectedTenantDb);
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

          {/* Inner Tabs: Module Access & Feature Access */}
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
            {(
              [
                { id: 'module', label: 'Module Access', icon: Layers },
                { id: 'feature', label: 'Feature Access', icon: ListChecks },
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
                  {(activeRole.modulePerms.length > 0
                    ? activeRole.modulePerms
                    : moduleOptions.map((modName, mIdx) => ({
                        id: `rmp-fb-${mIdx}`,
                        module: modName,
                        accessLevel: 'View' as const,
                        enabled: true,
                      }))
                  ).map((mp) => (
                    <div
                      key={mp.id}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <span className="font-medium truncate">{mp.module}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <WritableSelect
                          value={mp.accessLevel}
                          onChange={(val) =>
                            updateActiveRole((r) => ({
                              ...r,
                              modulePerms: r.modulePerms.map((m) =>
                                m.id === mp.id
                                  ? {
                                      ...m,
                                      accessLevel: val as typeof mp.accessLevel,
                                    }
                                  : m
                              ),
                            }))
                          }
                          options={['Full Access', 'Manage', 'View', 'Restricted']}
                          className="w-32"
                          inputClassName="h-7 text-[11px]"
                        />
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
            <div className="border border-border rounded-xl p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <ListChecks className="h-3.5 w-3.5 text-[#6222cc]" />
                Feature Permissions ({featureOptions.length})
              </p>
              <div className="divide-y divide-border/70 text-xs">
                {featureOptions.length === 0 ? (
                  <p className="py-4 text-center text-muted-foreground">No features loaded from database.</p>
                ) : (
                  featureOptions.map((featName) => {
                    const hasSavedFeatures = Object.keys(featurePerms).length > 0;
                    const matchedKey = Object.keys(featurePerms).find(
                      (k) => k.toLowerCase() === featName.toLowerCase()
                    );
                    const state =
                      (matchedKey ? featurePerms[matchedKey] : undefined) || {
                        enabled: !hasSavedFeatures,
                        level: 'View',
                      };
                    return (
                      <div key={featName} className="py-2 flex items-center justify-between gap-2">
                        <span className="font-medium truncate">{featName}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <WritableSelect
                            value={state.level}
                            onChange={(val) =>
                              setFeaturePerms((prev) => ({
                                ...prev,
                                [featName]: { ...state, level: val },
                              }))
                            }
                            options={['Full Access', 'Manage', 'View', 'Restricted']}
                            className="w-32"
                            inputClassName="h-7 text-[11px]"
                          />
                          <ToggleSwitch
                            checked={state.enabled}
                            onCheckedChange={(v) =>
                              setFeaturePerms((prev) => ({
                                ...prev,
                                [featName]: { ...state, enabled: v },
                              }))
                            }
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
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
              if (!activeRole.name.trim()) {
                toast.error('Role Name is required');
                return;
              }
              try {
                const selectedModulesPayload = activeRole.modulePerms
                  .filter((m) => m.enabled)
                  .map((m) => ({ name: m.module, accessLevel: m.accessLevel }));

                const nextFeaturePerms: Record<string, { enabled: boolean; level: string }> = {};
                const selectedFeaturesPayload = featureOptions
                  .map((featName) => {
                    const cfg = featurePerms[featName] || { enabled: true, level: 'View' };
                    nextFeaturePerms[featName] = cfg;
                    return cfg.enabled
                      ? { name: featName, accessLevel: cfg.level || 'View' }
                      : null;
                  })
                  .filter((x): x is { name: string; accessLevel: string } => Boolean(x));

                const selectedActionsPayload = Object.entries(
                  activeRole.actionRows[0]?.actions || {}
                )
                  .filter(([, checked]) => Boolean(checked))
                  .map(([key]) => key);

                if (/^\d+$/.test(String(activeRole.id))) {
                  await platformConfigApi.updateRoleMaster(
                    {
                      id: Number(activeRole.id),
                      ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
                      Rolename: activeRole.name.trim(),
                      Description: activeRole.description,
                      Role_Name: activeRole.name.trim(),
                      Role_Description: activeRole.description,
                      Is_Active: activeRole.status === 'Active',
                      ...(selectedTenantDb
                        ? {
                            ModulePermissions: selectedModulesPayload,
                            FormPermissions: selectedFeaturesPayload,
                            Permission: selectedActionsPayload,
                          }
                        : {}),
                    },
                    selectedTenantDb
                  );
                  setRoles((prev) =>
                    prev.map((r) =>
                      r.id === activeRole.id ? { ...r, featurePerms: nextFeaturePerms } : r
                    )
                  );
                  if (!selectedTenantDb) {
                    await platformConfigApi
                      .saveAccessControlMatrix({
                        Role_Id: Number(activeRole.id),
                        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
                        Matrix: activeRole.modulePerms,
                      })
                      .catch(() => null);
                  }
                  toast.success(`Updated "${activeRole.name}" in database`);
                } else {
                  const res = await platformConfigApi.createRoleMaster(
                    {
                      ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
                      Rolename: activeRole.name.trim(),
                      Description: activeRole.description,
                      Role_Name: activeRole.name.trim(),
                      Role_Description: activeRole.description,
                      Is_System_Role: false,
                      Is_Active: activeRole.status === 'Active',
                      ...(selectedTenantDb
                        ? {
                            ModulePermissions: selectedModulesPayload,
                            FormPermissions: selectedFeaturesPayload,
                            Permission: selectedActionsPayload,
                          }
                        : {}),
                    },
                    selectedTenantDb
                  );
                  const created = res?.data || res;
                  let savedId = String(created?.id ?? activeRole.id);
                  if (selectedTenantDb && !/^\d+$/.test(savedId)) {
                    const rolesListRes = await platformConfigApi
                      .getRolesMaster(selectedTenantId ?? undefined, selectedTenantDb)
                      .catch(() => []);
                    const rawList = Array.isArray(rolesListRes)
                      ? rolesListRes
                      : rolesListRes?.data || rolesListRes?.results || [];
                    const matched = [...rawList]
                      .filter(
                        (r: any) =>
                          String(r?.Rolename || r?.Role_Name || '').trim().toLowerCase() ===
                          activeRole.name.trim().toLowerCase()
                      )
                      .sort((a: any, b: any) => Number(b?.id ?? 0) - Number(a?.id ?? 0))[0];
                    if (matched?.id != null) {
                      savedId = String(matched.id);
                    }
                  }
                  setRoles((prev) =>
                    prev.map((r) =>
                      r.id === activeRole.id
                        ? { ...r, id: savedId, featurePerms: nextFeaturePerms }
                        : r
                    )
                  );
                  setSelectedId(savedId);
                  if (!selectedTenantDb && /^\d+$/.test(savedId)) {
                    await platformConfigApi
                      .saveAccessControlMatrix({
                        Role_Id: Number(savedId),
                        ...(selectedTenantId != null ? { Tenant_Id: selectedTenantId } : {}),
                        Matrix: activeRole.modulePerms,
                      })
                      .catch(() => null);
                  }
                  toast.success(`Created "${activeRole.name}" in database`);
                }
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
