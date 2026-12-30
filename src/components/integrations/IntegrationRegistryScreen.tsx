'use client';

import Link from 'next/link';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  KeyRound,
  Loader2,
  Pencil,
  Play,
  Plug,
  Plus,
  Search,
  Settings,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  exportIntegrationLogsCsv,
  exportIntegrationProvidersCsv,
  useIntCategoryWithoutPaginationQuery,
  useIntCredentialCreateMutation,
  useIntCredentialDeleteMutation,
  useIntCredentialListQuery,
  useIntCredentialUpdateMutation,
  useIntLogListQuery,
  useIntLogFilterQuery,
  useIntLogSearchQuery,
  useIntLogsSummaryKpiQuery,
  useIntProviderCreateMutation,
  useIntProviderDeleteMutation,
  useIntProviderFilterQuery,
  useIntProviderListQuery,
  useIntProviderSearchQuery,
  useIntProviderTestConnectionMutation,
  useIntProviderToggleStatusMutation,
  useIntProviderUpdateMutation,
  useIntProviderWithoutPaginationQuery,
  type IntegrationCredentialRecord,
  type IntegrationProtocol,
  type IntegrationProviderRecord,
} from '@/service/api/integrationManagementApi';
import {
  useIntegrationOverviewDashboardQuery,
  useIntegrationProviderInterlinkQuery,
  useWebhookDeliveryListQuery,
  useWebhookListQuery,
} from '@/service/api/integrationPhase3Api';
import { resolveProviderSchema } from './providerCredentialSchemas';
import {
  BrandAvatar,
  CategoryPill,
  HeaderTabItem,
  IntegrationPageHeader,
  StatusPill,
} from './IntegrationShared';
import { IntegrationCategoriesTab } from './IntegrationCategoriesTab';

type RegistryMainTab =
  | 'integrations'
  | 'categories'
  | 'credentials'
  | 'webhooks'
  | 'api-usage'
  | 'logs';
type RegistryDetailTab = 'configuration' | 'usage' | 'logs';

const MAIN_TABS: HeaderTabItem<RegistryMainTab>[] = [
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'credentials', label: 'Credentials', icon: KeyRound },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'api-usage', label: 'API Usage', icon: BarChart3 },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const DETAIL_TABS: Array<{ id: RegistryDetailTab; label: string; icon: React.ElementType }> = [
  { id: 'configuration', label: 'Configuration', icon: Settings },
  { id: 'usage', label: 'Usage', icon: BarChart3 },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const PROTOCOLS: IntegrationProtocol[] = ['REST API', 'SMTP', 'OAuth2', 'GraphQL', 'Webhook'];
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
    const parts = Object.entries(obj).map(([k, v]) =>
      `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`,
    );
    if (parts.length) return parts.join(' | ');
  }
  return 'Request failed. Please try again.';
}

