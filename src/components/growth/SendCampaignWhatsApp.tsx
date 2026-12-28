'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ContactRound, ExternalLink, Eye, EyeOff, MessageCircle, Plus, Send, Settings, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  type Audience, type Campaign, useCampaignContactsQuery, useCampaignTemplatesAllQuery,
  useGetWhatsAppConfigQuery, useSaveWhatsAppConfigMutation, useSendCampaignWhatsAppMutation,
} from '@/service/api/campaignApi';
import {
  type RecruitmentCampaign, useRecruitmentPartnersQuery, useSendRecruitmentWhatsAppMutation,
} from '@/service/api/partnerRecruitmentApi';
import { TemplatePreviewCard } from './CampaignTemplatesPanel';
import { displayFields, storeFields } from './templateFields';

type PhoneRecipient = { id?: number; phone: string; name: string; group?: Audience };
const groups: Audience[] = ['leads', 'customers', 'partners'];
const primary = 'bg-[#6222cc] hover:bg-[#521cb0] text-white';
const secondary = 'border-purple-200 text-[#6222cc] hover:bg-purple-50 hover:text-[#521cb0] bg-white';

function normalizePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[^\d+]/g, '').replace(/^00/, '+');
  if (!/^\+?[1-9]\d{6,14}$/.test(cleaned)) return '';
  return cleaned.replace(/^\+/, '');
}

