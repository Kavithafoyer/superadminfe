'use client';

import { campaignEmail } from './campaignEmail';
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RecipientImport } from './RecipientImport';
import type { ContactImport } from './readRecipients';
import { getTenantName } from '@/service/tenant';
import {
  type Campaign, type Audience, type Contact, type Registration,
  useCampaignContactsQuery, useCampaignEmployeesQuery, useSendCampaignEmailMutation,
  useSalesRegistrationsQuery, useEditSalesRegistrationMutation, useExportSalesRegistrationsMutation,
  useCampaignTemplatesAllQuery,
} from '@/service/api/campaignApi';

const allAudiences: Audience[] = ['leads', 'customers', 'partners'];
const selectStyle = 'rounded-md border border-slate-200 bg-white px-3 py-2 text-sm';
const stages = ['New', 'Contacted', 'Interested', 'Qualified', 'Rejected'];

function problem(error: unknown, fallback: string) {
  const body = (error as { data?: { Error?: string; detail?: string } })?.data;
  return body?.Error || body?.detail || fallback;
}

export function getCampaignEmailHint(campaign: Campaign, channels: string[]): string {
  if (!channels.some(ch => ['email', 'mail'].includes(ch.trim().toLowerCase()))) return 'Enable Email channel to send';
  if (!['Running', 'Scheduled'].includes(campaign.Status)) return 'Set status to Running or Scheduled to send';
  return '';
}

