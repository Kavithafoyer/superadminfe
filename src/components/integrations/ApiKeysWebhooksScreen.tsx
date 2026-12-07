'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Webhook,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  HeaderTabItem,
  IntegrationPageHeader,
  StatusPill,
} from './IntegrationShared';
import {
  API_SCOPE_MODULES,
  ApiKeyItem,
  ApiWebhookEndpointItem,
  INITIAL_API_KEYS,
  INITIAL_API_WEBHOOKS,
} from './integrationData';

type ApiMainTab = 'api-keys' | 'webhooks';

const MAIN_TABS: HeaderTabItem<ApiMainTab>[] = [
  { id: 'api-keys', label: 'API Keys', icon: KeyRound },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
];

const EXPIRATION_OPTIONS = [
  '12 Months (01 Dec 2027)',
  '6 Months (01 Jun 2027)',
  '90 Days (07 Mar 2027)',
  'Never',
];

function createEmptyScopes(): Record<string, string[]> {
  return {
    Leads: ['Read', 'Write'],
    Students: ['Read', 'Write'],
    'Fees & Payments': ['Read', 'Write'],
    Attendance: ['Read'],
    'Reports & Analytics': ['Read'],
  };
}

export function ApiKeysWebhooksScreen() {
  const [activeTab, setActiveTab] = useState<ApiMainTab>('api-keys');
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(INITIAL_API_KEYS);
  const [selectedKeyId, setSelectedKeyId] = useState<string>(INITIAL_API_KEYS[0].id);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [envFilter, setEnvFilter] = useState('All Environments');
  const [revealedKey, setRevealedKey] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyDescription, setKeyDescription] = useState('');
  const [environment, setEnvironment] =
    useState<ApiKeyItem['environment']>('Production (Live)');
  const [expiration, setExpiration] = useState(EXPIRATION_OPTIONS[0]);
  const [rateLimit, setRateLimit] = useState('10000');
  const [allowedIp, setAllowedIp] = useState('');
  const [scopes, setScopes] = useState<Record<string, string[]>>(createEmptyScopes);

  const [webhooks, setWebhooks] = useState<ApiWebhookEndpointItem[]>(INITIAL_API_WEBHOOKS);
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [whName, setWhName] = useState('');
  const [whUrl, setWhUrl] = useState('');
  const [whEvents, setWhEvents] = useState('lead.created, payment.captured');

  const selectedKey =
    apiKeys.find((k) => k.id === selectedKeyId) ?? apiKeys[0] ?? null;

  const filteredKeys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apiKeys.filter((item) => {
      const matchesEnv =
        envFilter === 'All Environments' || item.environment === envFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.maskedKey.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesEnv && matchesSearch;
    });
  }, [apiKeys, searchQuery, envFilter]);

  const totalCalls30d = useMemo(
    () => apiKeys.reduce((acc, k) => acc + k.calls30Days, 0),
    [apiKeys]
  );

  const allScopesSelected = useMemo(
    () =>
      API_SCOPE_MODULES.every(
        (group) => (scopes[group.module]?.length ?? 0) === group.permissions.length
      ),
    [scopes]
  );

  const handleToggleSelectAllScopes = (checked: boolean) => {
    if (checked) {
      const all: Record<string, string[]> = {};
      API_SCOPE_MODULES.forEach((g) => {
        all[g.module] = [...g.permissions];
      });
      setScopes(all);
    } else {
      setScopes({});
    }
  };

  const handleTogglePermission = (module: string, perm: string) => {
    setScopes((prev) => {
      const current = prev[module] ?? [];
      const exists = current.includes(perm);
      return {
        ...prev,
        [module]: exists ? current.filter((p) => p !== perm) : [...current, perm],
      };
    });
  };

  const handleCopy = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      toast.success(`${label} copied to clipboard`);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  const handleRotateKey = (id: string) => {
    const suffix = Math.random().toString(16).slice(2, 6);
    setApiKeys((prev) =>
      prev.map((k) => {
        if (k.id !== id) return k;
        const prefix = k.environment.startsWith('Production') ? 'pk_live' : 'pk_test';
        return {
          ...k,
          maskedKey: `${prefix}_••••••••${suffix}`,
          fullKey: `${prefix}_${Date.now()}${suffix}`,
        };
      })
    );
    toast.success('API key rotated. Update your integrations with the new key.');
  };

  const handleDeleteKey = (id: string) => {
    const target = apiKeys.find((k) => k.id === id);
    setApiKeys((prev) => prev.filter((k) => k.id !== id));
    toast.success(`API key "${target?.name ?? ''}" revoked.`);
  };

  const handleCreateApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) {
      toast.error('Key Name is required.');
      return;
    }
    const prefix = environment.startsWith('Production') ? 'pk_live' : 'pk_test';
    const suffix = Math.random().toString(16).slice(2, 6);
    const expiresMatch = expiration.match(/\(([^)]+)\)/);
    const expiresOn = expiration === 'Never' ? '—' : expiresMatch?.[1] ?? expiration;

    const created: ApiKeyItem = {
      id: `key-${Date.now()}`,
      name: keyName.trim(),
      maskedKey: `${prefix}_••••••••${suffix}`,
      fullKey: `${prefix}_${Math.random().toString(36).slice(2, 14)}${suffix}`,
      description: keyDescription.trim() || `API key for ${keyName.trim()}.`,
      environment,
      expiration,
      expiresOn,
      lastUsed: 'Just now',
      rateLimitPerHour: Number(rateLimit) || 10000,
      allowedIp: allowedIp.trim(),
      scopes,
      calls30Days: 0,
    };

    setApiKeys((prev) => [created, ...prev]);
    setSelectedKeyId(created.id);
    setCreateOpen(false);
    setKeyName('');
    setKeyDescription('');
    setAllowedIp('');
    toast.success(`API key "${created.name}" created.`);
  };

  const handleAddWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whName.trim() || !whUrl.trim()) {
      toast.error('Webhook Name and Endpoint URL are required.');
      return;
    }
    const created: ApiWebhookEndpointItem = {
      id: `awh-${Date.now()}`,
      name: whName.trim(),
      url: whUrl.trim(),
      events: whEvents
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status: 'Active',
      secret: `whsec_${Math.random().toString(36).slice(2, 12)}`,
      lastTriggered: 'Never',
    };
    setWebhooks((prev) => [created, ...prev]);
    setWebhookModalOpen(false);
    setWhName('');
    setWhUrl('');
    toast.success(`Webhook "${created.name}" created.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex-1">
          <IntegrationPageHeader
            icon={KeyRound}
            title="API Keys"
            subtitle="Create, manage and control API keys and webhook integrations."
            tabs={MAIN_TABS}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => toast.info('Opening Pegatto REST API documentation.')}
          className="h-9 border-slate-200 text-slate-700 hover:bg-slate-50 self-start"
        >
          <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
          View API Docs
        </Button>
      </div>

      {activeTab === 'api-keys' && (
        <div className="space-y-5">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-slate-200/90 shadow-xs">
              <CardContent className="p-4 flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-[#6222cc] shrink-0">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Total API Keys</div>
                  <div className="text-2xl font-bold text-slate-900">{apiKeys.length}</div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs">
              <CardContent className="p-4 flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Total API Calls (30 Days)
                  </div>
                  <div className="text-2xl font-bold text-slate-900">
                    {totalCalls30d.toLocaleString('en-IN')}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs">
              <CardContent className="p-4 flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Production Keys</div>
                  <div className="text-2xl font-bold text-slate-900">
                    {apiKeys.filter((k) => k.environment.startsWith('Production')).length}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/90 shadow-xs">
              <CardContent className="p-4 flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                  <Webhook className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Active Webhooks</div>
                  <div className="text-2xl font-bold text-slate-900">
                    {webhooks.filter((w) => w.status === 'Active').length}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* API Keys Table */}
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
              <CardTitle className="text-base font-bold text-slate-900">
                API Keys ({filteredKeys.length})
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search API keys..."
                    className="pl-8 h-9 w-52 text-xs"
                  />
                </div>
                <select
                  value={envFilter}
                  onChange={(e) => setEnvFilter(e.target.value)}
                  aria-label="Filter by environment"
                  className="h-9 rounded-md border border-input bg-white px-3 text-xs font-medium text-slate-700"
                >
                  <option value="All Environments">All Environments</option>
                  <option value="Production (Live)">Production (Live)</option>
                  <option value="Sandbox (Test)">Sandbox (Test)</option>
                </select>
                <Button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Create API Key
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2.5 px-2 w-8">
                        <Checkbox
                          checked={
                            filteredKeys.length > 0 &&
                            checkedIds.length === filteredKeys.length
                          }
                          onCheckedChange={(checked) =>
                            setCheckedIds(
                              checked ? filteredKeys.map((k) => k.id) : []
                            )
                          }
                        />
                      </th>
                      <th className="py-2.5 px-2 w-8">#</th>
                      <th className="py-2.5 px-2">Key Name</th>
                      <th className="py-2.5 px-2">API Key (Masked)</th>
                      <th className="py-2.5 px-2">Environment</th>
                      <th className="py-2.5 px-2">Last Used</th>
                      <th className="py-2.5 px-2">Expires On</th>
                      <th className="py-2.5 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredKeys.map((item, idx) => {
                      const isSelected = selectedKey?.id === item.id;
                      const isChecked = checkedIds.includes(item.id);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedKeyId(item.id)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isSelected ? 'bg-purple-50/60' : 'hover:bg-slate-50/80'
                          )}
                        >
                          <td
                            className="py-3 px-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={(checked) =>
                                setCheckedIds((prev) =>
                                  checked
                                    ? [...prev, item.id]
                                    : prev.filter((id) => id !== item.id)
                                )
                              }
                            />
                          </td>
                          <td className="py-3 px-2 text-slate-500">{idx + 1}</td>
                          <td className="py-3 px-2 font-semibold text-[#6222cc]">
                            {item.name}
                          </td>
                          <td className="py-3 px-2 font-mono text-[11px] text-slate-700">
                            {item.maskedKey}
                          </td>
                          <td className="py-3 px-2">
                            <span
                              className={cn(
                                'inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold border',
                                item.environment.startsWith('Production')
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              )}
                            >
                              {item.environment}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-slate-500 whitespace-nowrap">
                            {item.lastUsed}
                          </td>
                          <td className="py-3 px-2 text-slate-600 whitespace-nowrap">
                            {item.expiresOn}
                          </td>
                          <td
                            className="py-3 px-2 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedKeyId(item.id)}
                                className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                aria-label={`Inspect ${item.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRotateKey(item.id)}
                                className="p-1 text-slate-500 hover:text-indigo-600 cursor-pointer"
                                aria-label={`Rotate ${item.name}`}
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteKey(item.id)}
                                className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                                aria-label={`Revoke ${item.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredKeys.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          className="py-8 text-center text-xs text-slate-500"
                        >
                          No API keys match your search criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Bottom Details Panel */}
          {selectedKey && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <Card className="lg:col-span-8 border-slate-200/90 shadow-xs">
                <CardHeader className="pb-2 bg-purple-50/60 border-b border-slate-200/70 rounded-t-xl">
                  <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-[#6222cc]" />
                    API Key Details - {selectedKey.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="text-slate-500 font-medium">Key Name</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {selectedKey.name}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 font-medium">Rate Limit</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {selectedKey.rateLimitPerHour.toLocaleString()} requests / hour
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-500 font-medium mb-1">API Key</div>
                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800">
                      <span className="flex-1 truncate">
                        {revealedKey ? selectedKey.fullKey : selectedKey.maskedKey}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRevealedKey((r) => !r)}
                        className="text-slate-500 hover:text-slate-800 cursor-pointer"
                        aria-label="Toggle API Key visibility"
                      >
                        {revealedKey ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(selectedKey.id, selectedKey.fullKey, 'API Key')
                        }
                        className="text-slate-500 hover:text-slate-800 cursor-pointer"
                        aria-label="Copy API Key"
                      >
                        {copiedId === selectedKey.id ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-500 font-medium">Description</div>
                    <div className="text-slate-700 mt-0.5">{selectedKey.description}</div>
                  </div>
                </CardContent>
              </Card>

              <div className="lg:col-span-4 space-y-3">
                <button
                  type="button"
                  onClick={() => handleRotateKey(selectedKey.id)}
                  className="w-full text-left rounded-xl border border-slate-200 bg-white p-4 hover:border-[#6222cc]/40 hover:bg-purple-50/30 transition-all cursor-pointer flex items-start gap-3"
                >
                  <div className="h-9 w-9 rounded-lg bg-purple-50 text-[#6222cc] flex items-center justify-center shrink-0">
                    <RefreshCw className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Rotate Key</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Generate a new key and revoke the old one
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    toast.info(
                      `${selectedKey.name}: ${selectedKey.calls30Days.toLocaleString()} calls in last 30 days.`
                    )
                  }
                  className="w-full text-left rounded-xl border border-slate-200 bg-white p-4 hover:border-[#6222cc]/40 hover:bg-purple-50/30 transition-all cursor-pointer flex items-start gap-3"
                >
                  <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <BarChart3 className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">View Usage</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Check API call usage and rate limits
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'webhooks' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold text-slate-900">
              Webhook Endpoints ({webhooks.length})
            </CardTitle>
            <Button
              type="button"
              onClick={() => setWebhookModalOpen(true)}
              className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Webhook
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">Endpoint URL</th>
                    <th className="py-2.5 px-3">Subscribed Events</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Last Triggered</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {webhooks.map((wh) => (
                    <tr key={wh.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-semibold text-slate-900">{wh.name}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        {wh.url}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {wh.events.map((ev) => (
                            <span
                              key={ev}
                              className="rounded bg-purple-50 text-[#6222cc] px-1.5 py-0.5 text-[10px] font-medium"
                            >
                              {ev}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <StatusPill
                          active={wh.status === 'Active'}
                          activeLabel="Active"
                          inactiveLabel="Paused"
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-500">{wh.lastTriggered}</td>
                      <td className="py-3 px-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-[11px]"
                          onClick={() => {
                            setWebhooks((prev) =>
                              prev.map((item) =>
                                item.id === wh.id
                                  ? {
                                      ...item,
                                      status:
                                        item.status === 'Active' ? 'Paused' : 'Active',
                                    }
                                  : item
                              )
                            );
                          }}
                        >
                          {wh.status === 'Active' ? 'Pause' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create API Key Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#6222cc]" />
              Create API Key
            </DialogTitle>
            <DialogDescription>
              Generate a new API key for secure access to Pegatto APIs.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateApiKey} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Key Name <span className="text-rose-500">*</span>
                </Label>
                <Input
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="Education Integration"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Description</Label>
                <Textarea
                  rows={2}
                  value={keyDescription}
                  onChange={(e) => setKeyDescription(e.target.value)}
                  placeholder="API key for integrating Pegatto with external apps."
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Environment <span className="text-rose-500">*</span>
                </Label>
                <div className="flex items-center gap-5 pt-1.5">
                  {(['Production (Live)', 'Sandbox (Test)'] as const).map((env) => (
                    <label
                      key={env}
                      className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="apiEnvironment"
                        checked={environment === env}
                        onChange={() => setEnvironment(env)}
                        className="h-4 w-4 accent-[#6222cc]"
                      />
                      <span>{env}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Expiration <span className="text-rose-500">*</span>
                </Label>
                <select
                  value={expiration}
                  onChange={(e) => setExpiration(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                >
                  {EXPIRATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Scopes & Permissions */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-purple-50/80 px-3.5 py-2 border-b border-slate-200/70 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Scopes &amp; Permissions <span className="text-rose-500">*</span>
                </span>
              </div>
              <div className="p-3.5 space-y-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Checkbox
                    checked={allScopesSelected}
                    onCheckedChange={(c) => handleToggleSelectAllScopes(Boolean(c))}
                  />
                  <span>Select All</span>
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {API_SCOPE_MODULES.map((group) => (
                    <div
                      key={group.module}
                      className="rounded-lg border border-slate-200 p-2.5 space-y-2 bg-white"
                    >
                      <div className="text-[11px] font-bold text-slate-800 truncate">
                        {group.module}
                      </div>
                      <div className="space-y-1.5">
                        {group.permissions.map((perm) => {
                          const checked = (scopes[group.module] ?? []).includes(perm);
                          return (
                            <label
                              key={perm}
                              className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer"
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() =>
                                  handleTogglePermission(group.module, perm)
                                }
                              />
                              <span>{perm}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Rate Limit (Requests per Hour) <span className="text-rose-500">*</span>
                </Label>
                <Input
                  type="number"
                  min={100}
                  value={rateLimit}
                  onChange={(e) => setRateLimit(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  Allowed IP Address (Optional)
                </Label>
                <Input
                  value={allowedIp}
                  onChange={(e) => setAllowedIp(e.target.value)}
                  placeholder="e.g., 103.21.244.0/24, 192.168.1.1"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-indigo-50/70 border border-indigo-100 px-3 py-2 text-xs text-slate-700">
              <Info className="h-4 w-4 text-[#6222cc] shrink-0" />
              <span>
                The API key will be generated after you save. Keep it secure and do not
                share it publicly.
              </span>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Create API Key
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Webhook Modal */}
      <Dialog open={webhookModalOpen} onOpenChange={setWebhookModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Webhook Endpoint</DialogTitle>
            <DialogDescription>
              Subscribe an external HTTPS endpoint to Pegatto platform events.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddWebhook} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Webhook Name *</Label>
              <Input
                value={whName}
                onChange={(e) => setWhName(e.target.value)}
                placeholder="e.g. ERP Invoice Sync"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Endpoint URL *</Label>
              <Input
                value={whUrl}
                onChange={(e) => setWhUrl(e.target.value)}
                placeholder="https://example.com/webhooks/pegatto"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Events (comma-separated)</Label>
              <Input
                value={whEvents}
                onChange={(e) => setWhEvents(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setWebhookModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Create Webhook
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
