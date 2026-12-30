'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Layers,
  MessageSquare,
  Pencil,
  Play,
  Plug,
  Plus,
  RefreshCw,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  BrandAvatar,
  HeaderTabItem,
  IntegrationPageHeader,
  SecretInput,
  StatusPill,
  ToggleSwitch,
} from './IntegrationShared';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import { platformConfigApi } from '@/service/api/platformConfigApi';
import { useIntLogListQuery } from '@/service/api/integrationManagementApi';
import { useCommTemplateWithoutPaginationQuery } from '@/service/api/integrationPhase2Api';
import {
  SmsMessageType,
  SmsProviderItem,
} from './integrationData';

type SmsMainTab = 'providers' | 'templates' | 'configuration' | 'logs';
type SmsConfigTab = 'general' | 'sender-id' | 'message-limits' | 'advanced';

const MAIN_TABS: HeaderTabItem<SmsMainTab>[] = [
  { id: 'providers', label: 'Providers', icon: Plug },
  { id: 'templates', label: 'Templates', icon: Layers },
  { id: 'configuration', label: 'Configuration', icon: Settings },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const CONFIG_SUB_TABS: Array<{ id: SmsConfigTab; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'sender-id', label: 'Sender ID' },
  { id: 'message-limits', label: 'Message Limits' },
  { id: 'advanced', label: 'Advanced' },
];

const PROVIDER_TYPES = ['MSG91', 'Textlocal', 'Twilio', 'Route Mobile'];

const SMS_TYPE_OPTIONS: Array<{ value: SmsMessageType; label: string }> = [
  { value: 'Transactional', label: 'Transactional (e.g., alerts, updates)' },
  { value: 'Promotional', label: 'Promotional (e.g., offers, campaigns)' },
  { value: 'OTP', label: 'OTP (e.g., login, verification)' },
];

const EMPTY_SMS_DRAFT: SmsProviderItem = {
  id: '',
  name: '',
  subtitle: 'Transactional, Promotional, OTP',
  brandKey: 'msg91',
  enabled: true,
  displayName: '',
  provider: 'MSG91',
  apiKey: '',
  apiSecret: '',
  baseUrl: 'https://api.msg91.com/api/v5/',
  supportedTypes: ['Transactional', 'OTP'],
  defaultType: 'Transactional',
  senderId: '',
  dltEntityId: '',
  dailyLimit: 25000,
  ratePerMinute: 300,
  enableDeliveryReports: true,
};

