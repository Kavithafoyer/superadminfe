'use client';

import React, { useEffect, useState } from 'react';
import { Eye, Linkedin, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  type Campaign, useCampaignTemplatesAllQuery,
  useSendCampaignLinkedInMutation,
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

  const selectedTemplate = templates.find(t => String(t.id) === templateId);

  async function handlePublish() {
    setConfirmOpen(false);
    try {
      const common = {
        message: message.trim(),
        title: selectedTemplate?.CTA_Label?.trim() || selectedTemplate?.Channel_Metadata?.headline?.trim() || campaign.Campaign_Name,
        include_link: includeLink,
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
          <Button type="button" size="sm" variant="outline" className={secondary} onClick={close}>Cancel</Button>
        </div>
      </header>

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
