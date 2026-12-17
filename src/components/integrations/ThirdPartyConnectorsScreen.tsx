'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  FolderKanban,
  KeyRound,
  Loader2,
  Pencil,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  exportThirdPartyConnectorsCsv,
  useConnectorCreateMutation,
  useConnectorDeleteMutation,
  useConnectorFilterQuery,
  useConnectorListQuery,
  useConnectorOAuthAuthorizeMutation,
  useConnectorSearchQuery,
  useConnectorSyncJobListQuery,
  useConnectorSyncRunMutation,
  useConnectorUpdateMutation,
  useConnectorWithoutPaginationQuery,
  type ThirdPartyConnectorRecord,
} from '@/service/api/integrationPhase3Api';
import {
  useIntCategoryWithoutPaginationQuery,
  useIntLogListQuery,
  useIntProviderWithoutPaginationQuery,
} from '@/service/api/integrationManagementApi';
import { HeaderTabItem, IntegrationPageHeader, StatusPill } from './IntegrationShared';

type ConnectorMainTab = 'connectors' | 'sync-jobs' | 'categories' | 'configuration' | 'logs';

const MAIN_TABS: HeaderTabItem<ConnectorMainTab>[] = [
  { id: 'connectors', label: 'Connectors', icon: Plug },
  { id: 'sync-jobs', label: 'Sync Jobs', icon: RefreshCw },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'configuration', label: 'Configuration', icon: Settings },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const CONNECTOR_CATEGORIES = [
  'Productivity',
  'Collaboration',
  'Communication',
  'HR / Attendance',
  'Marketing',
  'CRM',
];

const CONNECTOR_STATUSES = ['Connected', 'Disconnected', 'Pending Auth', 'Disabled'];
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