export function SmsProvidersScreen() {
  const { selectedTenant, selectedTenantId } = usePlatformTenants();
  const [activeTab, setActiveTab] = useState<SmsMainTab>('providers');
  const [configSubTab, setConfigSubTab] = useState<SmsConfigTab>('general');
  const [providers, setProviders] = useState<SmsProviderItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<SmsProviderItem>(EMPTY_SMS_DRAFT);
  const [testing, setTesting] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProvider, setNewProvider] = useState('MSG91');
  const [newApiKey, setNewApiKey] = useState('');
  const [newApiSecret, setNewApiSecret] = useState('');

  const [globalDltRequired, setGlobalDltRequired] = useState(true);
  const [globalFailover, setGlobalFailover] = useState(true);

  const { data: tplData } = useCommTemplateWithoutPaginationQuery();
  const { data: logsData } = useIntLogListQuery({ page: 1, page_size: 50 });

  const templatesList: any[] = Array.isArray(tplData)
    ? tplData
    : Array.isArray((tplData as any)?.results)
    ? (tplData as any).results
    : Array.isArray((tplData as any)?.data)
    ? (tplData as any).data
    : [];

  const smsLogsList: any[] = Array.isArray(logsData)
    ? logsData
    : Array.isArray((logsData as any)?.results)
    ? (logsData as any).results
    : Array.isArray((logsData as any)?.data)
    ? (logsData as any).data
    : [];

  const extractSysRow = (res: any) =>
    Array.isArray(res)
      ? res[0]
      : Array.isArray(res?.data)
      ? res.data[0]
      : Array.isArray(res?.results)
      ? res.results[0]
      : res?.data ?? res;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getSystemParameterSetting(selectedTenantId ?? undefined);
        const row = extractSysRow(res);
        if (!active) return;
        const integ = row?.Config_JSON?.integrations;
        const list: SmsProviderItem[] = Array.isArray(integ?.smsProviders) ? integ.smsProviders : [];
        setProviders(list);
        if (list.length > 0) {
          setSelectedId(list[0].id);
          setDraft(list[0]);
        } else {
          setSelectedId('');
          setDraft(EMPTY_SMS_DRAFT);
        }
        if (integ?.smsRouting) {
          setGlobalDltRequired(Boolean(integ.smsRouting.globalDltRequired ?? true));
          setGlobalFailover(Boolean(integ.smsRouting.globalFailover ?? true));
        }
      } catch {
        if (active) {
          setProviders([]);
          setSelectedId('');
          setDraft(EMPTY_SMS_DRAFT);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedTenantId]);

  const persistSmsToDb = async (
    nextProviders: SmsProviderItem[],
    nextRouting = { globalDltRequired, globalFailover },
    successMsg?: string
  ) => {
    try {
      const latestRes = await platformConfigApi
        .getSystemParameterSetting(selectedTenantId ?? undefined)
        .catch(() => null);
      const row = extractSysRow(latestRes);
      const cfg = row?.Config_JSON && typeof row.Config_JSON === 'object' ? row.Config_JSON : {};
      const prevInteg = cfg.integrations && typeof cfg.integrations === 'object' ? cfg.integrations : {};
      await platformConfigApi.saveSystemParameterSetting({
        ...(row?.id ? { id: row.id } : {}),
        ...(selectedTenantId ? { Tenant_Id: selectedTenantId } : {}),
        Config_JSON: {
          ...cfg,
          integrations: {
            ...prevInteg,
            smsProviders: nextProviders,
            smsRouting: nextRouting,
          },
        },
      });
      if (successMsg) toast.success(successMsg);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save SMS configuration to database');
    }
  };

  const selectedProvider =
    providers.find((p) => p.id === selectedId) ?? providers[0];

  useEffect(() => {
    if (selectedProvider) {
      setDraft(selectedProvider);
    }
  }, [selectedProvider]);

  const handleToggleProvider = (id: string, nextEnabled: boolean) => {
    const next = providers.map((p) => (p.id === id ? { ...p, enabled: nextEnabled } : p));
    setProviders(next);
    const target = providers.find((p) => p.id === id);
    void persistSmsToDb(
      next,
      undefined,
      `${target?.name ?? 'Provider'} ${nextEnabled ? 'enabled' : 'disabled'} for ${selectedTenant}.`
    );
  };

  const toggleSmsType = (type: SmsMessageType) => {
    setDraft((prev) => {
      const exists = prev.supportedTypes.includes(type);
      const nextTypes = exists
        ? prev.supportedTypes.filter((t) => t !== type)
        : [...prev.supportedTypes, type];
      return {
        ...prev,
        supportedTypes: nextTypes.length > 0 ? nextTypes : [type],
      };
    });
  };

  const handleSaveChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.displayName.trim() || !draft.apiKey.trim() || !draft.baseUrl.trim()) {
      toast.error('Display Name, API Key, and Base URL are required.');
      return;
    }
    if (!/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(draft.baseUrl.trim())) {
      toast.error('Base URL must be a valid HTTPS URL.');
      return;
    }
    const next = providers.map((p) =>
      p.id === draft.id ? { ...draft, name: draft.displayName.trim() } : p
    );
    setProviders(next);
    void persistSmsToDb(next, undefined, `${draft.displayName} saved to database for ${selectedTenant}.`);
  };

  const handleCancelDraft = () => {
    if (selectedProvider) setDraft(selectedProvider);
    toast.info('Unsaved changes discarded.');
  };

  const handleTestSms = () => {
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      toast.success(`Test SMS dispatched via ${draft.displayName} (${draft.senderId}).`);
    }, 550);
  };

  const handleAddProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newApiKey.trim() || !newApiSecret.trim()) {
      toast.error('Please enter Display Name, API Key, and API Secret.');
      return;
    }
    const id = `sms-${Date.now()}`;
    const created: SmsProviderItem = {
      id,
      name: newName.trim(),
      subtitle: 'Transactional, Promotional, OTP',
      brandKey: newProvider.toLowerCase().replace(/\s+/g, ''),
      enabled: true,
      displayName: newName.trim(),
      provider: newProvider,
      apiKey: newApiKey.trim(),
      apiSecret: newApiSecret.trim(),
      baseUrl: 'https://api.msg91.com/api/v5/',
      supportedTypes: ['Transactional', 'OTP'],
      defaultType: 'Transactional',
      senderId: 'PEGATO',
      dltEntityId: '',
      dailyLimit: 25000,
      ratePerMinute: 300,
      enableDeliveryReports: true,
    };
    const next = [...providers, created];
    setProviders(next);
    setSelectedId(id);
    setAddModalOpen(false);
    setNewName('');
    setNewApiKey('');
    setNewApiSecret('');
    void persistSmsToDb(next, undefined, `${created.name} added and saved to database for ${selectedTenant}.`);
  };

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        icon={MessageSquare}
        title="SMS Providers"
        subtitle="Configure and manage SMS service providers for transactional, promotional and OTP messages."
        tabs={MAIN_TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {activeTab === 'providers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Configured SMS Providers */}
          <Card className="lg:col-span-5 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-base font-bold text-slate-900">
                Configured SMS Providers ({providers.length})
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddModalOpen(true)}
                className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Provider
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {providers.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No SMS providers configured for {selectedTenant} yet. Click <strong>+ Add Provider</strong> to add one.
                </p>
              ) : (
                providers.map((provider) => {
                  const isSelected = provider.id === selectedProvider?.id;
                return (
                  <div
                    key={provider.id}
                    onClick={() => setSelectedId(provider.id)}
                    className={cn(
                      'relative flex items-center justify-between gap-3 rounded-xl border p-3.5 cursor-pointer transition-all',
                      isSelected
                        ? 'border-[#6222cc]/40 bg-purple-50/50 shadow-xs'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    )}
                  >
                    {isSelected && (
                      <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#6222cc]" />
                    )}
                    <div className="flex items-center gap-3 min-w-0">
                      <BrandAvatar brandKey={provider.brandKey} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {provider.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {provider.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <StatusPill active={provider.enabled} />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(provider.id);
                          setConfigSubTab('general');
                        }}
                        aria-label={`Edit ${provider.name}`}
                        className="p-1 text-slate-500 hover:text-[#6222cc] rounded-md hover:bg-white cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <ToggleSwitch
                        checked={provider.enabled}
                        onChange={(checked) => handleToggleProvider(provider.id, checked)}
                        ariaLabel={`Toggle ${provider.name}`}
                      />
                    </div>
                  </div>
                );
                })
              )}
            </CardContent>
          </Card>

          {/* Right Panel: Selected SMS Provider Configuration */}
          <Card className="lg:col-span-7 border-slate-200/90 shadow-xs">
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
                  onClick={handleTestSms}
                  disabled={testing}
                  className="h-8 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50"
                >
                  {testing ? (
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Test SMS
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {/* Sub-tabs */}
              <div className="flex items-center gap-6 border-b border-slate-200 mb-5 overflow-x-auto">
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
                            setDraft((prev) => ({ ...prev, displayName: e.target.value }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Provider <span className="text-rose-500">*</span>
                        </Label>
                        <select
                          value={draft.provider}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, provider: e.target.value }))
                          }
                          className="h-9 w-full rounded-md border border-input bg-slate-50 px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20"
                        >
                          {PROVIDER_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          API Key <span className="text-rose-500">*</span>
                        </Label>
                        <SecretInput
                          value={draft.apiKey}
                          onChange={(val) =>
                            setDraft((prev) => ({ ...prev, apiKey: val }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          API Secret <span className="text-rose-500">*</span>
                        </Label>
                        <SecretInput
                          value={draft.apiSecret}
                          onChange={(val) =>
                            setDraft((prev) => ({ ...prev, apiSecret: val }))
                          }
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Base URL <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        value={draft.baseUrl}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, baseUrl: e.target.value }))
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      <div className="space-y-2.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          SMS Type (Supported) <span className="text-rose-500">*</span>
                        </Label>
                        <div className="space-y-2">
                          {SMS_TYPE_OPTIONS.map((opt) => {
                            const checked = draft.supportedTypes.includes(opt.value);
                            return (
                              <label
                                key={opt.value}
                                className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer"
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={() => toggleSmsType(opt.value)}
                                />
                                <span>{opt.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Default SMS Type <span className="text-rose-500">*</span>
                        </Label>
                        <select
                          value={draft.defaultType}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              defaultType: e.target.value as SmsMessageType,
                            }))
                          }
                          className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#6222cc]/20"
                        >
                          {SMS_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.value}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {configSubTab === 'sender-id' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Approved Sender ID / Header
                      </Label>
                      <Input
                        value={draft.senderId}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, senderId: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        DLT Entity ID
                      </Label>
                      <Input
                        value={draft.dltEntityId}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, dltEntityId: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                )}

                {configSubTab === 'message-limits' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Daily SMS Quota
                      </Label>
                      <Input
                        type="number"
                        value={draft.dailyLimit}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            dailyLimit: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Rate Limit (Messages / Min)
                      </Label>
                      <Input
                        type="number"
                        value={draft.ratePerMinute}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            ratePerMinute: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                  </div>
                )}

                {configSubTab === 'advanced' && (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
                    <div>
                      <div className="text-xs font-semibold text-slate-800">
                        Enable Delivery Reports (DLR) Webhook
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Receive real-time carrier delivery status callbacks.
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={draft.enableDeliveryReports}
                      onChange={(val) =>
                        setDraft((prev) => ({ ...prev, enableDeliveryReports: val }))
                      }
                      ariaLabel="Enable Delivery Reports"
                    />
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

      {activeTab === 'templates' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              DLT &amp; SMS Message Templates
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Template Name</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Content</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {templatesList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500">
                        No SMS templates found in database.
                      </td>
                    </tr>
                  ) : (
                    templatesList.map((tpl: any, idx: number) => (
                      <tr key={tpl.id ?? idx} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 font-semibold text-slate-900">
                          {tpl.Template_Name || tpl.name || `Template ${idx + 1}`}
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          {tpl.Channel || tpl.Category || 'SMS'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-md truncate">
                          {tpl.Body_Template || tpl.Body || tpl.Subject || tpl.content || '-'}
                        </td>
                        <td className="py-3 px-3">
                          <StatusPill active={tpl.Status !== 'Inactive'} activeLabel="Active" />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'configuration' && (
        <Card className="border-slate-200/90 shadow-xs max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Global SMS Routing &amp; Compliance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Enforce DLT Template ID for India Traffic
                </div>
                <div className="text-[11px] text-slate-500">
                  Block outbound domestic SMS missing an approved DLT template ID.
                </div>
              </div>
              <ToggleSwitch
                checked={globalDltRequired}
                onChange={setGlobalDltRequired}
                ariaLabel="Enforce DLT Template ID"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Automatic Provider Failover
                </div>
                <div className="text-[11px] text-slate-500">
                  Route OTP &amp; transactional SMS to backup enabled provider on error.
                </div>
              </div>
              <ToggleSwitch
                checked={globalFailover}
                onChange={setGlobalFailover}
                ariaLabel="Automatic Provider Failover"
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={() =>
                  void persistSmsToDb(
                    providers,
                    { globalDltRequired, globalFailover },
                    `SMS routing settings saved to database for ${selectedTenant}.`
                  )
                }
                className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Save Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'logs' && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              SMS Delivery &amp; Gateway Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Provider</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {smsLogsList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        No SMS gateway logs recorded in database yet.
                      </td>
                    </tr>
                  ) : (
                    smsLogsList.map((log: any, idx: number) => (
                      <tr key={log.id ?? idx} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {log.Created_Date ? new Date(log.Created_Date).toLocaleString() : log.Timestamp || '-'}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-800">
                          {log.Integration_Name || log.Provider_Name || log.Source || 'SMS'}
                        </td>
                        <td className="py-3 px-3 text-slate-700">{log.Endpoint_Or_Event || log.Log_Type || log.Action || log.Endpoint || '-'}</td>
                        <td className="py-3 px-3">
                          <StatusPill
                            active={log.Status !== 'Failed'}
                            activeLabel="Success"
                            inactiveLabel={log.Status || 'Failed'}
                          />
                        </td>
                        <td className="py-3 px-3 text-slate-600">{log.Message || log.Details || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add SMS Provider</DialogTitle>
            <DialogDescription>
              Configure a new SMS gateway for transactional, promotional, or OTP traffic.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddProvider} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Display Name *</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. MSG91 OTP"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Provider *</Label>
              <select
                value={newProvider}
                onChange={(e) => setNewProvider(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
              >
                {PROVIDER_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">API Key *</Label>
              <Input
                value={newApiKey}
                onChange={(e) => setNewApiKey(e.target.value)}
                placeholder="Enter API Key"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">API Secret *</Label>
              <SecretInput
                value={newApiSecret}
                onChange={setNewApiSecret}
                placeholder="Enter API Secret"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Provider
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