function CopyableDetailRow({
  label,
  value,
  secret = false,
}: {
  label: string;
  value: string;
  secret?: boolean;
}) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Unable to copy');
    }
  };

  return (
    <div className="flex items-start justify-between gap-2 py-1.5 text-xs">
      <span className="text-slate-500 font-medium shrink-0 w-28">{label}</span>
      <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
        <span className="text-slate-800 font-medium break-all text-right">
          {secret && !revealed ? '••••••••••••' : value || '—'}
        </span>
        {secret && value && (
          <button type="button" onClick={() => setRevealed((r) => !r)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        )}
        {value && (
          <button type="button" onClick={handleCopy} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}

export function IntegrationRegistryScreen() {
  const [activeTab, setActiveTab] = useState<RegistryMainTab>('integrations');
  const [detailTab, setDetailTab] = useState<RegistryDetailTab>('configuration');

  // Integrations filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Add / Edit Provider inline side panel
  const [addPanelOpen, setAddPanelOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<IntegrationProviderRecord | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleteProviderTarget, setDeleteProviderTarget] = useState<IntegrationProviderRecord | null>(null);
  const [providerForm, setProviderForm] = useState({
    Provider_Name: '',
    Provider_Code: '',
    Category_Id: '',
    Protocol: 'REST API',
    Version: 'v1.0',
    Description: '',
    Webhook_URL: '',
  });

  // Credential form state
  const [credPanelOpen, setCredPanelOpen] = useState(false);
  const [editingCred, setEditingCred] = useState<IntegrationCredentialRecord | null>(null);
  const [deleteCredTarget, setDeleteCredTarget] = useState<IntegrationCredentialRecord | null>(null);
  const [credAuthMethod, setCredAuthMethod] = useState('');
  const [credAccountLabel, setCredAccountLabel] = useState('Default');
  const [credExtra, setCredExtra] = useState<Record<string, string>>({});
  const [credForm, setCredForm] = useState({
    Integration_Id: '',
    App_Id: '',
    Phone_Instance_Id: '',
    Waba_Id: '',
    Api_Key: '',
    Api_Secret: '',
    Access_Token: '',
    Verify_Token: '',
  });

  // API Usage & Logs filters
  const [usageIntegrationId, setUsageIntegrationId] = useState('');
  const [usageFromDate, setUsageFromDate] = useState('');
  const [usageToDate, setUsageToDate] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [logIntegrationId, setLogIntegrationId] = useState('');
  const [logTypeFilter, setLogTypeFilter] = useState('');
  const [logPage, setLogPage] = useState(1);

  // --------------------------------------------------
  // QUERIES
  // --------------------------------------------------

  const categoriesQuery = useIntCategoryWithoutPaginationQuery();
  const categories = useMemo(
    () => (categoriesQuery.data ?? []).filter((c) => c.Is_Active),
    [categoriesQuery.data],
  );
  const categoryNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of categoriesQuery.data ?? []) map.set(c.id, c.Category_Name);
    return map;
  }, [categoriesQuery.data]);

  const hasSearch = searchQuery.trim().length > 0;
  const hasFilter = Boolean(categoryFilter || statusFilter);

  const listQuery = useIntProviderListQuery(
    { page: currentPage, page_size: PAGE_SIZE },
    { skip: hasSearch || hasFilter },
  );
  const searchApiQuery = useIntProviderSearchQuery(
    { search: searchQuery.trim(), page: currentPage },
    { skip: !hasSearch },
  );
  const filterApiQuery = useIntProviderFilterQuery(
    {
      Category_Id: categoryFilter ? Number(categoryFilter) : undefined,
      Status: statusFilter || undefined,
      page: currentPage,
      page_size: PAGE_SIZE,
    },
    { skip: !hasFilter || hasSearch },
  );

  const activeProviderQuery = hasSearch ? searchApiQuery : hasFilter ? filterApiQuery : listQuery;
  const providers = activeProviderQuery.data?.results ?? [];
  const totalProviders = activeProviderQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalProviders / PAGE_SIZE));

  const allProvidersDropdownQuery = useIntProviderWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'credentials' && activeTab !== 'api-usage' && activeTab !== 'logs' && activeTab !== 'webhooks',
  });
  const providerNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of providers) map.set(p.id, p.Provider_Name);
    for (const p of allProvidersDropdownQuery.data ?? []) map.set(p.id, p.Provider_Name);
    return map;
  }, [providers, allProvidersDropdownQuery.data]);

  const selectedProvider =
    providers.find((p) => p.id === selectedId) ?? providers[0] ?? null;

  const interlinkQuery = useIntegrationProviderInterlinkQuery(selectedProvider?.id ?? 0, {
    skip: !selectedProvider?.id,
  });
  const overviewDashboardQuery = useIntegrationOverviewDashboardQuery(undefined, {
    skip: activeTab !== 'api-usage',
  });

  const credentialsQuery = useIntCredentialListQuery(
    { page: 1, page_size: 100 },
    { skip: activeTab !== 'credentials' && !selectedProvider },
  );
  const credentials = credentialsQuery.data?.results ?? [];
  const selectedCredential = selectedProvider
    ? credentials.find((c) => Number(c.Integration_Id) === selectedProvider.id) ?? null
    : null;

  const logKpiQuery = useIntLogsSummaryKpiQuery(
    {
      ...(usageIntegrationId ? { Integration_Id: Number(usageIntegrationId) } : {}),
      ...(usageFromDate && usageToDate ? { fromdate: usageFromDate, todate: usageToDate } : {}),
    },
    { skip: activeTab !== 'logs' && activeTab !== 'api-usage' },
  );
  const hasLogFilter = Boolean(logIntegrationId || logTypeFilter);
  const logListQuery = useIntLogListQuery(
    { page: logPage, page_size: PAGE_SIZE },
    { skip: (activeTab !== 'logs' && activeTab !== 'integrations') || logSearch.trim().length > 0 || hasLogFilter },
  );
  const logFilterQuery = useIntLogFilterQuery(
    {
      page: logPage,
      page_size: PAGE_SIZE,
      ...(logIntegrationId ? { Integration_Id: Number(logIntegrationId) } : {}),
      ...(logTypeFilter ? { Log_Type: logTypeFilter } : {}),
    },
    { skip: activeTab !== 'logs' || logSearch.trim().length > 0 || !hasLogFilter },
  );
  const logSearchQuery = useIntLogSearchQuery(
    { search: logSearch.trim(), page: logPage },
    { skip: activeTab !== 'logs' || logSearch.trim().length === 0 },
  );
  const activeLogQuery = logSearch.trim() ? logSearchQuery : hasLogFilter ? logFilterQuery : logListQuery;
  const logs = activeLogQuery.data?.results ?? [];
  const totalLogs = activeLogQuery.data?.count ?? 0;

  const webhooksQuery = useWebhookListQuery(
    { page: 1, page_size: 50 },
    { skip: activeTab !== 'webhooks' },
  );
  const webhookDeliveriesQuery = useWebhookDeliveryListQuery(
    { page: 1, page_size: 20 },
    { skip: activeTab !== 'webhooks' },
  );

  // --------------------------------------------------
  // MUTATIONS
  // --------------------------------------------------

  const [createProvider, createProviderState] = useIntProviderCreateMutation();
  const [updateProvider, updateProviderState] = useIntProviderUpdateMutation();
  const [deleteProvider] = useIntProviderDeleteMutation();
  const [testConnection, testConnectionState] = useIntProviderTestConnectionMutation();
  const [toggleStatus] = useIntProviderToggleStatusMutation();

  const [createCredential, createCredState] = useIntCredentialCreateMutation();
  const [updateCredential, updateCredState] = useIntCredentialUpdateMutation();
  const [deleteCredential] = useIntCredentialDeleteMutation();

  // --------------------------------------------------
  // HANDLERS — PROVIDERS
  // --------------------------------------------------

  const openAddProvider = () => {
    setEditingProvider(null);
    setProviderForm({
      Provider_Name: '',
      Provider_Code: '',
      Category_Id: '',
      Protocol: 'REST API',
      Version: 'v1.0',
      Description: '',
      Webhook_URL: '',
    });
    setAddPanelOpen(true);
  };

  const openEditProvider = (p: IntegrationProviderRecord) => {
    setEditingProvider(p);
    setProviderForm({
      Provider_Name: p.Provider_Name || '',
      Provider_Code: p.Provider_Code || '',
      Category_Id: p.Category_Id ? String(p.Category_Id) : '',
      Protocol: p.Protocol || 'REST API',
      Version: p.Version || 'v1.0',
      Description: p.Description || '',
      Webhook_URL: p.Webhook_URL || '',
    });
    setAddPanelOpen(true);
  };

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!providerForm.Provider_Name.trim()) {
      toast.error('Integration Name is required.');
      return;
    }
    try {
      const payload = {
        Provider_Name: providerForm.Provider_Name.trim(),
        Provider_Code: providerForm.Provider_Code.trim() || null,
        Category_Id: providerForm.Category_Id ? Number(providerForm.Category_Id) : null,
        Protocol: providerForm.Protocol,
        Version: providerForm.Version.trim() || 'v1.0',
        Description: providerForm.Description.trim() || null,
        Webhook_URL: providerForm.Webhook_URL.trim() || null,
      };
      if (editingProvider) {
        const updated = await updateProvider({ id: editingProvider.id, ...payload }).unwrap();
        setSelectedId(updated.id);
        toast.success(`Updated "${updated.Provider_Name}".`);
      } else {
        const created = await createProvider(payload).unwrap();
        setSelectedId(created.id);
        toast.success(`Registered "${created.Provider_Name}".`);
      }
      setAddPanelOpen(false);
      setEditingProvider(null);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleTestConnection = async (provider: IntegrationProviderRecord) => {
    try {
      const res = await testConnection({ id: provider.id }).unwrap();
      toast.success(res.message || 'Connection test succeeded.');
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleToggleProvider = async (provider: IntegrationProviderRecord) => {
    const nextActive = !provider.Is_Active;
    if (!nextActive && provider.Status === 'Connected') {
      const confirmed = typeof window !== 'undefined'
        ? window.confirm(`Disable connected integration "${provider.Provider_Name}"? New outbound operations will be paused.`)
        : true;
      if (!confirmed) return;
    }
    try {
      await toggleStatus({
        id: provider.id,
        Is_Active: nextActive,
        confirm: !nextActive && provider.Status === 'Connected' ? true : undefined,
      }).unwrap();
      toast.success(`${provider.Provider_Name} ${nextActive ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  // --------------------------------------------------
  // HANDLERS — CREDENTIALS
  // --------------------------------------------------

  const openAddCredential = (providerId?: number) => {
    setEditingCred(null);
    const matched = (allProvidersDropdownQuery.data ?? providers).find((p) => p.id === providerId);
    const schema = resolveProviderSchema(matched?.Provider_Name, matched?.Provider_Code);
    setCredAuthMethod(schema.authMethods[0] || 'API Key');
    setCredAccountLabel('Default');
    setCredExtra({});
    setCredForm({
      Integration_Id: providerId ? String(providerId) : '',
      App_Id: '',
      Phone_Instance_Id: '',
      Waba_Id: '',
      Api_Key: '',
      Api_Secret: '',
      Access_Token: '',
      Verify_Token: '',
    });
    setCredPanelOpen(true);
  };

  const selectedCredProvider = (allProvidersDropdownQuery.data ?? providers).find(
    (p) => String(p.id) === credForm.Integration_Id,
  );
  const selectedCredSchema = resolveProviderSchema(
    selectedCredProvider?.Provider_Name,
    selectedCredProvider?.Provider_Code,
  );
  const activeAuthMethod =
    credAuthMethod && selectedCredSchema.authMethods.includes(credAuthMethod)
      ? credAuthMethod
      : selectedCredSchema.authMethods[0];
  const dynamicCredFields = selectedCredSchema.fieldsByAuth[activeAuthMethod] ?? [];

  const handleSaveCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credForm.Integration_Id) {
      toast.error('Select an Integration.');
      return;
    }
    for (const f of dynamicCredFields) {
      if (!f.required) continue;
      const val = f.target.startsWith('extra:')
        ? credExtra[f.target.slice(6)]
        : credForm[f.target as keyof typeof credForm];
      if (!String(val ?? '').trim()) {
        toast.error(`${f.label} is required for ${selectedCredSchema.label}.`);
        return;
      }
    }
    try {
      const payload = {
        Integration_Id: Number(credForm.Integration_Id),
        App_Id: credForm.App_Id.trim() || null,
        Phone_Instance_Id: credForm.Phone_Instance_Id.trim() || null,
        Waba_Id: credForm.Waba_Id.trim() || null,
        Api_Key: credForm.Api_Key.trim() || null,
        Api_Secret: credForm.Api_Secret.trim() || null,
        Access_Token: credForm.Access_Token.trim() || null,
        Verify_Token: credForm.Verify_Token.trim() || null,
        Extra_Config: {
          ...credExtra,
          auth_method: activeAuthMethod,
          account_label: credAccountLabel.trim() || 'Default',
        },
      };
      if (editingCred) {
        await updateCredential({ id: editingCred.id, ...payload }).unwrap();
        toast.success('Credential updated. Re-test connection to validate.');
      } else {
        await createCredential(payload).unwrap();
        toast.success('Credential saved.');
      }
      setCredPanelOpen(false);
      setEditingCred(null);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={Plug}
        title="Integration Registry"
        subtitle="Register, configure and manage third-party and platform integrations."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* ==================================================
          TAB 1: INTEGRATIONS (PROVIDERS)
      ================================================== */}
      {activeTab === 'integrations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className="lg:col-span-8 border-slate-200/90 shadow-xs">
            <CardContent className="pt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search integrations..."
                    className="pl-8 h-9 text-xs"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by category"
                  className="h-9 rounded-md border border-input bg-white px-3 text-xs font-medium text-slate-700"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.Category_Name}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by status"
                  className="h-9 rounded-md border border-input bg-white px-3 text-xs font-medium text-slate-700"
                >
                  <option value="">All Status</option>
                  <option value="Connected">Connected</option>
                  <option value="Disconnected">Disconnected</option>
                  <option value="Disabled">Disabled</option>
                  <option value="Error">Error</option>
                </select>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => exportIntegrationProvidersCsv()}
                  className="h-9 text-xs gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Button>

                <Button
                  type="button"
                  onClick={openAddProvider}
                  className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Integration
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2.5 px-2">Code</th>
                      <th className="py-2.5 px-2">Integration</th>
                      <th className="py-2.5 px-2">Category</th>
                      <th className="py-2.5 px-2">Protocol</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeProviderQuery.isFetching ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          <Loader2 className="h-4 w-4 animate-spin inline mr-2 text-[#6222cc]" />
                          Loading integrations...
                        </td>
                      </tr>
                    ) : providers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No integrations registered yet. Click &ldquo;Add Integration&rdquo; to register one.
                        </td>
                      </tr>
                    ) : (
                      providers.map((item) => {
                        const isSelected = selectedProvider?.id === item.id;
                        const catLabel = item.Category_Id
                          ? categoryNameMap.get(item.Category_Id) || `#${item.Category_Id}`
                          : 'Uncategorized';
                        return (
                          <tr
                            key={item.id}
                            onClick={() => {
                              setAddPanelOpen(false);
                              setSelectedId(item.id);
                            }}
                            className={cn(
                              'cursor-pointer transition-colors',
                              isSelected ? 'bg-purple-50/60' : 'hover:bg-slate-50/80',
                            )}
                          >
                            <td className="py-3 px-2 font-semibold text-[#6222cc] whitespace-nowrap">
                              {item.Provider_Code || item.Integration_Id}
                            </td>
                            <td className="py-3 px-2">
                              <div className="flex items-center gap-2.5">
                                <BrandAvatar brandKey={item.Provider_Name.toLowerCase()} size="sm" />
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900 truncate">{item.Provider_Name}</div>
                                  <div className="text-[11px] text-slate-500 truncate max-w-[180px]">{item.Description || '—'}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-2"><CategoryPill category={catLabel} /></td>
                            <td className="py-3 px-2 text-slate-700 font-medium whitespace-nowrap">{item.Protocol}</td>
                            <td className="py-3 px-2">
                              <StatusPill
                                active={item.Status === 'Connected'}
                                activeLabel="Connected"
                                inactiveLabel={item.Status || 'Disconnected'}
                              />
                            </td>
                            <td className="py-3 px-2 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                <button type="button" onClick={() => openEditProvider(item)} className="p-1 text-slate-500 hover:text-[#6222cc] rounded cursor-pointer">
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button type="button" onClick={() => setDeleteProviderTarget(item)} className="p-1 text-slate-500 hover:text-rose-600 rounded cursor-pointer">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>Showing {providers.length} of {totalProviders} integrations</span>
                <div className="flex items-center gap-1.5">
                  <Button type="button" variant="outline" size="icon-sm" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <span className="px-2 font-medium">{currentPage} / {totalPages}</span>
                  <Button type="button" variant="outline" size="icon-sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right Panel: Add/Edit Integration (Inline) OR Selected Provider Details */}
          {addPanelOpen ? (
            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs overflow-hidden py-0 gap-0">
              <div className="flex items-start justify-between gap-2 bg-[#f3eafa] px-5 py-4 border-b border-purple-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {editingProvider ? 'Edit Integration' : 'Add Integration'}
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {editingProvider ? `Update ${editingProvider.Integration_Id}.` : 'Fill in details to register a new integration.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAddPanelOpen(false);
                    setEditingProvider(null);
                  }}
                  className="p-1 text-slate-500 hover:text-slate-800 rounded hover:bg-white/70 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <CardContent className="p-5">
                <form onSubmit={handleSaveProvider} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Code</Label>
                      <Input
                        value={providerForm.Provider_Code}
                        onChange={(e) => setProviderForm((f) => ({ ...f, Provider_Code: e.target.value }))}
                        placeholder="e.g. SENDGRID"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Version</Label>
                      <Input
                        value={providerForm.Version}
                        onChange={(e) => setProviderForm((f) => ({ ...f, Version: e.target.value }))}
                        placeholder="v1.0"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Integration Name *</Label>
                    <Input
                      required
                      value={providerForm.Provider_Name}
                      onChange={(e) => setProviderForm((f) => ({ ...f, Provider_Name: e.target.value }))}
                      placeholder="e.g. SendGrid Mail API"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Category</Label>
                      <select
                        value={providerForm.Category_Id}
                        onChange={(e) => setProviderForm((f) => ({ ...f, Category_Id: e.target.value }))}
                        className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                      >
                        <option value="">Select category</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>{cat.Category_Name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Protocol</Label>
                      <select
                        value={providerForm.Protocol}
                        onChange={(e) => setProviderForm((f) => ({ ...f, Protocol: e.target.value }))}
                        className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                      >
                        {PROTOCOLS.map((proto) => <option key={proto} value={proto}>{proto}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Webhook URL</Label>
                    <Input
                      value={providerForm.Webhook_URL}
                      onChange={(e) => setProviderForm((f) => ({ ...f, Webhook_URL: e.target.value }))}
                      placeholder="https://..."
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Description</Label>
                    <Input
                      value={providerForm.Description}
                      onChange={(e) => setProviderForm((f) => ({ ...f, Description: e.target.value }))}
                      placeholder="Short summary"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button type="button" variant="outline" size="sm" onClick={() => setAddPanelOpen(false)}>Cancel</Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={createProviderState.isLoading || updateProviderState.isLoading}
                      className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                    >
                      {createProviderState.isLoading || updateProviderState.isLoading ? 'Saving…' : 'Save'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : selectedProvider ? (
            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <BrandAvatar brandKey={selectedProvider.Provider_Name.toLowerCase()} size="lg" />
                    <div className="min-w-0">
                      <CardTitle className="text-sm font-bold text-slate-900 truncate">
                        {selectedProvider.Provider_Name}
                      </CardTitle>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {selectedProvider.Integration_Id} · {selectedProvider.Version || 'v1.0'}
                      </p>
                    </div>
                  </div>
                  <StatusPill
                    active={selectedProvider.Status === 'Connected'}
                    activeLabel="Connected"
                    inactiveLabel={
                      selectedProvider.Last_Test_Message?.startsWith('Not Supported')
                        ? 'Not Supported'
                        : !selectedProvider.Last_Tested_At && selectedProvider.Status === 'Disconnected'
                        ? 'Not Tested'
                        : selectedProvider.Status || 'Not Tested'
                    }
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 border-b border-slate-200">
                  {DETAIL_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = detailTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDetailTab(tab.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 pb-2.5 text-xs font-semibold border-b-2 cursor-pointer',
                          active ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800',
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {detailTab === 'configuration' && (
                  <div className="space-y-2">
                    <CopyableDetailRow label="Protocol" value={selectedProvider.Protocol} />
                    <CopyableDetailRow label="Webhook URL" value={selectedProvider.Webhook_URL || ''} />
                    <CopyableDetailRow label="API Key" value={selectedCredential?.Api_Key || ''} secret />
                    <CopyableDetailRow label="Access Token" value={selectedCredential?.Access_Token || ''} secret />
                    {selectedProvider.Last_Test_Message && (
                      <p className="rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
                        {selectedProvider.Last_Test_Message}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                      <Button
                        type="button"
                        size="sm"
                        disabled={testConnectionState.isLoading}
                        onClick={() => handleTestConnection(selectedProvider)}
                        className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs gap-1.5"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {testConnectionState.isLoading ? 'Testing…' : 'Test Connection'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleProvider(selectedProvider)}
                        className="text-xs"
                      >
                        {selectedProvider.Is_Active ? 'Disable' : 'Enable'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setActiveTab('credentials');
                          openAddCredential(selectedProvider.id);
                        }}
                        className="text-xs"
                      >
                        Configure Credentials
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveTab('webhooks')}
                        className="text-xs"
                      >
                        Manage Webhooks
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setUsageIntegrationId(String(selectedProvider.id));
                          setActiveTab('api-usage');
                        }}
                        className="text-xs"
                      >
                        View API Usage
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setLogIntegrationId(String(selectedProvider.id));
                          setLogPage(1);
                          setActiveTab('logs');
                        }}
                        className="text-xs"
                      >
                        View Logs
                      </Button>
                    </div>
                  </div>
                )}

                {detailTab === 'usage' && (
                  <div className="text-xs text-slate-600 space-y-2">
                    <p>Protocol: <strong>{selectedProvider.Protocol}</strong></p>
                    <p>Last Sync: <strong>{selectedProvider.Last_Sync_At ? new Date(selectedProvider.Last_Sync_At).toLocaleString() : 'Never'}</strong></p>
                    <p>Last Tested: <strong>{selectedProvider.Last_Tested_At ? new Date(selectedProvider.Last_Tested_At).toLocaleString() : 'Never'}</strong></p>
                    {interlinkQuery.data && (
                      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1">
                        <div className="font-semibold text-slate-800">Linked Resources (Interlink)</div>
                        <div className="grid grid-cols-2 gap-1 text-[11px]">
                          <span>Credentials: <strong>{interlinkQuery.data.credentials.length}</strong></span>
                          <span>Webhooks: <strong>{interlinkQuery.data.webhooks.length}</strong></span>
                          <span>API Keys: <strong>{interlinkQuery.data.api_keys.length}</strong></span>
                          <span>Connectors: <strong>{interlinkQuery.data.connectors.length}</strong></span>
                          <span>Gateways: <strong>{interlinkQuery.data.payment_gateways.length}</strong></span>
                          <span>Logs: <strong>{interlinkQuery.data.logs.length}</strong></span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {detailTab === 'logs' && (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {logs.filter((l) => Number(l.Integration_Id) === selectedProvider.id).slice(0, 6).map((log) => (
                      <div key={log.id} className="rounded-lg border border-slate-200 p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">{log.Log_Type}</span>
                          <StatusPill active={log.Status === 'Success'} activeLabel="Success" inactiveLabel={log.Status} />
                        </div>
                        <p className="text-[11px] text-slate-600">{log.Message || '—'}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs p-6 text-center text-xs text-slate-500">
              Select an integration or click &ldquo;Add Integration&rdquo;.
            </Card>
          )}
        </div>
      )}

      {/* ==================================================
          TAB 2: CATEGORIES
      ================================================== */}
      {activeTab === 'categories' && <IntegrationCategoriesTab />}

      {/* ==================================================
          TAB 3: CREDENTIALS
      ================================================== */}
      {activeTab === 'credentials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className={credPanelOpen ? 'lg:col-span-8 border-slate-200/90 shadow-xs' : 'lg:col-span-12 border-slate-200/90 shadow-xs'}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-bold text-slate-900">Credentials Vault ({credentials.length})</CardTitle>
              <Button type="button" size="sm" onClick={() => openAddCredential()} className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs gap-1">
                <Plus className="h-3.5 w-3.5" /> Add Credential
              </Button>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-2">Credential ID</th>
                    <th className="py-2.5 px-2">Integration</th>
                    <th className="py-2.5 px-2">App ID</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {credentials.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-500">No credentials configured yet.</td></tr>
                  ) : credentials.map((c) => (
                    <tr key={c.id} className="hover:bg-purple-50/40">
                      <td className="py-3 px-2 font-semibold text-[#6222cc]">{c.Credential_Id}</td>
                      <td className="py-3 px-2 font-medium">{providerNameMap.get(c.Integration_Id) || `#${c.Integration_Id}`}</td>
                      <td className="py-3 px-2 text-slate-600">{c.App_Id || '—'}</td>
                      <td className="py-3 px-2"><StatusPill active={Boolean(c.Is_Active)} activeLabel="Active" inactiveLabel="Inactive" /></td>
                      <td className="py-3 px-2 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCred(c);
                              const extraObj = (c.Extra_Config && typeof c.Extra_Config === 'object' ? c.Extra_Config : {}) as Record<string, unknown>;
                              const nextExtra: Record<string, string> = {};
                              for (const [k, v] of Object.entries(extraObj)) {
                                if (k !== 'auth_method' && k !== 'account_label' && v !== undefined && v !== null) {
                                  nextExtra[k] = String(v);
                                }
                              }
                              setCredAuthMethod(typeof extraObj.auth_method === 'string' ? extraObj.auth_method : '');
                              setCredAccountLabel(typeof extraObj.account_label === 'string' ? extraObj.account_label : 'Default');
                              setCredExtra(nextExtra);
                              setCredForm({
                                Integration_Id: String(c.Integration_Id),
                                App_Id: c.App_Id || '',
                                Phone_Instance_Id: c.Phone_Instance_Id || '',
                                Waba_Id: c.Waba_Id || '',
                                Api_Key: c.Api_Key || '',
                                Api_Secret: c.Api_Secret || '',
                                Access_Token: c.Access_Token || '',
                                Verify_Token: c.Verify_Token || '',
                              });
                              setCredPanelOpen(true);
                            }}
                            className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteCredTarget(c)} className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {credPanelOpen && (
            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs overflow-hidden py-0 gap-0">
              <div className="flex items-start justify-between gap-2 bg-[#f3eafa] px-5 py-4 border-b border-purple-100">
                <h2 className="text-sm font-bold text-slate-900">{editingCred ? 'Edit Credential' : 'Add Credential'}</h2>
                <button type="button" onClick={() => setCredPanelOpen(false)} className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <CardContent className="p-5">
                <form onSubmit={handleSaveCredential} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Integration *</Label>
                    <select
                      required
                      value={credForm.Integration_Id}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const p = (allProvidersDropdownQuery.data ?? providers).find((x) => String(x.id) === nextId);
                        const schema = resolveProviderSchema(p?.Provider_Name, p?.Provider_Code);
                        setCredAuthMethod(schema.authMethods[0] || 'API Key');
                        setCredExtra({});
                        setCredForm((f) => ({ ...f, Integration_Id: nextId }));
                      }}
                      className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                    >
                      <option value="">Select integration</option>
                      {(allProvidersDropdownQuery.data ?? []).map((p) => (
                        <option key={p.id} value={p.id}>{p.Provider_Name}</option>
                      ))}
                    </select>
                  </div>
                  {selectedCredProvider && (
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                      <span>Schema: <strong className="text-slate-900">{selectedCredSchema.label}</strong></span>
                      <span>Category: <strong className="text-slate-900">{categoryNameMap.get(selectedCredProvider.Category_Id ?? 0) || 'Custom'}</strong></span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Account Label</Label>
                      <Input
                        value={credAccountLabel}
                        onChange={(e) => setCredAccountLabel(e.target.value)}
                        placeholder="Default / Production"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Auth Method</Label>
                      <select
                        value={activeAuthMethod}
                        onChange={(e) => setCredAuthMethod(e.target.value)}
                        className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                      >
                        {selectedCredSchema.authMethods.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {dynamicCredFields.map((field) => {
                    const isExtra = field.target.startsWith('extra:');
                    const extraKey = isExtra ? field.target.slice(6) : '';
                    const val = isExtra
                      ? (credExtra[extraKey] ?? '')
                      : String(credForm[field.target as keyof typeof credForm] ?? '');
                    const setVal = (next: string) => {
                      if (isExtra) {
                        setCredExtra((prev) => ({ ...prev, [extraKey]: next }));
                      } else {
                        setCredForm((prev) => ({ ...prev, [field.target]: next }));
                      }
                    };
                    return (
                      <div key={field.key} className="space-y-1.5">
                        <Label className="text-xs font-semibold">
                          {field.label} {field.required && <span className="text-rose-500">*</span>}
                        </Label>
                        {field.type === 'select' ? (
                          <select
                            value={val}
                            onChange={(e) => setVal(e.target.value)}
                            className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                          >
                            <option value="">Select {field.label}</option>
                            {(field.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <Input
                            type={field.secret ? 'password' : field.type === 'number' ? 'number' : 'text'}
                            required={Boolean(field.required) && !editingCred}
                            value={val}
                            onChange={(e) => setVal(e.target.value)}
                            placeholder={field.placeholder || ''}
                            className="h-9 text-xs"
                          />
                        )}
                      </div>
                    );
                  })}
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button type="button" variant="outline" size="sm" onClick={() => setCredPanelOpen(false)}>Cancel</Button>
                    <Button type="submit" size="sm" disabled={createCredState.isLoading || updateCredState.isLoading} className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                      Save
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ==================================================
          TAB 4: WEBHOOKS
      ================================================== */}
      {activeTab === 'webhooks' && (
        <div className="space-y-4">
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-bold text-slate-900">Webhook Endpoints ({webhooksQuery.data?.count ?? 0})</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">Centralized outgoing &amp; incoming webhook configurations linked to registered integrations.</p>
              </div>
              <Link href="/integrations/api-keys-webhooks" className="text-xs font-semibold text-[#6222cc] hover:underline">
                Manage in API Keys &amp; Webhooks →
              </Link>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {(webhooksQuery.data?.results ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No webhook endpoints registered yet.</p>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2.5 px-2">Webhook</th>
                      <th className="py-2.5 px-2">Integration</th>
                      <th className="py-2.5 px-2">Endpoint URL</th>
                      <th className="py-2.5 px-2">Events</th>
                      <th className="py-2.5 px-2">Last Delivery</th>
                      <th className="py-2.5 px-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(webhooksQuery.data?.results ?? []).map((wh) => (
                      <tr key={wh.id}>
                        <td className="py-2.5 px-2 font-semibold text-slate-900">{wh.Webhook_Name}</td>
                        <td className="py-2.5 px-2 text-slate-600">{wh.Provider_Id ? (providerNameMap.get(wh.Provider_Id) || `#${wh.Provider_Id}`) : 'Global'}</td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-slate-600 max-w-xs truncate">{wh.Endpoint_URL}</td>
                        <td className="py-2.5 px-2 text-slate-600">{(wh.Subscribed_Events ?? []).join(', ') || 'All'}</td>
                        <td className="py-2.5 px-2 text-slate-500">{wh.Last_Delivery_Status || 'Pending'}</td>
                        <td className="py-2.5 px-2"><StatusPill active={Boolean(wh.Is_Active)} activeLabel="Enabled" inactiveLabel="Disabled" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          {(webhookDeliveriesQuery.data?.results ?? []).length > 0 && (
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader><CardTitle className="text-sm font-bold text-slate-900">Recent Webhook Deliveries</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2 px-2">Delivery ID</th>
                      <th className="py-2 px-2">Event</th>
                      <th className="py-2 px-2">HTTP</th>
                      <th className="py-2 px-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(webhookDeliveriesQuery.data?.results ?? []).slice(0, 10).map((d) => (
                      <tr key={d.id}>
                        <td className="py-2 px-2 font-mono text-[#6222cc]">{d.Delivery_Id}</td>
                        <td className="py-2 px-2">{d.Event_Name}</td>
                        <td className="py-2 px-2">{d.HTTP_Status ?? '—'}</td>
                        <td className="py-2 px-2"><StatusPill active={d.Status === 'Success'} activeLabel="Delivered" inactiveLabel={d.Status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ==================================================
          TAB 5: API USAGE (KPI SUMMARY)
      ================================================== */}
      {activeTab === 'api-usage' && (
        <div className="space-y-4">
          <Card className="border-slate-200/90 shadow-xs">
            <CardContent className="pt-4 flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-slate-600">Integration</Label>
                <select
                  value={usageIntegrationId}
                  onChange={(e) => setUsageIntegrationId(e.target.value)}
                  className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="">All Integrations</option>
                  {(allProvidersDropdownQuery.data ?? providers).map((p) => (
                    <option key={p.id} value={p.id}>{p.Provider_Name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-slate-600">From Date</Label>
                <Input type="date" value={usageFromDate} onChange={(e) => setUsageFromDate(e.target.value)} className="h-8 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px] font-semibold text-slate-600">To Date</Label>
                <Input type="date" value={usageToDate} onChange={(e) => setUsageToDate(e.target.value)} className="h-8 text-xs" />
              </div>
              {(usageIntegrationId || usageFromDate || usageToDate) && (
                <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={() => { setUsageIntegrationId(''); setUsageFromDate(''); setUsageToDate(''); }}>
                  Reset
                </Button>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Requests', value: logKpiQuery.data?.total_requests ?? 0, sub: 'External provider calls' },
              { label: 'Successful', value: logKpiQuery.data?.successful ?? 0, sub: `${logKpiQuery.data?.success_rate ?? 0}%` },
              { label: 'Failed', value: logKpiQuery.data?.failed ?? 0, sub: `${logKpiQuery.data?.failed_rate ?? 0}%` },
              { label: 'Avg Response Time', value: `${logKpiQuery.data?.avg_response_time_ms ?? 0} ms`, sub: 'Logged latency' },
              { label: 'Pegatto API Key Calls', value: logKpiQuery.data?.api_key_requests_total ?? 0, sub: `Rate limited: ${logKpiQuery.data?.api_key_rate_limited ?? 0}` },
            ].map((k) => (
              <Card key={k.label} className="border-slate-200/90 shadow-xs">
                <CardContent className="pt-5">
                  <p className="text-xs font-medium text-slate-500">{k.label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{k.value}</p>
                  <p className="text-[11px] text-[#6222cc] font-semibold mt-0.5">{k.sub}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {overviewDashboardQuery.data && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Connected Providers', value: `${overviewDashboardQuery.data.providers_connected} / ${overviewDashboardQuery.data.providers_total}` },
                { label: 'Connected Connectors', value: overviewDashboardQuery.data.connectors_connected },
                { label: 'Active API Keys', value: overviewDashboardQuery.data.api_keys_active },
                { label: 'Active Webhooks', value: overviewDashboardQuery.data.webhooks_active },
                { label: 'Enabled Gateways', value: overviewDashboardQuery.data.payment_gateways_enabled },
                { label: 'Comm Messages', value: overviewDashboardQuery.data.comm_messages_total },
                { label: 'Comm Templates', value: overviewDashboardQuery.data.comm_templates_total },
                { label: 'Failed Logs', value: `${overviewDashboardQuery.data.logs_failed} / ${overviewDashboardQuery.data.logs_total}` },
              ].map((item) => (
                <Card key={item.label} className="border-slate-200/90 shadow-xs">
                  <CardContent className="pt-4">
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    <p className="text-xl font-bold text-slate-900 mt-1">{item.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================
          TAB 6: CENTRAL LOGS
      ================================================== */}
      {activeTab === 'logs' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
            <CardTitle className="text-base font-bold text-slate-900">Integration Logs ({totalLogs})</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter logs by integration"
                value={logIntegrationId}
                onChange={(e) => { setLogIntegrationId(e.target.value); setLogPage(1); }}
                className="h-8 rounded-md border border-input bg-white px-2 text-xs"
              >
                <option value="">All Integrations</option>
                {(allProvidersDropdownQuery.data ?? providers).map((p) => (
                  <option key={p.id} value={p.id}>{p.Provider_Name}</option>
                ))}
              </select>
              <select
                aria-label="Filter logs by type"
                value={logTypeFilter}
                onChange={(e) => { setLogTypeFilter(e.target.value); setLogPage(1); }}
                className="h-8 rounded-md border border-input bg-white px-2 text-xs"
              >
                <option value="">All Types</option>
                {['API Call', 'Webhook', 'Sync', 'Connection Test', 'Auth'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <Input
                value={logSearch}
                onChange={(e) => {
                  setLogSearch(e.target.value);
                  setLogPage(1);
                }}
                placeholder="Search logs..."
                className="h-8 w-44 text-xs"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => exportIntegrationLogsCsv()} className="h-8 text-xs gap-1.5">
                <Download className="h-3.5 w-3.5" /> Export
              </Button>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto space-y-3">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-2">Time</th>
                  <th className="py-2.5 px-2">Integration</th>
                  <th className="py-2.5 px-2">Type</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2">Latency</th>
                  <th className="py-2.5 px-2">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-500">No integration logs recorded yet.</td></tr>
                ) : logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">
                      {log.Created_Date ? new Date(log.Created_Date).toLocaleString() : '—'}
                    </td>
                    <td className="py-2.5 px-2 font-semibold text-slate-900">{log.Integration_Name || '—'}</td>
                    <td className="py-2.5 px-2">{log.Log_Type}</td>
                    <td className="py-2.5 px-2"><StatusPill active={log.Status === 'Success'} activeLabel="Success" inactiveLabel={log.Status} /></td>
                    <td className="py-2.5 px-2">{log.Response_Time_Ms ?? 0} ms</td>
                    <td className="py-2.5 px-2 text-slate-600">{log.Message || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Page {logPage} · {totalLogs} total</span>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={logPage <= 1} onClick={() => setLogPage((p) => p - 1)}>Prev</Button>
                <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={logPage * PAGE_SIZE >= totalLogs} onClick={() => setLogPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteProviderTarget)}
        onClose={() => setDeleteProviderTarget(null)}
        onConfirm={async () => {
          if (!deleteProviderTarget) return;
          try {
            await deleteProvider(deleteProviderTarget.id).unwrap();
            toast.success(`Deleted "${deleteProviderTarget.Provider_Name}".`);
          } catch (err) {
            toast.error(extractError(err));
          } finally {
            setDeleteProviderTarget(null);
          }
        }}
        title="Delete Integration"
        description={`Are you sure you want to delete "${deleteProviderTarget?.Provider_Name}"?`}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteCredTarget)}
        onClose={() => setDeleteCredTarget(null)}
        onConfirm={async () => {
          if (!deleteCredTarget) return;
          try {
            await deleteCredential(deleteCredTarget.id).unwrap();
            toast.success(`Deleted credential "${deleteCredTarget.Credential_Id}".`);
          } catch (err) {
            toast.error(extractError(err));
          } finally {
            setDeleteCredTarget(null);
          }
        }}
        title="Delete Credential"
        description={`Are you sure you want to delete "${deleteCredTarget?.Credential_Id}"?`}
      />
    </div>
  );
}
