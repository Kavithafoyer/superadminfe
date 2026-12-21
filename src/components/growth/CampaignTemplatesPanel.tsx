'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Eye,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Power,
  Search,
  Sparkles,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { ActionTooltip } from './ActionTooltip';
import { cn } from '@/lib/utils';
import {
  CAMPAIGN_PAGE_SIZE,
  type CampaignTemplate,
  type CampaignTemplatePayload,
  type TemplateChannel,
  type TemplateModule,
  type TemplateStatus,
  useCampaignTemplatesQuery,
  useCreateCampaignTemplateMutation,
  useDeleteCampaignTemplateMutation,
  useDuplicateCampaignTemplateMutation,
  usePatchCampaignTemplateStatusMutation,
  useUpdateCampaignTemplateMutation,
} from '@/service/api/campaignApi';

export const TEMPLATE_CHANNELS: TemplateChannel[] = [
  'Email',
  'WhatsApp',
  'Instagram',
  'Facebook',
  'LinkedIn',
  'YouTube',
];

export const TEMPLATE_CATEGORIES = [
  'Promotional',
  'Onboarding',
  'Follow-up',
  'Announcement',
  'Event / Webinar',
  'Partner Invite',
  'Newsletter',
];

export const DYNAMIC_VARIABLES = [
  '{{name}}',
  '{{company_name}}',
  '{{partner_name}}',
  '{{campaign_name}}',
  '{{product_name}}',
  '{{start_date}}',
  '{{end_date}}',
  '{{register_url}}',
] as const;

const SAMPLE_CONTEXT: Record<string, string> = {
  name: 'Aarav Sharma',
  company_name: 'Acme Technologies',
  partner_name: 'Apex Cloud Partners',
  campaign_name: 'Q1 Growth Drive',
  product_name: 'Pegatto CRM',
  start_date: '2027-01-10',
  end_date: '2027-03-31',
  register_url: 'https://app.pegatto.com/campaign-register?campaign=CMP-101',
};

export const TEMPLATE_CHANNEL_META: Record<TemplateChannel, { icon: React.ElementType; tone: string }> = {
  Email: { icon: Mail, tone: 'bg-purple-100 text-purple-700' },
  WhatsApp: { icon: MessageCircle, tone: 'bg-emerald-100 text-emerald-700' },
  Instagram: { icon: Instagram, tone: 'bg-pink-100 text-pink-700' },
  Facebook: { icon: Facebook, tone: 'bg-blue-100 text-blue-700' },
  LinkedIn: { icon: Linkedin, tone: 'bg-sky-100 text-sky-700' },
  YouTube: { icon: Youtube, tone: 'bg-rose-100 text-rose-700' },
};

export function renderTemplateWithSample(text: string): string {
  return (text || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key: string) =>
    SAMPLE_CONTEXT[key] ?? match
  );
}

