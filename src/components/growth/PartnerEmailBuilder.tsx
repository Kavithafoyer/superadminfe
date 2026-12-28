'use client';

import { resolveEmailLinks } from './emailLinks';
import { TemplateRequiredMark } from './TemplateRequiredMark';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Undo2, Redo2, Monitor, Smartphone, Eye, Upload, Mail, LayoutTemplate, Palette, Code2, Paperclip } from 'lucide-react';
import { z } from 'zod';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { getTenantName } from '@/service/tenant';
import { type CampaignTemplate, type CampaignTemplatePayload, type TemplateChannel, type TemplateModule,
  useCreateCampaignTemplateMutation, useUpdateCampaignTemplateMutation, useTestPartnerTemplateMutation } from '@/service/api/campaignApi';
import { uploadMedia } from './templateMedia';
import { useAttachmentLimitsQuery } from '@/service/api/campaignApi';
import { useConfirmDialog } from './ConfirmDialog';
import { ExistingEmail } from './TemplateMessageEditor';
import { BlockCanvas, Personalize, insertField } from './PartnerEmailCanvas';
import { block, type Design, blockError, configKey, designSchema, draftKey,
  importBlocks, preset, renderDesign, savedDesign, startersFor, label } from './partnerEmailDesign';
import { displayFields, extractTemplateVariables, renderTemplateWithSample, storeFields, validLink } from './templateFields';

