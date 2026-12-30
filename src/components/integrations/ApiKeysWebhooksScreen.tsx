'use client';

import React, { useState } from 'react';
import {
  Activity,
  Ban,
  BarChart3,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  useApiKeyCreateMutation,
  useApiKeyDeleteMutation,
  useApiKeyFilterQuery,
  useApiKeyListQuery,
  useApiKeyRevokeMutation,
  useApiKeySearchQuery,
  useApiKeyUpdateMutation,
  useApiKeyValidateMutation,
  useApiKeyWithoutPaginationQuery,
  useIntegrationOverviewDashboardQuery,
  useWebhookCreateMutation,
  useWebhookDeleteMutation,
  useWebhookDeliveryListQuery,
  useWebhookDispatchMutation,
  useWebhookFilterQuery,
  useWebhookListQuery,
  useWebhookSearchQuery,
  useWebhookUpdateMutation,
  useWebhookWithoutPaginationQuery,
  type APIKeyRecord,
  type WebhookEndpointRecord,
} from '@/service/api/integrationPhase3Api';
import { useIntProviderWithoutPaginationQuery } from '@/service/api/integrationManagementApi';
import { HeaderTabItem, IntegrationPageHeader, StatusPill } from './IntegrationShared';

type ApiMainTab = 'api-keys' | 'webhooks' | 'deliveries' | 'usage-limits';

const MAIN_TABS: HeaderTabItem<ApiMainTab>[] = [
  { id: 'api-keys', label: 'API Keys', icon: KeyRound },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'deliveries', label: 'Deliveries', icon: Activity },
  { id: 'usage-limits', label: 'Usage & Limits', icon: BarChart3 },
];

const PERMISSION_MODULES = ['leads', 'students', 'invoices', 'payments', 'reports', 'webhooks'];
const PAGE_SIZE = 10;