export function extractTemplateVariables(subject: string, body: string, ctaUrl: string): string[] {
  const found = new Set<string>();
  const combined = `${subject}\n${body}\n${ctaUrl}`;
  for (const v of DYNAMIC_VARIABLES) {
    if (combined.includes(v)) found.add(v);
  }
  return Array.from(found);
}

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
}) {
  const meta = TEMPLATE_CHANNEL_META[template.Channel] ?? TEMPLATE_CHANNEL_META.Email;
  const Icon = meta.icon;
  const renderedSubject = renderTemplateWithSample(template.Subject || '');
  const renderedBody = renderTemplateWithSample(template.Body_Template || '');
  const renderedCtaUrl = renderTemplateWithSample(template.CTA_Url || '{{register_url}}');
  const chMeta = template.Channel_Metadata || {};
  const media = (template.Media_Attachments || []).filter((m) => m.url?.trim() || m.name?.trim());

  return (
    <div className="rounded-xl border border-purple-200/80 bg-slate-50/70 p-3.5 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn('h-6 w-6 rounded-full flex items-center justify-center shrink-0', meta.tone)}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          <span className="font-bold text-slate-900 truncate">{template.Template_Name || 'Live Preview'}</span>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#6222cc] bg-purple-100/80 px-2 py-0.5 rounded-full">
          {template.Channel}
        </span>
      </div>

      {template.Channel === 'Email' && renderedSubject && (
        <div className="text-slate-800">
          <span className="text-[11px] font-semibold text-slate-500">Subject: </span>
          <span className="font-semibold">{renderedSubject}</span>
        </div>
      )}

      {template.Channel === 'Email' && chMeta.preheader && (
        <p className="text-[11px] italic text-slate-500">{renderTemplateWithSample(chMeta.preheader)}</p>
      )}

      {template.Channel === 'WhatsApp' && chMeta.header_text && (
        <p className="font-bold text-slate-900">{renderTemplateWithSample(chMeta.header_text)}</p>
      )}

      {template.Channel === 'LinkedIn' && chMeta.headline && (
        <p className="font-bold text-slate-900">{renderTemplateWithSample(chMeta.headline)}</p>
      )}

      {template.Channel === 'YouTube' && chMeta.video_title && (
        <p className="font-bold text-slate-900">{renderTemplateWithSample(chMeta.video_title)}</p>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-3 whitespace-pre-wrap text-slate-700 leading-relaxed break-words">
        {renderedBody || <span className="text-slate-400 italic">Enter template content to see live preview…</span>}
      </div>

      {template.Channel === 'WhatsApp' && chMeta.footer_text && (
        <p className="text-[11px] text-slate-500">{renderTemplateWithSample(chMeta.footer_text)}</p>
      )}

      {(template.Channel === 'Instagram' || template.Channel === 'Facebook' || template.Channel === 'LinkedIn') && chMeta.hashtags && (
        <p className="text-[11px] font-medium text-[#6222cc]">{chMeta.hashtags}</p>
      )}

      {template.Channel === 'YouTube' && chMeta.video_tags && (
        <p className="text-[11px] text-slate-500">Tags: {chMeta.video_tags}</p>
      )}

      {media.length > 0 && (
        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-slate-600">Media / Attachments</div>
          <div className="flex flex-wrap gap-1.5">
            {media.map((m, idx) => (
              <span key={idx} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700">
                {m.name || m.url}
              </span>
            ))}
          </div>
        </div>
      )}

      {template.CTA_Label?.trim() && (
        <div className="pt-1">
          <span
            title={renderedCtaUrl}
            className="inline-block rounded-md bg-[#6222cc] px-3.5 py-1.5 text-[11px] font-semibold text-white"
          >
            {template.CTA_Label}
          </span>
        </div>
      )}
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

const emptyTemplateForm = (defaultChannel: TemplateChannel = 'Email'): TemplateFormState => ({
  Template_Name: '',
  Channel: defaultChannel,
  Category: 'Promotional',
  Subject: '',
  Body_Template: '',
  CTA_Label: 'Register Now',
  CTA_Url: '{{register_url}}',
  Status: 'Active',
  Media_Attachments: [],
  Channel_Metadata: {},
});

export function TemplateSidePanel({
  module,
  mode,
  template,
  defaultChannel = 'Email',
  lockChannel = false,
  onClose,
  onSaved,
}: {
  module: TemplateModule;
  mode: 'create' | 'edit' | 'view' | 'preview';
  template?: CampaignTemplate | null;
  defaultChannel?: TemplateChannel;
  lockChannel?: boolean;
  onClose: () => void;
  onSaved?: (saved: CampaignTemplate) => void;
}) {
  const [form, setForm] = useState<TemplateFormState>(() =>
    template
      ? {
          Template_Name: template.Template_Name ?? '',
          Channel: template.Channel ?? defaultChannel,
          Category: template.Category ?? 'Promotional',
          Subject: template.Subject ?? '',
          Body_Template: template.Body_Template ?? '',
          CTA_Label: template.CTA_Label ?? '',
          CTA_Url: template.CTA_Url ?? '{{register_url}}',
          Status: template.Status ?? 'Active',
          Media_Attachments: Array.isArray(template.Media_Attachments) ? template.Media_Attachments : [],
          Channel_Metadata: template.Channel_Metadata ?? {},
        }
      : emptyTemplateForm(defaultChannel)
  );
  const [mediaName, setMediaName] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [activeField, setActiveField] = useState<'subject' | 'body'>('body');
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const subjectRef = useRef<HTMLInputElement | null>(null);

  const [createTemplate, createState] = useCreateCampaignTemplateMutation();
  const [updateTemplate, updateState] = useUpdateCampaignTemplateMutation();
  const busy = createState.isLoading || updateState.isLoading;
  const readOnly = mode === 'view' || mode === 'preview';

  function insertVariable(variable: string) {
    if (readOnly) return;
    if (activeField === 'subject' && form.Channel === 'Email') {
      const el = subjectRef.current;
      const start = el?.selectionStart ?? form.Subject.length;
      const end = el?.selectionEnd ?? form.Subject.length;
      const next = form.Subject.slice(0, start) + variable + form.Subject.slice(end);
      setForm((prev) => ({ ...prev, Subject: next }));
      return;
    }
    const el = bodyRef.current;
    const start = el?.selectionStart ?? form.Body_Template.length;
    const end = el?.selectionEnd ?? form.Body_Template.length;
    const next = form.Body_Template.slice(0, start) + variable + form.Body_Template.slice(end);
    setForm((prev) => ({ ...prev, Body_Template: next }));
  }

  function uploadMedia(file?: File) {
    if (!file) return;
    const used = form.Media_Attachments.reduce((total, item) =>
      total + (item.url.startsWith('data:') ? Math.floor(item.url.split(',')[1].replace(/=+$/, '').length * 3 / 4) : 0), 0);
    if (used + file.size > 1048576) return toast.error('Attachments must total 1 MB or less');
    const reader = new FileReader();
    reader.onerror = () => toast.error('Could not read attachment');
    reader.onload = () => {
      const url = String(reader.result);
      setForm(prev => ({ ...prev, Media_Attachments: [...prev.Media_Attachments, { name: file.name, url }] }));
    };
    reader.readAsDataURL(file);
  }

  function addMedia() {
    if (!/^https?:\/\/[^/\s]+/i.test(mediaUrl.trim())) return toast.error("Enter an HTTP or HTTPS media URL");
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (readOnly) return;
    if (!form.Template_Name.trim()) return toast.error('Template Name is required');
    if (form.Channel === 'Email' && !form.Subject.trim()) return toast.error('Subject is required for Email templates');
    if (!form.Body_Template.trim()) return toast.error('Template Content is required');

    const payload: CampaignTemplatePayload = {
      Module: module,
      Template_Name: form.Template_Name.trim(),
      Channel: form.Channel,
      Category: form.Category.trim() || 'Promotional',
      Subject: form.Channel === 'Email' ? form.Subject.trim() : null,
      Body_Template: form.Body_Template,
      Dynamic_Variables: extractTemplateVariables(form.Subject, form.Body_Template, form.CTA_Url),
      Media_Attachments: form.Media_Attachments,
      CTA_Label: form.CTA_Label.trim(),
      CTA_Url: form.CTA_Url.trim(),
      Channel_Metadata: form.Channel_Metadata,
      Status: form.Status,
    };

    try {
      const saved = mode === 'edit' && template
        ? await updateTemplate({ ...payload, id: template.id }).unwrap()
        : await createTemplate(payload).unwrap();
      toast.success(mode === 'edit' ? 'Template updated' : 'Template created');
      onSaved?.(saved);
      onClose();
    } catch (err) {
      toast.error(problemMessage(err, 'Could not save template'));
    }
  }

  const title =
    mode === 'create'
      ? 'Create Template'
      : mode === 'edit'
      ? 'Edit Template'
      : mode === 'preview'
      ? 'Template Preview'
      : 'View Template';

  return (
    <div className="bg-white rounded-2xl border border-purple-200 shadow-2xs overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900">{title}</h2>
          <p className="text-[11px] text-slate-500 truncate">
            {template ? `${template.Template_Id} · ${form.Channel}` : `Module: ${module === 'campaign' ? 'Campaign Management' : 'Partner Recruitment'}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close template panel"
          className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 max-h-[78vh] overflow-y-auto space-y-4 text-xs">
        {mode === 'preview' ? (
          <>
            <TemplatePreviewCard template={form} />
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button type="button" size="sm" variant="outline" onClick={onClose} className="border-purple-200 text-[#6222cc]">
                Close
              </Button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Template Name *</label>
              <Input
                required
                disabled={readOnly}
                maxLength={200}
                value={form.Template_Name}
                onChange={(e) => setForm({ ...form, Template_Name: e.target.value })}
                placeholder="e.g. Partner Welcome Email"
                className="h-9 text-xs bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Channel *</label>
                <select
                  disabled={readOnly || lockChannel}
                  value={form.Channel}
                  onChange={(e) => setForm({ ...form, Channel: e.target.value as TemplateChannel })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]"
                >
                  {TEMPLATE_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>{ch}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Template Category</label>
                <select
                  disabled={readOnly}
                  value={form.Category}
                  onChange={(e) => setForm({ ...form, Category: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]"
                >
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Status</label>
                <select
                  disabled={readOnly}
                  value={form.Status}
                  onChange={(e) => setForm({ ...form, Status: e.target.value as TemplateStatus })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            {form.Channel === 'Email' && (
              <>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Subject *</label>
                  <Input
                    ref={subjectRef}
                    required
                    disabled={readOnly}
                    maxLength={300}
                    onFocus={() => setActiveField('subject')}
                    value={form.Subject}
                    onChange={(e) => setForm({ ...form, Subject: e.target.value })}
                    placeholder="e.g. Join {{campaign_name}} — Exclusive Offer"
                    className="h-9 text-xs bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Email Preheader (Optional)</label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.preheader ?? ''}
                    onChange={(e) => setMeta('preheader', e.target.value)}
                    placeholder="Short summary shown in inbox preview"
                    className="h-8 text-xs bg-white"
                  />
                </div>
              </>
            )}

            {form.Channel === 'WhatsApp' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">WhatsApp Header</label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.header_text ?? ''}
                    onChange={(e) => setMeta('header_text', e.target.value)}
                    placeholder="e.g. Hello {{name}}!"
                    className="h-8 text-xs bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">WhatsApp Footer</label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.footer_text ?? ''}
                    onChange={(e) => setMeta('footer_text', e.target.value)}
                    placeholder="e.g. Reply STOP to opt out"
                    className="h-8 text-xs bg-white"
                  />
                </div>
              </div>
            )}

            {(form.Channel === 'Instagram' || form.Channel === 'Facebook') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">
                    {form.Channel === 'Instagram' ? 'Format (Post / Reel / Story)' : 'Post Type (Feed / Ad / Event)'}
                  </label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.media_type ?? ''}
                    onChange={(e) => setMeta('media_type', e.target.value)}
                    placeholder={form.Channel === 'Instagram' ? 'Reel' : 'Sponsored Post'}
                    className="h-8 text-xs bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Hashtags</label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.hashtags ?? ''}
                    onChange={(e) => setMeta('hashtags', e.target.value)}
                    placeholder="#Pegatto #Growth"
                    className="h-8 text-xs bg-white"
                  />
                </div>
              </div>
            )}

            {form.Channel === 'LinkedIn' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Post Headline</label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.headline ?? ''}
                    onChange={(e) => setMeta('headline', e.target.value)}
                    placeholder="e.g. Become a Pegatto Partner"
                    className="h-8 text-xs bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Hashtags</label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.hashtags ?? ''}
                    onChange={(e) => setMeta('hashtags', e.target.value)}
                    placeholder="#B2B #SaaS"
                    className="h-8 text-xs bg-white"
                  />
                </div>
              </div>
            )}

            {form.Channel === 'YouTube' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Video Title</label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.video_title ?? ''}
                    onChange={(e) => setMeta('video_title', e.target.value)}
                    placeholder="e.g. {{campaign_name}} Overview"
                    className="h-8 text-xs bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Video Tags</label>
                  <Input
                    disabled={readOnly}
                    value={form.Channel_Metadata.video_tags ?? ''}
                    onChange={(e) => setMeta('video_tags', e.target.value)}
                    placeholder="crm, partner, webinar"
                    className="h-8 text-xs bg-white"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Template Content *</label>
              <Textarea
                ref={bodyRef}
                required
                disabled={readOnly}
                rows={4}
                onFocus={() => setActiveField('body')}
                value={form.Body_Template}
                onChange={(e) => setForm({ ...form, Body_Template: e.target.value })}
                placeholder="Write your template message using dynamic variables like {{name}} and {{register_url}}"
                className="text-xs bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                <Sparkles className="h-3.5 w-3.5 text-[#6222cc]" />
                Dynamic Variables (click to insert)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DYNAMIC_VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={readOnly}
                    onClick={() => insertVariable(v)}
                    className="rounded-md border border-purple-200 bg-purple-50/70 px-2 py-0.5 text-[11px] font-mono text-[#6222cc] hover:bg-purple-100 disabled:opacity-50 cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">CTA Button Label</label>
                <Input
                  disabled={readOnly}
                  value={form.CTA_Label}
                  onChange={(e) => setForm({ ...form, CTA_Label: e.target.value })}
                  placeholder="Register Now"
                  className="h-8 text-xs bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">CTA URL</label>
                <Input
                  disabled={readOnly}
                  value={form.CTA_Url}
                  onChange={(e) => setForm({ ...form, CTA_Url: e.target.value })}
                  placeholder="{{register_url}}"
                  className="h-8 text-xs bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 block">Media / Attachments</label>
              {!readOnly && <label className="block text-xs text-slate-600">
                Upload PDF, PNG or JPEG (1 MB total)
                <input type="file" accept="application/pdf,image/png,image/jpeg" className="block w-full py-2 file:text-purple-700"
                  onChange={e => { uploadMedia(e.target.files?.[0]); e.target.value = ''; }} />
              </label>}
              {!readOnly && (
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
                    placeholder="URL or file path"
                    className="h-8 flex-1 min-w-[140px] text-xs bg-white"
                  />
                  <Button type="button" size="sm" variant="outline" onClick={addMedia} className="h-8 text-xs border-purple-200 text-[#6222cc]">
                    Add
                  </Button>
                </div>
              )}
              {form.Media_Attachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.Media_Attachments.map((m, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700">
                      {m.name || m.url}
                      {!readOnly && (
                        <button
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
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="font-semibold text-slate-700">Live Preview</div>
              <TemplatePreviewCard template={form} />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={onClose} className="border-purple-200 text-[#6222cc]">
                {readOnly ? 'Close' : 'Cancel'}
              </Button>
              {!readOnly && (
                <Button type="submit" disabled={busy} size="sm" className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                  {busy ? 'Saving…' : 'Save Template'}
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function CampaignTemplatesPanel({ module }: { module: TemplateModule }) {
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

  return (
    <div className={cn(panel ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', panel && 'lg:col-span-7')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates by ID, name, category…"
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
              {TEMPLATE_CHANNELS.map((ch) => (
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
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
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
                <th className="py-2.5 px-2">Category</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2">Created Date</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(listQuery.isError || listQuery.isFetching || !rows.length) && (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-slate-500" role="status">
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
                    <td className="py-3 px-2 text-slate-700">{t.Category || '—'}</td>
                    <td className="py-3 px-2">
                      <span className={cn(
                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                        t.Status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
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
                        <ActionTooltip label={t.Status === 'Active' ? 'Deactivate Template' : 'Activate Template'}>
                          <button
                            type="button"
                            aria-label={t.Status === 'Active' ? 'Deactivate template' : 'Activate template'}
                            disabled={busy}
                            onClick={() => handleToggleStatus(t)}
                            className={cn('p-1 cursor-pointer', t.Status === 'Active' ? 'text-emerald-600 hover:text-amber-600' : 'text-slate-400 hover:text-emerald-600')}
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        </ActionTooltip>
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
