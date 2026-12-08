'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  FolderKanban,
  MoreVertical,
  Pencil,
  Play,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  BrandAvatar,
  CategoryPill,
  HeaderTabItem,
  IntegrationPageHeader,
  SecretInput,
  StatusPill,
  ToggleSwitch,
} from './IntegrationShared';
import {
  INITIAL_CONNECTORS,
  INITIAL_INTEGRATION_LOGS,
  ThirdPartyConnectorItem,
} from './integrationData';

type ConnectorMainTab = 'connectors' | 'categories' | 'configuration' | 'logs';
type ConnectorConfigTab = 'general' | 'scopes' | 'sync' | 'advanced';

const MAIN_TABS: HeaderTabItem<ConnectorMainTab>[] = [
  { id: 'connectors', label: 'Connectors', icon: Plug },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'configuration', label: 'Configuration', icon: Settings },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const CONFIG_SUB_TABS: Array<{ id: ConnectorConfigTab; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'scopes', label: 'Scopes & Permissions' },
  { id: 'sync', label: 'Sync Settings' },
  { id: 'advanced', label: 'Advanced' },
];

const CONNECTOR_CATEGORIES: ThirdPartyConnectorItem['category'][] = [
  'Productivity',
  'Collaboration',
  'Communication',
  'HR / Attendance',
  'Marketing',
];