export function SendCampaignWhatsApp({ campaign, close }: { campaign: Campaign | RecruitmentCampaign; close: () => void }) {
  const partner = 'Recruitment_Campaign_ID' in campaign;
  const module = partner ? 'partner_recruitment' : 'campaign';
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [phoneIdInput, setPhoneIdInput] = useState('');
  const [wabaIdInput, setWabaIdInput] = useState('3166049346937528');
  const [versionInput, setVersionInput] = useState('v27.0');
  const [tokenInput, setTokenInput] = useState('');

  const waConfig = useGetWhatsAppConfigQuery(undefined, { refetchOnMountOrArgChange: true });
  const [saveConfig, savingConfig] = useSaveWhatsAppConfigMutation();
  useEffect(() => {
    if (!waConfig.data) return;
    if (waConfig.data.phone_number_id) setPhoneIdInput(waConfig.data.phone_number_id);
    if (waConfig.data.waba_id) setWabaIdInput(waConfig.data.waba_id);
    if (waConfig.data.graph_api_version) setVersionInput(waConfig.data.graph_api_version);
  }, [waConfig.data]);

  type MetaTemplate = {
    id: string;
    name: string;
    language: string;
    status: string;
    category: string;
    components?: Array<{ type?: string; text?: string }>;
  };
  const [metaTemplates, setMetaTemplates] = useState<MetaTemplate[]>([]);
  const [metaTemplatesLoading, setMetaTemplatesLoading] = useState(false);

  const loadMetaTemplates = async (wabaId: string, version: string, explicitToken?: string) => {
    setMetaTemplatesLoading(true);
    try {
      const res = await fetch('/api/whatsapp-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          waba_id: wabaId || '3166049346937528',
          graph_api_version: version || 'v27.0',
          ...(explicitToken?.trim() ? { token: explicitToken.trim() } : {}),
          params: { limit: 100 },
        }),
      });
      if (!res?.ok) return;
      const json = (await res.json().catch(() => null)) as { data?: MetaTemplate[] } | null;
      if (Array.isArray(json?.data)) {
        setMetaTemplates(json.data);
      }
    } catch {
      // Ignore network/test errors silently; local templates remain available
    } finally {
      setMetaTemplatesLoading(false);
    }
  };

  useEffect(() => {
    void loadMetaTemplates(
      waConfig.data?.waba_id || wabaIdInput,
      waConfig.data?.graph_api_version || versionInput,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waConfig.data?.waba_id, waConfig.data?.graph_api_version]);
  const [source, setSource] = useState<Audience>(partner ? 'partners' : 'leads');
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [manualPhone, setManualPhone] = useState('');
  const [rows, setRows] = useState<PhoneRecipient[]>([]);
  const [templateId, setTemplateId] = useState<string>('');
  const [message, setMessage] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const directory = useCampaignContactsQuery(
    { source, campaign: partner ? '' : campaign.Campaign_ID },
    { skip: partner },
  );
  const partners = useRecruitmentPartnersQuery(
    partner ? campaign.Recruitment_Campaign_ID : '',
    { skip: !partner },
  );
  const contacts = ((partner ? partners.data : directory.data) ?? []) as Array<{ id: number; name: string; phone?: string }>;
  const library = useCampaignTemplatesAllQuery({ module, channel: 'WhatsApp', status: 'Active' }, { refetchOnMountOrArgChange: true });
  const templates = (library.currentData ?? []).filter(t => t.Module === module && t.Channel === 'WhatsApp' && t.Status === 'Active');
  const mappedId = campaign.template_mappings?.WhatsApp ?? campaign.Channel_Templates?.WhatsApp;

  useEffect(() => {
    if (templateId || !mappedId || !templates.length) return;
    const found = templates.find(t => t.id === mappedId);
    if (found) {
      setTemplateId(String(found.id));
      const parts = [found.Channel_Metadata?.header_text, found.Body_Template, found.Channel_Metadata?.footer_text].filter(Boolean);
      setMessage(parts.join('\n\n'));
    }
  }, [mappedId, templateId, templates]);

  const [sendSalesWa, salesWaState] = useSendCampaignWhatsAppMutation();
  const [sendPartnerWa, partnerWaState] = useSendRecruitmentWhatsAppMutation();
  const sending = salesWaState.isLoading || partnerWaState.isLoading;

  async function handleSaveCredentials(e: React.FormEvent) {
    e.preventDefault();
    if (!phoneIdInput.trim()) return toast.error('Enter Phone Number ID');
    if (!versionInput.trim()) return toast.error('Enter Graph API Version (e.g. v27.0)');
    if (!waConfig.data?.has_token && !tokenInput.trim()) return toast.error('Enter Access Token');
    try {
      const savedToken = tokenInput.trim();
      await saveConfig({
        phone_number_id: phoneIdInput.trim(),
        ...(wabaIdInput.trim() ? { waba_id: wabaIdInput.trim() } : {}),
        graph_api_version: versionInput.trim(),
        ...(savedToken ? { token: savedToken } : {}),
      }).unwrap();
      void loadMetaTemplates(wabaIdInput.trim(), versionInput.trim(), savedToken);
      setTokenInput('');
      setSettingsOpen(false);
      toast.success('WhatsApp credentials saved');
    } catch (err) {
      const msg = (err as { data?: { Error?: string } })?.data?.Error || 'Could not save WhatsApp credentials';
      toast.error(msg);
    }
  }

  function addManualPhone() {
    const normalized = normalizePhone(manualPhone);
    if (!normalized) return toast.error('Enter a valid phone number with country code (e.g. +919876543210)');
    if (!rows.some(r => r.phone === normalized)) {
      setRows(prev => [...prev, { phone: normalized, name: '+' + normalized }]);
    }
    setManualPhone('');
  }

  function toggleDirectoryContact(item: { id: number; name: string; phone?: string }) {
    const normalized = normalizePhone(item.phone || '');
    if (!normalized) return toast.error(`${item.name} does not have a valid phone number`);
    setRows(prev =>
      prev.some(r => r.phone === normalized)
        ? prev.filter(r => r.phone !== normalized)
        : [...prev, { id: item.id, phone: normalized, name: item.name, group: source }]
    );
  }

  const selectedMetaTemplate = templateId.startsWith('meta:')
    ? metaTemplates.find(m => m.id === templateId.slice(5))
    : undefined;

  async function handleSend() {
    setConfirmOpen(false);
    try {
      const common = {
        message: message.trim(),
        ...(selectedMetaTemplate
          ? {
              template_name: selectedMetaTemplate.name,
              language_code: selectedMetaTemplate.language || 'en_US',
            }
          : {}),
        register_base_url: window.location.origin,
      };
      const res = partner
        ? await sendPartnerWa({
            ...common,
            Recruitment_Campaign_ID: campaign.Recruitment_Campaign_ID,
            partners: rows.filter(r => r.id).map(r => ({ id: r.id!, phone: r.phone })),
            manual_phones: rows.filter(r => !r.id).map(r => r.phone),
          }).unwrap()
        : await sendSalesWa({
            ...common,
            id: campaign.id,
            recipients: rows.filter(r => !r.id).map(r => r.phone),
            lead_ids: rows.filter(r => r.group === 'leads' && r.id).map(r => r.id!),
            account_ids: rows.filter(r => r.group === 'customers' && r.id).map(r => r.id!),
            partner_ids: rows.filter(r => r.group === 'partners' && r.id).map(r => r.id!),
          }).unwrap();
      if (res.sent_count) toast.success(`Sent ${res.sent_count} WhatsApp message(s)`);
      if (res.failed_count) toast.error(`${res.failed_count} failed: ${res.failed[0]?.error || 'Delivery error'}`);
      if (res.sent_count && !res.failed_count) close();
    } catch (err) {
      const msg = (err as { data?: { Error?: string } })?.data?.Error || 'Could not send WhatsApp messages';
      toast.error(msg);
    }
  }

  const phoneContacts = contacts.filter(c => normalizePhone(c.phone || ''));
  const selectedTemplate = templates.find(t => String(t.id) === templateId);

  return (
    <section className="@container min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm text-slate-800 shadow-2xs">
      <header className="flex items-center justify-between gap-2 bg-[#f3eafa] px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-emerald-700" />
            <h2 className="text-base font-semibold tracking-tight text-slate-900">Send Campaign WhatsApp</h2>
          </div>
          <p className="truncate text-xs text-slate-600">{campaign.Campaign_Name}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" className={secondary} onClick={() => setSettingsOpen(o => !o)}>
            <Settings className="h-3.5 w-3.5" /> Settings
          </Button>
          <Button type="button" size="sm" variant="outline" className={secondary} onClick={close}>Cancel</Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${waConfig.data?.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
            {waConfig.data?.configured ? 'Configured' : 'Not configured'}
          </span>
          {waConfig.data?.phone_number_id && (
            <span className="font-mono text-[11px] text-slate-500">
              Phone: {waConfig.data.phone_number_id}
              {waConfig.data.waba_id ? ` · WABA: ${waConfig.data.waba_id}` : ''}
            </span>
          )}
        </div>
        <Link
          href="/integrations/whatsapp-email?tab=settings"
          className="inline-flex items-center gap-1 font-medium text-[#6222cc] hover:underline"
        >
          Manage in Integration Management <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {settingsOpen && (
        <form onSubmit={handleSaveCredentials} className="space-y-3 border-b border-purple-100 bg-[#fbfaff] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6222cc]">WhatsApp Cloud API Credentials</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${waConfig.data?.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {waConfig.data?.configured ? 'Configured' : 'Not configured'}
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-slate-700">Phone Number ID
              <Input value={phoneIdInput} onChange={e => setPhoneIdInput(e.target.value)} placeholder="e.g. 1334768803044747" className="h-8 bg-white text-xs" />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">WABA ID
              <Input value={wabaIdInput} onChange={e => setWabaIdInput(e.target.value)} placeholder="e.g. 3166049346937528" className="h-8 bg-white text-xs" />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">Graph API Version
              <Input value={versionInput} onChange={e => setVersionInput(e.target.value)} placeholder="e.g. v27.0" className="h-8 bg-white text-xs" />
            </label>
          </div>
          <label className="block space-y-1 text-xs font-medium text-slate-700">Access Token {waConfig.data?.token_masked ? `(Saved: ${waConfig.data.token_masked})` : ''}
            <div className="flex gap-1.5">
              <Input type={showToken ? 'text' : 'password'} value={tokenInput} onChange={e => setTokenInput(e.target.value)}
                placeholder={waConfig.data?.has_token ? 'Leave blank to keep saved token' : 'Paste Meta Graph API token'} className="h-8 bg-white text-xs" />
              <Button type="button" size="sm" variant="outline" className={secondary} onClick={() => setShowToken(s => !s)}>
                {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" className={secondary} onClick={() => setSettingsOpen(false)}>Close</Button>
            <Button type="submit" size="sm" className={primary} disabled={savingConfig.isLoading}>
              {savingConfig.isLoading ? 'Saving...' : 'Save Credentials'}
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-4 p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Recipients ({rows.length})</span>
            <button type="button" className="inline-flex items-center gap-1 text-xs font-medium text-[#6222cc] hover:underline"
              onClick={() => setDirectoryOpen(o => !o)}>
              <ContactRound className="h-3.5 w-3.5" /> {directoryOpen ? 'Hide Directory' : `Directory (${phoneContacts.length})`}
            </button>
          </div>
          <div className="flex gap-1.5">
            <Input value={manualPhone} onChange={e => setManualPhone(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addManualPhone(); } }}
              placeholder="Enter phone with country code (e.g. +919876543210)" className="h-8 text-xs" />
            <Button type="button" size="sm" variant="outline" className={secondary} onClick={addManualPhone}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
          {directoryOpen && (
            <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-xs">
              {!partner && (
                <div className="mb-1.5 flex gap-1">
                  {groups.map(g => (
                    <button key={g} type="button" onClick={() => setSource(g)}
                      className={`rounded-md px-2 py-0.5 capitalize ${source === g ? 'bg-[#6222cc] text-white' : 'bg-white text-slate-600 border'}`}>
                      {g}
                    </button>
                  ))}
                </div>
              )}
              {!phoneContacts.length ? <p className="py-2 text-center text-slate-500">No contacts with valid phone numbers.</p> :
                phoneContacts.map(item => {
                  const normalized = normalizePhone(item.phone || '');
                  const checked = rows.some(r => r.phone === normalized);
                  return (
                    <label key={item.id} className="flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1 hover:bg-white">
                      <span className="flex items-center gap-2 truncate">
                        <input type="checkbox" checked={checked} onChange={() => toggleDirectoryContact(item)} className="accent-[#6222cc]" />
                        <span className="truncate font-medium">{item.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-500">{item.phone}</span>
                    </label>
                  );
                })}
            </div>
          )}
          {rows.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {rows.map(r => (
                <span key={r.phone} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                  {r.name || '+' + r.phone}
                  <button type="button" onClick={() => setRows(prev => prev.filter(x => x.phone !== r.phone))}><X className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
          )}
        </div>

        <label className="block space-y-1 text-xs font-semibold text-slate-700">
          <span className="flex items-center justify-between">
            <span>WhatsApp template</span>
            {metaTemplatesLoading && <span className="text-[11px] font-normal text-slate-400">Loading Meta templates…</span>}
          </span>
          <select value={templateId} onChange={e => {
            const next = e.target.value;
            setTemplateId(next);
            if (next.startsWith('meta:')) {
              const metaId = next.slice(5);
              const mt = metaTemplates.find(m => m.id === metaId);
              if (mt) {
                const header = mt.components?.find(c => c.type === 'HEADER')?.text;
                const body = mt.components?.find(c => c.type === 'BODY')?.text;
                const footer = mt.components?.find(c => c.type === 'FOOTER')?.text;
                const parts = [header, body, footer].filter(Boolean);
                setMessage(parts.join('\n\n'));
              }
              return;
            }
            const found = templates.find(t => String(t.id) === next);
            if (found) {
              const parts = [found.Channel_Metadata?.header_text, found.Body_Template, found.Channel_Metadata?.footer_text].filter(Boolean);
              setMessage(parts.join('\n\n'));
            }
          }} className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal">
            <option value="">Select WhatsApp template (optional)</option>
            {templates.length > 0 && (
              <optgroup label="Campaign Templates">
                {templates.map(t => <option key={t.id} value={t.id}>{t.Template_Name}</option>)}
              </optgroup>
            )}
            {metaTemplates.length > 0 && (
              <optgroup label="Meta WhatsApp Templates">
                {metaTemplates.map(mt => (
                  <option key={mt.id} value={`meta:${mt.id}`}>
                    {mt.name} ({mt.language} · {mt.status})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>

        <label className="block space-y-1 text-xs font-semibold text-slate-700">Message
          <textarea rows={5} value={displayFields(message)} onChange={e => setMessage(storeFields(e.target.value))}
            placeholder="Write your WhatsApp message... Supports [Recipient name], [Campaign name], [Registration link]"
            className="block w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs font-normal focus:outline-[#6222cc]" />
        </label>

        {previewOpen && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <TemplatePreviewCard template={{
              Template_Name: selectedTemplate?.Template_Name || campaign.Campaign_Name,
              Channel: 'WhatsApp',
              Body_Template: message,
              CTA_Label: selectedTemplate?.CTA_Label,
              CTA_Url: selectedTemplate?.CTA_Url,
              Channel_Metadata: selectedTemplate?.Channel_Metadata,
            }} />
          </div>
        )}
      </div>

      <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-4 py-3">
        <Button type="button" variant="outline" className={secondary} onClick={() => setPreviewOpen(o => !o)}>
          <Eye className="h-3.5 w-3.5" /> {previewOpen ? 'Hide preview' : 'Preview'}
        </Button>
        <Button type="button" className={primary} disabled={sending || !rows.length || !message.trim()} onClick={() => setConfirmOpen(true)}>
          <Send className="h-3.5 w-3.5" /> {sending ? 'Sending...' : 'Send WhatsApp'}
        </Button>
      </footer>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send WhatsApp messages?</AlertDialogTitle>
            <AlertDialogDescription>This will send via WhatsApp Cloud API to {rows.length} recipient(s).</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={secondary}>Cancel</AlertDialogCancel>
            <AlertDialogAction className={primary} onClick={handleSend}>Send now</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
