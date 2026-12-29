'use client';

import { resolveEmailLinks } from './emailLinks';
import { TemplateRequiredMark } from './TemplateRequiredMark';
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCheck,
  Copy,
  ExternalLink,
  Eye,
  Facebook,
  Globe,
  Heart,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  MessageSquare,
  Paperclip,
  Pencil,
  Play,
  Plus,
  Power,
  Repeat2,
  Search,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  X,
  Sparkles,
  Youtube,
} from 'lucide-react';
import { uploadMedia as uploadTemplateMedia } from './templateMedia';
import { useAttachmentLimitsQuery } from '@/service/api/campaignApi';
import { PartnerEmailBuilder } from './PartnerEmailBuilder';
import { configKey, draftKey } from './partnerEmailDesign';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { ActionTooltip } from './ActionTooltip';
import { cn } from '@/lib/utils';
import { emailBody, emailParts, ExistingEmail, TemplateMessageEditor } from './TemplateMessageEditor';
import { useConfirmDialog } from './ConfirmDialog';
import {
  CAMPAIGN_PAGE_SIZE,
  type CampaignTemplate,
  type CampaignTemplatePayload,
  type TemplateChannel,
  type TemplateModule,
  type TemplateStatus,
  useCampaignTemplatesAllQuery,
  useCampaignTemplatesQuery,
  useCreateCampaignTemplateMutation,
  useDeleteCampaignTemplateMutation,
  useDuplicateCampaignTemplateMutation,
  usePatchCampaignTemplateStatusMutation,
  useUpdateCampaignTemplateMutation,
} from '@/service/api/campaignApi';
import { useGetLeadsLookupsQuery } from '@/service/api/leadsApi';

import { DYNAMIC_VARIABLES, fieldNames, displayFields, storeFields, renderTemplateWithSample, extractTemplateVariables, validLink } from './templateFields';
export { DYNAMIC_VARIABLES, fieldNames, displayFields, storeFields, renderTemplateWithSample, extractTemplateVariables, validLink } from './templateFields';

export const TEMPLATE_CHANNEL_META: Record<TemplateChannel, { icon: React.ElementType; tone: string }> = {
  Email: { icon: Mail, tone: 'bg-purple-100 text-purple-700' },
  WhatsApp: { icon: MessageCircle, tone: 'bg-emerald-100 text-emerald-700' },
  Instagram: { icon: Instagram, tone: 'bg-pink-100 text-pink-700' },
  Facebook: { icon: Facebook, tone: 'bg-blue-100 text-blue-700' },
  LinkedIn: { icon: Linkedin, tone: 'bg-sky-100 text-sky-700' },
  YouTube: { icon: Youtube, tone: 'bg-rose-100 text-rose-700' },
};

function problemMessage(err: unknown, fallback: string) {
  const data = (err as { data?: Record<string, unknown> })?.data;
  if (data && typeof data === 'object') {
    if (typeof data.Error === 'string') return data.Error;
    if (typeof data.detail === 'string') return data.detail;
    const entries = Object.entries(data).map(([k, v]) => `${k}: ${String(v)}`);
    if (entries.length) return entries.join(' · ');
  }
  return fallback;
}

