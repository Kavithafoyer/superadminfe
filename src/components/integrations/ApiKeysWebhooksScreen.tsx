'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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

type ApiMainTab = 'api-keys' | 'webhooks' | 'usage-limits' | 'documentation';

const MAIN_TABS: HeaderTabItem<ApiMainTab>[] = [
  { id: 'api-keys', label: 'API Keys', icon: KeyRound },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'usage-limits', label: 'Usage & Limits', icon: BarChart3 },
  { id: 'documentation', label: 'Documentation', icon: BookOpen },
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

export function ApiKeysWebhooksScreen({
  defaultCreateOpen = false,
}: {
  defaultCreateOpen?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<ApiMainTab>('api-keys');
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(INITIAL_API_KEYS);
  const [selectedKeyId, setSelectedKeyId] = useState<string>(INITIAL_API_KEYS[0].id);
  const [keyDetailsExpanded, setKeyDetailsExpanded] = useState(true);

  const [webhooks, setWebhooks] = useState<ApiWebhookEndpointItem[]>(INITIAL_API_WEBHOOKS);
  const [selectedWebhookId, setSelectedWebhookId] = useState<string>(
    INITIAL_API_WEBHOOKS[0].id
  );
  const [webhookDetailsExpanded, setWebhookDetailsExpanded] = useState(true);
  const [webhookSecretVisible, setWebhookSecretVisible] = useState(false);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  const [createKeyOpen, setCreateKeyOpen] = useState(defaultCreateOpen);
  const [keyName, setKeyName] = useState('');
  const [keyDescription, setKeyDescription] = useState('');
  const [environment, setEnvironment] =
    useState<ApiKeyItem['environment']>('Production (Live)');
  const [expiration, setExpiration] = useState(EXPIRATION_OPTIONS[0]);
  const [rateLimit, setRateLimit] = useState('5000');
  const [allowedIp, setAllowedIp] = useState('');
  const [scopes, setScopes] = useState<Record<string, string[]>>(createEmptyScopes);

  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [whName, setWhName] = useState('');
  const [whUrl, setWhUrl] = useState('');
  const [whEvents, setWhEvents] = useState('payment.created, payment.updated, payment.failed');

  const selectedKey =
    apiKeys.find((k) => k.id === selectedKeyId) ?? apiKeys[0] ?? null;
  const selectedWebhook =
    webhooks.find((w) => w.id === selectedWebhookId) ?? webhooks[0] ?? null;

  const allScopesSelected = useMemo(
    () =>
      API_SCOPE_MODULES.every(
        (group) => (scopes[group.module]?.length ?? 0) === group.permissions.length
      ),
    [scopes]
  );

  const handleCopy = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedValue(key);
      toast.success(`${label} copied to clipboard`);
      setTimeout(() => setCopiedValue(null), 1500);
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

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
    toast.success('API key rotated successfully.');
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
    const expiresOn = expiration === 'Never' ? '— (No Expiry)' : expiresMatch?.[1] ?? expiration;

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
      rateLimitPerHour: Number(rateLimit) || 5000,
      allowedIp: allowedIp.trim(),
      scopes,
      calls30Days: 0,
    };

    setApiKeys((prev) => [created, ...prev]);
    setSelectedKeyId(created.id);
    setCreateKeyOpen(false);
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
      secret: `whsec_${Math.random().toString(36).slice(2, 14)}`,
      lastTriggered: '07 Dec 2026 10:14 AM',
    };
    setWebhooks((prev) => [created, ...prev]);
    setSelectedWebhookId(created.id);
    setWebhookModalOpen(false);
    setWhName('');
    setWhUrl('');
    toast.success(`Webhook "${created.name}" created.`);
  };

  const formatPermissionsBadge = (item: ApiKeyItem) => {
    const allPerms = Object.values(item.scopes).flat();
    return allPerms.includes('Write') || allPerms.includes('Delete')
      ? 'Read / Write'
      : 'Read';
  };

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={KeyRound}
        title="API Keys & Webhooks"
        subtitle="Manage API credentials, access permissions and webhook endpoints for integrations."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'api-keys' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Column: API Keys + API Key Details */}
          <div className="xl:col-span-6 space-y-4">
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#6222cc]" />
                  <CardTitle className="text-base font-bold text-slate-900">
                    API Keys ({apiKeys.length})
                  </CardTitle>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateKeyOpen(true)}
                  className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Create API Key
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 px-2 w-7">#</th>
                        <th className="py-2 px-2">Key Name</th>
                        <th className="py-2 px-2">Key (Masked)</th>
                        <th className="py-2 px-2">Permissions</th>
                        <th className="py-2 px-2">Status</th>
                        <th className="py-2 px-2">Created On</th>
                        <th className="py-2 px-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {apiKeys.map((item, idx) => {
                        const isSelected = selectedKey?.id === item.id;
                        const permLabel = formatPermissionsBadge(item);
                        const isActive = item.environment.startsWith('Production') || idx < 3;
                        return (
                          <tr
                            key={item.id}
                            onClick={() => setSelectedKeyId(item.id)}
                            className={cn(
                              'cursor-pointer transition-colors',
                              isSelected ? 'bg-purple-50/60' : 'hover:bg-slate-50/80'
                            )}
                          >
                            <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                            <td className="py-2.5 px-2 font-semibold text-slate-900 whitespace-nowrap">
                              {item.name}
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700">
                                <span>{item.maskedKey}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopy(item.id, item.fullKey, 'API Key');
                                  }}
                                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  aria-label={`Copy ${item.name} key`}
                                >
                                  {copiedValue === item.id ? (
                                    <Check className="h-3 w-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-2">
                              <span
                                className={cn(
                                  'inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium border whitespace-nowrap',
                                  permLabel === 'Read / Write'
                                    ? 'bg-purple-50 text-[#6222cc] border-purple-200'
                                    : 'bg-sky-50 text-sky-700 border-sky-200'
                                )}
                              >
                                {permLabel}
                              </span>
                            </td>
                            <td className="py-2.5 px-2">
                              <StatusPill
                                active={isActive}
                                activeLabel="Active"
                                inactiveLabel="Inactive"
                              />
                            </td>
                            <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">
                              {item.lastUsed.split(',')[0]}
                            </td>
                            <td
                              className="py-2.5 px-2 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedKeyId(item.id)}
                                  className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                  aria-label={`Edit ${item.name}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer">
                                    <MoreVertical className="h-3.5 w-3.5" />
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleRotateKey(item.id)}>
                                      <RefreshCw className="h-3.5 w-3.5 mr-2" />
                                      Rotate Key
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => handleDeleteKey(item.id)}
                                      className="text-rose-600"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 mr-2" />
                                      Revoke Key
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* API Key Details Card */}
                {selectedKey && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setKeyDetailsExpanded((v) => !v)}
                      className="w-full bg-purple-50/70 px-3.5 py-2.5 border-b border-slate-200/70 flex items-center justify-between text-xs font-bold text-slate-900 cursor-pointer"
                    >
                      <span>API Key Details - {selectedKey.name}</span>
                      {keyDetailsExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </button>

                    {keyDetailsExpanded && (
                      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-white">
                        <div className="space-y-3">
                          <div>
                            <div className="text-slate-500 font-medium">Key Name</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {selectedKey.name}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium mb-1">API Key</div>
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-800">
                              <span className="truncate">{selectedKey.maskedKey}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    `detail-${selectedKey.id}`,
                                    selectedKey.fullKey,
                                    'API Key'
                                  )
                                }
                                className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                                aria-label="Copy API Key"
                              >
                                {copiedValue === `detail-${selectedKey.id}` ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium mb-1">Permissions</div>
                            <div className="flex flex-wrap gap-1.5">
                              {Object.keys(selectedKey.scopes).map((mod) => (
                                <span
                                  key={mod}
                                  className="rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]"
                                >
                                  {mod}
                                </span>
                              ))}
                              <span className="rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]">
                                {formatPermissionsBadge(selectedKey)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <div className="text-slate-500 font-medium">Environment</div>
                            <div className="mt-0.5">
                              <span
                                className={cn(
                                  'inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold border',
                                  selectedKey.environment.startsWith('Production')
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                )}
                              >
                                {selectedKey.environment.startsWith('Production')
                                  ? 'Production'
                                  : 'Sandbox'}
                              </span>
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium">Rate Limit</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {selectedKey.rateLimitPerHour.toLocaleString()} requests / hour
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium">Expires On</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {selectedKey.expiresOn}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Webhooks + Webhook Details */}
          <div className="xl:col-span-6 space-y-4">
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div className="flex items-center gap-2">
                  <Webhook className="h-4 w-4 text-[#6222cc]" />
                  <CardTitle className="text-base font-bold text-slate-900">
                    Webhooks ({webhooks.length})
                  </CardTitle>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setWebhookModalOpen(true)}
                  className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Create Webhook
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 px-2 w-7">#</th>
                        <th className="py-2 px-2">Webhook Name</th>
                        <th className="py-2 px-2">Endpoint URL</th>
                        <th className="py-2 px-2">Events</th>
                        <th className="py-2 px-2">Status</th>
                        <th className="py-2 px-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {webhooks.map((wh, idx) => {
                        const isSelected = selectedWebhook?.id === wh.id;
                        return (
                          <tr
                            key={wh.id}
                            onClick={() => setSelectedWebhookId(wh.id)}
                            className={cn(
                              'cursor-pointer transition-colors',
                              isSelected ? 'bg-purple-50/60' : 'hover:bg-slate-50/80'
                            )}
                          >
                            <td className="py-2.5 px-2 text-slate-500">{idx + 1}</td>
                            <td className="py-2.5 px-2 font-semibold text-slate-900 whitespace-nowrap">
                              {wh.name}
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 max-w-[180px]">
                                <span className="truncate">{wh.url}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopy(wh.id, wh.url, 'Endpoint URL');
                                  }}
                                  className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                                  aria-label={`Copy ${wh.name} URL`}
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-2">
                              <span className="inline-flex rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-medium text-[#6222cc] whitespace-nowrap">
                                {wh.events[0] ?? 'all.*'}
                              </span>
                            </td>
                            <td className="py-2.5 px-2">
                              <StatusPill
                                active={wh.status === 'Active'}
                                activeLabel="Active"
                                inactiveLabel="Inactive"
                              />
                            </td>
                            <td
                              className="py-2.5 px-2 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedWebhookId(wh.id)}
                                  className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                                  aria-label={`Edit ${wh.name}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <DropdownMenu>
                                  <DropdownMenuTrigger className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer">
                                    <MoreVertical className="h-3.5 w-3.5" />
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      onClick={() =>
                                        setWebhooks((prev) =>
                                          prev.map((item) =>
                                            item.id === wh.id
                                              ? {
                                                  ...item,
                                                  status:
                                                    item.status === 'Active'
                                                      ? 'Paused'
                                                      : 'Active',
                                                }
                                              : item
                                          )
                                        )
                                      }
                                    >
                                      {wh.status === 'Active' ? 'Deactivate' : 'Activate'}
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Webhook Details Card */}
                {selectedWebhook && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setWebhookDetailsExpanded((v) => !v)}
                      className="w-full bg-purple-50/70 px-3.5 py-2.5 border-b border-slate-200/70 flex items-center justify-between text-xs font-bold text-slate-900 cursor-pointer"
                    >
                      <span>Webhook Details - {selectedWebhook.name}</span>
                      {webhookDetailsExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      )}
                    </button>

                    {webhookDetailsExpanded && (
                      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-white">
                        <div className="space-y-3">
                          <div>
                            <div className="text-slate-500 font-medium">Webhook Name</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              {selectedWebhook.name}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium mb-1">Endpoint URL</div>
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-800">
                              <span className="truncate">{selectedWebhook.url}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    `wh-url-${selectedWebhook.id}`,
                                    selectedWebhook.url,
                                    'Endpoint URL'
                                  )
                                }
                                className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                                aria-label="Copy Endpoint URL"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium mb-1">
                              Events (Triggers)
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {selectedWebhook.events.map((ev) => (
                                <span
                                  key={ev}
                                  className="rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]"
                                >
                                  {ev}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <div className="text-slate-500 font-medium">Status</div>
                            <div className="mt-0.5">
                              <StatusPill
                                active={selectedWebhook.status === 'Active'}
                                activeLabel="Active"
                                inactiveLabel="Inactive"
                              />
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium mb-1">
                              Secret (Signing Key)
                            </div>
                            <div className="flex items-center justify-between gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-800">
                              <span className="truncate">
                                {webhookSecretVisible
                                  ? selectedWebhook.secret
                                  : '••••••••••••••••••••'}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(
                                      `wh-sec-${selectedWebhook.id}`,
                                      selectedWebhook.secret,
                                      'Signing Key'
                                    )
                                  }
                                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  aria-label="Copy Signing Key"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setWebhookSecretVisible((v) => !v)}
                                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  aria-label="Toggle Signing Key visibility"
                                >
                                  {webhookSecretVisible ? (
                                    <EyeOff className="h-3.5 w-3.5" />
                                  ) : (
                                    <Eye className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium">Last Delivery</div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-medium text-slate-800">
                                {selectedWebhook.lastTriggered}
                              </span>
                              <StatusPill active activeLabel="Success" />
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500 font-medium">Delivery Retry</div>
                            <div className="font-semibold text-slate-900 mt-0.5">
                              Up to 3 attempts (5, 15, 30 min)
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'webhooks' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold text-slate-900">
              All Webhook Endpoints ({webhooks.length})
            </CardTitle>
            <Button
              type="button"
              onClick={() => setWebhookModalOpen(true)}
              className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Create Webhook
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">Endpoint URL</th>
                    <th className="py-2.5 px-3">Events</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Last Delivery</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {webhooks.map((wh) => (
                    <tr key={wh.id}>
                      <td className="py-3 px-3 font-semibold text-slate-900">{wh.name}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">{wh.url}</td>
                      <td className="py-3 px-3">{wh.events.join(', ')}</td>
                      <td className="py-3 px-3">
                        <StatusPill
                          active={wh.status === 'Active'}
                          activeLabel="Active"
                          inactiveLabel="Inactive"
                        />
                      </td>
                      <td className="py-3 px-3 text-slate-500">{wh.lastTriggered}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'usage-limits' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              API Key Usage &amp; Rate Limits
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Key Name</th>
                    <th className="py-2.5 px-3">Environment</th>
                    <th className="py-2.5 px-3">30-Day Calls</th>
                    <th className="py-2.5 px-3">Hourly Limit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {apiKeys.map((k) => (
                    <tr key={k.id}>
                      <td className="py-3 px-3 font-semibold text-slate-900">{k.name}</td>
                      <td className="py-3 px-3">{k.environment}</td>
                      <td className="py-3 px-3 font-semibold">
                        {k.calls30Days.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3">{k.rateLimitPerHour.toLocaleString()} / hr</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'documentation' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Authentication &amp; Webhook Verification Guide
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-600">
            <p>
              Pass your API key in the <code className="bg-slate-100 px-1.5 py-0.5 rounded">Authorization: Bearer &lt;API_KEY&gt;</code> header for all REST requests.
            </p>
            <p>
              Verify incoming webhook payloads by comparing the <code className="bg-slate-100 px-1.5 py-0.5 rounded">X-Pegatto-Signature</code> HMAC-SHA256 header against your webhook signing secret.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Create API Key Modal */}
      <Dialog open={createKeyOpen} onOpenChange={setCreateKeyOpen}>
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

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-purple-50/80 px-3.5 py-2 border-b border-slate-200/70">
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
              <Button type="button" variant="outline" onClick={() => setCreateKeyOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Create API Key
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Webhook Modal */}
      <Dialog open={webhookModalOpen} onOpenChange={setWebhookModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Webhook</DialogTitle>
            <DialogDescription>
              Subscribe an external HTTPS endpoint to Pegatto events.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddWebhook} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Webhook Name *</Label>
              <Input
                value={whName}
                onChange={(e) => setWhName(e.target.value)}
                placeholder="e.g. Payment Update"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Endpoint URL *</Label>
              <Input
                value={whUrl}
                onChange={(e) => setWhUrl(e.target.value)}
                placeholder="https://api.mycrm.com/webhooks/payment"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Events (comma-separated)</Label>
              <Input value={whEvents} onChange={(e) => setWhEvents(e.target.value)} />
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
