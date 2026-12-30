'use client';

import Link from 'next/link';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileText,
  Layers,
  LayoutGrid,
  Loader2,
  Mail,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  useGetWhatsAppConfigQuery,
  useSaveWhatsAppConfigMutation,
  useTestWhatsAppMutation,
} from '@/service/api/campaignApi';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  exportCommCampaignsCsv,
  exportCommMessagesCsv,
  exportCommTemplatesCsv,
  useCommCampaignCreateMutation,
  useCommCampaignDeleteMutation,
  useCommCampaignListQuery,
  useCommCampaignSearchQuery,
  useCommCampaignUpdateMutation,
  useCommMessageFilterQuery,
  useCommMessageListQuery,
  useCommMessageSearchQuery,
  useCommOverviewKpiQuery,
  useCommSendMutation,
  useCommTemplateCreateMutation,
  useCommTemplateDeleteMutation,
  useCommTemplateListQuery,
  useCommTemplateSearchQuery,
  useCommTemplateUpdateMutation,
  useCommTemplateWithoutPaginationQuery,
  type CommChannel,
  type CommunicationCampaignRecord,
  type CommunicationTemplateRecord,
} from '@/service/api/integrationPhase2Api';
import { useIntLogListQuery, useIntProviderWithoutPaginationQuery } from '@/service/api/integrationManagementApi';
import { HeaderTabItem, IntegrationPageHeader, StatusPill } from './IntegrationShared';
import { CampaignTemplatesPanel } from '@/components/growth/CampaignTemplatesPanel';

type CommMainTab =
  | 'overview'
  | 'messages'
  | 'whatsapp'
  | 'email'
  | 'templates'
  | 'campaigns'
  | 'logs'
  | 'settings';

const MAIN_TABS: HeaderTabItem<CommMainTab>[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'messages', label: 'Messages', icon: Send },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'templates', label: 'Templates', icon: Layers },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'logs', label: 'Logs', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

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