export function ThirdPartyConnectorsScreen() {
  const [activeTab, setActiveTab] = useState<ConnectorMainTab>('connectors');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Create / Edit inline panel
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<ThirdPartyConnectorRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ThirdPartyConnectorRecord | null>(null);
  const [form, setForm] = useState({
    Connector_Name: '',
    Provider_Id: '',
    Category: 'Productivity',
    Client_Id: '',
    Client_Secret: '',
    Admin_Email: '',
    Redirect_URI: '',
    Sync_Modules: 'contacts, leads',
    Scopes: 'read, write',
    Status: 'Disconnected',
    Description: '',
    Is_Active: true,
  });

  // OAuth inline panel
  const [oauthTarget, setOauthTarget] = useState<ThirdPartyConnectorRecord | null>(null);
  const [oauthToken, setOauthToken] = useState('');
  const [oauthRefreshToken, setOauthRefreshToken] = useState('');

  // Sync Jobs filter
  const [syncConnectorFilter, setSyncConnectorFilter] = useState<string>('');

  // Configuration tab state
  const [configConnectorId, setConfigConnectorId] = useState<string>('');
  const [configScopes, setConfigScopes] = useState('');
  const [configModules, setConfigModules] = useState('');
  const [configFrequency, setConfigFrequency] = useState('Hourly');

  const hasSearch = search.trim().length > 0;
  const hasFilter = !hasSearch && (Boolean(categoryFilter) || Boolean(statusFilter));

  const listQuery = useConnectorListQuery(
    { page, page_size: PAGE_SIZE },
    { skip: hasSearch || hasFilter }
  );
  const searchQuery = useConnectorSearchQuery(
    { search: search.trim(), page },
    { skip: !hasSearch }
  );
  const filterQuery = useConnectorFilterQuery(
    {
      page,
      ...(categoryFilter ? { Category: categoryFilter } : {}),
      ...(statusFilter ? { Status: statusFilter } : {}),
    },
    { skip: !hasFilter }
  );

  const activeQuery = hasSearch ? searchQuery : hasFilter ? filterQuery : listQuery;
  const connectors = activeQuery.data?.results ?? [];
  const totalConnectors = activeQuery.data?.count ?? 0;

  const allConnectorsQuery = useConnectorWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'categories' && activeTab !== 'configuration' && activeTab !== 'sync-jobs',
  });
  const providersQuery = useIntProviderWithoutPaginationQuery();
  const categoriesQuery = useIntCategoryWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'categories',
  });
  const syncJobsQuery = useConnectorSyncJobListQuery(
    {
      page,
      page_size: PAGE_SIZE,
      ...(syncConnectorFilter ? { Connector_Id: Number(syncConnectorFilter) } : {}),
    },
    { skip: activeTab !== 'sync-jobs' }
  );
  const logsQuery = useIntLogListQuery({ page, page_size: PAGE_SIZE }, { skip: activeTab !== 'logs' });

  const [createConnector, createState] = useConnectorCreateMutation();
  const [updateConnector, updateState] = useConnectorUpdateMutation();
  const [deleteConnector] = useConnectorDeleteMutation();
  const [authorizeOAuth, oauthState] = useConnectorOAuthAuthorizeMutation();
  const [runSync, syncState] = useConnectorSyncRunMutation();

  const providers = providersQuery.data ?? [];
  const allConnectors = allConnectorsQuery.data ?? [];

  const selectedConfigConnector = useMemo(() => {
    const idNum = Number(configConnectorId);
    return allConnectors.find((c) => c.id === idNum) ?? allConnectors[0] ?? null;
  }, [allConnectors, configConnectorId]);

  const openCreate = () => {
    setEditing(null);
    setOauthTarget(null);
    setForm({
      Connector_Name: '',
      Provider_Id: '',
      Category: 'Productivity',
      Client_Id: '',
      Client_Secret: '',
      Admin_Email: '',
      Redirect_URI: '',
      Sync_Modules: 'contacts, leads',
      Scopes: 'read, write',
      Status: 'Disconnected',
      Description: '',
      Is_Active: true,
    });
    setPanelOpen(true);
  };

  const openEdit = (row: ThirdPartyConnectorRecord) => {
    setEditing(row);
    setOauthTarget(null);
    setForm({
      Connector_Name: row.Connector_Name || '',
      Provider_Id: row.Provider_Id ? String(row.Provider_Id) : '',
      Category: row.Category || 'Productivity',
      Client_Id: row.Client_Id || '',
      Client_Secret: row.Client_Secret || '',
      Admin_Email: row.Admin_Email || '',
      Redirect_URI: row.Redirect_URI || '',
      Sync_Modules: Array.isArray(row.Sync_Modules) ? row.Sync_Modules.join(', ') : '',
      Scopes: Array.isArray(row.Scopes) ? row.Scopes.join(', ') : '',
      Status: row.Status || 'Disconnected',
      Description: row.Description || '',
      Is_Active: row.Is_Active ?? true,
    });
    setPanelOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.Connector_Name.trim()) {
      toast.error('Connector Name is required');
      return;
    }
    const payload: Partial<ThirdPartyConnectorRecord> = {
      Connector_Name: form.Connector_Name.trim(),
      Provider_Id: form.Provider_Id ? Number(form.Provider_Id) : null,
      Category: form.Category,
      Client_Id: form.Client_Id.trim() || null,
      Client_Secret: form.Client_Secret.trim() || null,
      Admin_Email: form.Admin_Email.trim() || null,
      Redirect_URI: form.Redirect_URI.trim() || null,
      Sync_Modules: form.Sync_Modules.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      Scopes: form.Scopes.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      Status: form.Status,
      Description: form.Description.trim() || null,
      Is_Active: form.Is_Active,
    };

    try {
      if (editing) {
        await updateConnector({ id: editing.id, ...payload }).unwrap();
        toast.success('Connector updated');
      } else {
        await createConnector(payload).unwrap();
        toast.success('Connector created');
      }
      setPanelOpen(false);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteConnector(deleteTarget.id).unwrap();
      toast.success('Connector deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleOAuthAuthorize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oauthTarget || !oauthToken.trim()) {
      toast.error('OAuth access token or authorization code is required');
      return;
    }
    try {
      const res = await authorizeOAuth({
        id: oauthTarget.id,
        OAuth_Access_Token: oauthToken.trim(),
        ...(oauthRefreshToken.trim() ? { OAuth_Refresh_Token: oauthRefreshToken.trim() } : {}),
      }).unwrap();
      toast.success(`OAuth authorized (Request ID: ${res.Request_Id || 'OK'})`);
      setOauthTarget(null);
      setOauthToken('');
      setOauthRefreshToken('');
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleRunSync = async (row: ThirdPartyConnectorRecord) => {
    try {
      const res = await runSync({
        id: row.id,
        Sync_Module: row.Sync_Modules?.[0] || 'contacts',
        Direction: 'Bidirectional',
        Trigger_Type: 'Manual',
      }).unwrap();
      toast.success(`Sync completed (${res.sync_job?.SyncJob_Id || 'OK'})`);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleSaveConfig = async () => {
    if (!selectedConfigConnector) return;
    try {
      await updateConnector({
        id: selectedConfigConnector.id,
        Sync_Modules: (configModules || (selectedConfigConnector.Sync_Modules || []).join(', '))
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        Scopes: (configScopes || (selectedConfigConnector.Scopes || []).join(', '))
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        Sync_Settings: {
          ...(selectedConfigConnector.Sync_Settings || {}),
          frequency: configFrequency,
        },
      }).unwrap();
      toast.success('Connector configuration saved');
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  return (
    <div className="space-y-6">
      <IntegrationPageHeader
        icon={Plug}
        title="Third-Party Connectors"
        subtitle="Manage OAuth connections, sync modules, sync jobs, and connector configurations."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={(t) => {
          setActiveTab(t);
          setPage(1);
        }}
      />

      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => void exportThirdPartyConnectorsCsv()}
        >
          <Download className="mr-1.5 h-4 w-4" /> Export CSV
        </Button>
        <Button
          size="sm"
          className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
          onClick={openCreate}
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add Connector
        </Button>
      </div>

      {/* CONNECTORS TAB */}
      {activeTab === 'connectors' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className={panelOpen || oauthTarget ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">Third-Party Connectors ({totalConnectors})</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-52">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search connectors..."
                    className="pl-8 h-9"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 rounded-md border bg-background px-2.5 text-sm"
                >
                  <option value="">All Categories</option>
                  {CONNECTOR_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 rounded-md border bg-background px-2.5 text-sm"
                >
                  <option value="">All Statuses</option>
                  {CONNECTOR_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>
            <CardContent>
              {activeQuery.isLoading ? (
                <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading connectors...
                </div>
              ) : connectors.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No third-party connectors found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="py-2 pr-3">Connector</th>
                        <th className="py-2 pr-3">Category</th>
                        <th className="py-2 pr-3">Modules</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Last Sync</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {connectors.map((c) => (
                        <tr key={c.id} className="border-b last:border-0">
                          <td className="py-3 pr-3">
                            <div className="font-medium">{c.Connector_Name}</div>
                            <div className="text-xs text-muted-foreground">{c.Connector_Id}</div>
                          </td>
                          <td className="py-3 pr-3">{c.Category || '—'}</td>
                          <td className="py-3 pr-3 text-xs text-muted-foreground">
                            {Array.isArray(c.Sync_Modules) && c.Sync_Modules.length
                              ? c.Sync_Modules.join(', ')
                              : '—'}
                          </td>
                          <td className="py-3 pr-3">
                            <StatusPill
                              active={c.Status === 'Connected'}
                              activeLabel={c.Status}
                              inactiveLabel={c.Status || 'Disconnected'}
                            />
                          </td>
                          <td className="py-3 pr-3 text-xs text-muted-foreground">
                            {c.Last_Sync_At ? new Date(c.Last_Sync_At).toLocaleString() : 'Never'}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Authorize OAuth"
                                onClick={() => {
                                  setPanelOpen(false);
                                  setOauthTarget(c);
                                  setOauthToken('');
                                  setOauthRefreshToken('');
                                }}
                              >
                                <KeyRound className="h-4 w-4 text-[#6222cc]" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Run Sync"
                                disabled={syncState.isLoading}
                                onClick={() => void handleRunSync(c)}
                              >
                                <RefreshCw className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() => setDeleteTarget(c)}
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

              {totalConnectors > PAGE_SIZE && (
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Page {page} of {Math.max(1, Math.ceil(totalConnectors / PAGE_SIZE))}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page * PAGE_SIZE >= totalConnectors}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {panelOpen && (
            <Card className="lg:col-span-4 border-[#6222cc]/20 bg-[#f3eafa]/60">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">
                  {editing ? 'Edit Connector' : 'Add Connector'}
                </CardTitle>
                <Button size="icon" variant="ghost" onClick={() => setPanelOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSave} className="space-y-3">
                  <div>
                    <Label>Connector Name *</Label>
                    <Input
                      value={form.Connector_Name}
                      onChange={(e) => setForm({ ...form, Connector_Name: e.target.value })}
                      placeholder="e.g. Google Workspace"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Category</Label>
                      <select
                        value={form.Category}
                        onChange={(e) => setForm({ ...form, Category: e.target.value })}
                        className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                      >
                        {CONNECTOR_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label>Status</Label>
                      <select
                        value={form.Status}
                        onChange={(e) => setForm({ ...form, Status: e.target.value })}
                        className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                      >
                        {CONNECTOR_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <Label>Linked Integration Provider</Label>
                    <select
                      value={form.Provider_Id}
                      onChange={(e) => setForm({ ...form, Provider_Id: e.target.value })}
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
                    <Label>Client ID</Label>
                    <Input
                      value={form.Client_Id}
                      onChange={(e) => setForm({ ...form, Client_Id: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Client Secret</Label>
                    <Input
                      type="password"
                      value={form.Client_Secret}
                      onChange={(e) => setForm({ ...form, Client_Secret: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Admin Email</Label>
                    <Input
                      type="email"
                      value={form.Admin_Email}
                      onChange={(e) => setForm({ ...form, Admin_Email: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Redirect URI</Label>
                    <Input
                      value={form.Redirect_URI}
                      onChange={(e) => setForm({ ...form, Redirect_URI: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Sync Modules (comma-separated)</Label>
                    <Input
                      value={form.Sync_Modules}
                      onChange={(e) => setForm({ ...form, Sync_Modules: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Scopes (comma-separated)</Label>
                    <Input
                      value={form.Scopes}
                      onChange={(e) => setForm({ ...form, Scopes: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Textarea
                      rows={2}
                      value={form.Description}
                      onChange={(e) => setForm({ ...form, Description: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setPanelOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createState.isLoading || updateState.isLoading}
                      className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                    >
                      {(createState.isLoading || updateState.isLoading) && (
                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                      )}
                      {editing ? 'Update Connector' : 'Save Connector'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {oauthTarget && (
            <Card className="lg:col-span-4 border-[#6222cc]/20 bg-[#f3eafa]/60">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">OAuth Authorize: {oauthTarget.Connector_Name}</CardTitle>
                <Button size="icon" variant="ghost" onClick={() => setOauthTarget(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleOAuthAuthorize} className="space-y-3">
                  <div>
                    <Label>OAuth Access Token / Auth Code *</Label>
                    <Input
                      value={oauthToken}
                      onChange={(e) => setOauthToken(e.target.value)}
                      placeholder="Paste OAuth access token or auth code"
                    />
                  </div>
                  <div>
                    <Label>OAuth Refresh Token (optional)</Label>
                    <Input
                      value={oauthRefreshToken}
                      onChange={(e) => setOauthRefreshToken(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setOauthTarget(null)}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={oauthState.isLoading}
                      className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                    >
                      {oauthState.isLoading && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                      Authorize
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* SYNC JOBS TAB */}
      {activeTab === 'sync-jobs' && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">
              Connector Sync Jobs ({syncJobsQuery.data?.count ?? 0})
            </CardTitle>
            <select
              value={syncConnectorFilter}
              onChange={(e) => {
                setSyncConnectorFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="">All Connectors</option>
              {allConnectors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.Connector_Name}
                </option>
              ))}
            </select>
          </CardHeader>
          <CardContent>
            {syncJobsQuery.isLoading ? (
              <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading sync jobs...
              </div>
            ) : (syncJobsQuery.data?.results ?? []).length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No connector sync jobs recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3">Job ID</th>
                      <th className="py-2 pr-3">Module</th>
                      <th className="py-2 pr-3">Direction</th>
                      <th className="py-2 pr-3">Trigger</th>
                      <th className="py-2 pr-3">Records</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Started</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(syncJobsQuery.data?.results ?? []).map((job) => (
                      <tr key={job.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-3 font-medium">{job.SyncJob_Id}</td>
                        <td className="py-2.5 pr-3">{job.Sync_Module}</td>
                        <td className="py-2.5 pr-3">{job.Direction}</td>
                        <td className="py-2.5 pr-3">{job.Trigger_Type}</td>
                        <td className="py-2.5 pr-3">{job.Records_Processed}</td>
                        <td className="py-2.5 pr-3">
                          <StatusPill
                            active={job.Status === 'Success'}
                            activeLabel={job.Status}
                            inactiveLabel={job.Status}
                          />
                        </td>
                        <td className="py-2.5 text-xs text-muted-foreground">
                          {job.Started_At ? new Date(job.Started_At).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(categoriesQuery.data ?? []).map((cat) => {
            const count = allConnectors.filter(
              (c) => (c.Category || '').toLowerCase() === (cat.Category_Name || '').toLowerCase()
            ).length;
            return (
              <Card key={cat.id}>
                <CardHeader>
                  <CardTitle className="text-base">{cat.Category_Name}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <div>{cat.Description || 'Integration category'}</div>
                  <div className="mt-2 font-medium text-foreground">{count} connectors</div>
                </CardContent>
              </Card>
            );
          })}
          {(categoriesQuery.data ?? []).length === 0 && (
            <Card className="md:col-span-3">
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                No categories configured.
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* CONFIGURATION TAB */}
      {activeTab === 'configuration' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Connector Sync & Scope Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {allConnectors.length === 0 ? (
              <div className="text-sm text-muted-foreground">No connectors available.</div>
            ) : (
              <>
                <div>
                  <Label>Select Connector</Label>
                  <select
                    value={selectedConfigConnector?.id || ''}
                    onChange={(e) => {
                      const id = e.target.value;
                      setConfigConnectorId(id);
                      const found = allConnectors.find((c) => c.id === Number(id));
                      if (found) {
                        setConfigModules((found.Sync_Modules || []).join(', '));
                        setConfigScopes((found.Scopes || []).join(', '));
                      }
                    }}
                    className="mt-1 h-9 w-full max-w-md rounded-md border bg-background px-2.5 text-sm"
                  >
                    {allConnectors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.Connector_Name} ({c.Status})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <Label>Sync Modules</Label>
                    <Input
                      value={
                        configModules || (selectedConfigConnector?.Sync_Modules || []).join(', ')
                      }
                      onChange={(e) => setConfigModules(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>OAuth Scopes</Label>
                    <Input
                      value={configScopes || (selectedConfigConnector?.Scopes || []).join(', ')}
                      onChange={(e) => setConfigScopes(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label>Sync Frequency</Label>
                  <select
                    value={configFrequency}
                    onChange={(e) => setConfigFrequency(e.target.value)}
                    className="mt-1 h-9 w-full max-w-xs rounded-md border bg-background px-2.5 text-sm"
                  >
                    <option value="Realtime">Realtime</option>
                    <option value="Every 15 Minutes">Every 15 Minutes</option>
                    <option value="Hourly">Hourly</option>
                    <option value="Daily">Daily</option>
                  </select>
                </div>
                <Button
                  className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                  disabled={updateState.isLoading}
                  onClick={() => void handleSaveConfig()}
                >
                  <CheckCircle2 className="mr-1.5 h-4 w-4" /> Save Configuration
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* LOGS TAB */}
      {activeTab === 'logs' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Connector & Integration Logs</CardTitle>
          </CardHeader>
          <CardContent>
            {logsQuery.isLoading ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading logs...
              </div>
            ) : (logsQuery.data?.results ?? []).length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No logs found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3">Request ID</th>
                      <th className="py-2 pr-3">Integration</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Endpoint</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(logsQuery.data?.results ?? []).map((log) => (
                      <tr key={log.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-3 font-mono text-xs">{log.Request_Id}</td>
                        <td className="py-2.5 pr-3">{log.Integration_Name || '—'}</td>
                        <td className="py-2.5 pr-3">{log.Log_Type}</td>
                        <td className="py-2.5 pr-3 font-mono text-xs">{log.Endpoint_Or_Event || '—'}</td>
                        <td className="py-2.5 pr-3">
                          <StatusPill
                            active={log.Status === 'Success'}
                            activeLabel={log.Status}
                            inactiveLabel={log.Status}
                          />
                        </td>
                        <td className="py-2.5 text-xs text-muted-foreground">
                          {log.Created_Date ? new Date(log.Created_Date).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Connector"
        description={`Are you sure you want to delete "${deleteTarget?.Connector_Name || ''}"?`}
      />
    </div>
  );
}