export function ThirdPartyConnectorsScreen() {
  const [activeTab, setActiveTab] = useState<ConnectorMainTab>('connectors');
  const [configSubTab, setConfigSubTab] = useState<ConnectorConfigTab>('general');
  const [connectors, setConnectors] = useState<ThirdPartyConnectorItem[]>(INITIAL_CONNECTORS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_CONNECTORS[0].id);
  const [draft, setDraft] = useState<ThirdPartyConnectorItem>(INITIAL_CONNECTORS[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All Categories');
  const [testing, setTesting] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] =
    useState<ThirdPartyConnectorItem['category']>('Productivity');
  const [newClientId, setNewClientId] = useState('');
  const [newClientSecret, setNewClientSecret] = useState('');

  const [globalOAuthRotation, setGlobalOAuthRotation] = useState(true);
  const [globalStrictSsl, setGlobalStrictSsl] = useState(true);

  const selectedConnector =
    connectors.find((c) => c.id === selectedId) ?? connectors[0];

  useEffect(() => {
    if (selectedConnector) {
      setDraft(selectedConnector);
    }
  }, [selectedConnector]);

  const filteredConnectors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return connectors.filter((c) => {
      const matchesCategory =
        categoryFilter === 'All Categories' || c.category === categoryFilter;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [connectors, searchQuery, categoryFilter]);

  const handleToggleEnabled = (id: string) => {
    const target = connectors.find((c) => c.id === id);
    const nextEnabled = !target?.enabled;
    setConnectors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, enabled: nextEnabled } : c))
    );
    toast.success(
      `${target?.name ?? 'Connector'} ${nextEnabled ? 'enabled' : 'disabled'}.`
    );
  };

  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.displayName.trim() || !draft.clientId.trim() || !draft.clientSecret.trim()) {
      toast.error('Display Name, Client ID, and Client Secret are required.');
      return;
    }
    setConnectors((prev) =>
      prev.map((c) =>
        c.id === draft.id ? { ...draft, name: draft.displayName.trim() } : c
      )
    );
    toast.success(`${draft.displayName} connector settings saved.`);
  };

  const handleCancelDraft = () => {
    setDraft(selectedConnector);
    toast.info('Unsaved connector changes discarded.');
  };

  const handleTestConnection = () => {
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      toast.success(`${draft.displayName} OAuth & API handshake succeeded.`);
    }, 550);
  };

  const toggleSyncModule = (mod: string) => {
    setDraft((prev) => {
      const exists = prev.selectedModules.includes(mod);
      return {
        ...prev,
        selectedModules: exists
          ? prev.selectedModules.filter((m) => m !== mod)
          : [...prev.selectedModules, mod],
      };
    });
  };

  const handleAddConnector = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newClientId.trim() || !newClientSecret.trim()) {
      toast.error('Please enter Connector Name, Client ID, and Client Secret.');
      return;
    }
    const id = `conn-${Date.now()}`;
    const created: ThirdPartyConnectorItem = {
      id,
      name: newName.trim(),
      subtitle: `${newCategory} integration`,
      brandKey: newName.trim().toLowerCase().split(' ')[0],
      category: newCategory,
      enabled: true,
      displayName: newName.trim(),
      clientId: newClientId.trim(),
      clientSecret: newClientSecret.trim(),
      adminEmail: 'admin@foyertech.com',
      redirectUri: `https://app.pegatto.in/integrations/${newName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}/callback`,
      availableModules: ['Sync Data', 'Webhooks', 'Notifications'],
      selectedModules: ['Sync Data', 'Webhooks'],
      scopes: ['read', 'write'],
      syncFrequency: 'Every 15 mins',
      autoRetry: true,
    };
    setConnectors((prev) => [...prev, created]);
    setSelectedId(id);
    setAddModalOpen(false);
    setNewName('');
    setNewClientId('');
    setNewClientSecret('');
    toast.success(`${created.name} added to configured connectors.`);
  };

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={Plug}
        title="Third-party Connectors"
        subtitle="Integrate and manage external applications and services to extend Pegatto's capabilities."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'connectors' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Configured Connectors Table */}
          <Card className="lg:col-span-6 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-base font-bold text-slate-900">
                Configured Connectors ({connectors.length})
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(true)}
                className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Connector
              </Button>
            </CardHeader>

            <CardContent className="space-y-3">
              {/* Search & Category Filter */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search connectors..."
                    className="pl-8 h-9 text-xs"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                  className="h-9 rounded-md border border-input bg-white px-3 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20"
                >
                  <option value="All Categories">All Categories</option>
                  {CONNECTOR_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2 px-2 w-8">#</th>
                      <th className="py-2 px-2">Connector</th>
                      <th className="py-2 px-2">Category</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredConnectors.map((conn, idx) => {
                      const isSelected = conn.id === selectedConnector.id;
                      return (
                        <tr
                          key={conn.id}
                          onClick={() => setSelectedId(conn.id)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isSelected ? 'bg-purple-50/60' : 'hover:bg-slate-50/80'
                          )}
                        >
                          <td className="py-2.5 px-2 text-slate-500 font-medium">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-2">
                            <div className="flex items-center gap-2.5">
                              <BrandAvatar brandKey={conn.brandKey} size="sm" />
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 truncate">
                                  {conn.name}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                                  {conn.subtitle}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2">
                            <CategoryPill category={conn.category} />
                          </td>
                          <td className="py-2.5 px-2">
                            <StatusPill active={conn.enabled} />
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedId(conn.id);
                                  setConfigSubTab('general');
                                }}
                                aria-label={`Edit ${conn.name}`}
                                className="p-1 text-slate-500 hover:text-[#6222cc] rounded hover:bg-white cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  onClick={(e) => e.stopPropagation()}
                                  className="p-1 text-slate-500 hover:text-slate-800 rounded hover:bg-white cursor-pointer"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => handleToggleEnabled(conn.id)}
                                  >
                                    {conn.enabled ? 'Disable Connector' : 'Enable Connector'}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedId(conn.id);
                                      setConfigSubTab('scopes');
                                    }}
                                  >
                                    View Scopes
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredConnectors.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-xs text-slate-500"
                        >
                          No connectors match your search criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Right Panel: Connector Configuration */}
          <Card className="lg:col-span-6 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
              <div className="flex items-center gap-3">
                <BrandAvatar brandKey={draft.brandKey} />
                <CardTitle className="text-base font-bold text-slate-900">
                  {draft.displayName || draft.name} - Configuration
                </CardTitle>
              </div>
              <div className="flex items-center gap-2.5">
                <StatusPill active={draft.enabled} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleTestConnection}
                  disabled={testing}
                  className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50"
                >
                  {testing ? (
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Test Connection
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {/* Sub-tabs */}
              <div className="flex items-center gap-5 border-b border-slate-200 mb-5 overflow-x-auto">
                {CONFIG_SUB_TABS.map((tab) => {
                  const active = configSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setConfigSubTab(tab.id)}
                      className={cn(
                        'pb-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer',
                        active
                          ? 'border-[#6222cc] text-[#6222cc]'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSaveChanges} className="space-y-4">
                {configSubTab === 'general' && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Display Name <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                          value={draft.displayName}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              displayName: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Category <span className="text-rose-500">*</span>
                        </Label>
                        <select
                          value={draft.category}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              category: e.target.value as ThirdPartyConnectorItem['category'],
                            }))
                          }
                          className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20"
                        >
                          {CONNECTOR_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Client ID <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                          value={draft.clientId}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, clientId: e.target.value }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Client Secret <span className="text-rose-500">*</span>
                        </Label>
                        <SecretInput
                          value={draft.clientSecret}
                          onChange={(val) =>
                            setDraft((prev) => ({ ...prev, clientSecret: val }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Admin Email (Optional)
                        </Label>
                        <Input
                          type="email"
                          value={draft.adminEmail}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              adminEmail: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Redirect URI <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                          value={draft.redirectUri}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              redirectUri: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <Label className="text-xs font-semibold text-slate-700">
                        Sync Modules <span className="text-rose-500">*</span>
                      </Label>
                      <div className="space-y-2">
                        {draft.availableModules.map((mod) => {
                          const checked = draft.selectedModules.includes(mod);
                          return (
                            <label
                              key={mod}
                              className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer"
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggleSyncModule(mod)}
                              />
                              <span>{mod}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {configSubTab === 'scopes' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500">
                      OAuth scopes requested when tenants authorize {draft.displayName}.
                    </p>
                    <div className="space-y-2">
                      {draft.scopes.map((scope) => (
                        <div
                          key={scope}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 font-mono text-[11px] text-slate-700"
                        >
                          {scope}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {configSubTab === 'sync' && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Sync Frequency
                      </Label>
                      <select
                        value={draft.syncFrequency}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            syncFrequency: e.target.value as ThirdPartyConnectorItem['syncFrequency'],
                          }))
                        }
                        className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                      >
                        <option value="Real-time">Real-time</option>
                        <option value="Every 15 mins">Every 15 mins</option>
                        <option value="Hourly">Hourly</option>
                        <option value="Daily">Daily</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                      <div>
                        <div className="text-xs font-semibold text-slate-800">
                          Auto-Retry Failed Syncs
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Automatically retry transient API rate-limit or network errors.
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={draft.autoRetry}
                        onChange={(val) =>
                          setDraft((prev) => ({ ...prev, autoRetry: val }))
                        }
                        ariaLabel="Auto-Retry Failed Syncs"
                      />
                    </div>
                  </div>
                )}

                {configSubTab === 'advanced' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                      <div>
                        <div className="text-xs font-semibold text-slate-800">
                          Connector Enabled Status
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Toggle availability of this connector across all tenant workspaces.
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={draft.enabled}
                        onChange={(val) =>
                          setDraft((prev) => ({ ...prev, enabled: val }))
                        }
                        ariaLabel="Connector Enabled Status"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <Button type="button" variant="outline" onClick={handleCancelDraft}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                  >
                    Save Changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CONNECTOR_CATEGORIES.map((category) => {
            const items = connectors.filter((c) => c.category === category);
            const activeCount = items.filter((c) => c.enabled).length;
            return (
              <Card key={category} className="border-slate-200/90 shadow-xs">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CategoryPill category={category} />
                    <span className="text-xs font-semibold text-slate-500">
                      {items.length} connectors
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="text-xs text-slate-600">
                    {activeCount} enabled, {items.length - activeCount} disabled
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {items.map((item) => (
                      <span
                        key={item.id}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {item.name}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {activeTab === 'configuration' && (
        <Card className="border-slate-200/90 shadow-xs max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Global Connector Security &amp; Sync Policy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Proactive OAuth Token Rotation
                </div>
                <div className="text-[11px] text-slate-500">
                  Refresh expiring OAuth tokens 15 minutes before expiry.
                </div>
              </div>
              <ToggleSwitch
                checked={globalOAuthRotation}
                onChange={setGlobalOAuthRotation}
                ariaLabel="Proactive OAuth Token Rotation"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Enforce TLS 1.2+ for External Callbacks
                </div>
                <div className="text-[11px] text-slate-500">
                  Reject unencrypted HTTP redirect URIs and webhook endpoints.
                </div>
              </div>
              <ToggleSwitch
                checked={globalStrictSsl}
                onChange={setGlobalStrictSsl}
                ariaLabel="Enforce TLS 1.2+"
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() => toast.success('Global connector policy saved.')}
                className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Save Policy
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'logs' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Connector Sync &amp; Auth Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Connector</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INITIAL_INTEGRATION_LOGS.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{log.timestamp}</td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{log.source}</td>
                      <td className="py-3 px-3 text-slate-700">{log.action}</td>
                      <td className="py-3 px-3">
                        <StatusPill
                          active={log.status === 'Success'}
                          activeLabel="Success"
                          inactiveLabel={log.status}
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-600">{log.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Connector Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Third-party Connector</DialogTitle>
            <DialogDescription>
              Register an external OAuth or API connector for tenant workspaces.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddConnector} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Connector Name *</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. HubSpot CRM"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Category *</Label>
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as ThirdPartyConnectorItem['category'])
                }
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
              >
                {CONNECTOR_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Client ID *</Label>
              <Input
                value={newClientId}
                onChange={(e) => setNewClientId(e.target.value)}
                placeholder="Enter OAuth Client ID"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Client Secret *</Label>
              <SecretInput
                value={newClientSecret}
                onChange={setNewClientSecret}
                placeholder="Enter OAuth Client Secret"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Connector
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