export function WhatsAppEmailScreen({ defaultTab = 'overview' }: { defaultTab?: CommMainTab }) {
  const [activeTab, setActiveTab] = useState<CommMainTab>(defaultTab);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tabParam = new URLSearchParams(window.location.search).get('tab') as CommMainTab | null;
    if (tabParam && MAIN_TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }, []);

  // WhatsApp Cloud API Configuration & Test state
  const { data: waConfig, isLoading: waLoading, refetch: refetchWaConfig } = useGetWhatsAppConfigQuery(undefined, {
    skip: activeTab !== 'settings' && activeTab !== 'templates',
  });
  const [saveWhatsAppConfig, { isLoading: savingWa }] = useSaveWhatsAppConfigMutation();
  const [testWhatsApp, { isLoading: testingWa }] = useTestWhatsAppMutation();

  const [phoneIdInput, setPhoneIdInput] = useState('');
  const [wabaIdInput, setWabaIdInput] = useState('3166049346937528');
  const [versionInput, setVersionInput] = useState('v27.0');
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);

  const [verifyInfo, setVerifyInfo] = useState<{
    ok: boolean;
    display_phone_number?: string;
    verified_name?: string;
    quality_rating?: string;
    is_sandbox_number?: boolean;
    error?: string;
  } | null>(null);

  const [testPhone, setTestPhone] = useState('');
  const [testMode, setTestMode] = useState<'template' | 'text'>('template');
  const [testTemplate, setTestTemplate] = useState('hello_world');
  const [testLanguage, setTestLanguage] = useState('en_US');
  const [testMessage, setTestMessage] = useState('Hello! This is a test message from Pegatto SuperAdmin WhatsApp Cloud API.');
  const [testResult, setTestResult] = useState<{ ok: boolean; message_id?: string; error?: string } | null>(null);

  useEffect(() => {
    if (waConfig) {
      if (waConfig.phone_number_id) setPhoneIdInput(waConfig.phone_number_id);
      if (waConfig.waba_id) setWabaIdInput(waConfig.waba_id);
      if (waConfig.graph_api_version) setVersionInput(waConfig.graph_api_version);
    }
  }, [waConfig]);

  const handleSaveWhatsAppConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneIdInput.trim()) {
      toast.error('Phone Number ID is required.');
      return;
    }
    try {
      const savedToken = tokenInput.trim();
      await saveWhatsAppConfig({
        phone_number_id: phoneIdInput.trim(),
        ...(wabaIdInput.trim() ? { waba_id: wabaIdInput.trim() } : {}),
        graph_api_version: versionInput.trim() || 'v27.0',
        ...(savedToken ? { token: savedToken } : {}),
      }).unwrap();
      if (savedToken) {
        setMetaToken(savedToken);
      }
      setTokenInput('');
      setVerifyInfo(null);
      await refetchWaConfig();
      toast.success('WhatsApp configuration saved.');
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleVerifyWhatsApp = async () => {
    setVerifyInfo(null);
    try {
      const res = await testWhatsApp({ action: 'verify' }).unwrap();
      setVerifyInfo({
        ok: true,
        display_phone_number: res.display_phone_number,
        verified_name: res.verified_name,
        quality_rating: res.quality_rating,
        is_sandbox_number: res.is_sandbox,
      });
      toast.success(`Connected: ${res.verified_name || res.display_phone_number || 'WhatsApp Cloud API'}`);
    } catch (err) {
      const msg = extractError(err);
      setVerifyInfo({ ok: false, error: msg });
      toast.error(msg);
    }
  };

  const handleSendTestWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPhone.trim()) {
      toast.error('Recipient phone number (with country code, e.g. 919876543210) is required.');
      return;
    }
    setTestResult(null);
    try {
      const payload =
        testMode === 'template'
          ? {
              action: 'send_test' as const,
              phone: testPhone.trim(),
              template_name: testTemplate.trim() || 'hello_world',
              language_code: testLanguage.trim() || 'en_US',
            }
          : {
              action: 'send_test' as const,
              phone: testPhone.trim(),
              message: testMessage.trim(),
            };
      const res = await testWhatsApp(payload).unwrap();
      setTestResult({ ok: true, message_id: res.message_id });
      toast.success('Test message accepted by Meta WhatsApp API.');
    } catch (err) {
      const msg = extractError(err);
      setTestResult({ ok: false, error: msg });
      toast.error(msg);
    }
  };

  // Compose / Send message form
  const [sendForm, setSendForm] = useState({
    Channel: 'WhatsApp' as CommChannel,
    Provider_Id: '',
    Template_Id: '',
    Recipient_Type: 'Contact',
    Recipients: '',
    Subject: '',
    Message_Body: '',
  });

  // Meta Graph API WhatsApp Message Templates
  type MetaTemplateComponent = { type?: string; text?: string; format?: string };
  type MetaTemplateItem = {
    id: string;
    name: string;
    language: string;
    status: string;
    category: string;
    components?: MetaTemplateComponent[];
  };
  const DEFAULT_WABA_ID = '3166049346937528';
  const [metaWabaId, setMetaWabaId] = useState(DEFAULT_WABA_ID);
  const [metaToken, setMetaToken] = useState('');
  const [showMetaToken, setShowMetaToken] = useState(false);
  const [metaStatusFilter, setMetaStatusFilter] = useState('');
  const [metaNameFilter, setMetaNameFilter] = useState('');
  const [metaTemplates, setMetaTemplates] = useState<MetaTemplateItem[]>([]);
  const [metaNextCursor, setMetaNextCursor] = useState<string | null>(null);
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);

  useEffect(() => {
    if (waConfig?.waba_id) {
      setMetaWabaId(waConfig.waba_id);
    }
  }, [waConfig]);

  const fetchMetaTemplates = async (afterCursor?: string) => {
    const wabaId = metaWabaId.trim() || DEFAULT_WABA_ID;
    const graphVersion = waConfig?.graph_api_version || versionInput.trim() || 'v27.0';
    setMetaLoading(true);
    setMetaError(null);
    try {
      const authToken = typeof window !== 'undefined'
        ? (window.localStorage.getItem('access_token') || window.localStorage.getItem('token') || '')
        : '';
      const res = await fetch('/api/whatsapp-templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          waba_id: wabaId,
          graph_api_version: graphVersion,
          ...(metaToken.trim() ? { token: metaToken.trim() } : {}),
          params: {
            limit: 25,
            ...(metaStatusFilter ? { status: metaStatusFilter } : {}),
            ...(metaNameFilter.trim() ? { name: metaNameFilter.trim() } : {}),
            ...(afterCursor ? { after: afterCursor } : {}),
          },
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        data?: MetaTemplateItem[];
        paging?: { cursors?: { after?: string }; next?: string };
        error?: string;
      } | null;
      if (!res.ok) {
        setMetaError(json?.error || `Failed to fetch Meta templates (${res.status})`);
        if (!afterCursor) setMetaTemplates([]);
        return;
      }
      const rows = Array.isArray(json?.data) ? json.data : [];
      setMetaTemplates((prev) => (afterCursor ? [...prev, ...rows] : rows));
      setMetaNextCursor(json?.paging?.next ? json?.paging?.cursors?.after ?? null : null);
    } catch {
      setMetaError('Network error while fetching Meta WhatsApp templates.');
    } finally {
      setMetaLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'templates') {
      void fetchMetaTemplates();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const [tplSubTab, setTplSubTab] = useState<'campaign' | 'partner_recruitment' | 'communication'>('campaign');

  // Template inline panel
  const [tplPanelOpen, setTplPanelOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<CommunicationTemplateRecord | null>(null);
  const [deleteTpl, setDeleteTpl] = useState<CommunicationTemplateRecord | null>(null);
  const [tplForm, setTplForm] = useState({
    Template_Name: '',
    Channel: 'WhatsApp' as CommChannel,
    Category: 'Support',
    Subject: '',
    Body_Template: '',
    Approval_Status: 'Approved',
    Status: 'Active',
  });

  // Campaign inline panel
  const [campPanelOpen, setCampPanelOpen] = useState(false);
  const [editingCamp, setEditingCamp] = useState<CommunicationCampaignRecord | null>(null);
  const [deleteCamp, setDeleteCamp] = useState<CommunicationCampaignRecord | null>(null);
  const [campForm, setCampForm] = useState({
    Campaign_Name: '',
    Channel: 'WhatsApp' as CommChannel,
    Template_Id: '',
    Audience_Type: 'All Contacts',
    Status: 'Draft',
  });

  // --------------------------------------------------
  // QUERIES
  // --------------------------------------------------

  const kpiQuery = useCommOverviewKpiQuery(undefined, { skip: activeTab !== 'overview' });
  const providersQuery = useIntProviderWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'messages' && activeTab !== 'settings',
  });
  const templatesDropdownQuery = useCommTemplateWithoutPaginationQuery(undefined, {
    skip: activeTab !== 'messages' && activeTab !== 'campaigns',
  });

  const hasSearch = search.trim().length > 0;
  const isChannelTab = activeTab === 'whatsapp' || activeTab === 'email';
  const msgListQuery = useCommMessageListQuery(
    { page, page_size: PAGE_SIZE },
    { skip: activeTab !== 'messages' || hasSearch },
  );
  const msgSearchQuery = useCommMessageSearchQuery(
    { search: search.trim(), page },
    { skip: (activeTab !== 'messages' && !isChannelTab) || !hasSearch },
  );
  const msgChannelQuery = useCommMessageFilterQuery(
    { Channel: activeTab === 'whatsapp' ? 'WhatsApp' : 'Email', page, page_size: PAGE_SIZE },
    { skip: !isChannelTab || hasSearch },
  );
  const activeMsgQuery = hasSearch ? msgSearchQuery : isChannelTab ? msgChannelQuery : msgListQuery;
  const messages = activeMsgQuery.data?.results ?? [];
  const totalMessages = activeMsgQuery.data?.count ?? 0;

  const tplListQuery = useCommTemplateListQuery(
    { page, page_size: PAGE_SIZE },
    { skip: activeTab !== 'templates' || hasSearch },
  );
  const tplSearchQuery = useCommTemplateSearchQuery(
    { search: search.trim(), page },
    { skip: activeTab !== 'templates' || !hasSearch },
  );
  const activeTplQuery = hasSearch ? tplSearchQuery : tplListQuery;
  const templates = activeTplQuery.data?.results ?? [];
  const totalTemplates = activeTplQuery.data?.count ?? 0;

  const campListQuery = useCommCampaignListQuery(
    { page, page_size: PAGE_SIZE },
    { skip: activeTab !== 'campaigns' || hasSearch },
  );
  const campSearchQuery = useCommCampaignSearchQuery(
    { search: search.trim(), page },
    { skip: activeTab !== 'campaigns' || !hasSearch },
  );
  const activeCampQuery = hasSearch ? campSearchQuery : campListQuery;
  const campaigns = activeCampQuery.data?.results ?? [];
  const totalCampaigns = activeCampQuery.data?.count ?? 0;

  const logsQuery = useIntLogListQuery({ page, page_size: PAGE_SIZE }, { skip: activeTab !== 'logs' });

  // Mutations
  const [sendMessage, sendState] = useCommSendMutation();
  const [createTemplate, createTplState] = useCommTemplateCreateMutation();
  const [updateTemplate, updateTplState] = useCommTemplateUpdateMutation();
  const [deleteTemplate] = useCommTemplateDeleteMutation();
  const [createCampaign, createCampState] = useCommCampaignCreateMutation();
  const [updateCampaign, updateCampState] = useCommCampaignUpdateMutation();
  const [deleteCampaign] = useCommCampaignDeleteMutation();

  const kpi = kpiQuery.data;
  const templateOptions = templatesDropdownQuery.data ?? [];
  const providers = useMemo(() => providersQuery.data ?? [], [providersQuery.data]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const recipients = sendForm.Recipients.split(',').map((r) => r.trim()).filter(Boolean);
    if (!recipients.length || !sendForm.Message_Body.trim()) {
      toast.error('Recipients and message body are required.');
      return;
    }
    try {
      await sendMessage({
        Channel: sendForm.Channel,
        Provider_Id: sendForm.Provider_Id ? Number(sendForm.Provider_Id) : null,
        Template_Id: sendForm.Template_Id ? Number(sendForm.Template_Id) : null,
        Recipient_Type: sendForm.Recipient_Type,
        Recipients: recipients,
        Subject: sendForm.Channel === 'Email' ? sendForm.Subject.trim() || undefined : undefined,
        Message_Body: sendForm.Message_Body.trim(),
      }).unwrap();
      toast.success(`${sendForm.Channel} message sent.`);
      setSendForm((f) => ({ ...f, Recipients: '', Subject: '', Message_Body: '' }));
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        Template_Name: tplForm.Template_Name.trim(),
        Channel: tplForm.Channel,
        Category: tplForm.Category.trim() || 'Support',
        Subject: tplForm.Channel === 'Email' ? tplForm.Subject.trim() || null : null,
        Body_Template: tplForm.Body_Template.trim(),
        Approval_Status: tplForm.Approval_Status,
        Status: tplForm.Status,
      };
      if (editingTpl) {
        await updateTemplate({ id: editingTpl.id, ...payload }).unwrap();
        toast.success(`Updated template "${payload.Template_Name}".`);
      } else {
        await createTemplate(payload).unwrap();
        toast.success(`Created template "${payload.Template_Name}".`);
      }
      setTplPanelOpen(false);
      setEditingTpl(null);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        Campaign_Name: campForm.Campaign_Name.trim(),
        Channel: campForm.Channel,
        Template_Id: campForm.Template_Id ? Number(campForm.Template_Id) : null,
        Audience_Type: campForm.Audience_Type.trim() || 'All Contacts',
        Status: campForm.Status,
      };
      if (editingCamp) {
        await updateCampaign({ id: editingCamp.id, ...payload }).unwrap();
        toast.success(`Updated campaign "${payload.Campaign_Name}".`);
      } else {
        await createCampaign(payload).unwrap();
        toast.success(`Created campaign "${payload.Campaign_Name}".`);
      }
      setCampPanelOpen(false);
      setEditingCamp(null);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleTabChange = (tab: CommMainTab) => {
    setActiveTab(tab);
    setPage(1);
    setSearch('');
  };

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={MessageCircle}
        title="WhatsApp & Email"
        subtitle="Manage messaging channels, templates, campaigns, and delivery logs."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Messages', value: kpi?.total_messages ?? 0 },
            { label: 'Delivered', value: kpi?.delivered ?? 0 },
            { label: 'Failed', value: kpi?.failed ?? 0 },
            { label: 'Templates', value: kpi?.total_templates ?? 0 },
            { label: 'Campaigns', value: kpi?.total_campaigns ?? 0 },
            { label: 'Read', value: kpi?.read ?? 0 },
            { label: 'WhatsApp Sent', value: kpi?.whatsapp?.total ?? 0 },
            { label: 'Email Sent', value: kpi?.email?.total ?? 0 },
          ].map((card) => (
            <Card key={card.label} className="border-slate-200/90 shadow-xs">
              <CardContent className="pt-5">
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {kpiQuery.isLoading ? '…' : card.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* MESSAGES (SEND + LIST) */}
      {activeTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className="lg:col-span-8 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <CardTitle className="text-base font-bold">Messages ({totalMessages})</CardTitle>
              <div className="flex gap-2">
                <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search messages..." className="h-8 w-44 text-xs" />
                <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={() => exportCommMessagesCsv()}>
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto space-y-3">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 px-2">ID</th>
                    <th className="py-2 px-2">Channel</th>
                    <th className="py-2 px-2">Recipients</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2">Sent At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeMsgQuery.isFetching ? (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-500"><Loader2 className="h-4 w-4 animate-spin inline mr-2 text-[#6222cc]" />Loading...</td></tr>
                  ) : messages.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-500">No messages sent yet.</td></tr>
                  ) : messages.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-2 font-semibold text-[#6222cc]">{m.Message_Id}</td>
                      <td className="py-2.5 px-2">{m.Channel}</td>
                      <td className="py-2.5 px-2 max-w-[200px] truncate">{Array.isArray(m.Recipients) ? m.Recipients.join(', ') : '—'}</td>
                      <td className="py-2.5 px-2"><StatusPill active={m.Delivery_Status === 'Delivered' || m.Delivery_Status === 'Read' || m.Delivery_Status === 'Accepted'} activeLabel={m.Delivery_Status} inactiveLabel={m.Delivery_Status} /></td>
                      <td className="py-2.5 px-2 text-slate-500">{m.Sent_At ? new Date(m.Sent_At).toLocaleString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Page {page} · {totalMessages} total</span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={page * PAGE_SIZE >= totalMessages} onClick={() => setPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 border-slate-200/90 shadow-xs overflow-hidden py-0 gap-0">
            <div className="bg-[#f3eafa] px-5 py-4 border-b border-purple-100">
              <h2 className="text-sm font-bold text-slate-900">Send Message</h2>
            </div>
            <CardContent className="p-5">
              <form onSubmit={handleSend} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Channel</Label>
                    <select value={sendForm.Channel} onChange={(e) => setSendForm((f) => ({ ...f, Channel: e.target.value as CommChannel }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Email">Email</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Provider</Label>
                    <select value={sendForm.Provider_Id} onChange={(e) => setSendForm((f) => ({ ...f, Provider_Id: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                      <option value="">Default</option>
                      {providers.map((p) => <option key={p.id} value={p.id}>{p.Provider_Name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Template (optional)</Label>
                  <select
                    value={sendForm.Template_Id}
                    onChange={(e) => {
                      const id = e.target.value;
                      const tpl = templateOptions.find((t) => String(t.id) === id);
                      setSendForm((f) => ({
                        ...f,
                        Template_Id: id,
                        ...(tpl ? { Subject: tpl.Subject || '', Message_Body: tpl.Body_Template } : {}),
                      }));
                    }}
                    className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs"
                  >
                    <option value="">None</option>
                    {templateOptions.filter((t) => t.Channel === sendForm.Channel).map((t) => (
                      <option key={t.id} value={t.id}>{t.Template_Name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Recipients * (comma separated)</Label>
                  <Input required value={sendForm.Recipients} onChange={(e) => setSendForm((f) => ({ ...f, Recipients: e.target.value }))} placeholder={sendForm.Channel === 'Email' ? 'a@example.com' : '+919876543210'} className="h-9 text-xs" />
                </div>
                {sendForm.Channel === 'Email' && (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Subject</Label>
                    <Input value={sendForm.Subject} onChange={(e) => setSendForm((f) => ({ ...f, Subject: e.target.value }))} className="h-9 text-xs" />
                  </div>
                )}
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Message *</Label>
                  <Textarea required rows={3} value={sendForm.Message_Body} onChange={(e) => setSendForm((f) => ({ ...f, Message_Body: e.target.value }))} className="text-xs" />
                </div>
                <Button type="submit" disabled={sendState.isLoading} className="w-full h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs gap-1.5">
                  <Send className="h-3.5 w-3.5" /> {sendState.isLoading ? 'Sending…' : 'Send'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* WHATSAPP / EMAIL FILTERED TABLES */}
      {isChannelTab && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
            <CardTitle className="text-base font-bold">{activeTab === 'whatsapp' ? 'WhatsApp' : 'Email'} Messages ({totalMessages})</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search..." className="h-8 pl-8 w-44 text-xs" />
              </div>
              <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={() => exportCommMessagesCsv()}>
                <Download className="h-3.5 w-3.5" /> Export
              </Button>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto space-y-3">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-2">ID</th>
                  <th className="py-2 px-2">Recipients</th>
                  <th className="py-2 px-2">Subject / Body</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Sent At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {messages.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-500">No messages found.</td></tr>
                ) : messages.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 px-2 font-semibold text-[#6222cc]">{m.Message_Id}</td>
                    <td className="py-2.5 px-2">{Array.isArray(m.Recipients) ? m.Recipients.join(', ') : '—'}</td>
                    <td className="py-2.5 px-2 max-w-xs truncate">{m.Subject || m.Message_Body}</td>
                    <td className="py-2.5 px-2"><StatusPill active={m.Delivery_Status === 'Delivered' || m.Delivery_Status === 'Read'} activeLabel={m.Delivery_Status} inactiveLabel={m.Delivery_Status} /></td>
                    <td className="py-2.5 px-2 text-slate-500">{m.Sent_At ? new Date(m.Sent_At).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/90 bg-white p-2 shadow-xs">
            <button
              type="button"
              onClick={() => setTplSubTab('campaign')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tplSubTab === 'campaign'
                  ? 'bg-[#6222cc] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Campaign Templates
            </button>
            <button
              type="button"
              onClick={() => setTplSubTab('partner_recruitment')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tplSubTab === 'partner_recruitment'
                  ? 'bg-[#6222cc] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Partner Recruitment Templates
            </button>
            <button
              type="button"
              onClick={() => setTplSubTab('communication')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tplSubTab === 'communication'
                  ? 'bg-[#6222cc] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Meta WhatsApp &amp; Communication Templates
            </button>
          </div>

          {tplSubTab === 'campaign' && <CampaignTemplatesPanel module="campaign" />}
          {tplSubTab === 'partner_recruitment' && <CampaignTemplatesPanel module="partner_recruitment" />}

          {tplSubTab === 'communication' && (
            <>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className={tplPanelOpen ? 'lg:col-span-8 border-slate-200/90 shadow-xs' : 'lg:col-span-12 border-slate-200/90 shadow-xs'}>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <CardTitle className="text-base font-bold">Templates ({totalTemplates})</CardTitle>
              <div className="flex gap-2">
                <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search templates..." className="h-8 w-44 text-xs" />
                <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={() => exportCommTemplatesCsv()}>
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingTpl(null);
                    setTplForm({ Template_Name: '', Channel: 'WhatsApp', Category: 'Support', Subject: '', Body_Template: '', Approval_Status: 'Approved', Status: 'Active' });
                    setTplPanelOpen(true);
                  }}
                  className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Template
                </Button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 px-2">ID</th>
                    <th className="py-2 px-2">Name</th>
                    <th className="py-2 px-2">Channel</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {templates.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-500">No templates created yet.</td></tr>
                  ) : templates.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 px-2 font-semibold text-[#6222cc]">{t.Template_Id}</td>
                      <td className="py-2.5 px-2 font-semibold text-slate-900">{t.Template_Name}</td>
                      <td className="py-2.5 px-2">{t.Channel}</td>
                      <td className="py-2.5 px-2"><StatusPill active={t.Status === 'Active'} activeLabel="Active" inactiveLabel={t.Status} /></td>
                      <td className="py-2.5 px-2 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTpl(t);
                              setTplForm({
                                Template_Name: t.Template_Name,
                                Channel: t.Channel as CommChannel,
                                Category: t.Category || 'Support',
                                Subject: t.Subject || '',
                                Body_Template: t.Body_Template,
                                Approval_Status: t.Approval_Status || 'Approved',
                                Status: t.Status || 'Active',
                              });
                              setTplPanelOpen(true);
                            }}
                            className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteTpl(t)} className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer">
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

          {tplPanelOpen && (
            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs overflow-hidden py-0 gap-0">
              <div className="flex items-center justify-between bg-[#f3eafa] px-5 py-4 border-b border-purple-100">
                <h2 className="text-sm font-bold text-slate-900">{editingTpl ? 'Edit Template' : 'Add Template'}</h2>
                <button type="button" onClick={() => setTplPanelOpen(false)} className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"><X className="h-4 w-4" /></button>
              </div>
              <CardContent className="p-5">
                <form onSubmit={handleSaveTemplate} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Template Name *</Label>
                    <Input required value={tplForm.Template_Name} onChange={(e) => setTplForm((f) => ({ ...f, Template_Name: e.target.value }))} className="h-9 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Channel</Label>
                      <select value={tplForm.Channel} onChange={(e) => setTplForm((f) => ({ ...f, Channel: e.target.value as CommChannel }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Email">Email</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Status</Label>
                      <select value={tplForm.Status} onChange={(e) => setTplForm((f) => ({ ...f, Status: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                  {tplForm.Channel === 'Email' && (
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Subject</Label>
                      <Input value={tplForm.Subject} onChange={(e) => setTplForm((f) => ({ ...f, Subject: e.target.value }))} className="h-9 text-xs" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Body *</Label>
                    {tplForm.Channel === 'Email' && (
                      <p className="text-xs leading-5 text-slate-500">
                        Quick Email placeholders for subject and body
                        <code className="mt-1 block break-words">
                          {'{{customer_name}}, {{contact_name}}, {{customer_email}}, {{product_name}}, {{plan_name}}, {{end_date}}, {{renewal_date}}, {{renewal_amount}}, {{invoice_number}}, {{invoice_total}}, {{additional_seats}}, {{sender_name}}, {{sender_email}}, {{designation}}, {{company_name}}, {{company_email}}, {{company_phone}}, {{email_signature}}'}
                        </code>
                      </p>
                    )}
                    <Textarea required rows={4} value={tplForm.Body_Template} onChange={(e) => setTplForm((f) => ({ ...f, Body_Template: e.target.value }))} className="text-xs" />
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button type="button" variant="outline" size="sm" onClick={() => setTplPanelOpen(false)}>Cancel</Button>
                    <Button type="submit" size="sm" disabled={createTplState.isLoading || updateTplState.isLoading} className="bg-[#6222cc] hover:bg-[#521bb0] text-white">Save</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Meta WhatsApp Business Message Templates */}
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div>
                <CardTitle className="text-base font-bold">
                  Meta WhatsApp Templates ({metaTemplates.length})
                </CardTitle>
                <p className="text-xs text-slate-500">
                  Live templates from <span className="font-mono">graph.facebook.com/{waConfig?.graph_api_version || versionInput || 'v27.0'}/{metaWabaId || DEFAULT_WABA_ID}/message_templates</span>
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={metaLoading}
              onClick={() => void fetchMetaTemplates()}
              className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5"
            >
              {metaLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Fetch Meta Templates
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">WABA ID</Label>
                <Input
                  value={metaWabaId}
                  onChange={(e) => setMetaWabaId(e.target.value)}
                  placeholder="3166049346937528"
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Meta Access Token (optional if in .env.local)</Label>
                <div className="relative">
                  <Input
                    type={showMetaToken ? 'text' : 'password'}
                    value={metaToken}
                    onChange={(e) => setMetaToken(e.target.value)}
                    placeholder="Bearer token"
                    className="h-8 text-xs font-mono pr-8"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMetaToken((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showMetaToken ? 'Hide token' : 'Show token'}
                  >
                    {showMetaToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Status Filter</Label>
                <select
                  value={metaStatusFilter}
                  onChange={(e) => setMetaStatusFilter(e.target.value)}
                  className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs"
                >
                  <option value="">All Statuses</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="PENDING">PENDING</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="PAUSED">PAUSED</option>
                  <option value="DISABLED">DISABLED</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Template Name</Label>
                <div className="flex gap-1.5">
                  <Input
                    value={metaNameFilter}
                    onChange={(e) => setMetaNameFilter(e.target.value)}
                    placeholder="Filter by name..."
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={metaLoading}
                    onClick={() => void fetchMetaTemplates()}
                    className="h-8 px-2.5 text-xs"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            {metaError && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
                {metaError}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 px-2">Name</th>
                    <th className="py-2 px-2">Language</th>
                    <th className="py-2 px-2">Category</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2">Body Preview</th>
                    <th className="py-2 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metaLoading && metaTemplates.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin inline mr-1.5" />
                        Loading Meta templates...
                      </td>
                    </tr>
                  ) : metaTemplates.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No Meta WhatsApp templates loaded. Click &quot;Fetch Meta Templates&quot; to load them.
                      </td>
                    </tr>
                  ) : (
                    metaTemplates.map((mt) => {
                      const bodyText =
                        mt.components?.find((c) => c.type === 'BODY')?.text || '—';
                      const statusTone =
                        mt.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : mt.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : mt.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200';
                      return (
                        <tr key={mt.id}>
                          <td className="py-2.5 px-2 font-semibold text-slate-900 font-mono">{mt.name}</td>
                          <td className="py-2.5 px-2 text-slate-600">{mt.language}</td>
                          <td className="py-2.5 px-2 text-slate-600">{mt.category}</td>
                          <td className="py-2.5 px-2">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusTone}`}>
                              {mt.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-600 max-w-xs truncate" title={bodyText}>
                            {bodyText}
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px]"
                                onClick={() => {
                                  setEditingTpl(null);
                                  setTplForm({
                                    Template_Name: mt.name,
                                    Channel: 'WhatsApp',
                                    Category: mt.category || 'UTILITY',
                                    Subject: '',
                                    Body_Template: bodyText === '—' ? '' : bodyText,
                                    Approval_Status: mt.status === 'APPROVED' ? 'Approved' : 'Pending',
                                    Status: mt.status === 'APPROVED' ? 'Active' : 'Inactive',
                                  });
                                  setTplPanelOpen(true);
                                }}
                              >
                                Import
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {metaNextCursor && (
              <div className="flex justify-center pt-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={metaLoading}
                  onClick={() => void fetchMetaTemplates(metaNextCursor)}
                  className="text-xs"
                >
                  {metaLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                  Load More
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
            </>
          )}
        </div>
      )}

      {/* CAMPAIGNS */}
      {activeTab === 'campaigns' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className={campPanelOpen ? 'lg:col-span-8 border-slate-200/90 shadow-xs' : 'lg:col-span-12 border-slate-200/90 shadow-xs'}>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <CardTitle className="text-base font-bold">Campaigns ({totalCampaigns})</CardTitle>
              <div className="flex gap-2">
                <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search campaigns..." className="h-8 w-44 text-xs" />
                <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={() => exportCommCampaignsCsv()}>
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingCamp(null);
                    setCampForm({ Campaign_Name: '', Channel: 'WhatsApp', Template_Id: '', Audience_Type: 'All Contacts', Status: 'Draft' });
                    setCampPanelOpen(true);
                  }}
                  className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Campaign
                </Button>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 px-2">ID</th>
                    <th className="py-2 px-2">Campaign Name</th>
                    <th className="py-2 px-2">Channel</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {campaigns.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-slate-500">No campaigns yet.</td></tr>
                  ) : campaigns.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 px-2 font-semibold text-[#6222cc]">{c.Campaign_Id}</td>
                      <td className="py-2.5 px-2 font-semibold text-slate-900">{c.Campaign_Name}</td>
                      <td className="py-2.5 px-2">{c.Channel}</td>
                      <td className="py-2.5 px-2"><StatusPill active={c.Status === 'Completed'} activeLabel={c.Status} inactiveLabel={c.Status} /></td>
                      <td className="py-2.5 px-2 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCamp(c);
                              setCampForm({
                                Campaign_Name: c.Campaign_Name,
                                Channel: c.Channel as CommChannel,
                                Template_Id: c.Template_Id ? String(c.Template_Id) : '',
                                Audience_Type: c.Audience_Type || 'All Contacts',
                                Status: c.Status || 'Draft',
                              });
                              setCampPanelOpen(true);
                            }}
                            className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteCamp(c)} className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer">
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

          {campPanelOpen && (
            <Card className="lg:col-span-4 border-slate-200/90 shadow-xs overflow-hidden py-0 gap-0">
              <div className="flex items-center justify-between bg-[#f3eafa] px-5 py-4 border-b border-purple-100">
                <h2 className="text-sm font-bold text-slate-900">{editingCamp ? 'Edit Campaign' : 'Add Campaign'}</h2>
                <button type="button" onClick={() => setCampPanelOpen(false)} className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"><X className="h-4 w-4" /></button>
              </div>
              <CardContent className="p-5">
                <form onSubmit={handleSaveCampaign} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Campaign Name *</Label>
                    <Input required value={campForm.Campaign_Name} onChange={(e) => setCampForm((f) => ({ ...f, Campaign_Name: e.target.value }))} className="h-9 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Channel</Label>
                      <select value={campForm.Channel} onChange={(e) => setCampForm((f) => ({ ...f, Channel: e.target.value as CommChannel }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Email">Email</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Status</Label>
                      <select value={campForm.Status} onChange={(e) => setCampForm((f) => ({ ...f, Status: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                        <option value="Draft">Draft</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Template</Label>
                    <select value={campForm.Template_Id} onChange={(e) => setCampForm((f) => ({ ...f, Template_Id: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-white px-2 text-xs">
                      <option value="">None</option>
                      {templateOptions.map((t) => <option key={t.id} value={t.id}>{t.Template_Name}</option>)}
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button type="button" variant="outline" size="sm" onClick={() => setCampPanelOpen(false)}>Cancel</Button>
                    <Button type="submit" size="sm" disabled={createCampState.isLoading || updateCampState.isLoading} className="bg-[#6222cc] hover:bg-[#521bb0] text-white">Save</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* LOGS */}
      {activeTab === 'logs' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader><CardTitle className="text-base font-bold">Delivery Logs</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-2">Time</th>
                  <th className="py-2 px-2">Integration</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(logsQuery.data?.results ?? []).length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-500">No logs yet.</td></tr>
                ) : (logsQuery.data?.results ?? []).map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-2 text-slate-500 whitespace-nowrap">{l.Created_Date ? new Date(l.Created_Date).toLocaleString() : '—'}</td>
                    <td className="py-2.5 px-2 font-semibold">{l.Integration_Name || '—'}</td>
                    <td className="py-2.5 px-2">{l.Log_Type}</td>
                    <td className="py-2.5 px-2"><StatusPill active={l.Status === 'Success'} activeLabel="Success" inactiveLabel={l.Status} /></td>
                    <td className="py-2.5 px-2 text-slate-600">{l.Message || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* SETTINGS */}
      {activeTab === 'settings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {/* Meta WhatsApp Cloud API Credentials */}
            <Card className="border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold">Meta WhatsApp Cloud API</CardTitle>
                    <p className="text-xs text-slate-500">Configure Graph API credentials used for campaign &amp; recruitment alerts</p>
                  </div>
                </div>
                <StatusPill
                  active={Boolean(waConfig?.has_token && waConfig?.phone_number_id)}
                  activeLabel="Configured"
                  inactiveLabel={waLoading ? 'Loading…' : 'Not Configured'}
                />
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleSaveWhatsAppConfig} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="wa-phone-id" className="text-xs font-semibold">Phone Number ID</Label>
                      <Input
                        id="wa-phone-id"
                        value={phoneIdInput}
                        onChange={(e) => setPhoneIdInput(e.target.value)}
                        placeholder="e.g. 1334768803044747"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="wa-waba-id" className="text-xs font-semibold">WABA ID</Label>
                      <Input
                        id="wa-waba-id"
                        value={wabaIdInput}
                        onChange={(e) => setWabaIdInput(e.target.value)}
                        placeholder="e.g. 3166049346937528"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="wa-api-version" className="text-xs font-semibold">Graph API Version</Label>
                      <Input
                        id="wa-api-version"
                        value={versionInput}
                        onChange={(e) => setVersionInput(e.target.value)}
                        placeholder="v27.0"
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="wa-token" className="text-xs font-semibold">
                      Permanent Access Token{' '}
                      {waConfig?.has_token && (
                        <span className="text-emerald-600 font-normal">
                          (saved{waConfig.token_masked ? `: ${waConfig.token_masked}` : ''} — leave blank to keep existing)
                        </span>
                      )}
                    </Label>
                    <div className="relative">
                      <Input
                        id="wa-token"
                        type={showToken ? 'text' : 'password'}
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        placeholder={
                          waConfig?.has_token
                            ? waConfig.token_masked || '••••••••••••••••••••••••'
                            : 'Paste Meta System User Access Token'
                        }
                        className="h-9 text-xs font-mono pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label={showToken ? 'Hide token' : 'Show token'}
                      >
                        {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button type="submit" size="sm" disabled={savingWa} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                      {savingWa ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
                      Save Configuration
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={testingWa || !waConfig?.has_token}
                      onClick={handleVerifyWhatsApp}
                    >
                      {testingWa ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />}
                      Test Connection
                    </Button>
                  </div>
                </form>

                {verifyInfo && (
                  <div
                    className={`rounded-lg border p-3 text-xs space-y-1 ${
                      verifyInfo.ok ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-rose-50/70 border-rose-200 text-rose-900'
                    }`}
                  >
                    {verifyInfo.ok ? (
                      <>
                        <div className="flex items-center gap-1.5 font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Connection Verified</span>
                        </div>
                        <p>
                          Display Number: <span className="font-mono font-semibold">{verifyInfo.display_phone_number || '—'}</span> · Verified Name:{' '}
                          <span className="font-semibold">{verifyInfo.verified_name || '—'}</span> · Quality:{' '}
                          <span className="font-semibold">{verifyInfo.quality_rating || '—'}</span>
                        </p>
                        {verifyInfo.is_sandbox_number && (
                          <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-1">
                            Meta Sandbox Test Number (+1 555) detected: recipients must be whitelisted in Meta Developer Console (&quot;To&quot; list), and free-form text only delivers within 24h after the recipient messages this number first. Use an approved template (e.g. <code>hello_world</code>) for cold outbound tests.
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="font-medium">{verifyInfo.error}</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader><CardTitle className="text-base font-bold">Connected Messaging Providers</CardTitle></CardHeader>
            <CardContent className="divide-y divide-slate-100">
              {providers.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No providers registered yet.{' '}
                  <Link href="/integrations/registry" className="font-semibold text-[#6222cc] hover:underline">
                    Register providers in Integration Registry
                  </Link>
                  .
                </p>
              ) : providers.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{p.Provider_Name}</p>
                    <p className="text-slate-500">{p.Protocol} · {p.Webhook_URL || 'No webhook'}</p>
                  </div>
                  <StatusPill active={p.Status === 'Connected'} activeLabel="Connected" inactiveLabel={p.Status} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTpl)}
        onClose={() => setDeleteTpl(null)}
        onConfirm={async () => {
          if (!deleteTpl) return;
          try {
            await deleteTemplate(deleteTpl.id).unwrap();
            toast.success(`Deleted "${deleteTpl.Template_Name}".`);
          } catch (err) {
            toast.error(extractError(err));
          } finally {
            setDeleteTpl(null);
          }
        }}
        title="Delete Template"
        description={`Are you sure you want to delete "${deleteTpl?.Template_Name}"?`}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteCamp)}
        onClose={() => setDeleteCamp(null)}
        onConfirm={async () => {
          if (!deleteCamp) return;
          try {
            await deleteCampaign(deleteCamp.id).unwrap();
            toast.success(`Deleted "${deleteCamp.Campaign_Name}".`);
          } catch (err) {
            toast.error(extractError(err));
          } finally {
            setDeleteCamp(null);
          }
        }}
        title="Delete Campaign"
        description={`Are you sure you want to delete "${deleteCamp?.Campaign_Name}"?`}
      />
    </div>
  );
}
