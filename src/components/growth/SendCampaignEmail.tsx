'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ContactRound, Eye, FileUp, Mail, Plus, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { type Audience, type Campaign, type CampaignTemplate, useCampaignContactsQuery,
  useCampaignTemplatesAllQuery, useSendCampaignEmailMutation, useCampaignDetailQuery } from '@/service/api/campaignApi';
import { type RecruitmentCampaign, useRecruitmentDetailQuery, useRecruitmentPartnersQuery,
  useSendRecruitmentMailMutation } from '@/service/api/partnerRecruitmentApi';
import { getTenantName } from '@/service/tenant';
import { resolveEmailLinks } from './emailLinks';
import { campaignEmail, deliveryIssue } from './campaignEmail';
import { displayFields, fieldNames, storeFields, validLink } from './CampaignTemplatesPanel';
import { emailBody, emailParts } from './TemplateMessageEditor';
import { renderDesign, savedDesign } from './partnerEmailDesign';
import { useConfirmDialog } from './ConfirmDialog';
import { RecipientImport } from './RecipientImport';
import { ManualEmailInput, checkRecipientEmail } from './ManualEmailInput';
import type { ContactImport } from './readRecipients';

const primary = 'bg-[#6222cc] hover:bg-[#521cb0] text-white';
const secondary = 'border-purple-200 text-[#6222cc] hover:bg-purple-50 hover:text-[#521cb0] bg-white';
const selectStyle = 'block w-full rounded-lg border border-slate-200 bg-white p-2 text-sm focus:outline-[#6222cc]';
const groups: Audience[] = ['leads', 'customers', 'partners'];
const normalize = (address: string) => address.trim().toLowerCase();
type CampaignRecord = Campaign | RecruitmentCampaign;
type Props = { campaign: CampaignRecord; close: () => void; dirtyRef?: React.RefObject<boolean> };

export function SendCampaignEmail({ campaign, close, dirtyRef }: Props) {
  const partner = 'Recruitment_Campaign_ID' in campaign;
  const { id } = campaign;
  const sales = useCampaignDetailQuery(id, { skip: partner, refetchOnMountOrArgChange: true });
  const recruitment = useRecruitmentDetailQuery(id, { skip: !partner, refetchOnMountOrArgChange: true });
  const detail = partner ? recruitment : sales;
  if (!detail.currentData) {
    return <section className="space-y-3 rounded-xl border bg-white p-6">
      <p>{detail.isError ? 'Could not load campaign details.' : 'Checking campaign details...'}</p>
      <Button variant="outline" className={secondary} onClick={close}>Cancel</Button>
      {detail.isError && <Button className={primary} onClick={() => detail.refetch()}>Retry</Button>}
    </section>;
  }
  return <Composer dirtyRef={dirtyRef} campaign={detail.currentData} close={close} checking={detail.isFetching || detail.isError} />;
}