export function SalesEmailPanel({ campaign, close }: { campaign: Campaign; close: () => void }) {
  const target = campaign.Target_Audience?.trim().toLowerCase();
  const group = allAudiences.find(a => target === a || target === a.slice(0, -1));
  const audiences = group ? [group] : allAudiences;
  const [source, setSource] = useState<Audience>(audiences[0]);
  const [selected, setSelected] = useState<Record<Audience, Contact[]>>({ leads: [], customers: [], partners: [] });
  const [search, setSearch] = useState('');
  const [batch, setBatch] = useState<ContactImport | null>(null);
  const [imported, setImported] = useState(new Set<string>());
  const [reading, setReading] = useState(false);
  const [subject, setSubject] = useState(campaign.Campaign_Name);
  const [message, setMessage] = useState('Join us for ' + campaign.Campaign_Name + '. Please register using the link below.');
  const [edited, setEdited] = useState(false);
  const [preview, setPreview] = useState(false);
  const mappedTemplateId = campaign.template_mappings?.Email ?? campaign.Channel_Templates?.Email;
  const emailTemplates = useCampaignTemplatesAllQuery({ module: 'campaign', channel: 'Email', status: 'Active' }, { skip: !mappedTemplateId });
  useEffect(() => {
    if (edited || !mappedTemplateId || !emailTemplates.currentData) return;
    const tpl = emailTemplates.currentData.find(t => t.id === mappedTemplateId);
    if (!tpl) return;
    if (tpl.Subject) setSubject(tpl.Subject);
    if (tpl.Body_Template) setMessage(tpl.Body_Template);
  }, [edited, mappedTemplateId, emailTemplates.currentData]);
  const contacts = useCampaignContactsQuery({ source, campaign: campaign.Campaign_ID });
  const [send, { isLoading, data, error }] = useSendCampaignEmailMutation();
  const matches = (contacts.currentData ?? []).filter(c => (c.name + ' ' + c.email).toLowerCase().includes(search.trim().toLowerCase()));
  const available = matches.filter(c => c.email);
  const checked = new Set(selected[source].map(c => c.id));
  const recipients = Array.from(new Set([...imported, ...audiences.flatMap(a => selected[a].map(c => c.email))]
    .map(address => address.trim().toLowerCase())));
  const invalid = recipients.filter(email => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email));
  const canSend = !reading && !!recipients.length && !invalid.length && !!subject.trim() && !!message.trim() && !isLoading;
  const link = window.location.origin + '/campaign-register?' + new URLSearchParams({
    campaign: campaign.Campaign_ID, tenant: getTenantName() || 'pegatto_superadmin',
  });

  function select(rows: Contact[], add: boolean) {
    const ids = new Set(rows.map(c => c.id));
    const rest = selected[source].filter(c => !ids.has(c.id));
    setSelected({ ...selected, [source]: add ? [...rest, ...rows] : rest });
  }

  const draft = campaignEmail(emailTemplates.currentData?.find(t => t.id === mappedTemplateId), subject, message,
    [...(batch?.contacts || []), ...audiences.flatMap(a => selected[a])], recipients, link, campaign);

  function deliver() {
    if (!canSend || !preview || data) return;
    send({
      id: campaign.id, subject: subject.trim(), register_base_url: window.location.origin,
      ...draft.payload,
      recipients: [...imported], preview_emails: recipients, lead_ids: selected.leads.map(c => c.id),
      account_ids: selected.customers.map(c => c.id), partner_ids: selected.partners.map(c => c.id),
    });
  }

  return (
    <div className="bg-white rounded-2xl border border-purple-200 shadow-2xs overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900">
            {data ? 'Email Results' : preview ? 'Preview Campaign Email' : 'Send Campaign Email'}
          </h2>
          <p className="text-[11px] text-slate-500 truncate">
            {campaign.Campaign_Name} · {campaign.Campaign_ID}
          </p>
        </div>
        <button
          type="button"
          disabled={isLoading}
          onClick={close}
          aria-label="Close email panel"
          className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 max-h-[75vh] overflow-y-auto space-y-3 text-xs">
        {data ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-900">
              <p role="status" className="font-semibold">Sent {data.sent_count} · Failed {data.failed_count}</p>
            </div>
            {data.failed.map(item => (
              <p key={item.email} className="text-red-700">{item.email} — {item.error}</p>
            ))}
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <Button size="sm" onClick={close} className="bg-[#6222cc] hover:bg-[#521cb0] text-white">Done</Button>
            </div>
          </div>
        ) : (
          <>
            {preview ? (
              <div className="space-y-3">
                <p className="max-h-24 overflow-auto break-words text-slate-600">
                  <span className="font-semibold text-slate-800">To ({recipients.length}):</span> {recipients.join(', ')}
                </p>
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 break-words">
                  <strong className="block text-sm text-slate-900">{draft.subject}</strong>
                  <p className="whitespace-pre-wrap text-slate-700 leading-relaxed">{draft.message}</p>
                  <a href={draft.url} target="_blank" rel="noopener noreferrer" className="inline-block rounded-md bg-[#6222cc] px-4 py-2 text-xs font-semibold text-white">{draft.label}</a>
                  {draft.files.map((m, i) => <p key={i}>Attachment: {m.name}</p>)}
                  {draft.media.map((m, i) => <a key={i} className="block underline" href={m.url} target="_blank" rel="noopener noreferrer">{m.name}</a>)}
                  <p className="text-[11px] text-slate-500">Registration link: {link}</p>
                </div>
                <p className="text-[11px] text-slate-500">Send now starts delivery immediately, including scheduled campaigns.</p>
                {['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                    This local registration link only works on this computer. Use the public site for external recipients.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {audiences.map(a => (
                    <Button
                      key={a}
                      type="button"
                      size="sm"
                      className={source === a ? 'h-7 text-[11px] capitalize bg-[#6222cc] hover:bg-[#521cb0] text-white' : 'h-7 text-[11px] capitalize border-purple-200 text-[#6222cc]'}
                      variant={source === a ? 'default' : 'outline'}
                      aria-pressed={source === a}
                      onClick={() => { setSource(a); setSearch(''); }}
                    >
                      {a} ({selected[a].length})
                    </Button>
                  ))}
                </div>
                <Input aria-label="Search recipients" placeholder="Search by name or email" value={search} onChange={e => setSearch(e.target.value)} className="h-8 text-xs" />
                {contacts.isError ? (
                  <button type="button" onClick={() => contacts.refetch()} className="text-red-700 underline">
                    Could not load recipients. Retry
                  </button>
                ) : !contacts.currentData ? (
                  <p className="text-slate-500">Loading recipients…</p>
                ) : (
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!available.length}
                        checked={!!available.length && available.every(c => checked.has(c.id))}
                        onChange={e => select(available, e.target.checked)}
                      />
                      Select all matching {source} with email ({available.length})
                    </label>
                    <div className="max-h-36 divide-y overflow-y-auto rounded-lg border border-slate-200">
                      {!matches.length && <p className="p-3 text-slate-500">No matching {source}.</p>}
                      {matches.map(c => (
                        <label className="flex items-center gap-2.5 p-2 hover:bg-slate-50 cursor-pointer" key={c.id}>
                          <input type="checkbox" disabled={!c.email} checked={checked.has(c.id)} onChange={e => select([c], e.target.checked)} />
                          <span className="min-w-0">
                            <span className="block font-medium text-slate-800 truncate">{c.name}</span>
                            <span className="block text-[11px] text-slate-500 truncate">{c.email || 'No email'}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                <RecipientImport batch={batch} selected={imported} busy={reading} setBusy={setReading}
                  onChange={(file, emails) => { setBatch(file); setImported(emails); }} />
                {invalid.length ? (
                  <p role="alert" className="text-red-700">Check addresses: {invalid.join(', ')}</p>
                ) : (
                  <p aria-live="polite" className="text-[11px] text-slate-500">Unique recipients ({recipients.length})</p>
                )}
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Subject</span>
                  <Input maxLength={250} value={subject} onChange={e => { setEdited(true); setSubject(e.target.value); }} className="h-8 text-xs" />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Message</span>
                  <Textarea rows={4} value={message} onChange={e => { setEdited(true); setMessage(e.target.value); }} className="text-xs" />
                </label>
              </div>
            )}
            {error && <p role="alert" className="text-red-700">{problem(error, 'Delivery status unknown. Check before retrying.')}</p>}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" size="sm" disabled={isLoading} variant="outline" onClick={() => preview ? setPreview(false) : close()} className="border-purple-200 text-[#6222cc]">
                {preview ? 'Edit' : 'Cancel'}
              </Button>
              <Button type="button" size="sm" disabled={!canSend} onClick={() => preview ? deliver() : setPreview(true)} className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                {isLoading ? 'Sending…' : preview ? 'Send now' : 'Preview'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function SalesLeadsPanel({ campaigns }: { campaigns: Campaign[] }) {
  const [filters, setFilters] = useState({ search: '', stage: '', campaign: '', product: '', fromdate: '', todate: '' });
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<Registration | null>(null);
  const params = { ...filters, page, fromdate: filters.fromdate || undefined, todate: filters.todate || undefined };
  const query = useSalesRegistrationsQuery(params, { refetchOnMountOrArgChange: true });
  const [download, exporting] = useExportSalesRegistrationsMutation();
  const stats = query.currentData?.stats;
  const rows = query.currentData?.results ?? [];
  const count = query.currentData?.count ?? 0;
  function field(key: keyof typeof filters) {
    return { value: filters[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setFilters({ ...filters, [key]: e.target.value }); setPage(1);
    }};
  }
  async function exportRows() {
    try {
      const csv = await download(params).unwrap();
      const anchor = document.createElement('a');
      anchor.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      anchor.download = 'campaign-leads.csv';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
    } catch { toast.error('Could not export campaign leads'); }
  }
  return (
    <section className="space-y-4 text-sm">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[['Registrations', stats?.total], ['Qualified', stats?.qualified], ['Converted', stats?.converted],
          ['Rejected', stats?.rejected], ['Conversion', stats && (stats.total ? (100 * stats.converted / stats.total).toFixed(1) : 0) + '%']]
          .map(([label, value]) => <div key={label} className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-600">{label}</p><strong className="text-xl">{value ?? '—'}</strong>
          </div>)}
      </div>
      <div className="space-y-4 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap items-end gap-2">
          <Input className="max-w-56" aria-label="Search registrations" placeholder="Search registrations" maxLength={250} {...field('search')} />
          <select className={selectStyle} aria-label="Campaign" {...field('campaign')}>
            <option value="">All campaigns</option>
            {campaigns.map(c => <option key={c.id} value={c.Campaign_ID}>{c.Campaign_Name} · {c.Campaign_ID}</option>)}
          </select>
          <Input className="max-w-40" aria-label="Product" placeholder="Product" maxLength={150} {...field('product')} />
          <select className={selectStyle} aria-label="Status" {...field('stage')}>
            <option value="">All statuses</option>{[...stages, 'Converted'].map(item => <option key={item}>{item}</option>)}
          </select>
          <label>From<Input type="date" max={filters.todate || undefined} {...field('fromdate')} /></label>
          <label>To<Input type="date" min={filters.fromdate || undefined} {...field('todate')} /></label>
          <Button size="sm" variant="outline" onClick={() => query.refetch()}>Refresh</Button>
          <Button size="sm" disabled={!count || exporting.isLoading} onClick={exportRows}>Export CSV</Button>
        </div>
        {query.isError ? <p role="alert">Could not load registrations. Check your filters or refresh.</p>
          : !query.currentData ? <p>Loading registrations…</p> : !rows.length ? <p>No registrations found.</p> :
          <div className="overflow-x-auto"><table className="w-full text-left text-xs">
            <thead><tr>{['Registered', 'Customer', 'Contact', 'Campaign / Product', 'Owner', 'Status', 'Action'].map(text =>
              <th className="p-3 text-slate-600" key={text}>{text}</th>)}</tr></thead>
            <tbody>{rows.map(row => <tr className="border-t" key={row.code + '-' + row.id}>
              <td className="p-3">{new Date(row.created).toLocaleDateString()}</td>
              <td className="p-3"><strong>{row.name}</strong><br />{row.company}<br />{row.city}</td>
              <td className="p-3">{row.email}<br />{row.phone}</td>
              <td className="p-3">{row.campaign}<br />{row.product}</td>
              <td className="p-3">{row.owner || 'Unassigned'}</td>
              <td className="p-3">{row.status}</td>
              <td className="p-3"><Button size="sm" variant="outline" onClick={() => setReview(row)}>Review</Button></td>
            </tr>)}</tbody>
          </table></div>}
        <div className="flex items-center justify-end gap-3">
          {count} registrations · Page {page}
          <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="outline" disabled={page * 10 >= count} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </div>
      {review && <SalesLeadReview row={review} close={() => setReview(null)} saved={() => {
        setReview(null); if (rows.length === 1 && page > 1 && filters.stage) setPage(page - 1);
      }} />}
    </section>
  );
}

function SalesLeadReview({ row, close, saved }: { row: Registration; close: () => void; saved: () => void }) {
  const [stage, setStage] = useState(row.status);
  const [owner, setOwner] = useState(row.assigned_to);
  const [notes, setNotes] = useState(row.remarks);
  const staff = useCampaignEmployeesQuery();
  const [update, { isLoading, error }] = useEditSalesRegistrationMutation();
  async function save(status: string) {
    try {
      await update({ id: row.id, Status: status, Remarks: notes, assigned_to: owner }).unwrap();
      toast.success('CRM lead updated');
      saved();
    } catch { /* The dialog displays the API error. */ }
  }
  return <Dialog open onOpenChange={value => { if (!value && !isLoading) close(); }}>
    <DialogContent className="max-h-[90vh] overflow-auto text-sm">
      <DialogHeader>
        <DialogTitle>{row.name} · {row.company}</DialogTitle>
        <DialogDescription>{row.campaign} · {row.email} · {row.phone}</DialogDescription>
      </DialogHeader>
      {row.notes && <p className="whitespace-pre-wrap break-words">Customer notes — {row.notes}</p>}
      <p>CRM lead #{row.lead_id} ? Changes apply to this contact across campaigns.</p>
        <label>Status<select className={selectStyle + ' block w-full'} value={stage} onChange={e => setStage(e.target.value)}>
          {Array.from(new Set([...stages, row.status])).map(item => <option key={item}>{item}</option>)}
        </select></label>
        <label>Assigned employee<select className={selectStyle + ' block w-full'} disabled={!staff.data}
          value={owner ?? ''} onChange={e => setOwner(e.target.value ? Number(e.target.value) : null)}>
          <option value="">Unassigned</option>
          {staff.data?.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
        </select></label>
        {staff.isError && <p role="alert">Employee directory unavailable.</p>}
      <label>Follow-up notes<Textarea maxLength={3000} value={notes} onChange={e => setNotes(e.target.value)} /></label>
      {error && <p role="alert" className="text-red-700">{problem(error, 'Could not save this registration.')}</p>}
      <DialogFooter>
        <Button variant="outline" disabled={isLoading} onClick={close}>Close</Button>
        <Button disabled={isLoading} onClick={() => save(stage)}>Save</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