const documentSchema = z.object({
  name: z.string(), category: z.string(), subject: z.string(), preheader: z.string(),
  design: designSchema, raw: z.string().nullable(),
  media: z.array(z.object({ name: z.string(), url: z.string(), type: z.string().optional() })),
  metadata: z.record(z.string(), z.string()), active: z.boolean(),
  cta: z.string(), url: z.string(),
});
type Email = z.infer<typeof documentSchema>;
type Props = {
  module: TemplateModule; template?: CampaignTemplate | null; channels: TemplateChannel[]; categories: string[]; category: string;
  chooseChannel: (channel: TemplateChannel) => void; lockChannel?: boolean; choices: CampaignTemplate[];
  libraryError: boolean; retry: () => void; dirtyRef?: React.RefObject<boolean>;
  onClose: () => void; onSaved?: (saved: CampaignTemplate) => void;
};
const button = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-purple-50 hover:text-[#6222cc] aria-pressed:bg-purple-50 aria-pressed:text-[#6222cc] disabled:opacity-40 focus-visible:outline-[#6222cc]';
const outlineBtn = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-purple-200 hover:bg-purple-50/50 hover:text-[#6222cc] disabled:opacity-40 focus-visible:outline-[#6222cc]';
const modeTab = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600 transition-all hover:text-slate-900 aria-pressed:bg-white aria-pressed:text-[#6222cc] aria-pressed:shadow-xs disabled:opacity-40';
const primary = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#6222cc] px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#521cb0] disabled:opacity-50';
const select = 'h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 focus:border-[#6222cc] focus:outline-none';

function openEmail(category: string, source?: CampaignTemplate | null): Email {
  const metadata = { ...source?.Channel_Metadata };
  delete metadata[configKey];
  delete metadata[draftKey];
  const body = source?.Body_Template || '';
  const plain = !/<[a-z!]/i.test(body);
  const blank: Design = { version: 1, brand: 'Purple', blocks: [] };
  const design = source ? savedDesign(source) ?? (plain ? { ...blank, blocks: [block('text', 'Purple', body)] } : null) : blank;
  if (source && plain && design && source.CTA_Label) design.blocks.push({ ...block('button',design.brand,source.CTA_Label), url: source.CTA_Url?.replace(/{{\s*action_url\s*}}/g, '{{register_url}}') || '' });
  return { name: source?.Template_Name || '', category: source?.Category || category,
    subject: source?.Subject || '', preheader: metadata.preheader || '',
    design: design ?? blank, raw: design ? null : body, metadata,
    active: source?.Status !== 'Inactive' || source?.Channel_Metadata?.[draftKey] === 'true',
    cta: source?.CTA_Label || '', url: source?.CTA_Url || '', media: source?.Media_Attachments ?? [] };
}

function recoveryKey(module: TemplateModule, id?: number) {
  return JSON.stringify(['partner-email-v1', module, getTenantName(), localStorage.getItem('DBName'),
    localStorage.getItem('UserId') || localStorage.getItem('Username'), id ?? 'new']);
}

function Sample({ html, mobile, small = false, frameTitle }: { html: string; mobile?: boolean; small?: boolean; frameTitle?: string }) {
  const sample = renderTemplateWithSample(html);
  // Allow scrolling inside a gallery card without navigating its iframe.
  const source = small ? sample.replace('</head>', '<style>a{pointer-events:none}</style></head>').replace(/<a href=/g, '<a tabindex="-1" href=') : sample;
  return <iframe sandbox="" referrerPolicy="no-referrer" title={frameTitle ?? (small ? 'Design sample' : 'Email preview')}
    tabIndex={0} srcDoc={source}
    className={'mx-auto block w-full bg-white ' + (small ? 'h-72 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-500' : mobile ? 'h-[580px] max-w-[348px]' : 'h-[580px] max-w-[760px]')} />;
}

function EmailPreviewFrame({ subject, preheader, html, mobile, onClose }: {
  subject: string; preheader?: string; html: string; mobile: boolean; onClose?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6222cc]">Live Preview · {mobile ? 'Mobile (360px)' : 'Desktop'}</span>
          <p className="truncate text-xs font-semibold text-slate-900">{subject || 'Email subject preview'}</p>
          {preheader && <p className="truncate text-[11px] text-slate-400">{preheader}</p>}
        </div>
        {onClose && <button type="button" className={outlineBtn} onClick={onClose}>Back to editor</button>}
      </div>
      <div className="rounded-xl bg-[#eef1f6] p-3 sm:p-4">
        {mobile ? (
          <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[30px] border border-slate-200/90 bg-white shadow-xl">
            <div className="flex h-7 items-center justify-center border-b border-slate-200/70 bg-slate-100/90">
              <span className="h-1 w-14 rounded-full bg-slate-800" />
            </div>
            <div className="space-y-0.5 border-b border-slate-100 bg-white px-4 py-2.5 text-left">
              <p className="text-[11px] text-slate-500">From: Pegatto</p>
              <p className="truncate text-xs font-semibold text-slate-900">{subject || 'Email subject preview'}</p>
              <p className="text-[11px] text-slate-500">To: Recipient</p>
            </div>
            <Sample html={html} mobile />
            <div className="flex h-5 items-center justify-center border-t border-slate-100 bg-white">
              <span className="h-1 w-16 rounded-full bg-slate-300" />
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
            <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
              <span className="ml-2 text-[11px] font-medium text-slate-400">Inbox message preview</span>
            </div>
            <Sample html={html} />
          </div>
        )}
      </div>
    </div>
  );
}

export function PartnerEmailBuilder({ module, template, channels, categories, category, chooseChannel, lockChannel,
  choices, libraryError, retry, dirtyRef, onClose, onSaved }: Props) {
  const [initial] = useState(() => openEmail(category, template));
  const [layoutKey, resetLayout] = useState(0);
  const [history, setHistory] = useState({ past: [] as Email[], current: initial, future: [] as Email[] });
  const { past, current: doc, future } = history;
  const [recovery, recover] = useState<Email | null>(null);
  const [sync, setSync] = useState('');
  const [mode, setMode] = useState<'visual'|'gallery'|'code'>('visual');
  const [mobile, setMobile] = useState(false);
  const [preview, setPreview] = useState(false);
  const [selected, selectBlock] = useState('');
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const limits = useAttachmentLimitsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [testing, setTesting] = useState(false);
  const [to, setTo] = useState('');
  const [link, setLink] = useState('');
  const confirm = useConfirmDialog();
  const subjectRef = useRef<HTMLInputElement>(null);
  const [create, creating] = useCreateCampaignTemplateMutation();
  const [update, updating] = useUpdateCampaignTemplateMutation();
  const [sendTest, sending] = useTestPartnerTemplateMutation();
  const busy = creating.isLoading || updating.isLoading || reading || sending.isLoading;
  const dirty = doc !== initial;
  const html = doc.raw ?? renderDesign(doc.design, doc.preheader);
  const links = resolveEmailLinks(doc.subject, html, doc.metadata);
  const finished = useRef(false);
  function forget() {
    try { sessionStorage.removeItem(recoveryKey(module, template?.id)); } catch { /* storage disabled */ }
    recover(null);
  }
  useEffect(() => {
    try {
      const value = sessionStorage.getItem(recoveryKey(module, template?.id));
      if (value) recover(documentSchema.parse(JSON.parse(value)));
    } catch { setSync('Recovery unavailable'); }
  }, [module, template?.id]);
  useEffect(() => {
    if (dirtyRef) dirtyRef.current = dirty;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    if (dirty) window.addEventListener('beforeunload', warn);
    return () => {
      if (dirtyRef) dirtyRef.current = false;
      window.removeEventListener('beforeunload', warn);
    };
  }, [dirty, dirtyRef]);
  useEffect(() => {
    if (recovery) return;
    const persist = () => {
      if (finished.current) return;
      try {
        const key = recoveryKey(module, template?.id);
        if (dirty) sessionStorage.setItem(key, JSON.stringify(doc));
        else sessionStorage.removeItem(key);
        setSync(dirty ? 'Autosaved in this tab' : '');
      } catch { setSync('Autosave unavailable. Save a draft.'); }
    };
    const timer = setTimeout(persist, 400);
    window.addEventListener('pagehide', persist);
    return () => { clearTimeout(timer); window.removeEventListener('pagehide', persist); };
  }, [doc, dirty, recovery, module, template?.id]);

  function change(patch: Partial<Email>) {
    setSync('');
    setError('');
    setHistory(h => ({ past: [...h.past.slice(-39), h.current], current: { ...h.current, ...patch }, future: [] }));
  }
  function travel(back: boolean) {
    const target = back ? past.at(-1) : future[0];
    if (!target || busy) return;
    resetLayout(k => k+1);
    setHistory(back ? { past: past.slice(0,-1), current: target, future: [doc, ...future] }
      : { past: [...past, doc], current: target, future: future.slice(1) });
    if (mode !== 'code') setMode('visual');
    setPreview(false); setError(''); selectBlock('');
  }
  function leave(channel?: TemplateChannel) {
    const finish = () => {
      finished.current = true;
      if (!recovery) forget();
      if (channel) chooseChannel(channel); else onClose();
    };
    if (dirty) {
      return confirm.ask({
        title: 'Discard unsaved changes?',
        description: 'Discard your unsaved template changes?',
        confirmLabel: 'Discard',
        onConfirm: finish,
      });
    }
    finish();
  }
  function replace(patch: Partial<Email>) {
    const apply = () => {
      resetLayout(k => k+1);
      change(patch);
      selectBlock(''); setPreview(false); setMode('visual');
    };
    if (dirty || template) {
      return confirm.ask({
        title: 'Replace this design?',
        description: 'Replace this design? You can undo this change.',
        confirmLabel: 'Replace',
        onConfirm: apply,
      });
    }
    apply();
  }
  async function importFile(file?: File) {
    if (!file) return;
    if (file.size > 2000000) return setError('Choose an HTML file under 2 MB.');
    setReading(true);
    try {
      const source = await file.text();
      if (!source.trim()) return setError('This file is empty.');
      const design = importBlocks(source, doc.design.brand);
      replace({ raw: design ? null : source, design: design ?? doc.design, cta: '', url: '', preheader: '' });
    } catch { setError('Could not read this HTML file.'); }
    finally { setReading(false); }
  }
  function visual() {
    setMode('visual'); setPreview(false);
    if (doc.raw !== null) {
      const design = doc.raw === renderDesign(doc.design, doc.preheader) ? doc.design : importBlocks(doc.raw, doc.design.brand);
      if (design) change({ design, raw: null });
    }
  }

  async function submit(action: 'draft'|'save'|'test') {
    const draft = action === 'draft';
    setError('');
    if (action !== 'test' && !doc.name.trim()) return setError('Give your template a name.');
    if (!draft && !doc.subject.trim()) return setError('Enter an email subject.');
    if (doc.subject.trim().length > 250) return setError('Keep the subject within 250 characters.');
    if (link.trim() && action !== 'test') return setError('Add your attachment link or clear the field.');
    if (!html.trim()) return setError('Add your email content.');
    if (!draft && (doc.active || action === 'test') && links.issue) return setError('Enter valid values in Template links before saving or testing.');
    const visual = doc.raw === null;
    if (visual && !draft) {
      if (!doc.design.blocks.length) return setError('Add a block to your email.');
      const invalid = doc.design.blocks.find(b => blockError(b));
      if (invalid) {
        setMode('visual'); setPreview(false); selectBlock(invalid.id);
        return setError(label(invalid.kind) + ' — ' + blockError(invalid));
      }
    }
    try {
      if (action === 'test') {
        if (!z.string().email().safeParse(to.trim()).success) return setError('Enter a valid test email address.');
        await sendTest({ tenant: getTenantName(), to: to.trim(), subject: renderTemplateWithSample(links.subject), html: renderTemplateWithSample(links.body) }).unwrap();
        toast.success('Test email accepted for delivery'); setTesting(false);
        return;
      }
      const metadata: Record<string,string> = { ...doc.metadata, preheader: doc.preheader };
      if (visual) metadata[configKey] = JSON.stringify(doc.design);
      delete metadata[draftKey];
      const copy = draft && template && template.Status !== 'Draft' && template.Channel_Metadata?.[draftKey] !== 'true';
      const cta = visual ? doc.design.blocks.find(b => b.kind === 'button') : undefined;
      const payload: CampaignTemplatePayload = {
        Module: module, Channel: 'Email', Template_Name: doc.name.trim().slice(0,copy ? 192 : 200) + (copy ? ' (draft)' : ''),
        Category: doc.category, Status: draft ? 'Draft' : doc.active ? 'Active' : 'Inactive',
        Subject: doc.subject.trim(), Body_Template: html, Channel_Metadata: metadata,
        Dynamic_Variables: extractTemplateVariables(doc.subject, html), Media_Attachments: doc.media,
        CTA_Label: visual ? cta?.text || '' : doc.cta, CTA_Url: visual ? cta?.url || '' : doc.url,
      };
      const saved = template && !copy ? await update({ ...payload, id: template.id }).unwrap() : await create(payload).unwrap();
      if (visual && !savedDesign(saved)) return setError('Saved, but the server did not return the matching editable design. Keep this tab open and check the saved template.');
      finished.current = true;
      forget();
      if (dirtyRef) dirtyRef.current = false;
      toast.success(draft ? 'Draft saved' : 'Template saved');
      onSaved?.(saved); onClose();
    } catch (err) {
      const data = (err as { data?: { message?: string; detail?: string; Error?: string } })?.data;
      setError(data?.message || data?.detail || data?.Error || (action === 'test' ? 'Could not send the test email.' : 'Could not save. Check your details and try again.'));
    }
  }

  return <section className="@container min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-sm text-slate-900 shadow-lg">
    {recovery && <div role="status" className="mx-6 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-200 bg-[#f6f3ff] px-4 py-2.5 text-xs text-purple-900">
      <span>Recover unsaved changes from this tab?</span>
      <div className="flex items-center gap-1.5">
        <button type="button" className={outlineBtn} onClick={() => { change(recovery); recover(null); }}>Restore</button>
        <button type="button" className={button} onClick={forget}>Discard</button>
      </div>
    </div>}
    <fieldset disabled={busy || !!recovery} className="min-w-0" onKeyDown={e => {
      if (!(e.ctrlKey || e.metaKey) || !['z','y'].includes(e.key.toLowerCase())) return;
      e.preventDefault(); travel(!e.shiftKey && e.key.toLowerCase() === 'z');
    }}>
      <div className="flex flex-wrap items-center gap-4 border-b border-slate-200/70 bg-gradient-to-r from-[#f6f3ff] via-[#faf8ff] to-white px-6 py-5">
        {!template && <button type="button" className={outlineBtn} disabled={busy} onClick={() => leave()}>
          <ArrowLeft size={14} aria-hidden="true" />Back
        </button>}
        <div className="mr-auto space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200/80 bg-white px-3 py-0.5 text-[11px] font-semibold text-[#6222cc] shadow-2xs">
            <Mail size={12} aria-hidden="true" />
            {module === 'campaign' ? 'Campaign Management' : 'Partner Recruitment'}
          </span>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{template ? 'Edit template' : 'Create template'}</h2>
            <span role="status" className="text-xs text-slate-500">{sync || (template?.Status === 'Draft' ? 'Draft' : 'Fields marked with * are required.')}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={button} onClick={() => leave()}>Cancel</button>
          {template && <button type="button" className={outlineBtn} onClick={() => setTesting(!testing)} aria-expanded={testing}><Mail size={14}/>Test email</button>}
          <button type="button" className={outlineBtn} onClick={() => submit('draft')}>Save draft</button>
          <button type="button" className={primary} onClick={() => submit('save')}>Save template</button>
        </div>
      </div>

      {template && testing && <div className="flex flex-wrap items-center gap-2.5 border-b border-purple-100 bg-[#f6f3ff] px-6 py-3.5">
        <Input type="email" aria-label="Test email address" placeholder="Approved test address" className="h-9 max-w-xs rounded-xl bg-white text-xs" value={to} onChange={e => setTo(e.target.value)} />
        <button type="button" className={primary} onClick={() => submit('test')}>Send test email</button>
        <span className="text-xs text-slate-500">Uses sample details and excludes attachments.</span></div>}

      <div className="space-y-4 border-b border-slate-100 bg-white px-6 py-5">
        <div className="grid min-w-0 gap-4 @2xl:grid-cols-12">
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 @2xl:col-span-5">Template name<TemplateRequiredMark />
            <Input aria-required="true" maxLength={200} className="h-10 rounded-xl border-slate-200 bg-white px-3.5 text-sm focus:border-[#6222cc]" placeholder={module === 'campaign' ? 'e.g. Spring product launch' : 'e.g. Spring partner invitation'} value={doc.name} onChange={e => change({ name: e.target.value })}/>
          </label>
          <div className="space-y-1.5 @2xl:col-span-5"><label htmlFor="partner-subject" className="text-xs font-semibold text-slate-700">Email subject<TemplateRequiredMark /></label>
            <div className="flex gap-2"><Input aria-required="true" id="partner-subject" ref={subjectRef} className="h-10 rounded-xl border-slate-200 bg-white px-3.5 text-sm focus:border-[#6222cc]" value={displayFields(doc.subject)}
              onChange={e => change({ subject: storeFields(e.target.value) })}/>
              <Personalize insert={token => change({ subject: insertField(subjectRef.current,doc.subject,token) })}/></div>
          </div>
          {!template && !lockChannel && <label className="space-y-1.5 text-xs font-semibold text-slate-700 @2xl:col-span-2">Channel<TemplateRequiredMark />
            <select aria-required="true" value="Email" onChange={e => leave(e.target.value as TemplateChannel)} className={select + ' w-full'}>
              {channels.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className={'inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 font-semibold transition-colors ' + (doc.active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600')}>
            <input type="checkbox" className="accent-[#6222cc]" checked={doc.active} onChange={e => change({ active: e.target.checked })}/>Active when saved
          </label>
          <details className="relative">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-purple-200 hover:text-[#6222cc]">
              <Paperclip size={13} aria-hidden="true" />Attachments ({doc.media.length})
            </summary>
            <div className="absolute left-0 top-full z-20 mt-1.5 w-80 space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg">
              <label className={outlineBtn + ' w-full cursor-pointer focus-within:ring-2'}><Upload size={13}/>Attach PDF or image
                <input disabled={reading || !limits.data} type="file" accept="application/pdf,image/png,image/jpeg" className="sr-only" onChange={e => {
                  if (limits.data) uploadMedia(e.target.files?.[0], doc.media, setReading, item => change({ media: [...doc.media,item] }), limits.data);
                  e.target.value = '';
                }} /></label>
              <p className="text-xs text-slate-500">{limits.data ? `${limits.data.file_mb} MB each, ${limits.data.total_mb} MB total` : limits.isError ? 'Attachment limits unavailable' : 'Loading limits…'}</p>
              {doc.media.map((file,i) => <div key={i} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1 text-xs break-all">{file.name}<button type="button" className={button} onClick={() => change({ media: doc.media.filter((_,j) => j !== i) })}>Remove</button></div>)}
              <div className="flex items-center gap-1.5"><Input aria-label="Attachment link" className="h-8 min-w-0 flex-1 rounded-lg text-xs" placeholder="https://" value={link} onChange={e => setLink(e.target.value)}/>
                <button type="button" className={outlineBtn + ' shrink-0 whitespace-nowrap'} disabled={!validLink(link)} onClick={() => { change({ media: [...doc.media,{ name: link.split('/').pop() || 'Attachment', url: link }] }); setLink(''); }}>Add link</button></div>
            </div>
          </details>
          <p className="ml-auto text-[11px] text-slate-400"><TemplateRequiredMark /> Required to save</p>
        </div>
        {links.fields.length > 0 && <fieldset className="grid gap-3 rounded-xl border border-slate-200 bg-[#fbfaff] p-3.5 @2xl:grid-cols-2">
          <legend className="px-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6222cc]">Template links</legend>
          {links.fields.map(({ key, label }) => <label key={key} className="space-y-1 text-xs font-medium text-slate-700">{label}{doc.active && <TemplateRequiredMark />}
            <Input aria-required={doc.active} type={key === 'support_email' ? 'email' : 'url'} className="h-9 rounded-xl border-slate-200 bg-white text-xs" value={doc.metadata[key] || ''}
              placeholder={key === 'support_email' ? 'Support mailbox' : 'https://'}
              onChange={e => change({ metadata: { ...doc.metadata, [key]: e.target.value } })} />
            {key === 'unsubscribe_url' && <span className="block text-[11px] text-slate-500">Use your public email opt-out page. This link is shared by all recipients.</span>}
          </label>)}
        </fieldset>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 bg-[#fbfaff] px-6 py-3">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-purple-100/50 p-1">
          <button type="button" className={modeTab} aria-pressed={mode === 'gallery'} onClick={() => setMode('gallery')}><LayoutTemplate size={13} aria-hidden="true"/>Use Predefined Template</button>
          <button type="button" className={modeTab} aria-pressed={mode === 'visual'} onClick={visual}><Palette size={13} aria-hidden="true"/>Visual Template Builder</button>
          <button type="button" className={modeTab} aria-pressed={mode === 'code'} onClick={() => { setMode('code'); setPreview(false); }}><Code2 size={13} aria-hidden="true"/>Custom HTML (Advanced)</button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {mode !== 'gallery' && <>
            <button type="button" title="Undo (Ctrl+Z)" aria-label="Undo" className={button} disabled={!past.length} onClick={() => travel(true)}><Undo2 size={15}/></button>
            <button type="button" title="Redo (Ctrl+Y)" aria-label="Redo" className={button} disabled={!future.length} onClick={() => travel(false)}><Redo2 size={15}/></button>
            <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />
            <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
              <button type="button" className={button + ' h-7 px-2.5'} aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={13}/>Desktop</button>
              <button type="button" className={button + ' h-7 px-2.5'} aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={13}/>Mobile</button>
            </div>
            {mode === 'visual' && doc.raw === null && <button type="button" className={outlineBtn} aria-pressed={preview} onClick={() => setPreview(!preview)}><Eye size={13}/>{preview ? 'Edit design' : 'Preview'}</button>}
          </>}
          <label className={outlineBtn + ' cursor-pointer focus-within:ring-2'}><Upload size={13}/>Import HTML
            <input type="file" accept=".htm,.html,text/html" className="sr-only" onChange={e => { importFile(e.target.files?.[0]); e.target.value = ''; }}/></label>
        </div>
      </div>

      <div className="min-w-0 space-y-4 bg-[#f8f9fc] p-6">
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">{error}</p>}
      {mode !== 'gallery' && <h3 className="sr-only">Email content<TemplateRequiredMark /></h3>}
        {mode === 'gallery' ? <section aria-label="Predefined templates" tabIndex={0} className="max-h-[65dvh] space-y-4 overflow-y-auto pr-1">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-600">Pick a starter layout or start with a blank canvas.</p>
            <button type="button" className={outlineBtn} onClick={() => replace({ design: { ...doc.design, blocks: [] }, raw: null, subject: '', preheader: '' })}>Start from scratch</button>
          </div>
          <div className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">{startersFor(module).map((item,i) =>
            <article key={item.name} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-all hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md">
              <Sample small html={renderDesign(preset(i, module))}/>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-3.5 py-2.5">
                <strong className="text-xs font-semibold text-slate-800">{item.name}</strong>
                <button type="button" className={outlineBtn} onClick={() => replace({ design: preset(i, module), subject: item.subject, raw: null, preheader: '' })}>Use template</button>
              </div>
            </article>)}</div>
          {!template && <h3 className="pt-2 text-xs font-semibold uppercase tracking-wide text-slate-600">Saved templates</h3>}
          {libraryError && <button type="button" className={button} onClick={retry}>Retry loading saved templates</button>}
          <div className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
            {choices.map(t => <article key={t.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-all hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md">
              <Sample small frameTitle="Saved template sample" html={t.Body_Template || ''}/>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-3.5 py-2.5">
                <strong className="truncate text-xs font-semibold text-slate-800">{t.Template_Name}</strong>
                <button type="button" className={outlineBtn} onClick={() => replace({ ...openEmail(category, t), name: doc.name })}>Use template</button>
              </div>
            </article>)}
          </div>
        </section> : preview && mode === 'visual' && doc.raw === null ? (
          <div className="mx-auto max-w-4xl">
            <EmailPreviewFrame
              subject={renderTemplateWithSample(links.subject)}
              preheader={displayFields(doc.preheader)}
              html={links.body}
              mobile={mobile}
              onClose={() => setPreview(false)}
            />
          </div>
        ) : mode === 'visual' && doc.raw === null ? (
          <BlockCanvas design={doc.design} change={design => change({ design })} selectedId={selected} select={selectBlock}
            mobile={mobile} setError={setError} setReading={setReading}/>
        ) : (
          <div className="grid min-w-0 items-start gap-5 @4xl:grid-cols-2">
            <div className="min-w-0">
              {mode === 'code' ? (
                <label className="block space-y-1.5 text-xs font-medium text-slate-700">HTML source<TemplateRequiredMark /> · Editing replaces the visual layout.
                  <textarea aria-required="true" spellCheck={false} className="block h-[610px] w-full rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs text-slate-800 shadow-2xs focus:border-[#6222cc] focus:outline-none" value={html} onChange={e => change({ raw: e.target.value })}/>
                </label>
              ) : (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <p className="rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2.5 text-xs text-purple-900">This layout is preserved as HTML. Choose Custom HTML (Advanced) to edit the source, or choose a predefined template to replace it.</p>
                  {template && initial.raw !== null && doc.raw !== null && <details open className="rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5">
                    <summary className="cursor-pointer text-xs font-semibold text-[#6222cc]">Edit existing text</summary>
                    <div className="mt-3"><ExistingEmail key={layoutKey} body={doc.raw} display={displayFields} encode={storeFields} onChange={raw => change({ raw })}/></div>
                  </details>}
                </div>
              )}
            </div>
            <aside className="min-w-0 @4xl:sticky @4xl:top-4">
              <EmailPreviewFrame
                subject={renderTemplateWithSample(links.subject)}
                preheader={displayFields(doc.preheader)}
                html={links.body}
                mobile={mobile}
              />
            </aside>
          </div>
        )}
      </div>
    </fieldset>
    {confirm.dialog}
  </section>;
}