// A single plain-text draft. Keep unchanged paragraphs in their original template slots.
function bodyEditor(message: string, legacy: boolean, template?: CampaignTemplate) {
  const design = template && savedDesign(template);
  const slots: string[] = [];
  let render: (values: string[]) => string;
  if (design) {
    for (const block of design.blocks) {
      if (block.kind === 'text') slots.push(block.text);
      if (block.kind === 'columns') slots.push(block.text, block.right);
    }
    render = values => {
      let index = 0;
      const blocks = design.blocks.map(block => {
        if (block.kind === 'text') return { ...block, text: values[index++] };
        if (block.kind === 'columns') return { ...block, text: values[index++], right: values[index++] };
        return block;
      });
      return renderDesign({ ...design, blocks }, template?.Channel_Metadata?.preheader);
    };
  } else {
    const doc = new DOMParser().parseFromString(message, 'text/html');
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    const heading = legacy && doc.body.querySelector('h1,h2,h3,h4');
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const el = node.parentElement;
      if (!node.data.trim() || !el || el.closest(
        'header,footer,nav,script,style,noscript,svg,iframe,[hidden],[role="banner"],[role="contentinfo"],[style*="display:none"],[style*="display: none"],[class*="footer" i],[id*="footer" i]'
      )) continue;
      if (heading && (heading.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
      if (el.closest('h1,h2,h3,h4,h5,h6')) continue;
      const link = el.closest('a,button');
      if (link) {
        // Signatures and navigation following a standalone call to action stay fixed.
        if (legacy && nodes.length && (link.matches('button,[role="button"],[href*="register_url"]') ||
          link.parentElement?.textContent?.trim() === link.textContent?.trim() ||
          link.parentElement?.tagName === 'DIV' && link.previousElementSibling?.matches('p'))) break;
        continue;
      }
      nodes.push(node);
      slots.push(node.data.trim().replace(/\s+/g, ' '));
    }
    if (!nodes.length && !legacy) {
      const paragraph = doc.createElement('p');
      doc.body.append(paragraph);
      nodes.push(paragraph.appendChild(doc.createTextNode('')));
      slots.push('');
    }
    // Replace text only. The browser escapes pasted markup, and links remain untouched.
    const originals = nodes.map(node => node.data);
    const inserted: ChildNode[][] = nodes.map(() => []);
    render = values => {
      nodes.forEach((node, i) => {
        inserted[i].forEach(child => child.remove());
        const original = originals[i];
        const lines = values[i].split('\n');
        const leading = original.match(/^\s*/)?.[0] ?? '';
        const trailing = original.match(/\s*$/)?.[0] ?? '';
        node.data = values[i] === slots[i] ? original : leading + lines[0] + trailing;
        inserted[i] = lines.slice(1).flatMap(line => [doc.createElement('br'), doc.createTextNode(line)]);
        node.after(...inserted[i]);
      });
      return legacy ? (doc.doctype ? '<!doctype html>' : '') + doc.documentElement.outerHTML : doc.body.innerHTML;
    };
  }
  return {
    initial: displayFields(slots.join('\n\n')),
    editable: slots.length > 0,
    apply(text: string) {
      const parts = storeFields(text).split(/\n\n/);
      const values = slots.map(() => '');
      let start = 0, end = slots.length, last = parts.length;
      while (start < end && start < last && slots[start] === parts[start]) {
        values[start] = slots[start];
        start++;
      }
      while (end > start && last > start && slots[end - 1] === parts[last - 1]) {
        values[--end] = parts[--last];
      }
      if (last > start && start === end) {
        if (start) start--;
        else { end++; last++; }
      }
      for (let i = start; i < end && i < last; i++) {
        values[i] = i === end - 1 ? parts.slice(i, last).join('\n\n') : parts[i];
      }
      return render(values);
    },
  };
}

function compose(template?: CampaignTemplate) {
  const parts = emailParts(template?.Body_Template || '');
  return { ...parts, emptyBody: false, editor: bodyEditor(parts.message, parts.legacy, template), id: template?.id, subject: template?.Subject || '', label: template?.CTA_Label || '',
    metadata: template?.Channel_Metadata, url: template?.CTA_Url?.replace(/{{\s*action_url\s*}}/g, '{{register_url}}') || '', media: template?.Media_Attachments || [] };
}

type Recipient = { email: string; name: string; imported_name?: string; company_name?: string; partner_name?: string; group?: Audience; id?: number };

function RecipientPicker({ campaign, rows, setRows, reading, setReading, setReviewing, search, setSearch }: {
  campaign: CampaignRecord;
  rows: Recipient[];
  setRows: (rows: Recipient[]) => void;
  reading: boolean;
  setReading: (busy: boolean) => void;
  setReviewing: (active: boolean) => void;
  search: string;
  setSearch: (value: string) => void;
}) {
  const partner = 'Recruitment_Campaign_ID' in campaign;
  const target = partner ? 'partners' : campaign.Target_Audience?.trim().toLowerCase();
  const group = groups.find(key => [key, key.slice(0, -1)].includes(target));
  const [source, setSource] = useState<Audience>(group ?? 'leads');
  const [panel, setPanel] = useState<'directory' | 'file' | null>(null);
  const [report, setReport] = useState('');
  const [problem, setProblem] = useState('');
  const directory = useCampaignContactsQuery({ source, campaign: partner ? '' : campaign.Campaign_ID }, { skip: partner });
  const partners = useRecruitmentPartnersQuery(partner ? campaign.Recruitment_Campaign_ID : '', { skip: !partner });
  const contacts = partner ? partners : directory;
  const term = normalize(search);
  // Match the entire authorized directory, including addresses added before loading completed.
  const index = React.useMemo(() => {
    const byEmail = new Map<string, Recipient>();
    for (const contact of contacts.currentData ?? []) {
      const email = normalize(contact.email || '');
      if (email && !byEmail.has(email)) byEmail.set(email, { ...contact, email, group: source });
    }
    return byEmail;
  }, [contacts.currentData, source]);
  useEffect(() => {
    if (!rows.some(row => !row.group && index.has(row.email))) return;
    setRows(rows.map(row => {
      const match = index.get(row.email);
      if (row.group || !match) return row;
      return row.imported_name ? { ...match, imported_name: row.imported_name, name: row.imported_name } : match;
    }));
  }, [index, rows, setRows]);
  const matches = (contacts.currentData ?? []).filter(c => (c.name + ' ' + (c.company_name || '') + ' ' + (c.partner_name || '') + ' ' + c.email).toLowerCase().includes(term));
  const selected = new Map(rows.map(row => [row.email, row]));
  const eligible = new Map<string, Recipient>();
  for (const contact of matches) {
    if (!contact.email || checkRecipientEmail(contact.email)) continue;
    const email = normalize(contact.email);
    const existing = selected.get(email);
    if (!eligible.has(email) && (!existing || existing.group === source)) {
      eligible.set(email, { ...contact, email, group: source });
    }
  }
  const checkedCount = [...eligible.keys()].filter(email => selected.has(email)).length;

  function toggleContacts(contacts: Recipient[], checked: boolean) {
    clearFeedback();
    const next = new Map(selected);
    for (const contact of contacts) {
      if (checked && !next.has(contact.email)) next.set(contact.email, contact);
      else if (!checked) next.delete(contact.email);
    }
    setRows([...next.values()]);
    if (term.includes('@') && contacts.some(c => c.email === term)) setSearch('');
  }

  function add(incoming: Recipient[], batch?: ContactImport) {
    const next = new Map(selected);
    const rejected: string[] = [];
    let duplicates = batch?.duplicates ?? 0;
    let updated = 0;
    for (const row of incoming) {
      const email = normalize(row.email);
      if (checkRecipientEmail(email)) {
        rejected.push(email);
        continue;
      }
      const previous = next.get(email);
      if (previous && row.imported_name) {
        next.set(email, { ...previous, name: row.imported_name, imported_name: row.imported_name });
        updated++;
      } else if (previous) {
        duplicates++;
        if (!previous.group && (row.group || (!previous.name && row.name))) {
          next.set(email, { ...row, name: row.name || previous.name, email });
        }
      } else {
        next.set(email, { ...row, email });
      }
    }
    const added = next.size - selected.size;
    const invalid = rejected.length + (batch?.invalid ?? 0);
    setRows([...next.values()]);
    setReport([
      batch && added ? added + ' added' : '',
      updated ? updated + (updated === 1 ? ' name updated' : ' names updated') : '',
      duplicates ? duplicates + (duplicates === 1 ? ' duplicate skipped' : ' duplicates skipped') : '',
      invalid ? invalid + ' invalid or missing' : '',
    ].filter(Boolean).join(' / '));
    if (!batch) setSearch(rejected.join(', '));
    if (rejected.length && !batch) {
      setProblem(checkRecipientEmail(rejected[0]) || 'Check the email address.');
    } else {
      setProblem('');
      if (!batch || incoming.length > rejected.length) setPanel(null);
    }
  }

  function submitInput() {
    const tokens = term.split(/[,;\s]+/).filter(Boolean);
    if (!tokens.length) return;
    if (!term.includes('@') && matches.length) {
      setPanel('directory');
      setProblem('Select a matching contact or enter a full email address.');
      return;
    }
    add(tokens.map(email => index.get(email) ?? { email, name: '' }));
  }

  function clearFeedback() {
    setProblem('');
    setReport('');
  }

  return <div className="min-w-0 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Recipients</h3>
      <div className="flex flex-wrap gap-2">
        {(['directory', 'file'] as const).map(key => {
          const Icon = key === 'directory' ? ContactRound : FileUp;
          return <button key={key} type="button" disabled={reading} aria-expanded={panel === key}
            aria-controls={'recipient-' + key} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-xs font-medium text-[#6222cc] shadow-2xs transition-colors hover:bg-purple-50"
            onClick={() => { clearFeedback(); setPanel(panel === key ? null : key); }}>
            <Icon size={14} aria-hidden />{key === 'directory' ? 'Directory' : 'Choose File'}
            <ChevronDown aria-hidden size={13} className={panel === key ? 'rotate-180 transition-transform' : 'transition-transform'} />
          </button>;
        })}
      </div>
    </div>
    <ManualEmailInput value={search} disabled={reading} onAdd={submitInput} onChange={value => {
      clearFeedback();
      setSearch(value);
      setPanel(value.trim() || panel === 'directory' ? 'directory' : null);
    }} />
    {term.includes('@') && panel !== 'directory' && !problem && <p className="text-xs text-slate-600">Press Enter or Add to include the typed address.</p>}
    {problem && <p role="alert" className="break-words text-xs text-red-700">{problem}</p>}
    {panel === 'directory' && <div id="recipient-directory" className="space-y-2 rounded-lg bg-slate-50 p-3">
      {!group && <select aria-label="Audience" className={selectStyle} value={source}
        onChange={event => setSource(event.target.value as Audience)}>
        {groups.map(key => <option value={key} key={key}>{key[0].toUpperCase() + key.slice(1)}</option>)}
      </select>}
      {contacts.isError ? <p role="alert">Could not load contacts. <button type="button" className="underline" onClick={() => contacts.refetch()}>Retry</button></p>
        : contacts.isFetching ? <p>Loading contacts...</p> : <>
          <div className="flex flex-wrap items-center justify-between gap-2 px-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input type="checkbox" className="size-4 accent-[#6222cc]" disabled={!eligible.size}
                checked={eligible.size > 0 && checkedCount === eligible.size}
                ref={input => { if (input) input.indeterminate = checkedCount > 0 && checkedCount < eligible.size; }}
                onChange={e => toggleContacts([...eligible.values()], e.target.checked)} />
              Select all {term ? 'matching ' : ''}{source} ({eligible.size})
            </label>
            <Button type="button" size="sm" className={primary} onClick={() => {
              setPanel(null);
              if (!term.includes('@') || selected.has(term)) setSearch('');
            }}>Done</Button>
          </div>
          <div className="max-h-48 overflow-auto">
            {!matches.length && <p className="text-xs text-slate-500">{term.includes('@') ? 'Press Enter or Add to include this address.' : 'No matching contacts.'}</p>}
            {matches.map(contact => {
              const email = normalize(contact.email || '');
              const row = eligible.get(email);
              const checked = selected.has(email);
              const reason = !contact.email ? 'No email' : checkRecipientEmail(email) || (!row ? 'Already selected' : '');
              return <div key={contact.id} className="flex items-center gap-2 rounded-md px-2 hover:bg-purple-50">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-2">
                  <input type="checkbox" checked={checked} disabled={!row} className="size-4 shrink-0 accent-[#6222cc]"
                    onChange={e => { if (row) toggleContacts([row], e.target.checked); }} />
                  <span className="min-w-0 break-words font-medium">{contact.name}
                    <span className="block break-all text-xs font-normal text-slate-500">{contact.email}</span>
                  </span>
                </label>
                {reason ? <span className="text-xs text-slate-500">{reason}</span> : !checked &&
                  <button type="button" aria-label={'Add ' + contact.name + ' ' + email}
                    title="Add and close directory" className="rounded-md p-2 text-[#6222cc] hover:bg-purple-100"
                    onClick={() => add([{ ...contact, group: source }])}>
                    <Plus size={16} />
                  </button>}
              </div>;
            })}
          </div>
        </>}
    </div>}
    {panel === 'file' && <div id="recipient-file">
      <RecipientImport selected={selected} setReviewing={setReviewing} busy={reading} setBusy={setReading} onImport={batch => add(batch.contacts.map(contact =>
        contact.name ? { ...contact, imported_name: contact.name } : contact), batch)} />
    </div>}
    <section aria-label="Selected Recipients" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 aria-live="polite" className="text-sm font-medium">Selected Recipients ({rows.length})</h3>
        {rows.length > 0 && <button type="button" disabled={reading} className="text-xs font-medium text-[#6222cc] hover:underline"
          onClick={() => { setRows([]); clearFeedback(); }}>Clear All</button>}
      </div>
      {rows.length ? <ul className="flex max-h-32 flex-wrap gap-1.5 overflow-auto">
        {rows.map(row => <li key={row.email} className="inline-flex max-w-full items-center gap-1 rounded-full bg-purple-50 py-1 pl-3 pr-1.5 text-xs text-[#521cb0]">
          <span className="truncate" title={row.email}>
            {row.name && normalize(row.name) !== row.email && <strong className="mr-1">{row.name}</strong>}
            <span>{row.email}</span>
          </span>
          <button type="button" disabled={reading} aria-label={'Remove ' + row.email}
            className="rounded-full p-0.5 hover:bg-purple-200"
            onClick={() => { setRows(rows.filter(item => item.email !== row.email)); clearFeedback(); }}><X size={14} /></button>
        </li>)}
      </ul> : <p className="text-xs text-slate-500">No recipients selected yet.</p>}
      {report && <p role="status" className="text-xs text-slate-600">{report}</p>}
    </section>
  </div>;
}

function Composer({ campaign, close, checking, dirtyRef }: Props & { checking: boolean }) {
  const partner = 'Recruitment_Campaign_ID' in campaign;
  const module = partner ? 'partner_recruitment' : 'campaign';

  const [rows, setRows] = useState<Recipient[]>([]);
  const [search, setSearch] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const pending = search.includes('@');
  const [reading, setReading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [sample, setSample] = useState('');
  const [confirm, setConfirm] = useState(false);
  const confirmPrompt = useConfirmDialog();
  const [attachment, setAttachment] = useState('');
  const [buttonName, setButtonName] = useState('');
  const pendingLink = Boolean(attachment.trim() || buttonName.trim());
  const [edited, setEdited] = useState(false);
  const [draft, setDraft] = useState<ReturnType<typeof compose>>();
  const sending = useRef(false);
  const library = useCampaignTemplatesAllQuery({ module, channel: 'Email', status: 'Active' }, { refetchOnMountOrArgChange: true });
  const templates = (library.currentData ?? []).filter(t => t.Module === module && t.Channel === 'Email' && t.Status === 'Active');
  const mappedId = campaign.template_mappings?.Email ?? campaign.Channel_Templates?.Email;
  const mapped = templates.find(t => t.id === mappedId);
  useEffect(() => {
    if (checking || draft || library.isFetching || library.isError) return;
    if (!mappedId || mapped) {
      setDraft(compose(mapped));
    }
  }, [checking, draft, mapped, mappedId, library.isFetching, library.isError]);

  const [salesSend, sales] = useSendCampaignEmailMutation();
  const [partnerSend, recruitment] = useSendRecruitmentMailMutation();
  const { data, isLoading, error } = partner ? recruitment : sales;
  const recipients = rows.map(row => row.email);
  const count = rows.length;
  const previewRow = rows.find(row => row.email === sample) ?? rows[0];
  const first = previewRow?.email;
  const previewName = previewRow?.imported_name || previewRow?.name || '';
  const hasName = !!previewName.trim() && normalize(previewName) !== first;
  const register = window.location.origin + '/campaign-register?' + new URLSearchParams({
    ...(partner ? { recruitment: campaign.Recruitment_Campaign_ID } : { campaign: campaign.Campaign_ID }),
    tenant: getTenantName() || 'pegatto_superadmin',
  });
  const url = draft?.url.trim() || '';
  const invalidUrl = url && url !== '{{register_url}}' && !validLink(url);
  const body = !draft ? '' : draft.legacy ? draft.message :
    emailBody(draft.message, draft.banner, draft.label, invalidUrl ? '' : url);
  const mail = campaignEmail({ Channel_Metadata: draft?.metadata, Media_Attachments: draft?.media ?? [] }, draft?.subject || '', body, rows, recipients, register, campaign, first);
  const savedMetadata = templates.find(template => template.id === draft?.id)?.Channel_Metadata;
  const requiredLinks = resolveEmailLinks(draft?.subject ?? '', body, savedMetadata).missingFields;
  const blocked = (checking ? 'Campaign details could not be verified yet.' : '') || deliveryIssue(campaign);
  const audienceIssue = blocked || (reading ? 'Reading contacts...' : reviewing ? 'Confirm the imported recipients or remove the file before sending.' : pending ? 'Click Add or press Enter to confirm the recipient address.'
    : !count ? 'Choose a recipient from Directory or enter an email address and click Add.' : '');
  const issue = audienceIssue || (!draft ? 'Choose a template or start from scratch.'
    : draft.id && (library.isFetching || library.isError || !templates.some(t => t.id === draft.id)) ? 'Check that your template is active.'
    : !draft.subject.trim() ? 'Enter a subject.'
    : partner && draft.subject.trim().length > 250 ? 'Shorten the subject to 250 characters.'
    : draft.emptyBody || !draft.message.replace(/<[^>]*>/g, '').replaceAll('&nbsp;', ' ').trim() ? 'Write a message.'
    : !draft.legacy && (invalidUrl || Boolean(url) !== Boolean(draft.label.trim())) ? 'Edit the template to provide both button text and a valid destination, or remove the button.'
    : pendingLink ? 'Add the link or clear the button name and URL.'
    : draft.media.some(item => !validLink(item.url)) ? 'Remove unsupported files or replace them with shared links.'
    : mail.linkIssue ? 'Complete Template links below the body. Use a valid email address and full http:// or https:// links.'
    : mail.missing.length ? 'Replace unavailable details in the subject or message: ' + mail.missing.map(key => displayFields('{{' + key + '}}')).join(', ') : '');
  const dirty = !data && Boolean(rows.length || pending || edited || pendingLink || reading || reviewing);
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

  function update(change: Partial<ReturnType<typeof compose>>) {
    setEdited(true);
    setDraft(prev => prev && { ...prev, ...change });
  }

  async function deliver() {
    if (!draft || issue || !confirm || sending.current || data || error || deliveryIssue(campaign)) return;
    sending.current = true;
    setConfirm(false);
    const manualEmails = rows.filter(r => !r.group).map(r => r.email);
    const ids = (group: Audience) => rows.filter(r => r.group === group).map(r => r.id!);
    const common = { ...mail.payload, register_base_url: window.location.origin };
    if (partner) {
      await partnerSend({ ...common, Recruitment_Campaign_ID: campaign.Recruitment_Campaign_ID,
        partners: rows.filter(r => r.group).map(r => ({ id: r.id!, email: r.email })),
        message: mail.payload.body, manual_emails: manualEmails });
    } else {
      await salesSend({ ...common, id: campaign.id, recipients: manualEmails, preview_emails: recipients,
        lead_ids: ids('leads'), account_ids: ids('customers'), partner_ids: ids('partners') });
    }
  }

  if (data || error) return <section className="m-5 space-y-4 rounded-2xl border bg-white p-6">
    <h2 className="text-lg font-semibold">{campaign.Campaign_Name}</h2>
    {data ? <div role="status" className="space-y-3">
      <p>Sent {data.sent_count} · Failed {data.failed_count}</p>
      {data.failed?.map(f => <p key={f.email} className="break-words text-red-700">{f.email} — {f.error}</p>)}
      {mail.payload.body.includes('{{register_url}}') && 'register_url' in data && typeof data.register_url === 'string' && <p className="break-all">{data.register_url}</p>}
    </div> : <p role="alert">Delivery could not be confirmed. Check campaign history before trying again.</p>}
    <Button className={primary} onClick={close}>Done</Button>
  </section>;

  const previewSrc = mail.html.includes('</head>')
    ? mail.html.replace('</head>', '<style>a{pointer-events:none!important;cursor:default!important}</style></head>')
    : '<style>a{pointer-events:none!important;cursor:default!important}</style>' + mail.html;
  const preview = <aside className="min-w-0 space-y-3 rounded-xl bg-slate-50 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">Email preview</h3>
      <div className="flex gap-1">
        {['Desktop', 'Mobile'].map((mode, i) => <Button key={mode} type="button" size="sm" variant="outline"
          aria-pressed={mobile === !!i} className={mobile === !!i ? primary : secondary} onClick={() => setMobile(!!i)}>{mode}</Button>)}
      </div>
    </div>
    {count > 0 && <label className="block">Preview for
      <select value={first} className={selectStyle} onChange={e => setSample(e.target.value)}>
        {rows.map(row => <option key={row.email} value={row.email}>
          {row.name && normalize(row.name) !== row.email ? row.name + ' (' + row.email + ')' : row.email}
        </option>)}
      </select>
    </label>}
    {!previewRow ? <p className="text-xs">Select a recipient to preview their name.</p> :
      <div className="space-y-1">
        <label className="block font-medium">Recipient name
          <Input key={first} value={hasName ? previewName : ''} placeholder="Enter a name for this email"
            onChange={event => {
              const value = event.target.value;
              setRows(previous => previous.map(row => row.email === first
                ? { ...row, name: value, imported_name: value } : row));
            }} />
        </label>
        {!hasName && <p className="text-xs text-amber-800">No name was found. The email address will be used unless you enter a name.</p>}
      </div>}
    {mobile ? (
      <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[30px] border border-slate-200/90 bg-white shadow-xl">
        <div className="flex h-7 items-center justify-center border-b border-slate-200/70 bg-slate-100/90">
          <span className="h-1 w-14 rounded-full bg-slate-800" />
        </div>
        <div className="space-y-0.5 border-b border-slate-100 bg-white px-4 py-2.5 text-left">
          <p className="text-[11px] text-slate-500">From: Pegatto</p>
          <p className="break-words text-xs font-semibold text-slate-900">{mail.subject || 'Email subject'}</p>
          <p className="truncate text-[11px] text-slate-500">To: {previewRow?.email || 'Recipient'}</p>
        </div>
        <iframe sandbox="" title="Email preview" srcDoc={previewSrc} className="h-[420px] w-full bg-white" />
        <div className="flex h-5 items-center justify-center border-t border-slate-100 bg-white">
          <span className="h-1 w-16 rounded-full bg-slate-300" />
        </div>
      </div>
    ) : (
      <div className="mx-auto w-full max-w-[720px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
          <span className="ml-2 text-[11px] font-medium text-slate-400">Inbox message preview</span>
        </div>
        <p className="break-words border-b border-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-900">{mail.subject || 'Email subject'}</p>
        <iframe sandbox="" title="Email preview" srcDoc={previewSrc} className="h-[420px] w-full bg-white" />
      </div>
    )}
    {/{{\s*register_url\s*}}/.test(mail.payload.body) && <p className="break-all text-xs">Registration page: {register}</p>}
    {mail.payload.body.includes('{{register_url}}') && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) &&
      <p className="text-amber-800">This local registration link will not work for external recipients.</p>}
  </aside>;


  const notice = isLoading ? '' : issue;
  const periodLabel = (partner && campaign.Period_Label?.trim()) || [campaign.Start_Date, campaign.End_Date].filter(Boolean).join(' to ');
  return <section className="@container min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm text-slate-800 shadow-sm">
    <header className="flex items-center justify-between gap-3 border-b border-purple-100/80 bg-gradient-to-r from-[#f5f0ff] via-[#f9f6ff] to-white px-5 py-3.5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6222cc] text-white shadow-xs">
          <Mail className="h-4 w-4" aria-hidden />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-slate-900">Send Campaign Email</h2>
            {periodLabel && <span className="rounded-full bg-purple-100/80 px-2 py-0.5 text-[10px] font-semibold text-[#6222cc]">{periodLabel}</span>}
          </div>
          <p className="truncate text-xs text-slate-500">{campaign.Campaign_Name}</p>
        </div>
      </div>
      <Button type="button" size="sm" variant="outline" disabled={isLoading} className={secondary}
        onClick={() => {
          if (!dirty) return close();
          confirmPrompt.ask({
            title: 'Discard email draft?',
            description: 'Discard this email draft and recipient selection?',
            confirmLabel: 'Discard',
            onConfirm: close,
          });
        }}>Cancel</Button>
    </header>
    <fieldset disabled={isLoading} className="min-w-0 space-y-3.5 p-4 @md:p-5 [&_input:focus-visible]:border-[#6222cc] [&_input:focus-visible]:ring-purple-100">
      <RecipientPicker setReviewing={setReviewing} campaign={campaign} rows={rows} setRows={setRows} reading={reading} setReading={setReading}
        search={search} setSearch={setSearch} />
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
        <label className="flex flex-col gap-1.5 border-b border-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-600 sm:flex-row sm:items-center sm:gap-3">
          <span className="w-24 shrink-0">Email template</span>
          <select className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 text-xs font-medium text-slate-800 focus:border-[#6222cc] focus:bg-white focus:outline-none" disabled={library.isFetching || checking} value={draft ? draft.id ?? 'blank' : ''}
            onChange={e => {
              const nextId = e.target.value;
              const applyTemplate = () => {
                const chosen = templates.find(t => String(t.id) === nextId);
                setDraft(compose(chosen));
                setAttachment(''); setButtonName(''); setEdited(false);
              };
              if (edited || pendingLink) {
                return confirmPrompt.ask({
                  title: 'Replace message?',
                  description: 'Replace the current message and links?',
                  confirmLabel: 'Replace',
                  onConfirm: applyTemplate,
                });
              }
              applyTemplate();
            }}>
            <option value="" disabled>{library.isFetching ? 'Loading templates...' : 'Choose an email template'}</option>
            <option value="blank">Start from scratch</option>
            {templates.map(t => <option value={t.id} key={t.id}>{t.Template_Name}</option>)}
          </select>
        </label>
        {library.isError ? <p role="alert" className="px-3.5 py-2 text-xs text-red-700">Templates could not be loaded. <button className="underline" onClick={() => library.refetch()}>Retry</button></p>
          : !draft && mappedId && !library.isFetching && <p role="alert" className="px-3.5 py-2 text-xs text-amber-800">The assigned template is unavailable. Choose another or start from scratch.</p>}
        {draft && <>
          <label className="flex flex-col gap-1.5 border-b border-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-600 sm:flex-row sm:items-center sm:gap-3">
            <span className="w-24 shrink-0">Subject</span>
            <Input value={displayFields(draft.subject)} maxLength={partner ? 250 : 300} placeholder="Enter email subject..." className="h-8 border-0 bg-transparent px-0 text-sm font-medium text-slate-900 shadow-none focus-visible:ring-0" onChange={e => update({ subject: storeFields(e.target.value) })} />
          </label>
          <label className="block px-3.5 py-2.5 text-xs font-semibold text-slate-600">
            <span className="sr-only">Body</span>
            <textarea key={draft.id ?? 'blank'} className="block w-full resize-y border-0 bg-transparent p-0 text-sm font-normal leading-relaxed text-slate-800 focus:outline-none"
              rows={8} defaultValue={draft.editor.initial} readOnly={!draft.editor.editable}
              placeholder={draft.editor.editable ? 'Write your message...' : 'No editable body. Choose another template.'}
              onChange={event => update({ message: draft.editor.apply(event.target.value), emptyBody: !event.target.value.trim() })} />
          </label>
          <div className="border-t border-slate-100 bg-slate-50/60 px-3.5 py-2">
            <details className="text-[11px] text-slate-500">
              <summary className="cursor-pointer font-medium text-[#6222cc] hover:underline">Personalization fields (click to view tokens)</summary>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.values(fieldNames).map(name => (
                  <span key={name} className="rounded-md border border-purple-200/80 bg-white px-2 py-0.5 font-mono text-[10px] text-[#521cb0]">[{name}]</span>
                ))}
              </div>
            </details>
          </div>
        </>}
      </div>
      {draft && <>
        {requiredLinks.length > 0 && <fieldset className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5">
          <legend className="px-1 text-xs font-semibold text-slate-700">Template links</legend>
          <p className="text-xs text-slate-500">These details are missing from the template and apply only to this email.</p>
          {requiredLinks.map(({ key, label }) => <div key={key}>
            <label className="block space-y-1 text-xs font-medium text-slate-700">{label}
              <Input type={key === 'support_email' ? 'email' : 'url'} value={draft.metadata?.[key] ?? ''}
                placeholder={key === 'support_email' ? 'Support mailbox' : 'https://'}
                onChange={e => update({ metadata: { ...draft.metadata, [key]: e.target.value } })} />
            </label>
            {key === 'unsubscribe_url' && <p className="text-[11px] text-slate-500">Use a working opt-out page that all recipients can access.</p>}
          </div>)}
        </fieldset>}
        <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Links and attachments</h3>
            <span className="text-[11px] text-slate-400">Optional · Added to this email only</span>
          </div>
          {draft.media.map((m, i) => <div key={i} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs">
            <span className="min-w-0 break-all font-medium text-slate-800">{m.name}{m.type === 'send-button' && <span className="block text-[11px] font-normal text-slate-500">{m.url}</span>} {!validLink(m.url) && '(file delivery unavailable)'}</span>
            <button type="button" className="shrink-0 text-xs font-medium text-red-700 hover:underline" onClick={() => update({ media: draft.media.filter((_, index) => index !== i) })}>Remove</button>
          </div>)}
          <div className="grid min-w-0 gap-2 @xl:grid-cols-2">
            <label className="block min-w-0 space-y-1 text-xs font-medium text-slate-700">Button name
              <Input placeholder="Enter button name" value={buttonName} className="h-8 bg-white text-xs" onChange={e => setButtonName(e.target.value)} />
            </label>
            <label className="block min-w-0 space-y-1 text-xs font-medium text-slate-700">Button URL
              <Input type="url" placeholder="https://example.com" value={attachment} className="h-8 bg-white text-xs" onChange={e => setAttachment(e.target.value)} />
            </label>
            <div className="col-span-full flex flex-wrap items-center gap-2 pt-0.5">
              <Button type="button" size="sm" variant="outline" className={secondary}
                disabled={!buttonName.trim() || !validLink(attachment.trim()) || /[{}]/.test(attachment + buttonName)} onClick={() => {
                  update({ media: [...draft.media, { type: 'send-button', name: buttonName.trim(), url: attachment.trim() }] });
                  setAttachment(''); setButtonName('');
                }}>Add button</Button>
              <span className="text-[11px] text-slate-500">
                {/[{}]/.test(attachment + buttonName) ? 'Use a fixed name and URL without braces.'
                  : attachment.trim() && !validLink(attachment.trim()) ? 'Enter a full http:// or https:// URL.'
                  : ''}
              </span>
            </div>
          </div>
        </div>
      </>}

      {campaign.Mail_Sent && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Email has already been sent for this campaign. Check for previous recipients before sending again.</p>}
      {previewOpen && <div id="campaign-email-preview">{preview}</div>}

    </fieldset>
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
      <div className="min-w-0 flex-1">
        {notice && <p id="send-mail-reason" role="status" className="text-xs font-medium text-amber-800">{notice}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" className={secondary} disabled={!draft || isLoading}
          aria-expanded={previewOpen} aria-controls="campaign-email-preview" onClick={() => setPreviewOpen(open => !open)}>
          <Eye aria-hidden />{previewOpen ? 'Hide preview' : 'Preview'}
        </Button>
        <Button type="button" className={primary} aria-describedby={notice ? "send-mail-reason" : undefined} disabled={isLoading || !!issue} onClick={() => setConfirm(true)}>
          <Send aria-hidden />{isLoading ? 'Sending...' : 'Send Mail'}
        </Button>
      </div>
    </footer>
    <AlertDialog open={confirm} onOpenChange={setConfirm}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Send campaign email?</AlertDialogTitle>
          <AlertDialogDescription>This will send immediately to {count} unique {count === 1 ? 'address' : 'addresses'}. You cannot undo this action.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel className={secondary}>Cancel</AlertDialogCancel>
          <AlertDialogAction className={primary} disabled={!!issue || isLoading} onClick={deliver}>
            Send to {count} {count === 1 ? 'recipient' : 'recipients'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    {confirmPrompt.dialog}
  </section>;
}

