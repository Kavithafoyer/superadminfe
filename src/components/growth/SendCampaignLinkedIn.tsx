'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Eye, EyeOff, Linkedin, Send, Settings, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  type Campaign, useCampaignTemplatesAllQuery,
  useGetLinkedInConfigQuery, useSaveLinkedInConfigMutation,
  useSendCampaignLinkedInMutation, useTestLinkedInMutation,
} from '@/service/api/campaignApi';
import {
  type RecruitmentCampaign, useSendRecruitmentLinkedInMutation,
} from '@/service/api/partnerRecruitmentApi';
import { TemplatePreviewCard } from './CampaignTemplatesPanel';
import { displayFields, storeFields } from './templateFields';

const primary = 'bg-[#6222cc] hover:bg-[#521cb0] text-white';
const secondary = 'border-purple-200 text-[#6222cc] hover:bg-purple-50 hover:text-[#521cb0] bg-white';

export function SendCampaignLinkedIn({ campaign, close }: { campaign: Campaign | RecruitmentCampaign; close: () => void }) {
  const partner = 'Recruitment_Campaign_ID' in campaign;
  const module = partner ? 'partner_recruitment' : 'campaign';
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('');
  const [clientSecretInput, setClientSecretInput] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [refreshTokenInput, setRefreshTokenInput] = useState('');
  const [authorUrnInput, setAuthorUrnInput] = useState('');
  const [accountEmailInput, setAccountEmailInput] = useState('');

  const liConfig = useGetLinkedInConfigQuery(undefined, { refetchOnMountOrArgChange: true });
  const [saveConfig, savingConfig] = useSaveLinkedInConfigMutation();
  const [testConnection, testingConnection] = useTestLinkedInMutation();

  useEffect(() => {
    if (!liConfig.data) return;
    if (liConfig.data.client_id) setClientIdInput(liConfig.data.client_id);
    if (liConfig.data.author_urn) setAuthorUrnInput(liConfig.data.author_urn);
    if (liConfig.data.account_email) setAccountEmailInput(liConfig.data.account_email);
  }, [liConfig.data]);

  const [templateId, setTemplateId] = useState<string>('');
  const [message, setMessage] = useState('');
  const [includeLink, setIncludeLink] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const library = useCampaignTemplatesAllQuery({ module, channel: 'LinkedIn', status: 'Active' }, { refetchOnMountOrArgChange: true });
  const templates = (library.currentData ?? []).filter(t => t.Module === module && t.Channel === 'LinkedIn' && t.Status === 'Active');
  const mappedId = campaign.template_mappings?.LinkedIn ?? campaign.Channel_Templates?.LinkedIn;

  useEffect(() => {
    if (templateId || !mappedId || !templates.length) return;
    const found = templates.find(t => t.id === mappedId);
    if (found) {
      setTemplateId(String(found.id));
      setMessage(found.Body_Template || '');
    }
  }, [mappedId, templateId, templates]);

  const [sendSalesLi, salesLiState] = useSendCampaignLinkedInMutation();
  const [sendPartnerLi, partnerLiState] = useSendRecruitmentLinkedInMutation();
  const sending = salesLiState.isLoading || partnerLiState.isLoading;

  async function handleSaveCredentials(e: React.FormEvent) {
    e.preventDefault();
    if (!clientIdInput.trim()) return toast.error('Enter Client ID');
    if (!liConfig.data?.has_token && !tokenInput.trim()) return toast.error('Enter Access Token');
    try {
      await saveConfig({
        client_id: clientIdInput.trim(),
        ...(clientSecretInput.trim() ? { client_secret: clientSecretInput.trim() } : {}),
        ...(tokenInput.trim() ? { token: tokenInput.trim() } : {}),
        ...(refreshTokenInput.trim() ? { refresh_token: refreshTokenInput.trim() } : {}),
        ...(authorUrnInput.trim() ? { author_urn: authorUrnInput.trim() } : {}),
        ...(accountEmailInput.trim() ? { account_email: accountEmailInput.trim() } : {}),
      }).unwrap();
      setClientSecretInput('');
      setTokenInput('');
      setRefreshTokenInput('');
      toast.success('LinkedIn credentials saved');
    } catch (err) {
      const msg = (err as { data?: { Error?: string } })?.data?.Error || 'Could not save LinkedIn credentials';
      toast.error(msg);
    }
  }

  async function handleTestConnection() {
    try {
      const res = await testConnection({ action: 'verify' }).unwrap();
      toast.success(`Connected: ${res.name || res.email || res.author_urn || 'LinkedIn'}`);
    } catch (err) {
      const msg = (err as { data?: { Error?: string } })?.data?.Error || 'LinkedIn connection test failed';
      toast.error(msg);
    }
  }

  async function handlePublish() {
    setConfirmOpen(false);
    try {
      const common = {
        message: message.trim(),
        title: campaign.Campaign_Name,
        include_link: includeLink,
        ...(authorUrnInput.trim() ? { author_urn: authorUrnInput.trim() } : {}),
        register_base_url: window.location.origin,
      };
      const res = partner
        ? await sendPartnerLi({ ...common, Recruitment_Campaign_ID: campaign.Recruitment_Campaign_ID }).unwrap()
        : await sendSalesLi({ ...common, id: campaign.id }).unwrap();
      toast.success(`Published to LinkedIn (Post ID: ${res.post_id})`);
      close();
    } catch (err) {
      const msg = (err as { data?: { Error?: string } })?.data?.Error || 'Could not publish LinkedIn post';
      toast.error(msg);
    }
  }

  const selectedTemplate = templates.find(t => String(t.id) === templateId);

  return (
    <section className="@container min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm text-slate-800 shadow-2xs">
      <header className="flex items-center justify-between gap-2 bg-[#f3eafa] px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Linkedin className="h-4 w-4 text-sky-700" />
            <h2 className="text-base font-semibold tracking-tight text-slate-900">Publish LinkedIn Campaign</h2>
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
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${liConfig.data?.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
            {liConfig.data?.configured ? 'Configured' : 'Not configured'}
          </span>
          {(liConfig.data?.account_email || liConfig.data?.author_urn) && (
            <span className="font-mono text-[11px] text-slate-500">
              {liConfig.data.account_email || liConfig.data.author_urn}
            </span>
          )}
        </div>
        <Link
          href="/integrations/third-party-connectors?tab=configuration"
          className="inline-flex items-center gap-1 font-medium text-[#6222cc] hover:underline"
        >
          Manage in Integration Management <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {settingsOpen && (
        <form onSubmit={handleSaveCredentials} className="space-y-3 border-b border-purple-100 bg-[#fbfaff] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6222cc]">LinkedIn OAuth 2.0 Credentials</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${liConfig.data?.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {liConfig.data?.configured ? 'Configured' : 'Not configured'}
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-slate-700">Client ID (API Key)
              <Input value={clientIdInput} onChange={e => setClientIdInput(e.target.value)} placeholder="LinkedIn app client ID" className="h-8 bg-white text-xs font-mono" />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">Client Secret {liConfig.data?.client_secret_masked ? `(Saved: ${liConfig.data.client_secret_masked})` : ''}
              <div className="flex gap-1">
                <Input type={showSecret ? 'text' : 'password'} value={clientSecretInput} onChange={e => setClientSecretInput(e.target.value)}
                  placeholder={liConfig.data?.has_client_secret ? 'Leave blank to keep saved' : 'Paste Client Secret'} className="h-8 bg-white text-xs font-mono" />
                <Button type="button" size="sm" variant="outline" className={secondary} onClick={() => setShowSecret(s => !s)}>
                  {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </label>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-slate-700">Author URN (optional)
              <Input value={authorUrnInput} onChange={e => setAuthorUrnInput(e.target.value)} placeholder="urn:li:person:... or urn:li:organization:..." className="h-8 bg-white text-xs font-mono" />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">Account Email
              <Input value={accountEmailInput} onChange={e => setAccountEmailInput(e.target.value)} placeholder="admin@example.com" className="h-8 bg-white text-xs" />
            </label>
          </div>
          <label className="block space-y-1 text-xs font-medium text-slate-700">Access Token {liConfig.data?.token_masked ? `(Saved: ${liConfig.data.token_masked})` : ''}
            <div className="flex gap-1.5">
              <Input type={showToken ? 'text' : 'password'} value={tokenInput} onChange={e => setTokenInput(e.target.value)}
                placeholder={liConfig.data?.has_token ? 'Leave blank to keep saved token' : 'Paste LinkedIn Access Token'} className="h-8 bg-white text-xs font-mono" />
              <Button type="button" size="sm" variant="outline" className={secondary} onClick={() => setShowToken(s => !s)}>
                {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </label>
          <label className="block space-y-1 text-xs font-medium text-slate-700">Refresh Token {liConfig.data?.refresh_token_masked ? `(Saved: ${liConfig.data.refresh_token_masked})` : ''}
            <Input type="password" value={refreshTokenInput} onChange={e => setRefreshTokenInput(e.target.value)}
              placeholder={liConfig.data?.has_refresh_token ? 'Leave blank to keep saved refresh token' : 'Paste LinkedIn Refresh Token (optional)'} className="h-8 bg-white text-xs font-mono" />
          </label>
          <div className="flex flex-wrap justify-between gap-2">
            <Button type="button" size="sm" variant="outline" className={secondary} disabled={testingConnection.isLoading || !liConfig.data?.has_token} onClick={handleTestConnection}>
              <ShieldCheck className="h-3.5 w-3.5" /> {testingConnection.isLoading ? 'Verifying...' : 'Test Connection'}
            </Button>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" className={secondary} onClick={() => setSettingsOpen(false)}>Close</Button>
              <Button type="submit" size="sm" className={primary} disabled={savingConfig.isLoading}>
                {savingConfig.isLoading ? 'Saving...' : 'Save Credentials'}
              </Button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-4 p-4">
        <label className="block space-y-1 text-xs font-semibold text-slate-700">LinkedIn template
          <select value={templateId} onChange={e => {
            const next = e.target.value;
            setTemplateId(next);
            const found = templates.find(t => String(t.id) === next);
            if (found) setMessage(found.Body_Template || '');
          }} className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-normal">
            <option value="">Select LinkedIn template (optional)</option>
            {templates.map(t => <option key={t.id} value={t.id}>{t.Template_Name}</option>)}
          </select>
        </label>

        <label className="block space-y-1 text-xs font-semibold text-slate-700">Post Commentary
          <textarea rows={6} value={displayFields(message)} onChange={e => setMessage(storeFields(e.target.value))}
            placeholder="Write your LinkedIn campaign post... Supports [Campaign name], [Registration link]"
            className="block w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs font-normal focus:outline-[#6222cc]" />
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
          <input type="checkbox" checked={includeLink} onChange={e => setIncludeLink(e.target.checked)} className="accent-[#6222cc]" />
          <span>Attach campaign registration link card to LinkedIn post</span>
        </label>

        {previewOpen && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <TemplatePreviewCard template={{
              Template_Name: selectedTemplate?.Template_Name || campaign.Campaign_Name,
              Channel: 'LinkedIn',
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
        <Button type="button" className={primary} disabled={sending || !message.trim()} onClick={() => setConfirmOpen(true)}>
          <Send className="h-3.5 w-3.5" /> {sending ? 'Publishing...' : 'Publish to LinkedIn'}
        </Button>
      </footer>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish post to LinkedIn?</AlertDialogTitle>
            <AlertDialogDescription>This will publish your campaign post publicly on LinkedIn using the configured account.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={secondary}>Cancel</AlertDialogCancel>
            <AlertDialogAction className={primary} onClick={handlePublish}>Publish now</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