export function TemplatePreviewCard({
  template,
  fullWidth = false,
}: {
  template: {
    Template_Name?: string;
    Channel: TemplateChannel;
    Subject?: string | null;
    Body_Template: string;
    CTA_Label?: string;
    CTA_Url?: string;
    Media_Attachments?: { name: string; url: string }[];
    Channel_Metadata?: Record<string, string>;
  };
  fullWidth?: boolean;
}) {
  const chMeta = template.Channel_Metadata || {};
  const links = template.Channel === 'Email' ? resolveEmailLinks(template.Subject || '', template.Body_Template || '', chMeta) : null;
  const renderedSubject = renderTemplateWithSample(links?.subject ?? template.Subject ?? '');
  const renderedBody = renderTemplateWithSample(links?.body ?? template.Body_Template ?? '');
  const renderedCtaUrl = renderTemplateWithSample(template.CTA_Url === '{{action_url}}' ? '{{register_url}}' : template.CTA_Url || '');
  const media = (template.Media_Attachments || []).filter((m) => m.url?.trim() || m.name?.trim());
  const isHtmlEmail = template.Channel === 'Email' && /<[a-z][\s\S]*>/i.test(renderedBody);
  const emailPreviewHtml = isHtmlEmail
    ? (renderedBody.includes('</head>')
      ? renderedBody.replace('</head>', '<style>a{pointer-events:none!important;cursor:default!important}</style></head>')
      : '<style>a{pointer-events:none!important;cursor:default!important}</style>' + renderedBody)
    : renderedBody;
  const isImageMedia = (m: { name: string; url: string }) =>
    /^data:image\//i.test(m.url) ||
    /^blob:/i.test(m.url) ||
    /\.(png|jpe?g|gif|webp|svg|bmp)(\?.*)?$/i.test(m.url || m.name);
  const imageMedia = media.filter(isImageMedia);
  const fileMedia = media.filter((m) => !isImageMedia(m));
  const ctaLabel = renderTemplateWithSample(template.CTA_Label?.trim() ?? '');
  const bodyFallback = <span className="text-slate-400 italic">Enter template content to see live preview…</span>;

  const imageGallery = imageMedia.length > 0 && (
    <div className={cn('grid gap-2', imageMedia.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
      {imageMedia.map((m, idx) => (
        <div key={idx} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          <img src={m.url} alt={m.name || 'Template media'} className="w-full max-h-48 object-cover block" />
        </div>
      ))}
    </div>
  );

  const mediaChips = fileMedia.length > 0 && (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {fileMedia.map((m, idx) => (
        <span key={idx} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700">
          <Paperclip className="h-3 w-3 text-slate-400" /> {m.name || m.url}
        </span>
      ))}
    </div>
  );

  const renderChannelScreen = () => {
    if (template.Channel === 'WhatsApp') {
      return (
        <div className="bg-[#f4f1ea] text-xs">
          <div className="bg-[#075E54] text-white px-3.5 py-2.5 flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">
              <MessageCircle className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-[11px] truncate">{template.Template_Name || 'WhatsApp Business'}</div>
              <div className="text-[9px] text-emerald-100/80">Official Business Account</div>
            </div>
          </div>
          <div className="p-3">
            <div className="rounded-xl rounded-tl-none border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
              <div className="p-3 space-y-2">
                {imageGallery}
                {chMeta.header_text && (
                  <p className="font-bold text-slate-900">{renderTemplateWithSample(chMeta.header_text)}</p>
                )}
                <div className="whitespace-pre-wrap text-slate-700 leading-relaxed break-words">
                  {renderedBody || bodyFallback}
                </div>
                {mediaChips}
                {chMeta.footer_text && (
                  <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-100">{renderTemplateWithSample(chMeta.footer_text)}</p>
                )}
              </div>
              {ctaLabel && (
                <div title={renderedCtaUrl} className="border-t border-slate-100 bg-slate-50/70 py-2 px-3 text-center text-[11px] font-semibold text-[#008069] flex items-center justify-center gap-1.5">
                  <ExternalLink className="h-3 w-3" /> {ctaLabel}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (template.Channel === 'Instagram') {
      return (
        <div className="bg-white text-xs">
          <div className="border-b border-slate-100 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-6 w-6 rounded-full bg-pink-50 text-pink-600 border border-pink-100 flex items-center justify-center shrink-0">
                <Instagram className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 text-[11px] truncate">{template.Template_Name || 'Instagram'}</div>
                <div className="text-[9px] text-slate-400">Sponsored · {chMeta.media_type || 'Post'}</div>
              </div>
            </div>
          </div>
          {imageGallery && <div className="p-2 pb-0">{imageGallery}</div>}
          {ctaLabel && (
            <div title={renderedCtaUrl} className="mt-2 flex items-center justify-between px-3 py-2 bg-purple-50/70 border-y border-purple-100 text-[11px] font-semibold text-[#6222cc]">
              <span>{ctaLabel}</span>
              <ExternalLink className="h-3 w-3" />
            </div>
          )}
          <div className="p-3 space-y-2">
            <div className="flex items-center justify-between text-slate-700">
              <div className="flex items-center gap-3">
                <Heart className="h-4 w-4" />
                <MessageSquare className="h-4 w-4" />
                <Send className="h-4 w-4" />
              </div>
              <Bookmark className="h-4 w-4" />
            </div>
            <div className="whitespace-pre-wrap text-slate-700 leading-relaxed break-words">
              {renderedBody || bodyFallback}
            </div>
            {chMeta.hashtags && <p className="text-[11px] font-medium text-pink-700">{chMeta.hashtags}</p>}
            {mediaChips}
          </div>
        </div>
      );
    }

    if (template.Channel === 'Facebook') {
      return (
        <div className="bg-white text-xs">
          <div className="border-b border-slate-100 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-6 w-6 rounded-full bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center shrink-0">
                <Facebook className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 text-[11px] truncate">{template.Template_Name || 'Facebook'}</div>
                <div className="flex items-center gap-1 text-[9px] text-slate-400">
                  <span>Sponsored · {chMeta.media_type || 'Feed'}</span>
                  <Globe className="h-2.5 w-2.5" />
                </div>
              </div>
            </div>
          </div>
          <div className="p-3 space-y-2">
            <div className="whitespace-pre-wrap text-slate-700 leading-relaxed break-words">
              {renderedBody || bodyFallback}
            </div>
            {chMeta.hashtags && <p className="text-[11px] font-medium text-[#1877F2]">{chMeta.hashtags}</p>}
            {imageGallery}
            {mediaChips}
            {ctaLabel && (
              <div className="pt-1">
                <span title={renderedCtaUrl} className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1877F2] px-3 py-1.5 text-[11px] font-semibold text-white">
                  {ctaLabel} <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 border-t border-slate-100 py-2 text-center text-[10px] font-semibold text-slate-500">
            <span className="flex items-center justify-center gap-1"><ThumbsUp className="h-3 w-3" /> Like</span>
            <span className="flex items-center justify-center gap-1"><MessageSquare className="h-3 w-3" /> Comment</span>
            <span className="flex items-center justify-center gap-1"><Share2 className="h-3 w-3" /> Share</span>
          </div>
        </div>
      );
    }

    if (template.Channel === 'LinkedIn') {
      return (
        <div className="bg-white text-xs">
          <div className="border-b border-slate-100 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-6 w-6 rounded-md bg-[#0A66C2]/10 text-[#0A66C2] flex items-center justify-center shrink-0">
                <Linkedin className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 text-[11px] truncate">{template.Template_Name || 'LinkedIn'}</div>
                <div className="text-[9px] text-slate-400">Promoted</div>
              </div>
            </div>
          </div>
          <div className="p-3 space-y-2">
            {chMeta.headline && <p className="font-bold text-slate-900 text-[12px]">{renderTemplateWithSample(chMeta.headline)}</p>}
            <div className="whitespace-pre-wrap text-slate-700 leading-relaxed break-words">
              {renderedBody || bodyFallback}
            </div>
            {chMeta.hashtags && <p className="text-[11px] font-medium text-[#0A66C2]">{chMeta.hashtags}</p>}
            {imageGallery}
            {mediaChips}
            {ctaLabel && (
              <div className="pt-1">
                <span title={renderedCtaUrl} className="inline-flex items-center gap-1.5 rounded-full border border-[#0A66C2] px-3.5 py-1 text-[11px] font-semibold text-[#0A66C2]">
                  {ctaLabel} <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-4 border-t border-slate-100 py-2 text-center text-[10px] font-semibold text-slate-500">
            <span className="flex items-center justify-center gap-1"><ThumbsUp className="h-3 w-3" /> Like</span>
            <span className="flex items-center justify-center gap-1"><MessageSquare className="h-3 w-3" /> Comment</span>
            <span className="flex items-center justify-center gap-1"><Repeat2 className="h-3 w-3" /> Repost</span>
            <span className="flex items-center justify-center gap-1"><Send className="h-3 w-3" /> Send</span>
          </div>
        </div>
      );
    }

    if (template.Channel === 'YouTube') {
      return (
        <div className="bg-white text-xs">
          <div className="bg-slate-900 text-white px-3 py-2.5 flex items-center gap-2">
            <span className="h-6 w-8 rounded-md bg-[#FF0000] flex items-center justify-center shrink-0">
              <Play className="h-3.5 w-3.5 fill-white text-white ml-0.5" />
            </span>
            <span className="font-semibold text-[11px] truncate">
              {chMeta.video_title ? renderTemplateWithSample(chMeta.video_title) : template.Template_Name || 'YouTube Video'}
            </span>
          </div>
          {imageGallery && <div className="p-2 pb-0">{imageGallery}</div>}
          <div className="p-3 space-y-2">
            <div className="whitespace-pre-wrap text-slate-700 leading-relaxed break-words">
              {renderedBody || bodyFallback}
            </div>
            {chMeta.video_tags && <p className="text-[11px] text-slate-500">Tags: {chMeta.video_tags}</p>}
            {mediaChips}
            {ctaLabel && (
              <div className="pt-1">
                <span title={renderedCtaUrl} className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#6222cc] px-3 py-1.5 text-[11px] font-semibold text-white">
                  {ctaLabel} <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white text-xs">
        <div className="bg-slate-50 border-b border-slate-200/80 px-3 py-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 min-w-0 truncate">
              <Mail className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
              <span className="truncate text-[11px]">{renderedSubject || template.Template_Name || 'Email Subject'}</span>
            </div>
            <span className="text-[9px] font-semibold text-[#6222cc] bg-purple-100/80 px-2 py-0.5 rounded-full shrink-0">Email</span>
          </div>
          {chMeta.preheader && (
            <p className="text-[10px] text-slate-500 truncate">{renderTemplateWithSample(chMeta.preheader)}</p>
          )}
        </div>
        <div className="p-3 space-y-2.5">
          {imageGallery}
          {isHtmlEmail ? (
            <iframe
              srcDoc={emailPreviewHtml}
              sandbox=""
              title="Email HTML Preview"
              className="w-full h-[420px] rounded-lg border border-slate-200 bg-white"
            />
          ) : (
            <div className="whitespace-pre-wrap text-slate-700 leading-relaxed break-words">
              {renderedBody || bodyFallback}
            </div>
          )}
          {mediaChips}
          {!isHtmlEmail && ctaLabel && (
            <div className="pt-1">
              <span title={renderedCtaUrl} className="w-full inline-block text-center rounded-md bg-[#6222cc] px-3.5 py-2 text-[11px] font-semibold text-white">
                {ctaLabel}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={cn('mx-auto w-full bg-white overflow-hidden', fullWidth ? 'rounded-none border-0 shadow-none' : 'max-w-[360px] rounded-xl border border-slate-200 shadow-xs')}>
      {renderChannelScreen()}
    </div>
  );
}

interface TemplateFormState {
  Template_Name: string;
  Channel: TemplateChannel;
  Category: string;
  Subject: string;
  Body_Template: string;
  CTA_Label: string;
  CTA_Url: string;
  Status: TemplateStatus;
  Media_Attachments: { name: string; url: string }[];
  Channel_Metadata: Record<string, string>;
}

export function useTemplateGuard() {
  const dirtyRef = useRef(false);
  const confirm = useConfirmDialog();
  const guardLeave = (action: () => void) => {
    if (!dirtyRef.current) return action();
    confirm.ask({
      title: 'Discard unsaved changes?',
      description: 'Discard your unsaved template changes?',
      confirmLabel: 'Discard',
      onConfirm: action,
    });
  };
  return { dirtyRef, guardLeave, guardDialog: confirm.dialog };
}

type PanelProps = {
  dirtyRef?: React.RefObject<boolean>;
  module: TemplateModule;
  mode: 'create' | 'edit' | 'view' | 'preview';
  template?: CampaignTemplate | null;
  defaultChannel?: TemplateChannel;
  lockChannel?: boolean;
  onClose: () => void;
  onSaved?: (saved: CampaignTemplate) => void;
};

const primaryAction = 'bg-[#6222cc] text-white hover:bg-[#521cb0] focus-visible:ring-purple-200';
const secondaryAction = 'border-purple-200 bg-white text-[#6222cc] hover:bg-purple-50 hover:text-[#521cb0] focus-visible:ring-purple-200';

function Preview({ template }: { template: TemplateFormState | CampaignTemplate }) {
  const [mobile, setMobile] = useState(false);
  return <div className="min-w-0 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">Message preview</h3>
      <div className="flex rounded-lg border border-purple-200 bg-white p-1">
        {['Desktop', 'Mobile'].map((label, index) => <button key={label} type="button"
          aria-pressed={mobile === Boolean(index)} onClick={() => setMobile(Boolean(index))}
          className="rounded-md px-3 py-1 text-sm text-[#6222cc] hover:bg-purple-50 aria-pressed:bg-[#6222cc] aria-pressed:text-white">{label}</button>)}
      </div>
    </div>
    {mobile ? (
      <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[30px] border border-slate-200/90 bg-white shadow-xl">
        <div className="flex h-7 items-center justify-center border-b border-slate-200/70 bg-slate-100/90">
          <span className="h-1 w-14 rounded-full bg-slate-800" />
        </div>
        {template.Channel === 'Email' && (
          <div className="space-y-0.5 border-b border-slate-100 bg-white px-4 py-2.5 text-left">
            <p className="text-[11px] text-slate-500">From: Pegatto</p>
            <p className="truncate text-xs font-semibold text-slate-900">{renderTemplateWithSample(template.Subject || '') || 'Email subject'}</p>
            <p className="text-[11px] text-slate-500">To: Recipient</p>
          </div>
        )}
        <TemplatePreviewCard template={template} fullWidth />
        <div className="flex h-5 items-center justify-center border-t border-slate-100 bg-white">
          <span className="h-1 w-16 rounded-full bg-slate-300" />
        </div>
      </div>
    ) : (
      <div className="mx-auto w-full max-w-[720px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <TemplatePreviewCard template={template} fullWidth />
      </div>
    )}
    <p className="text-xs text-slate-500">Names and campaign details are examples. Saving does not send a message.</p>
  </div>;
}

export function TemplateSidePanel(props: PanelProps) {
  const { module, mode, template, onClose } = props;
  const readOnly = mode === 'view' || mode === 'preview';
  const lookup = useGetLeadsLookupsQuery();
  const [source, setSource] = useState<CampaignTemplate | null | undefined>(template ?? undefined);
  const [preview, setPreview] = useState<CampaignTemplate | null>(null);
  const { growth, defaults } = lookup.data ?? {};
  const channels = ((growth?.template_channels ?? []) as TemplateChannel[]).filter((ch) => ch !== 'WhatsApp') as TemplateChannel[];
  const categories = growth?.template_categories ?? [];
  const statuses = (growth?.template_statuses ?? []) as TemplateStatus[];
  const [chosen, setChosen] = useState<TemplateChannel>();
  const defaultCh = props.defaultChannel && props.defaultChannel !== 'WhatsApp' ? props.defaultChannel : undefined;
  const lookupDefaultCh = defaults?.template_channels && defaults.template_channels !== 'WhatsApp'
    ? (defaults.template_channels as TemplateChannel)
    : undefined;
  const channel = template?.Channel ?? chosen ?? defaultCh ?? lookupDefaultCh ?? channels[0];
  const choosing = mode === 'create' && source === undefined;
  const library = useCampaignTemplatesAllQuery({ module, channel, status: 'Active' },
    { skip: !choosing || !channel, refetchOnMountOrArgChange: true });
  const choices = (library.currentData ?? []).filter(t =>
    t.Module === module && t.Channel === channel && t.Status === 'Active');
  if (readOnly && template) return <div className="space-y-4 rounded-xl border bg-white p-5">
    <div className="flex items-center justify-between"><h2 className="font-semibold">{template.Template_Name}</h2>
      <Button type="button" variant="outline" className={secondaryAction} onClick={onClose}>Close</Button>
    </div>
    {mode === 'view' && <dl className="grid grid-cols-2 gap-3 text-sm">
      {Object.entries({ Channel: template.Channel, Status: template.Status, 'Button text': template.CTA_Label,
        Destination: template.CTA_Url, ...template.Channel_Metadata }).filter(([key]) => ![configKey, draftKey].includes(key)).map(([key, value]) => value &&
        <div key={key}><dt className="text-slate-500">{key}</dt><dd className="break-words">{displayFields(value)}</dd></div>)}
    </dl>}
    <Preview template={template} />
  </div>;
  if (!lookup.data || !channels.length || !statuses.length || !channels.includes(channel)) {
    return <div className="space-y-3 rounded-xl border bg-white p-6">
      <p>{lookup.isFetching ? 'Loading template options...' : 'Template options are unavailable. Check the channel and status settings.'}</p>
      <Button type="button" variant="outline" className={secondaryAction} onClick={onClose}>Cancel</Button>
      <Button type="button" className={primaryAction} disabled={lookup.isFetching} onClick={() => lookup.refetch()}>Retry</Button>
    </div>;
  }
  if (!readOnly && channel === 'Email')
    return <PartnerEmailBuilder {...props} channels={channels} categories={categories} category={defaults?.template_categories ?? categories[0] ?? 'General'}
      chooseChannel={setChosen} choices={choices} libraryError={library.isError} retry={() => library.refetch()} />;
  if (choosing) return <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-lg">
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/70 bg-gradient-to-r from-[#f6f3ff] via-[#faf8ff] to-white px-6 py-5">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <button type="button" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:border-purple-200 hover:text-[#6222cc]" onClick={onClose}>
            <ArrowLeft size={14} aria-hidden="true" />Back
          </button>
          <span className="inline-flex items-center rounded-full border border-purple-200/80 bg-white px-3 py-0.5 text-[11px] font-semibold text-[#6222cc] shadow-2xs">Step 1 of 3</span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Choose a starting point</h2>
        <p className="text-xs text-slate-500">Start fresh or copy an active {module === 'campaign' ? 'campaign' : 'partner recruitment'} template. The original stays unchanged.</p>
      </div>
      <Button type="button" variant="outline" className={secondaryAction + ' rounded-xl'} onClick={onClose}>Cancel</Button>
    </div>
    <div className="space-y-6 p-6">
    {preview ? <>
      <h3 className="text-base font-semibold text-slate-900">{preview.Template_Name}</h3>
      <Preview template={preview} />
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" className={secondaryAction + ' rounded-xl'} onClick={() => setPreview(null)}>Back to templates</Button>
        <Button type="button" className={primaryAction + ' rounded-xl'} onClick={() => setSource(preview)}>Use template</Button>
      </div>
    </> : <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-[#fbfaff] p-3.5">
        <label className="flex items-center gap-3 text-xs font-semibold text-slate-700">Channel<TemplateRequiredMark />
          <select aria-required="true" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 focus:border-[#6222cc] focus:outline-none" disabled={props.lockChannel} value={channel}
            onChange={e => setChosen(e.target.value as TemplateChannel)}>
            {channels.map(ch => <option key={ch}>{ch}</option>)}
          </select>
        </label>
        <Button type="button" className={primaryAction + ' h-10 rounded-xl px-4'} onClick={() => setSource(null)}><Plus size={16} />Start from scratch</Button>
      </div>
      {library.isError ? <div role="alert">Could not load saved templates. <button type="button" className="text-[#6222cc] underline" onClick={() => library.refetch()}>Retry</button></div>
        : !library.currentData ? <p className="text-sm text-slate-500">Loading templates...</p>
        : !choices.length ? <p className="rounded-2xl border border-dashed border-slate-200 bg-[#f8f9fc] p-10 text-center text-sm text-slate-500">No active {channel} templates yet. Start from scratch to create one.</p>
        : <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
          {choices.map(t => <article key={t.id} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md">
            <h3 className="font-semibold text-slate-900 break-words">{t.Template_Name}</h3>
            <div className="pointer-events-none max-h-72 flex-1 overflow-hidden rounded-xl border border-slate-100" inert>
              <TemplatePreviewCard template={t} />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" className={secondaryAction + ' rounded-xl'} onClick={() => setPreview(t)}>Preview</Button>
              <Button type="button" className={primaryAction + ' rounded-xl'} onClick={() => setSource(t)}>Use template</Button>
            </div>
          </article>)}
        </div>}
    </>}
    </div>
  </section>;
  return <TemplateBuilder {...props} source={source ?? null} channel={source?.Channel ?? channel}
    categories={categories} statuses={statuses} category={defaults?.template_categories ?? categories[0] ?? 'General'}
    status={(defaults?.template_statuses ?? statuses[0]) as TemplateStatus}
    goBack={() => { setSource(undefined); setPreview(null); }} />;
}

function TemplateBuilder({ module, mode, dirtyRef, source, channel, categories, statuses, category, status, onClose, onSaved, goBack, lockChannel }: PanelProps & {
  source: CampaignTemplate | null; channel: TemplateChannel; categories: string[]; statuses: TemplateStatus[];
  category: string; status: TemplateStatus; goBack: () => void;
}) {
  const [initial] = useState(() => emailParts(channel === 'Email' ? source?.Body_Template ?? '' : ''));
  const [banner, setBanner] = useState(initial.banner);
  const [review, setReview] = useState(false);
  const [error, setError] = useState('');
  const [draft, setForm] = useState<TemplateFormState>(() => ({
    Template_Name: mode === 'edit' ? source?.Template_Name ?? '' : '',
    Channel: channel, Category: source?.Category && categories.includes(source.Category) ? source.Category : category,
    Status: mode === 'edit' && source && statuses.includes(source.Status) ? source.Status : status,
    Subject: source?.Subject ?? '', Body_Template: channel === 'Email' ? initial.message : source?.Body_Template ?? '',
    CTA_Label: source?.CTA_Label ?? '', CTA_Url: source?.CTA_Url ?? '',
    Media_Attachments: source?.Media_Attachments ?? [], Channel_Metadata: source?.Channel_Metadata ?? {},
  }));
  const [original] = useState(draft);

  const email = channel === 'Email';
  const link = draft.CTA_Url.trim();
  const form = email && !initial.legacy ? {
    ...draft, Body_Template: emailBody(draft.Body_Template, banner, draft.CTA_Label, validLink(link) || link === '{{register_url}}' ? link : ''),
  } : draft;
  const [createTemplate, createState] = useCreateCampaignTemplateMutation();
  const [updateTemplate, updateState] = useUpdateCampaignTemplateMutation();
  const busy = createState.isLoading || updateState.isLoading;
  const [mediaName, setMediaName] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [readingFile, setReadingFile] = useState(false);
  const limits = useAttachmentLimitsQuery(undefined, { refetchOnMountOrArgChange: true });
  const confirm = useConfirmDialog();
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const dirty = original !== draft || initial.banner !== banner || Boolean(mediaName || mediaUrl || readingFile);
  useEffect(() => {
    if (!dirtyRef) return;
    dirtyRef.current = dirty;
    return () => { dirtyRef.current = false; };
  }, [dirty, dirtyRef]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  function leave(action: () => void) {
    if (!dirty) return action();
    confirm.ask({
      title: 'Discard unsaved changes?',
      description: 'Discard your unsaved changes?',
      confirmLabel: 'Discard',
      onConfirm: action,
    });
  }

  function uploadMedia(file?: File) {
    if (!limits.data) return;
    uploadTemplateMedia(file, form.Media_Attachments, setReadingFile, attachment =>
      setForm(prev => ({ ...prev, Media_Attachments: [...prev.Media_Attachments, attachment] })), limits.data);
  }

  function addMedia() {
    if (!validLink(mediaUrl.trim())) return toast.error("Enter an HTTP or HTTPS media URL");
    setForm((prev) => ({
      ...prev,
      Media_Attachments: [
        ...prev.Media_Attachments,
        { name: mediaName.trim() || mediaUrl.trim(), url: mediaUrl.trim() || mediaName.trim() },
      ],
    }));
    setMediaName('');
    setMediaUrl('');
  }

  function setMeta(key: string, value: string) {
    setForm((prev) => ({
      ...prev,
      Channel_Metadata: { ...prev.Channel_Metadata, [key]: value },
    }));
  }

  function readBanner(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 700000) {
      return toast.error('Choose a PNG, JPEG or WebP image up to 700 KB.');
    }
    setReadingFile(true);
    const reader = new FileReader();
    reader.onloadend = () => setReadingFile(false);
    reader.onerror = () => toast.error('Could not read banner image');
    reader.onload = () => setBanner(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function proceed() {
    if (busy || readingFile) return;
    if (!form.Template_Name.trim()) return setError('Give this template a name.');
    if (email && !form.Subject.trim()) return setError('Enter an email subject.');
    if (!(email ? draft.Body_Template.replace(/<[^>]*>/g, '').replaceAll('&nbsp;', ' ') : draft.Body_Template).trim() && !initial.legacy) {
      return setError('Write a message before reviewing.');
    }
    if (!initial.legacy && link && link !== '{{register_url}}' && !validLink(link)) return setError('Enter a full website link starting with https://');
    if (!initial.legacy && Boolean(link) !== Boolean(form.CTA_Label.trim())) return setError('Provide both button text and a destination, or leave both blank.');
    if (mediaUrl.trim() || mediaName.trim()) return setError('Add your attachment link or clear the attachment fields.');
    setError('');
    if (!review) { setReview(true); return; }
    const payload: CampaignTemplatePayload = {
      ...form, Module: module, Template_Name: form.Template_Name.trim(),
      Subject: email ? form.Subject.trim() : null,
      Dynamic_Variables: extractTemplateVariables(email ? form.Subject : '', form.Body_Template,
        form.CTA_Label, link, ...Object.values(form.Channel_Metadata)),
      CTA_Label: form.CTA_Label.trim(), CTA_Url: link,
    };
    try {
      const saved = mode === 'edit' && source
        ? await updateTemplate({ ...payload, id: source.id }).unwrap()
        : await createTemplate(payload).unwrap();
      toast.success(mode === 'edit' ? 'Template updated' : 'Template created');
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(problemMessage(err, 'Could not save template. Your changes are still here.'));
    }
  }

  const labelClass = 'block space-y-1.5 text-xs font-semibold text-slate-700';
  const selectClass = 'block h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 focus:border-[#6222cc] focus:outline-none focus:ring-2 focus:ring-purple-100';
  return <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-sm shadow-lg">
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 bg-gradient-to-r from-[#f6f3ff] via-[#faf8ff] to-white px-6 py-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          {mode === 'create' && <button type="button" disabled={busy || readingFile}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:border-purple-200 hover:text-[#6222cc]"
            onClick={() => leave(onClose)}>
            <ArrowLeft size={14} aria-hidden="true" />Back
          </button>}
          <span className="inline-flex items-center rounded-full border border-purple-200/80 bg-white px-3 py-0.5 text-[11px] font-semibold text-[#6222cc] shadow-2xs">
            {mode === 'create' ? (review ? 'Step 3 of 3' : 'Step 2 of 3') : 'Edit template'} · {channel}
          </span>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">{review ? 'Review and save' : 'Customize your message'}</h2>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className={secondaryAction + ' rounded-xl'} disabled={busy} onClick={() => leave(onClose)}>Cancel</Button>
        {review ? <Button type="button" variant="outline" className={secondaryAction + ' rounded-xl'} disabled={busy} onClick={() => { setReview(false); setError(''); }}>Back to editor</Button>
          : mode === 'create' && <Button type="button" variant="outline" className={secondaryAction + ' rounded-xl'} onClick={() => leave(goBack)}>Change template</Button>}
        <Button type="button" className={primaryAction + ' rounded-xl px-5'} onClick={proceed} disabled={busy || readingFile}>
          {busy ? 'Saving...' : readingFile ? 'Reading file...' : review ? 'Save Template' : 'Review message'}
        </Button>
      </div>
    </div>
    {error && <p role="alert" className="bg-red-50 px-6 py-3 text-red-800">{error}</p>}
    {review ? <div className="mx-auto max-w-4xl space-y-5 p-6">
      <div><h3 className="text-lg font-semibold text-slate-900">{form.Template_Name}</h3>
        <p className="text-xs text-slate-500">{form.Status}</p></div>
      <Preview template={form} />
    </div> : <div className={cn('grid min-w-0', !lockChannel && 'lg:grid-cols-2')}>
      <fieldset disabled={readingFile || busy} className="min-w-0 space-y-5 p-6 [&_input]:rounded-xl [&_input:focus-visible]:border-[#6222cc] [&_input:focus-visible]:ring-purple-100 [&_textarea]:rounded-xl [&_textarea:focus-visible]:border-[#6222cc] [&_textarea:focus-visible]:ring-purple-100">
        <label className={labelClass}>Template name<TemplateRequiredMark />
          <Input aria-required="true" maxLength={200} value={draft.Template_Name} placeholder="Give your template a name"
            onChange={e => setForm({ ...draft, Template_Name: e.target.value })} />
        </label>
        <label className={labelClass}>Status<TemplateRequiredMark />
          <select aria-required="true" className={selectClass} value={draft.Status} onChange={e => setForm({ ...draft, Status: e.target.value as TemplateStatus })}>
            {statuses.map(item => <option key={item}>{item}</option>)}
          </select>
        </label>
        {email && <label className={labelClass}>Email subject<TemplateRequiredMark />
          <Input aria-required="true" maxLength={300} value={displayFields(draft.Subject)} placeholder="What should recipients see in their inbox?"
            onChange={e => setForm({ ...draft, Subject: storeFields(e.target.value) })} />
        </label>}
        {email && !initial.legacy && <div className="space-y-2">
          <label className={labelClass}>Banner image (optional)
            <input className="block w-full text-xs file:mr-2 file:rounded file:bg-purple-50 file:p-2 file:text-[#6222cc]"
              type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { readBanner(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {banner && <button type="button" className="text-[#6222cc] underline" onClick={() => setBanner('')}>Remove banner</button>}
        </div>}
        <div className="space-y-2">
          <h3 className="font-medium">Message<TemplateRequiredMark /></h3>
          {initial.legacy ? <ExistingEmail body={draft.Body_Template} display={displayFields} encode={storeFields}
            onChange={Body_Template => setForm(prev => ({ ...prev, Body_Template }))} />
            : email ? <TemplateMessageEditor initial={displayFields(draft.Body_Template)} fields={Object.values(fieldNames)}
                onChange={html => setForm(prev => ({ ...prev, Body_Template: storeFields(html) }))} />
            : <>
              <select className={selectClass} aria-label="Personalize" value="" onChange={e => {
                const input = messageRef.current;
                if (!input) return;
                const start = input.selectionStart;
                const text = displayFields(e.target.value);
                setForm({ ...draft, Body_Template: storeFields(input.value.slice(0, start) + text + input.value.slice(input.selectionEnd)) });
                requestAnimationFrame(() => { input.focus(); input.setSelectionRange(start + text.length, start + text.length); });
              }}>
                <option value="" disabled>Personalize</option>
                {DYNAMIC_VARIABLES.map(v => <option key={v} value={v}>{fieldNames[v]}</option>)}
              </select>
              <Textarea aria-required="true" aria-label="Message" ref={messageRef} rows={6} placeholder="Write your template message" value={displayFields(draft.Body_Template)}
                onChange={e => setForm({ ...draft, Body_Template: storeFields(e.target.value) })} />
            </>}
        </div>
        {!initial.legacy && <div className="space-y-3">
          <label className={labelClass}>Button text{link && <TemplateRequiredMark />}
            <Input aria-required={!!link} value={displayFields(draft.CTA_Label)} placeholder="Optional" onChange={e => setForm({ ...draft, CTA_Label: storeFields(e.target.value) })} />
          </label>
          <label className={labelClass}>Where the button goes{draft.CTA_Label.trim() && <TemplateRequiredMark />}
            <Input aria-required={!!draft.CTA_Label.trim()} value={draft.CTA_Url} placeholder="https://..."
              onChange={e => setForm({ ...draft, CTA_Url: e.target.value })} />
          </label>
          <button type="button" className="text-xs text-[#6222cc] underline" onClick={() => setForm({ ...draft, CTA_Url: '{{register_url}}' })}>Use campaign registration link</button>
        </div>}
        <details className="rounded-xl border border-slate-200 bg-white open:border-purple-200">
        <summary className="cursor-pointer px-3 py-2 font-semibold text-slate-700 hover:text-[#6222cc]">
          Attachments and more options
          {form.Media_Attachments.length > 0 && <span className="ml-2 text-[#6222cc]">({form.Media_Attachments.length})</span>}
        </summary>
        <div className="space-y-3 px-3 pb-3 pt-1">
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 block">Media / Attachments</label>
            <label className="block text-[11px] text-slate-600">
              Upload PDF, PNG or JPEG {limits.data ? `(${limits.data.file_mb} MB each, ${limits.data.total_mb} MB total)` : limits.isError ? '— limits unavailable' : '…'}
              <input disabled={!limits.data} type="file" accept="application/pdf,image/png,image/jpeg" className="block w-full py-1.5 file:text-[#6222cc]"
                onChange={e => { uploadMedia(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
              <div className="flex flex-wrap gap-1.5">
                <Input
                  value={mediaName}
                  onChange={(e) => setMediaName(e.target.value)}
                  placeholder="Label (e.g. Brochure.pdf)"
                  className="h-8 flex-1 min-w-[120px] text-xs bg-white"
                />
                <Input
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="HTTP/HTTPS URL"
                  className="h-8 flex-1 min-w-[140px] text-xs bg-white"
                />
                <Button type="button" size="sm" variant="outline" onClick={addMedia} className={secondaryAction}>
                  Add
                </Button>
              </div>
            {form.Media_Attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.Media_Attachments.map((m, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700">
                    {m.name || m.url}
                      <button aria-label="Remove attachment"
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            Media_Attachments: prev.Media_Attachments.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {form.Channel === 'WhatsApp' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 block">WhatsApp Header</span>
                <Input  value={displayFields(form.Channel_Metadata.header_text ?? '')} onChange={(e) => setMeta('header_text', storeFields(e.target.value))} placeholder="e.g. Hello!" className="h-8 text-xs bg-white" />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 block">WhatsApp Footer</span>
                <Input  value={form.Channel_Metadata.footer_text ?? ''} onChange={(e) => setMeta('footer_text', e.target.value)} placeholder="e.g. Reply STOP to opt out" className="h-8 text-xs bg-white" />
              </label>
            </div>
          )}
          {(form.Channel === 'Instagram' || form.Channel === 'Facebook') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 block">{form.Channel === 'Instagram' ? 'Format' : 'Post Type'}</span>
                <Input  value={form.Channel_Metadata.media_type ?? ''} onChange={(e) => setMeta('media_type', e.target.value)} placeholder={form.Channel === 'Instagram' ? 'Reel' : 'Sponsored Post'} className="h-8 text-xs bg-white" />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 block">Hashtags</span>
                <Input  value={form.Channel_Metadata.hashtags ?? ''} onChange={(e) => setMeta('hashtags', e.target.value)} placeholder="#Pegatto #Growth" className="h-8 text-xs bg-white" />
              </label>
            </div>
          )}
          {form.Channel === 'LinkedIn' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 block">Post Headline</span>
                <Input  value={form.Channel_Metadata.headline ?? ''} onChange={(e) => setMeta('headline', e.target.value)} placeholder="e.g. Become a Pegatto Partner" className="h-8 text-xs bg-white" />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 block">Hashtags</span>
                <Input  value={form.Channel_Metadata.hashtags ?? ''} onChange={(e) => setMeta('hashtags', e.target.value)} placeholder="#B2B #SaaS" className="h-8 text-xs bg-white" />
              </label>
            </div>
          )}
          {form.Channel === 'YouTube' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 block">Video Title</span>
                <Input  value={form.Channel_Metadata.video_title ?? ''} onChange={(e) => setMeta('video_title', e.target.value)} placeholder="e.g. Product overview" className="h-8 text-xs bg-white" />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700 block">Video Tags</span>
                <Input  value={form.Channel_Metadata.video_tags ?? ''} onChange={(e) => setMeta('video_tags', e.target.value)} placeholder="crm, partner, webinar" className="h-8 text-xs bg-white" />
              </label>
            </div>
          )}
        </div>
      </details>
      </fieldset>
      <aside className="min-w-0 bg-slate-50 p-5"><div className="sticky top-5"><Preview template={form} /></div></aside>
    </div>}
    {confirm.dialog}
  </section>;
}

export function CampaignTemplatesPanel({ module, dirtyRef }: Pick<PanelProps, 'module' | 'dirtyRef'>) {
  const lookups = useGetLeadsLookupsQuery().data?.growth;
  const templateChannels = (lookups?.template_channels ?? []).filter((ch) => ch !== 'WhatsApp');
  const templateStatuses = Array.from(new Set([...(lookups?.template_statuses ?? []), 'Draft']));
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [channel, setChannel] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [panel, setPanel] = useState<{
    mode: 'create' | 'edit' | 'view' | 'preview';
    template?: CampaignTemplate | null;
  } | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<CampaignTemplate | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const listQuery = useCampaignTemplatesQuery(
    {
      module,
      page,
      search: debouncedSearch || undefined,
      channel: channel || undefined,
      status: statusFilter || undefined,
    },
    { refetchOnMountOrArgChange: true }
  );

  const [duplicateTemplate, duplicateState] = useDuplicateCampaignTemplateMutation();
  const [patchStatus, statusState] = usePatchCampaignTemplateStatusMutation();
  const [deleteTemplate, deleteState] = useDeleteCampaignTemplateMutation();

  const rows = listQuery.currentData?.results ?? [];
  const count = listQuery.currentData?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(count / CAMPAIGN_PAGE_SIZE));
  const busy = duplicateState.isLoading || statusState.isLoading || deleteState.isLoading;

  async function handleDuplicate(t: CampaignTemplate) {
    try {
      await duplicateTemplate(t.id).unwrap();
      toast.success(`Duplicated "${t.Template_Name}"`);
    } catch (err) {
      toast.error(problemMessage(err, 'Could not duplicate template'));
    }
  }

  async function handleToggleStatus(t: CampaignTemplate) {
    const nextStatus: TemplateStatus = t.Status === 'Active' ? 'Inactive' : 'Active';
    try {
      await patchStatus({ id: t.id, Status: nextStatus }).unwrap();
      toast.success(`Template ${nextStatus === 'Active' ? 'activated' : 'deactivated'}`);
    } catch (err) {
      toast.error(problemMessage(err, 'Could not update template status'));
    }
  }

  async function handleDelete(t: CampaignTemplate) {
    try {
      await deleteTemplate(t.id).unwrap();
      toast.success('Template deleted');
      if (panel?.template?.id === t.id) setPanel(null);
      setRecordToDelete(null);
    } catch (err) {
      toast.error(problemMessage(err, 'Could not delete template'));
    }
  }

  if (panel?.mode === 'create' || panel?.mode === 'edit') {
    return <TemplateSidePanel dirtyRef={dirtyRef} key={panel.template?.id ?? 'create'} module={module} mode={panel.mode}
      template={panel.template} onClose={() => setPanel(null)} />;
  }

  return (
    <div className={cn(panel ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3 min-w-0', panel && 'hidden lg:block lg:col-span-7')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            <div className="relative min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates by ID or name…"
                className="pl-8 h-9 text-xs bg-slate-50/70"
              />
            </div>
            <select
              aria-label="Filter by channel"
              value={channel}
              onChange={(e) => { setChannel(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Channels</option>
              {templateChannels.map((ch) => (
                <option key={ch} value={ch}>{ch}</option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Statuses</option>
              {templateStatuses.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setPanel({ mode: 'create', template: null })}
            className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" /> Create Template
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-2">Template ID</th>
                <th className="py-2.5 px-2">Template Name</th>
                <th className="py-2.5 px-2">Channel</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2">Created Date</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(listQuery.isError || listQuery.isFetching || !rows.length) && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-slate-500" role="status">
                    {listQuery.isError ? 'Could not load templates.' : listQuery.isFetching ? 'Loading templates…' : 'No templates found.'}
                  </td>
                </tr>
              )}
              {!listQuery.isError && rows.map((t) => {
                const chMeta = TEMPLATE_CHANNEL_META[t.Channel] ?? TEMPLATE_CHANNEL_META.Email;
                const Icon = chMeta.icon;
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-2 font-mono text-[11px] text-slate-600 whitespace-nowrap">{t.Template_Id}</td>
                    <td className="py-3 px-2 font-semibold text-slate-900">{t.Template_Name}</td>
                    <td className="py-3 px-2">
                      <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', chMeta.tone)}>
                        <Icon className="h-3 w-3" /> {t.Channel}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <span className={cn(
                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                        t.Status === 'Active' ? 'bg-emerald-50 text-emerald-700' : t.Status === 'Draft' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'
                      )}>
                        {t.Status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-600 whitespace-nowrap">
                      {t.Created_Date ? new Date(t.Created_Date).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <ActionTooltip label="View Template">
                          <button type="button" aria-label="View template" onClick={() => setPanel({ mode: 'view', template: t })} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer">
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </ActionTooltip>
                        <ActionTooltip label="Edit Template">
                          <button type="button" aria-label="Edit template" onClick={() => setPanel({ mode: 'edit', template: t })} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </ActionTooltip>
                        <ActionTooltip label="Preview Template">
                          <button type="button" aria-label="Preview template" onClick={() => setPanel({ mode: 'preview', template: t })} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer">
                            <Sparkles className="h-3.5 w-3.5" />
                          </button>
                        </ActionTooltip>
                        <ActionTooltip label="Duplicate Template">
                          <button type="button" aria-label="Duplicate template" disabled={busy} onClick={() => handleDuplicate(t)} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer">
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </ActionTooltip>
                        {t.Status !== 'Draft' && <ActionTooltip label={t.Status === 'Active' ? 'Deactivate Template' : 'Activate Template'}>
                          <button
                            type="button"
                            aria-label={t.Status === 'Active' ? 'Deactivate template' : 'Activate template'}
                            disabled={busy} onClick={() => handleToggleStatus(t)}
                            className={cn('p-1 cursor-pointer', t.Status === 'Active' ? 'text-emerald-600 hover:text-amber-600' : 'text-slate-400 hover:text-emerald-600')}
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        </ActionTooltip>}
                        <ActionTooltip label="Delete Template">
                          <button type="button" aria-label="Delete template" disabled={busy} onClick={() => setRecordToDelete(t)} className="p-1 text-slate-500 hover:text-red-700 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </ActionTooltip>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span>Showing {rows.length ? (page - 1) * CAMPAIGN_PAGE_SIZE + 1 : 0}–{(page - 1) * CAMPAIGN_PAGE_SIZE + rows.length} of {count}</span>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="outline" disabled={page <= 1 || listQuery.isFetching} onClick={() => setPage((p) => p - 1)} className="h-8 text-xs">
              Previous
            </Button>
            <span>Page {page} of {totalPages}</span>
            <Button type="button" size="sm" variant="outline" disabled={page >= totalPages || listQuery.isFetching} onClick={() => setPage((p) => p + 1)} className="h-8 text-xs">
              Next
            </Button>
          </div>
        </div>
      </div>

      {panel && (
        <div className="lg:col-span-5">
          <TemplateSidePanel
            key={`${panel.mode}-${panel.template?.id ?? 'new'}`}
            module={module}
            mode={panel.mode}
            template={panel.template}
            onClose={() => setPanel(null)}
          />
        </div>
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(recordToDelete)}
        onClose={() => setRecordToDelete(null)}
        onConfirm={() => { if (recordToDelete) void handleDelete(recordToDelete); }}
        loading={deleteState.isLoading}
        title="Delete Template"
        description={recordToDelete ? `Are you sure you want to delete template "${recordToDelete.Template_Name}"?` : undefined}
      />
    </div>
  );
}