function extractError(err: unknown): string {
  if (!err || typeof err !== 'object') return 'Request failed. Please try again.';
  const data = (err as { data?: unknown }).data;
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.message === 'string') return obj.message;
    if (typeof obj.Error === 'string') return obj.Error;
    if (typeof obj.detail === 'string') return obj.detail;
    const parts = Object.entries(obj).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`);
    if (parts.length) return parts.join(' | ');
  }
  return 'Request failed. Please try again.';
}

export function ApiKeysWebhooksScreen({
  defaultCreateOpen = false,
}: {
  defaultCreateOpen?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<ApiMainTab>('api-keys');
  const [page, setPage] = useState(1);

  // API Key filters & search
  const [keySearch, setKeySearch] = useState('');
  const [envFilter, setEnvFilter] = useState('');
  const [keyPanelOpen, setKeyPanelOpen] = useState(defaultCreateOpen);
  const [editingKey, setEditingKey] = useState<APIKeyRecord | null>(null);
  const [deleteKeyTarget, setDeleteKeyTarget] = useState<APIKeyRecord | null>(null);
  const [createdSecretOnce, setCreatedSecretOnce] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [keyForm, setKeyForm] = useState({
    Key_Name: '',
    Provider_Id: '',
    Environment: 'Production',
    Access_Level: 'Read / Write',
    Rate_Limit_Per_Hour: '10000',
    Expires_At: '',
    Permissions: ['leads', 'payments'] as string[],
  });

  // Key validation quick check
  const [validateRawKey, setValidateRawKey] = useState('');
  const [validateModule, setValidateModule] = useState('');

  // Webhook filters & search
  const [whSearch, setWhSearch] = useState('');
  const [whStatusFilter, setWhStatusFilter] = useState('');
  const [whPanelOpen, setWhPanelOpen] = useState(false);
  const [editingWh, setEditingWh] = useState<WebhookEndpointRecord | null>(null);
  const [deleteWhTarget, setDeleteWhTarget] = useState<WebhookEndpointRecord | null>(null);
  const [whForm, setWhForm] = useState({
    Webhook_Name: '',
    Endpoint_URL: '',
    Provider_Id: '',
    Subscribed_Events: 'payment.created, payment.updated, invoice.paid',
    Retry_Max_Attempts: '3',
    Is_Active: true,
  });

  // Webhook dispatch
  const [dispatchEvent, setDispatchEvent] = useState('payment.created');
  const [dispatchWebhookId, setDispatchWebhookId] = useState('');
  const [dispatchPayload, setDispatchPayload] = useState('{"amount": 1000, "currency": "INR"}');
  const [deliveryWebhookFilter, setDeliveryWebhookFilter] = useState('');

  const hasKeySearch = keySearch.trim().length > 0;
  const hasKeyFilter = !hasKeySearch && Boolean(envFilter);

  const keyListQuery = useApiKeyListQuery(
    { page, page_size: PAGE_SIZE },
    { skip: activeTab !== 'api-keys' || hasKeySearch || hasKeyFilter }
  );
  const keySearchQuery = useApiKeySearchQuery(
    { search: keySearch.trim(), page },
    { skip: activeTab !== 'api-keys' || !hasKeySearch }
  );
  const keyFilterQuery = useApiKeyFilterQuery(
    { page, Environment: envFilter },
    { skip: activeTab !== 'api-keys' || !hasKeyFilter }
  );
  const activeKeyQuery = hasKeySearch ? keySearchQuery : hasKeyFilter ? keyFilterQuery : keyListQuery;
  const apiKeys = activeKeyQuery.data?.results ?? [];
  const totalKeys = activeKeyQuery.data?.count ?? 0;

  const hasWhSearch = whSearch.trim().length > 0;
  const hasWhFilter = !hasWhSearch && Boolean(whStatusFilter);

  const whListQuery = useWebhookListQuery(
    { page, page_size: PAGE_SIZE },
    { skip: activeTab !== 'webhooks' || hasWhSearch || hasWhFilter }
  );
  const whSearchQuery = useWebhookSearchQuery(
    { search: whSearch.trim(), page },
    { skip: activeTab !== 'webhooks' || !hasWhSearch }
  );
  const whFilterQuery = useWebhookFilterQuery(
    { page, Last_Delivery_Status: whStatusFilter },
    { skip: activeTab !== 'webhooks' || !hasWhFilter }
  );
  const activeWhQuery = hasWhSearch ? whSearchQuery : hasWhFilter ? whFilterQuery : whListQuery;
  const webhooks = activeWhQuery.data?.results ?? [];
  const totalWebhooks = activeWhQuery.data?.count ?? 0;

  const deliveriesQuery = useWebhookDeliveryListQuery(
    {
      page,
      page_size: PAGE_SIZE,
      ...(deliveryWebhookFilter ? { Webhook_Id: Number(deliveryWebhookFilter) } : {}),
    },
    { skip: activeTab !== 'deliveries' }
  );

  const allKeysQuery = useApiKeyWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'usage-limits',
  });
  const allWebhooksQuery = useWebhookWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'deliveries',
  });
  const overviewQuery = useIntegrationOverviewDashboardQuery(undefined, {
    skip: activeTab !== 'usage-limits',
  });
  const providersQuery = useIntProviderWithoutPaginationQuery();

  const [createKey, createKeyState] = useApiKeyCreateMutation();
  const [updateKey, updateKeyState] = useApiKeyUpdateMutation();
  const [deleteKey] = useApiKeyDeleteMutation();
  const [revokeKey, revokeState] = useApiKeyRevokeMutation();
  const [validateKey, validateState] = useApiKeyValidateMutation();

  const [createWh, createWhState] = useWebhookCreateMutation();
  const [updateWh, updateWhState] = useWebhookUpdateMutation();
  const [deleteWh] = useWebhookDeleteMutation();
  const [dispatchWh, dispatchState] = useWebhookDispatchMutation();

  const providers = providersQuery.data ?? [];

  const openCreateKey = () => {
    setEditingKey(null);
    setCreatedSecretOnce(null);
    setKeyForm({
      Key_Name: '',
      Provider_Id: '',
      Environment: 'Production',
      Access_Level: 'Read / Write',
      Rate_Limit_Per_Hour: '10000',
      Expires_At: '',
      Permissions: ['leads', 'payments'],
    });
    setKeyPanelOpen(true);
  };

  const openEditKey = (row: APIKeyRecord) => {
    setEditingKey(row);
    setCreatedSecretOnce(null);
    setKeyForm({
      Key_Name: row.Key_Name || '',
      Provider_Id: row.Provider_Id ? String(row.Provider_Id) : '',
      Environment: row.Environment || 'Production',
      Access_Level: row.Access_Level || 'Read / Write',
      Rate_Limit_Per_Hour: String(row.Rate_Limit_Per_Hour || 10000),
      Expires_At: row.Expires_At ? row.Expires_At.slice(0, 10) : '',
      Permissions: Array.isArray(row.Permissions) ? row.Permissions : [],
    });
    setKeyPanelOpen(true);
  };

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyForm.Key_Name.trim()) {
      toast.error('Key Name is required');
      return;
    }
    const payload: Partial<APIKeyRecord> = {
      Key_Name: keyForm.Key_Name.trim(),
      Provider_Id: keyForm.Provider_Id ? Number(keyForm.Provider_Id) : null,
      Environment: keyForm.Environment,
      Access_Level: keyForm.Access_Level,
      Rate_Limit_Per_Hour: Number(keyForm.Rate_Limit_Per_Hour) || 10000,
      Expires_At: keyForm.Expires_At ? `${keyForm.Expires_At}T23:59:59Z` : null,
      Permissions: keyForm.Permissions,
    };

    try {
      if (editingKey) {
        await updateKey({ id: editingKey.id, ...payload }).unwrap();
        toast.success('API Key updated');
        setKeyPanelOpen(false);
      } else {
        const res = await createKey(payload).unwrap();
        toast.success('API Key created');
        if (res.Full_Key_Once) {
          setCreatedSecretOnce(res.Full_Key_Once);
        } else {
          setKeyPanelOpen(false);
        }
      }
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleRevokeKey = async (row: APIKeyRecord) => {
    try {
      await revokeKey({ id: row.id }).unwrap();
      toast.success(`API Key "${row.Key_Name}" revoked`);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleDeleteKey = async () => {
    if (!deleteKeyTarget) return;
    try {
      await deleteKey(deleteKeyTarget.id).unwrap();
      toast.success('API Key deleted');
      setDeleteKeyTarget(null);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleValidateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateRawKey.trim()) {
      toast.error('Enter an API key to validate');
      return;
    }
    try {
      const res = await validateKey({
        api_key: validateRawKey.trim(),
        ...(validateModule.trim() ? { module: validateModule.trim() } : {}),
      }).unwrap();
      toast.success(`Valid key (${res.APIKey_Id}) — ${res.Remaining_In_Hour} requests remaining this hour`);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const openCreateWh = () => {
    setEditingWh(null);
    setWhForm({
      Webhook_Name: '',
      Endpoint_URL: '',
      Provider_Id: '',
      Subscribed_Events: 'payment.created, payment.updated, invoice.paid',
      Retry_Max_Attempts: '3',
      Is_Active: true,
    });
    setWhPanelOpen(true);
  };

  const openEditWh = (row: WebhookEndpointRecord) => {
    setEditingWh(row);
    setWhForm({
      Webhook_Name: row.Webhook_Name || '',
      Endpoint_URL: row.Endpoint_URL || '',
      Provider_Id: row.Provider_Id ? String(row.Provider_Id) : '',
      Subscribed_Events: Array.isArray(row.Subscribed_Events) ? row.Subscribed_Events.join(', ') : '',
      Retry_Max_Attempts: String(row.Retry_Max_Attempts || 3),
      Is_Active: row.Is_Active ?? true,
    });
    setWhPanelOpen(true);
  };

  const handleSaveWh = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whForm.Webhook_Name.trim() || !whForm.Endpoint_URL.trim()) {
      toast.error('Webhook Name and Endpoint URL are required');
      return;
    }
    const payload: Partial<WebhookEndpointRecord> = {
      Webhook_Name: whForm.Webhook_Name.trim(),
      Endpoint_URL: whForm.Endpoint_URL.trim(),
      Provider_Id: whForm.Provider_Id ? Number(whForm.Provider_Id) : null,
      Subscribed_Events: whForm.Subscribed_Events.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      Retry_Max_Attempts: Number(whForm.Retry_Max_Attempts) || 3,
      Is_Active: whForm.Is_Active,
    };

    try {
      if (editingWh) {
        await updateWh({ id: editingWh.id, ...payload }).unwrap();
        toast.success('Webhook updated');
      } else {
        await createWh(payload).unwrap();
        toast.success('Webhook endpoint created');
      }
      setWhPanelOpen(false);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleDeleteWh = async () => {
    if (!deleteWhTarget) return;
    try {
      await deleteWh(deleteWhTarget.id).unwrap();
      toast.success('Webhook deleted');
      setDeleteWhTarget(null);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchEvent.trim()) {
      toast.error('Event Name is required');
      return;
    }
    let parsedPayload: Record<string, unknown> = {};
    try {
      parsedPayload = dispatchPayload.trim() ? JSON.parse(dispatchPayload) : {};
    } catch {
      toast.error('Invalid JSON payload');
      return;
    }
    try {
      const res = await dispatchWh({
        Event_Name: dispatchEvent.trim(),
        Payload: parsedPayload,
        ...(dispatchWebhookId ? { Webhook_Id: Number(dispatchWebhookId) } : {}),
      }).unwrap();
      toast.success(`Dispatched to ${res.dispatched_count} webhook(s)`);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  return (
    <div className="space-y-6">
      <IntegrationPageHeader
        icon={KeyRound}
        title="API Keys & Webhooks"
        subtitle="Issue scoped API keys, validate rate limits, manage webhook endpoints, and inspect deliveries."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={(t) => {
          setActiveTab(t);
          setPage(1);
        }}
      />

      <div className="flex justify-end">
        {activeTab === 'webhooks' ? (
          <Button
            size="sm"
            className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            onClick={openCreateWh}
          >
            <Plus className="mr-1.5 h-4 w-4" /> Add Webhook
          </Button>
        ) : (
          <Button
            size="sm"
            className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
            onClick={() => {
              setActiveTab('api-keys');
              openCreateKey();
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" /> Create API Key
          </Button>
        )}
      </div>

      {/* API KEYS TAB */}
      {activeTab === 'api-keys' && (
        <div className="space-y-4">
          {createdSecretOnce && (
            <Card className="border-[#6222cc]/40 bg-[#f3eafa]">
              <CardContent className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#6222cc]">
                    Copy your new API key now — it will only be shown once
                  </div>
                  <div className="mt-1 font-mono text-xs break-all">{createdSecretOnce}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void navigator.clipboard.writeText(createdSecretOnce);
                      setCopiedSecret(true);
                      toast.success('API Key copied');
                    }}
                  >
                    {copiedSecret ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
                    Copy
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setCreatedSecretOnce(null);
                      setKeyPanelOpen(false);
                    }}
                  >
                    Done
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className={keyPanelOpen ? 'lg:col-span-8' : 'lg:col-span-12'}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-base">API Keys ({totalKeys})</CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-52">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={keySearch}
                      onChange={(e) => {
                        setKeySearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search keys..."
                      className="pl-8 h-9"
                    />
                  </div>
                  <select
                    value={envFilter}
                    onChange={(e) => {
                      setEnvFilter(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 rounded-md border bg-background px-2.5 text-sm"
                  >
                    <option value="">All Environments</option>
                    <option value="Production">Production</option>
                    <option value="Test">Test</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {activeKeyQuery.isLoading ? (
                  <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading API keys...
                  </div>
                ) : apiKeys.length === 0 ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    No API keys found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-xs text-muted-foreground">
                          <th className="py-2 pr-3">Name</th>
                          <th className="py-2 pr-3">Masked Key</th>
                          <th className="py-2 pr-3">Env</th>
                          <th className="py-2 pr-3">Rate Limit</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {apiKeys.map((k) => (
                          <tr key={k.id} className="border-b last:border-0">
                            <td className="py-3 pr-3">
                              <div className="font-medium">{k.Key_Name}</div>
                              <div className="text-xs text-muted-foreground">{k.APIKey_Id}</div>
                            </td>
                            <td className="py-3 pr-3 font-mono text-xs">{k.Key_Masked || k.Key_Prefix}</td>
                            <td className="py-3 pr-3">{k.Environment}</td>
                            <td className="py-3 pr-3 text-xs">
                              {k.Usage_Count_Current_Hour}/{k.Rate_Limit_Per_Hour} hr
                            </td>
                            <td className="py-3 pr-3">
                              <StatusPill
                                active={Boolean(k.Is_Active)}
                                activeLabel="Active"
                                inactiveLabel="Revoked"
                              />
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button size="sm" variant="ghost" onClick={() => openEditKey(k)}>
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                {k.Is_Active && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    title="Revoke Key"
                                    disabled={revokeState.isLoading}
                                    onClick={() => void handleRevokeKey(k)}
                                  >
                                    <Ban className="h-4 w-4 text-amber-600" />
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive"
                                  onClick={() => setDeleteKeyTarget(k)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <form
                  onSubmit={handleValidateKey}
                  className="flex flex-wrap items-end gap-2 rounded-lg border bg-muted/30 p-3"
                >
                  <div className="flex-1 min-w-[200px]">
                    <Label className="text-xs">Validate Raw API Key</Label>
                    <Input
                      value={validateRawKey}
                      onChange={(e) => setValidateRawKey(e.target.value)}
                      placeholder="pk_live_..."
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                  <div className="w-36">
                    <Label className="text-xs">Module (optional)</Label>
                    <Input
                      value={validateModule}
                      onChange={(e) => setValidateModule(e.target.value)}
                      placeholder="leads"
                      className="mt-1 h-8 text-xs"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={validateState.isLoading}
                  >
                    <ShieldCheck className="mr-1.5 h-4 w-4 text-[#6222cc]" /> Validate
                  </Button>
                </form>
              </CardContent>
            </Card>

            {keyPanelOpen && (
              <Card className="lg:col-span-4 border-[#6222cc]/25 bg-[#f3eafa] shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-base font-bold text-slate-900">
                    {editingKey ? 'Edit API Key' : 'Create API Key'}
                  </CardTitle>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setKeyPanelOpen(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveKey} className="space-y-3.5">
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Key Name *</Label>
                      <Input
                        value={keyForm.Key_Name}
                        onChange={(e) => setKeyForm({ ...keyForm, Key_Name: e.target.value })}
                        placeholder="e.g. Production CRM Sync"
                        className="mt-1 h-9 bg-white text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <Label className="text-xs font-semibold text-slate-700">Environment</Label>
                        <select
                          value={keyForm.Environment}
                          onChange={(e) => setKeyForm({ ...keyForm, Environment: e.target.value })}
                          className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                        >
                          <option value="Production">Production</option>
                          <option value="Test">Test</option>
                        </select>
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-slate-700">Access Level</Label>
                        <select
                          value={keyForm.Access_Level}
                          onChange={(e) => setKeyForm({ ...keyForm, Access_Level: e.target.value })}
                          className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                        >
                          <option value="Read / Write">Read / Write</option>
                          <option value="Read">Read</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Linked Provider</Label>
                      <select
                        value={keyForm.Provider_Id}
                        onChange={(e) => setKeyForm({ ...keyForm, Provider_Id: e.target.value })}
                        className="mt-1 h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
                      >
                        <option value="">None</option>
                        {providers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.Provider_Name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <Label className="text-xs font-semibold text-slate-700">Rate Limit / Hr</Label>
                        <Input
                          type="number"
                          value={keyForm.Rate_Limit_Per_Hour}
                          onChange={(e) =>
                            setKeyForm({ ...keyForm, Rate_Limit_Per_Hour: e.target.value })
                          }
                          className="mt-1 h-9 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-slate-700">Expires At</Label>
                        <Input
                          type="date"
                          value={keyForm.Expires_At}
                          onChange={(e) => setKeyForm({ ...keyForm, Expires_At: e.target.value })}
                          className="mt-1 h-9 bg-white text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold text-slate-700">Module Permissions</Label>
                      <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg border border-slate-200/80 bg-white p-2.5">
                        {PERMISSION_MODULES.map((mod) => {
                          const checked = keyForm.Permissions.includes(mod);
                          return (
                            <label key={mod} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(val) => {
                                  const next = val
                                    ? [...keyForm.Permissions, mod]
                                    : keyForm.Permissions.filter((m) => m !== mod);
                                  setKeyForm({ ...keyForm, Permissions: next });
                                }}
                              />
                              <span className="capitalize">{mod}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" variant="outline" className="bg-white" onClick={() => setKeyPanelOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createKeyState.isLoading || updateKeyState.isLoading}
                        className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                      >
                        {(createKeyState.isLoading || updateKeyState.isLoading) && (
                          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                        )}
                        {editingKey ? 'Update Key' : 'Generate Key'}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* WEBHOOKS TAB */}
      {activeTab === 'webhooks' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className={whPanelOpen ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">Webhook Endpoints ({totalWebhooks})</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-52">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={whSearch}
                    onChange={(e) => {
                      setWhSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search webhooks..."
                    className="pl-8 h-9"
                  />
                </div>
                <select
                  value={whStatusFilter}
                  onChange={(e) => {
                    setWhStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 rounded-md border bg-background px-2.5 text-sm"
                >
                  <option value="">All Delivery Status</option>
                  <option value="Success">Success</option>
                  <option value="Pending">Pending</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>
            </CardHeader>
            <CardContent>
              {activeWhQuery.isLoading ? (
                <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading webhooks...
                </div>
              ) : webhooks.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No webhook endpoints found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="py-2 pr-3">Webhook</th>
                        <th className="py-2 pr-3">Endpoint URL</th>
                        <th className="py-2 pr-3">Events</th>
                        <th className="py-2 pr-3">Last Delivery</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {webhooks.map((w) => (
                        <tr key={w.id} className="border-b last:border-0">
                          <td className="py-3 pr-3">
                            <div className="font-medium">{w.Webhook_Name}</div>
                            <div className="text-xs text-muted-foreground">{w.Webhook_Id}</div>
                          </td>
                          <td className="py-3 pr-3 font-mono text-xs max-w-[220px] truncate">
                            {w.Endpoint_URL}
                          </td>
                          <td className="py-3 pr-3 text-xs text-muted-foreground">
                            {Array.isArray(w.Subscribed_Events) ? w.Subscribed_Events.join(', ') : '—'}
                          </td>
                          <td className="py-3 pr-3">
                            <StatusPill
                              active={w.Last_Delivery_Status === 'Success'}
                              activeLabel={w.Last_Delivery_Status || 'Success'}
                              inactiveLabel={w.Last_Delivery_Status || 'Pending'}
                            />
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Dispatch Test Event"
                                onClick={() => {
                                  setDispatchWebhookId(String(w.id));
                                  setDispatchEvent(w.Subscribed_Events?.[0] || 'payment.created');
                                  setActiveTab('deliveries');
                                }}
                              >
                                <Send className="h-4 w-4 text-[#6222cc]" />
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => openEditWh(w)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() => setDeleteWhTarget(w)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {whPanelOpen && (
            <Card className="lg:col-span-4 border-[#6222cc]/20 bg-[#f3eafa]/60">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">
                  {editingWh ? 'Edit Webhook' : 'Add Webhook'}
                </CardTitle>
                <Button size="icon" variant="ghost" onClick={() => setWhPanelOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveWh} className="space-y-3">
                  <div>
                    <Label>Webhook Name *</Label>
                    <Input
                      value={whForm.Webhook_Name}
                      onChange={(e) => setWhForm({ ...whForm, Webhook_Name: e.target.value })}
                      placeholder="e.g. Billing Events Listener"
                    />
                  </div>
                  <div>
                    <Label>Endpoint URL *</Label>
                    <Input
                      type="url"
                      value={whForm.Endpoint_URL}
                      onChange={(e) => setWhForm({ ...whForm, Endpoint_URL: e.target.value })}
                      placeholder="https://api.example.com/webhooks"
                    />
                  </div>
                  <div>
                    <Label>Linked Provider</Label>
                    <select
                      value={whForm.Provider_Id}
                      onChange={(e) => setWhForm({ ...whForm, Provider_Id: e.target.value })}
                      className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                    >
                      <option value="">None</option>
                      {providers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.Provider_Name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Subscribed Events (comma-separated)</Label>
                    <Input
                      value={whForm.Subscribed_Events}
                      onChange={(e) => setWhForm({ ...whForm, Subscribed_Events: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Max Retry Attempts</Label>
                    <Input
                      type="number"
                      value={whForm.Retry_Max_Attempts}
                      onChange={(e) => setWhForm({ ...whForm, Retry_Max_Attempts: e.target.value })}
                    />
                  </div>
                  {editingWh?.Signing_Secret && (
                    <div>
                      <Label>Signing Secret</Label>
                      <Input type="password" readOnly value={editingWh.Signing_Secret} className="font-mono text-xs" />
                    </div>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setWhPanelOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createWhState.isLoading || updateWhState.isLoading}
                      className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                    >
                      {(createWhState.isLoading || updateWhState.isLoading) && (
                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                      )}
                      {editingWh ? 'Update Webhook' : 'Save Webhook'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* DELIVERIES TAB */}
      {activeTab === 'deliveries' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">
                Webhook Deliveries ({deliveriesQuery.data?.count ?? 0})
              </CardTitle>
              <select
                value={deliveryWebhookFilter}
                onChange={(e) => {
                  setDeliveryWebhookFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border bg-background px-2.5 text-sm"
              >
                <option value="">All Webhooks</option>
                {(allWebhooksQuery.data ?? []).map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.Webhook_Name}
                  </option>
                ))}
              </select>
            </CardHeader>
            <CardContent>
              {deliveriesQuery.isLoading ? (
                <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading deliveries...
                </div>
              ) : (deliveriesQuery.data?.results ?? []).length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No webhook deliveries yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="py-2 pr-3">Delivery ID</th>
                        <th className="py-2 pr-3">Event</th>
                        <th className="py-2 pr-3">HTTP</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(deliveriesQuery.data?.results ?? []).map((d) => (
                        <tr key={d.id} className="border-b last:border-0">
                          <td className="py-2.5 pr-3 font-mono text-xs">{d.Delivery_Id}</td>
                          <td className="py-2.5 pr-3">{d.Event_Name}</td>
                          <td className="py-2.5 pr-3">{d.HTTP_Status ?? '—'}</td>
                          <td className="py-2.5 pr-3">
                            <StatusPill
                              active={d.Status === 'Success'}
                              activeLabel={d.Status}
                              inactiveLabel={d.Status}
                            />
                          </td>
                          <td className="py-2.5 text-xs text-muted-foreground">
                            {d.Created_Date ? new Date(d.Created_Date).toLocaleString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 border-[#6222cc]/20 bg-[#f3eafa]/60">
            <CardHeader>
              <CardTitle className="text-base">Dispatch Webhook Event</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDispatch} className="space-y-3">
                <div>
                  <Label>Event Name *</Label>
                  <Input
                    value={dispatchEvent}
                    onChange={(e) => setDispatchEvent(e.target.value)}
                    placeholder="payment.created"
                  />
                </div>
                <div>
                  <Label>Target Webhook (optional)</Label>
                  <select
                    value={dispatchWebhookId}
                    onChange={(e) => setDispatchWebhookId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                  >
                    <option value="">All Subscribed Active Webhooks</option>
                    {(allWebhooksQuery.data ?? []).map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.Webhook_Name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>JSON Payload</Label>
                  <Textarea
                    rows={4}
                    className="font-mono text-xs"
                    value={dispatchPayload}
                    onChange={(e) => setDispatchPayload(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={dispatchState.isLoading}
                  className="w-full bg-[#6222cc] hover:bg-[#521bb0] text-white"
                >
                  {dispatchState.isLoading ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-4 w-4" />
                  )}
                  Dispatch Event
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* USAGE & LIMITS TAB */}
      {activeTab === 'usage-limits' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground">Active API Keys</div>
                <div className="mt-1 text-2xl font-semibold">
                  {overviewQuery.data?.api_keys_active ?? 0}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground">Active Webhooks</div>
                <div className="mt-1 text-2xl font-semibold">
                  {overviewQuery.data?.webhooks_active ?? 0}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground">Connected Connectors</div>
                <div className="mt-1 text-2xl font-semibold">
                  {overviewQuery.data?.connectors_connected ?? 0}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <div className="text-xs text-muted-foreground">Total / Failed Logs</div>
                <div className="mt-1 text-2xl font-semibold">
                  {overviewQuery.data?.logs_total ?? 0} / {overviewQuery.data?.logs_failed ?? 0}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">API Key Usage & Rate Limit Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3">Key Name</th>
                      <th className="py-2 pr-3">Hourly Usage</th>
                      <th className="py-2 pr-3">Total Requests</th>
                      <th className="py-2 pr-3">Failed</th>
                      <th className="py-2">Rate Limited</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(allKeysQuery.data ?? []).map((k) => (
                      <tr key={k.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-3 font-medium">{k.Key_Name}</td>
                        <td className="py-2.5 pr-3">
                          {k.Usage_Count_Current_Hour} / {k.Rate_Limit_Per_Hour}
                        </td>
                        <td className="py-2.5 pr-3">{k.Total_Requests}</td>
                        <td className="py-2.5 pr-3">{k.Failed_Requests}</td>
                        <td className="py-2.5">{k.Rate_Limited_Requests}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteKeyTarget)}
        onOpenChange={(open) => !open && setDeleteKeyTarget(null)}
        onConfirm={handleDeleteKey}
        title="Delete API Key"
        description={`Are you sure you want to delete API key "${deleteKeyTarget?.Key_Name || ''}"?`}
      />

      <ConfirmDeleteDialog
        open={Boolean(deleteWhTarget)}
        onOpenChange={(open) => !open && setDeleteWhTarget(null)}
        onConfirm={handleDeleteWh}
        title="Delete Webhook Endpoint"
        description={`Are you sure you want to delete webhook "${deleteWhTarget?.Webhook_Name || ''}"?`}
      />
    </div>
  );
}
