'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  KeyRound,
  MoreVertical,
  Pencil,
  Play,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Webhook,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  StatusPill,
  ToggleSwitch,
} from './IntegrationShared';
import {
  INITIAL_INTEGRATION_LOGS,
  INITIAL_REGISTRY_INTEGRATIONS,
  RegistryIntegrationItem,
} from './integrationData';
import { IntegrationCategoriesTab } from './IntegrationCategoriesTab';
import { useIntegrationCategoryWithoutPaginationQuery } from '@/service/api/integrationCategoryApi';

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

const REGISTRY_CATEGORIES: RegistryIntegrationItem['category'][] = [
  'Communication',
  'Social Media',
  'Collaboration',
  'HR / Attendance',
  'AI / Voice',
];

const PAGE_SIZE = 8;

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
      toast.success(`${label} copied to clipboard`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Unable to copy to clipboard');
    }
  };

  return (
    <div className="flex items-start justify-between gap-2 py-1.5 text-xs">
      <span className="text-slate-500 font-medium shrink-0 w-28">{label}</span>
      <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
        <span className="text-slate-800 font-medium break-all text-right">
          {secret && !revealed ? '••••••••••••••••' : value}
        </span>
        {secret && (
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? `Hide ${label}` : `Show ${label}`}
            className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
          >
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${label}`}
          className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

export function IntegrationRegistryScreen() {
  const [activeTab, setActiveTab] = useState<RegistryMainTab>('integrations');
  const [detailTab, setDetailTab] = useState<RegistryDetailTab>('configuration');
  const [integrations, setIntegrations] = useState<RegistryIntegrationItem[]>(
    INITIAL_REGISTRY_INTEGRATIONS
  );
  const [selectedId, setSelectedId] = useState<string>(
    INITIAL_REGISTRY_INTEGRATIONS[0].id
  );
  const [draft, setDraft] = useState<RegistryIntegrationItem>(
    INITIAL_REGISTRY_INTEGRATIONS[0]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [currentPage, setCurrentPage] = useState(1);
  const [testing, setTesting] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const { data: apiCategories = [] } = useIntegrationCategoryWithoutPaginationQuery();
  const categoryOptions = useMemo(
    () =>
      apiCategories
        .filter((c) => c.Is_Active)
        .map((c) => c.Category_Name)
        .filter(Boolean),
    [apiCategories],
  );
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] =
    useState<RegistryIntegrationItem['category']>('Communication');
  const [newProtocol, setNewProtocol] =
    useState<RegistryIntegrationItem['protocol']>('REST API');

  const selectedIntegration =
    integrations.find((item) => item.id === selectedId) ?? integrations[0];

  useEffect(() => {
    if (selectedIntegration) {
      setDraft(selectedIntegration);
    }
  }, [selectedIntegration]);

  const filteredIntegrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return integrations.filter((item) => {
      const matchesCat =
        categoryFilter === 'All Categories' || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === 'All Status' || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.protocol.toLowerCase().includes(q);
      return matchesCat && matchesStatus && matchesSearch;
    });
  }, [integrations, searchQuery, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredIntegrations.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredIntegrations.slice(start, start + PAGE_SIZE);
  }, [filteredIntegrations, safePage]);

  const handleToggleConnection = (id: string) => {
    const target = integrations.find((i) => i.id === id);
    const nextStatus =
      target?.status === 'Connected' ? 'Disconnected' : 'Connected';
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      )
    );
    toast.success(`${target?.name ?? 'Integration'} marked as ${nextStatus}.`);
  };

  const handleTestConnection = () => {
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      toast.success(`${draft.name} (${draft.protocol}) connection test passed.`);
    }, 550);
  };

  const handleSaveChanges = () => {
    setIntegrations((prev) =>
      prev.map((item) => (item.id === draft.id ? draft : item))
    );
    toast.success(`${draft.name} configuration saved.`);
  };

  const handleAddIntegration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Integration Name is required.');
      return;
    }
    const id = `reg-${Date.now()}`;
    const slug = newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created: RegistryIntegrationItem = {
      id,
      name: newName.trim(),
      subtitle: newSubtitle.trim() || `${newCategory} ${newProtocol} integration`,
      brandKey: slug.split('-')[0],
      category: newCategory,
      protocol: newProtocol,
      status: 'Connected',
      lastSync: '07 Dec 2026 03:20 PM',
      version: 'v1.0',
      appId: '********1024',
      phoneNumberId: '********8890',
      accessToken: `tok_${slug}_sample_99182736`,
      webhookUrl: `https://app.pegatto.in/api/integrations/${slug}/webhook`,
      verifyToken: '********4455',
      syncMessagesToTickets: true,
      autoCreateTicket: false,
      sendUpdatesViaChannel: true,
      requestsToday: 0,
      errorRate: '0.00%',
      avgLatencyMs: 120,
    };
    setIntegrations((prev) => [...prev, created]);
    setSelectedId(id);
    setAddModalOpen(false);
    setNewName('');
    setNewSubtitle('');
    toast.success(`${created.name} registered successfully.`);
  };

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

      {activeTab === 'integrations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Registry Table */}
          <Card className="lg:col-span-8 border-slate-200/90 shadow-xs">
            <CardContent className="pt-5 space-y-4">
              {/* Filter Bar */}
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
                  <option value="All Categories">All Categories</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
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
                  <option value="All Status">All Status</option>
                  <option value="Connected">Connected</option>
                  <option value="Disconnected">Disconnected</option>
                </select>

                <Button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Add Integration
                </Button>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2.5 px-2 w-8">#</th>
                      <th className="py-2.5 px-2">Integration</th>
                      <th className="py-2.5 px-2">Category</th>
                      <th className="py-2.5 px-2">Protocol</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2">Last Sync</th>
                      <th className="py-2.5 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedItems.map((item, idx) => {
                      const isSelected = item.id === selectedIntegration.id;
                      const rowNum = (safePage - 1) * PAGE_SIZE + idx + 1;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => {
                            setAddModalOpen(false);
                            setSelectedId(item.id);
                          }}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isSelected ? 'bg-purple-50/60' : 'hover:bg-slate-50/80'
                          )}
                        >
                          <td className="py-3 px-2 text-slate-500 font-medium">
                            {rowNum}
                          </td>
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-2.5">
                              <BrandAvatar brandKey={item.brandKey} size="sm" />
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 truncate">
                                  {item.name}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                                  {item.subtitle}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2">
                            <CategoryPill category={item.category} />
                          </td>
                          <td className="py-3 px-2 text-slate-700 font-medium whitespace-nowrap">
                            {item.protocol}
                          </td>
                          <td className="py-3 px-2">
                            <StatusPill
                              active={item.status === 'Connected'}
                              activeLabel="Connected"
                              inactiveLabel="Disconnected"
                            />
                          </td>
                          <td className="py-3 px-2 text-slate-500 whitespace-nowrap">
                            {item.lastSync}
                          </td>
                          <td className="py-3 px-2 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedId(item.id);
                                  setDetailTab('configuration');
                                }}
                                aria-label={`Edit ${item.name}`}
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
                                    onClick={() => handleToggleConnection(item.id)}
                                  >
                                    {item.status === 'Connected'
                                      ? 'Disconnect'
                                      : 'Reconnect'}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedId(item.id);
                                      setDetailTab('usage');
                                    }}
                                  >
                                    View API Usage
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {paginatedItems.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-8 text-center text-xs text-slate-500"
                        >
                          No integrations found matching your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>
                  Showing{' '}
                  {filteredIntegrations.length === 0
                    ? 0
                    : (safePage - 1) * PAGE_SIZE + 1}{' '}
                  - {Math.min(safePage * PAGE_SIZE, filteredIntegrations.length)} of{' '}
                  {filteredIntegrations.length} integrations
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <span className="h-7 min-w-7 px-2 inline-flex items-center justify-center rounded-md bg-[#6222cc] text-white font-semibold">
                    {safePage}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right Panel: Add Integration (Inline) OR Selected Integration Details */}
          {addModalOpen ? (
            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs overflow-hidden py-0 gap-0">
              <div className="flex items-start justify-between gap-2 bg-[#f3eafa] px-5 py-4 border-b border-purple-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Add Integration</h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Fill in details to register a new integration.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill active activeLabel="Active" inactiveLabel="Inactive" />
                  <button
                    type="button"
                    aria-label="Close add integration panel"
                    onClick={() => setAddModalOpen(false)}
                    className="p-1 text-slate-500 hover:text-slate-800 rounded hover:bg-white/70 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <CardContent className="p-5">
                <form onSubmit={handleAddIntegration} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Integration Name *</Label>
                    <Input
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. SendGrid Mail API"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Description</Label>
                    <Input
                      value={newSubtitle}
                      onChange={(e) => setNewSubtitle(e.target.value)}
                      placeholder="Short summary of what this integration does"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Category</Label>
                      <select
                        value={newCategory}
                        onChange={(e) =>
                          setNewCategory(e.target.value as RegistryIntegrationItem['category'])
                        }
                        className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                      >
                        <option value="">Select category</option>
                        {categoryOptions.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Protocol</Label>
                      <select
                        value={newProtocol}
                        onChange={(e) =>
                          setNewProtocol(e.target.value as RegistryIntegrationItem['protocol'])
                        }
                        className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                      >
                        <option value="REST API">REST API</option>
                        <option value="SMTP">SMTP</option>
                        <option value="GraphQL">GraphQL</option>
                        <option value="Webhook">Webhook</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAddModalOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                    >
                      Save
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
          <Card className="lg:col-span-4 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <BrandAvatar brandKey={draft.brandKey} size="lg" />
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-bold text-slate-900 truncate">
                      {draft.name}
                    </CardTitle>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {draft.category} | Version: {draft.version}
                    </p>
                  </div>
                </div>
                <StatusPill
                  active={draft.status === 'Connected'}
                  activeLabel="Connected"
                  inactiveLabel="Disconnected"
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Sub-tabs */}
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
                        'inline-flex items-center gap-1.5 pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer',
                        active
                          ? 'border-[#6222cc] text-[#6222cc]'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {detailTab === 'configuration' && (
                <div className="space-y-4">
                  {/* Connection Details */}
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="bg-purple-50/80 px-3.5 py-2 border-b border-slate-200/70 flex items-center gap-2">
                      <Settings className="h-3.5 w-3.5 text-[#6222cc]" />
                      <span className="text-xs font-bold text-slate-900">
                        Connection Details
                      </span>
                    </div>
                    <div className="p-3.5 divide-y divide-slate-100">
                      <CopyableDetailRow label="App ID" value={draft.appId} />
                      <CopyableDetailRow
                        label="Phone / Instance ID"
                        value={draft.phoneNumberId}
                      />
                      <CopyableDetailRow
                        label="Access Token"
                        value={draft.accessToken}
                        secret
                      />
                      <CopyableDetailRow
                        label="Webhook URL"
                        value={draft.webhookUrl}
                      />
                      <CopyableDetailRow
                        label="Verify Token"
                        value={draft.verifyToken}
                      />
                    </div>
                  </div>

                  {/* Sync & Automation */}
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <div className="bg-purple-50/80 px-3.5 py-2 border-b border-slate-200/70 flex items-center gap-2">
                      <RefreshCw className="h-3.5 w-3.5 text-[#6222cc]" />
                      <span className="text-xs font-bold text-slate-900">
                        Sync &amp; Automation
                      </span>
                    </div>
                    <div className="p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-700 font-medium">
                          Sync messages to tickets
                        </span>
                        <ToggleSwitch
                          checked={draft.syncMessagesToTickets}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              syncMessagesToTickets: val,
                            }))
                          }
                          ariaLabel="Sync messages to tickets"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-700 font-medium">
                          Auto-create ticket from new message
                        </span>
                        <ToggleSwitch
                          checked={draft.autoCreateTicket}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              autoCreateTicket: val,
                            }))
                          }
                          ariaLabel="Auto-create ticket from new message"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-700 font-medium">
                          Send ticket updates via {draft.name.split(' ')[0]}
                        </span>
                        <ToggleSwitch
                          checked={draft.sendUpdatesViaChannel}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              sendUpdatesViaChannel: val,
                            }))
                          }
                          ariaLabel="Send ticket updates"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleTestConnection}
                      disabled={testing}
                      className="border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 text-xs"
                    >
                      {testing ? (
                        <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <Play className="h-3.5 w-3.5 mr-1.5" />
                      )}
                      Test Connection
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSaveChanges}
                      className="bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
                    >
                      Save Changes
                    </Button>
                  </div>
                </div>
              )}

              {detailTab === 'usage' && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-slate-200 p-3 flex items-center justify-between">
                    <span className="text-xs text-slate-500">Requests Today</span>
                    <span className="text-sm font-bold text-slate-900">
                      {draft.requestsToday.toLocaleString()}
                    </span>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3 flex items-center justify-between">
                    <span className="text-xs text-slate-500">Error Rate</span>
                    <span className="text-sm font-bold text-emerald-600">
                      {draft.errorRate}
                    </span>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3 flex items-center justify-between">
                    <span className="text-xs text-slate-500">Avg Latency</span>
                    <span className="text-sm font-bold text-slate-900">
                      {draft.avgLatencyMs} ms
                    </span>
                  </div>
                </div>
              )}

              {detailTab === 'logs' && (
                <div className="space-y-2.5">
                  {INITIAL_INTEGRATION_LOGS.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-lg border border-slate-200 p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">{log.action}</span>
                        <StatusPill
                          active={log.status === 'Success'}
                          activeLabel="Success"
                          inactiveLabel={log.status}
                        />
                      </div>
                      <p className="text-[11px] text-slate-600">{log.message}</p>
                      <p className="text-[10px] text-slate-400">{log.timestamp}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          )}
        </div>
      )}

      {activeTab === 'categories' && <IntegrationCategoriesTab />}

      {activeTab === 'credentials' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Registered Credentials Vault
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {integrations.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <BrandAvatar brandKey={item.brandKey} size="sm" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-500">
                      App ID: {item.appId} &bull; {item.protocol}
                    </div>
                  </div>
                </div>
                <StatusPill
                  active={item.status === 'Connected'}
                  activeLabel="Connected"
                  inactiveLabel="Disconnected"
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {activeTab === 'webhooks' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Registered Webhook Endpoints
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Integration</th>
                    <th className="py-2.5 px-3">Webhook URL</th>
                    <th className="py-2.5 px-3">Verify Token</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {integrations.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-semibold text-slate-900">{item.name}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        {item.webhookUrl}
                      </td>
                      <td className="py-3 px-3 text-slate-500">{item.verifyToken}</td>
                      <td className="py-3 px-3">
                        <StatusPill
                          active={item.status === 'Connected'}
                          activeLabel="Active"
                          inactiveLabel="Inactive"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'api-usage' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              API Usage &amp; Latency Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Integration</th>
                    <th className="py-2.5 px-3">Requests Today</th>
                    <th className="py-2.5 px-3">Error Rate</th>
                    <th className="py-2.5 px-3">Avg Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {integrations.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-semibold text-slate-900">{item.name}</td>
                      <td className="py-3 px-3 text-slate-700">
                        {item.requestsToday.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-emerald-600 font-medium">
                        {item.errorRate}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{item.avgLatencyMs} ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'logs' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Registry Activity Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Integration</th>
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

    </div>
  );
}
