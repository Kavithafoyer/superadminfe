'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mail, Paperclip, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useGetCompanyDetailsQuery, usePurchaseInvoiceActionMutation, useSendCustomerQuickEmailMutation,
  useUploadCustomerDocumentMutation,
  type CustomerMailTemplate, useGetCustomerMailStartersQuery, useGetCustomerMailTemplatesQuery, useGetCustomerMailSenderQuery, useSetupCustomerMailTemplatesMutation,
  type RenewalDueRecord, type CustomerOverviewAnalyticsData, type DocumentMasterRecord, type InvoiceRecord } from '@/service/api/superAdminService';
import type { CustomerRecord } from './customerData';
import { invoiceAmount } from './CustomerInvoiceDialog';

export type EmailContext = {
  overview?: CustomerOverviewAnalyticsData;
  renewals?: RenewalDueRecord[];
  invoices: InvoiceRecord[];
  documents: DocumentMasterRecord[];
  documentsError?: boolean;
  documentsLoading?: boolean;
  refreshDocuments?: () => void;
  invoicesError?: boolean;
};

function renderFields(text: string, values: Record<string, string | null | undefined>) {
  return text.replace(/{{\s*(\w+)\s*}}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) && values[key]?.trim() ? values[key]!.trim() : placeholder);
}

function plainText(body: string) {
  if (!/<[a-z][^>]*>/i.test(body)) return body;
  const doc = new DOMParser().parseFromString(body, 'text/html');
  doc.querySelectorAll('script,style').forEach(el => el.remove());
  doc.querySelectorAll('br,p,div,li').forEach(el => el.after('\n'));
  return doc.body.textContent?.trim() || '';
}

const field = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 focus:outline-purple-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
const label = 'block min-w-0 text-xs font-semibold text-slate-700 dark:text-slate-300';

function documentName(doc: DocumentMasterRecord) {
  return doc.FileName || doc.Document_Id || doc.File?.split('?')[0].split('/').pop() || String(doc.id);
}

export function CustomerQuickEmail({ customer, context, close }: {
  customer: CustomerRecord; context: EmailContext; close: () => void;
}) {
  const [send] = useSendCustomerQuickEmailMutation();
  const [viewInvoice] = usePurchaseInvoiceActionMutation();
  const { data: company, isLoading: companyLoading } = useGetCompanyDetailsQuery();
  const options = { refetchOnMountOrArgChange: true };
  const { data: saved = [], isFetching, isError: templatesError, refetch: reloadTemplates } = useGetCustomerMailTemplatesQuery(undefined, options);
  const { data: sender, isError: senderError } = useGetCustomerMailSenderQuery(undefined, options);
  const [setup, { isLoading: installing }] = useSetupCustomerMailTemplatesMutation();
  const { data: starters = [], isError: startersError, refetch: reloadStarters } = useGetCustomerMailStartersQuery(undefined, options);
  const [added, setAdded] = useState<CustomerMailTemplate>();
  const templates = added && !saved.some(t => t.id === added.id) ? [...saved, added] : saved;
  const available = starters.filter(entry => !templates.some(t => t.Channel_Metadata?.quick_email_code === entry.code));
  const [templateId, setTemplateId] = useState('');
  const template = templates.find(t => String(t.id) === templateId);
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [invoiceId, setInvoiceId] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [upload, { isLoading: uploading }] = useUploadCustomerDocumentMutation();
  const [newDocuments, setNewDocuments] = useState<DocumentMasterRecord[]>([]);
  const [file, setFile] = useState<File>();
  const choosingFile = documentId === 'upload';
  const [preview, setPreview] = useState<{ id: string; subject: string; message: string; pdf?: Blob; url?: string; cc: string[] }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const purchases = context.invoices.filter(i => i.purchaseInvoiceId != null && String(i.Customer_Id?.id ?? i.Customer_Id) === customer.id);
  const belongsToCustomer = (d: DocumentMasterRecord) =>
    d.id != null && d.File && !d.Is_Deleted && String(d.Account_Id?.id ?? d.Account_Id) === customer.id;
  const documents = [...context.documents, ...newDocuments.filter(added =>
    !context.documents.some(d => String(d.id) === String(added.id)))].filter(belongsToCustomer);
  const invoice = purchases.find(i => String(i.purchaseInvoiceId) === invoiceId);
  const doc = documents.find(d => String(d.id) === documentId);
  const plans = context.overview?.subscribed_products ?? [];
  const [planId, setPlanId] = useState('');
  const [seats, setSeats] = useState('');
  const [renewalId, setRenewalId] = useState('');
  const renewals = (context.renewals ?? []).filter(r =>
    !['completed', 'cancelled', 'canceled', 'failed'].includes((r.Renewal_Status || r.status || '').toLowerCase())
    && (r.RenewalAmount ?? r.PlanNetAmount) != null);
  const renewal = renewals.find(row => String(row.id) === renewalId);
  const contract = plans.find(item => String(item.id) === planId);
  const tokens = [template?.Subject, template?.Body_Template].join(' ');
  const uses = (key: string) => tokens.replace(/\s/g, '').includes('{{' + key + '}}');
  const code = template?.Channel_Metadata?.quick_email_code;
  const paymentReminder = code === 'PAYMENT_REMINDER';
  const needsInvoice = paymentReminder || code === 'SEND_INVOICE' || uses('invoice_number') || uses('invoice_total');
  const needsPlan = uses('product_name') || uses('plan_name') || uses('end_date');
  const additional = uses('additional_seats');
  const needsRenewal = uses('renewal_amount');
  const values = {
    ...sender,
    customer_name: customer.name,
    contact_name: customer.contactPerson && customer.contactPerson !== '—' ? customer.contactPerson : customer.name,
    customer_email: customer.email,
    product_name: contract?.name,
    plan_name: contract?.edition,
    end_date: contract?.end_date,
    renewal_date: needsRenewal ? renewal?.RenewalDate : context.overview?.kpis?.next_renewal,
    renewal_amount: renewal && invoiceAmount(renewal.RenewalAmount ?? renewal.PlanNetAmount),
    invoice_number: invoice?.Invoice_Id,
    invoice_total: invoice?.NetAmount != null ? invoiceAmount(invoice.NetAmount, invoice.Currency) : undefined,
    additional_seats: seats,
  };
  const draftSubject = renderFields(template?.Subject ?? '', values).replace(/[\r\n]+/g, ' ');
  const draftMessage = renderFields(plainText(template?.Body_Template ?? ''), values);
  const subjectText = subject ?? draftSubject;
  const messageText = message ?? draftMessage;
  const unresolved = /{{[^{}]+}}/.test(subjectText + messageText);
  const hasEdits = subject !== undefined || message !== undefined;
  function resetCopy() {
    if (hasEdits && !window.confirm('Replace your edits with the selected template and details?')) return false;
    setSubject(undefined); setMessage(undefined); setError('');
    return true;
  }
  function selectTemplate(id: string) {
    setTemplateId(id);
    setInvoiceId(''); setPlanId(''); setSeats(''); setRenewalId('');
    setSubject(undefined); setMessage(undefined); setError('');
  }

  async function install(code?: string) {
    setError('');
    try {
      const result = await setup(code).unwrap();
      if (result.template) {
        setAdded(result.template);
        selectTemplate(String(result.template.id));
      }
      toast.success(result.created ? 'Email templates added.' : 'No new templates added.');
    } catch (err) {
      const message = (err as { data?: { message?: string } }).data?.message;
      setError(message || 'Could not add templates. Check your organization settings.');
    }
  }

  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url); }, [preview]);

  async function uploadDocument() {
    if (!file || lock.current) return;
    if (!file.size || file.size > 10 * 1024 * 1024) {
      setError('Choose a nonempty document up to 10 MB.');
      return;
    }
    lock.current = true;
    setError('');
    const body = new FormData();
    body.set('Account_Id', customer.id);
    body.set('File', file);
    body.set('FileName', file.name);
    try {
      const response = await upload(body).unwrap();
      const saved = response?.data;
      if (!response?.status || !saved || !belongsToCustomer(saved)) throw new Error();
      setNewDocuments(previous => [...previous, saved]);
      setDocumentId(String(saved.id));
      setFile(undefined);
      toast.success('Saved to customer documents and attached to this draft.');
    } catch {
      setError('Could not confirm the upload. Refresh the document list before trying again.');
    } finally {
      lock.current = false;
    }
  }

  async function prepare(event: React.FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    const addresses = [...new Set(cc.split(/[,;]/).map(v => v.trim().toLowerCase()).filter(Boolean))];
    if (addresses.length > 10 || addresses.some(v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) {
      setError('Enter up to 10 valid CC addresses separated by commas.'); return;
    }
    if (unresolved || (templateId && !template)) { setError('Resolve missing fields or choose a different template.'); return; }
    if (!subjectText.trim() || !messageText.trim()) { setError('Enter a subject and message.'); return; }
    if ((invoiceId && !invoice) || (documentId && !doc)) { setError('Select the attachment again.'); return; }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      let pdf: Blob | undefined;
      if (invoice) {
        const response = await viewInvoice({ action: 'view_pdf', id: invoice.purchaseInvoiceId, Invoice_No: invoice.Invoice_Id }).unwrap();
        const record = response?.data;
        if (!response?.status || String(record?.id) !== invoiceId || record.Invoice_No !== invoice.Invoice_Id ||
            String(record.Customer_Id?.id ?? record.Customer_Id) !== customer.id) throw new Error();
        const { invoiceEmailPdf } = await import('./invoiceEmailPdf');
        pdf = await invoiceEmailPdf(record, company);
      }
      setPreview({ id: crypto.randomUUID(), subject: subjectText.trim(), message: messageText.trim(), cc: addresses, pdf, url: pdf && URL.createObjectURL(pdf) });
    } catch {
      setError('Could not prepare the preview. Check the selected invoice and try again.');
    } finally { lock.current = false; setBusy(false); }
  }

  async function deliver() {
    if (!preview || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    const body = new FormData();
    body.set('request_id', preview.id);
    body.set('account_id', customer.id);
    body.set('recipient', customer.email.trim());
    preview.cc.forEach(address => body.append('cc', address));
    if (templateId) body.set('template_id', templateId);
    body.set('subject', preview.subject);
    body.set('message', preview.message);
    if (documentId) body.set('document_id', documentId);
    if (preview.pdf) {
      body.set('invoice_id', invoiceId);
      body.set('invoice_pdf', preview.pdf, 'invoice.pdf');
    }
    try {
      await send(body).unwrap();
      toast.success('Email accepted by the mail server.');
      close();
    } catch (err) {
      const detail = (err as { data?: { message?: string } }).data?.message;
      setError(detail || 'Could not confirm sending. Check Activity History before retrying.');
    } finally { lock.current = false; setBusy(false); }
  }

  return (
    <Sheet open onOpenChange={open => { if (!open && !busy && !uploading) close(); }}>
      <SheetContent showCloseButton={!busy && !uploading} className="w-full gap-0 overflow-hidden dark:bg-slate-950 data-[side=right]:w-full data-[side=right]:sm:inset-y-4 data-[side=right]:sm:right-4 data-[side=right]:sm:h-[calc(100vh-2rem)] data-[side=right]:sm:max-w-lg data-[side=right]:sm:rounded-2xl data-[side=right]:sm:border data-[side=right]:sm:shadow-xl">
        <SheetHeader className="flex-row items-center gap-3 border-b border-purple-100 bg-[#f3eafa] px-5 py-3.5 pr-12 dark:border-purple-900 dark:bg-purple-950/60">
          <div className="rounded-xl bg-white p-2 text-[#6222cc] dark:bg-purple-900 dark:text-purple-200"><Mail className="size-5" /></div>
          <div className="min-w-0">
            <SheetTitle className="text-base font-bold text-slate-900 dark:text-slate-100">{preview ? 'Preview email' : 'Quick Email'}</SheetTitle>
            <SheetDescription className="truncate text-xs">{customer.name}</SheetDescription>
          </div>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {preview ? (
            <article className="space-y-4 break-words">
              <p>To: {customer.email}</p>
              {!!preview.cc.length && <p>CC: {preview.cc.join(', ')}</p>}
              <h3 className="border-t pt-4 text-lg font-bold">{preview.subject}</h3>
              <p className="whitespace-pre-wrap leading-6">{preview.message}</p>
              {preview.url && <a className="block text-indigo-700 underline" href={preview.url} target="_blank" rel="noopener noreferrer">Review {invoice?.Invoice_Id}.pdf</a>}
              {doc && <p>Attached document: {documentName(doc)}</p>}
            </article>
          ) : (
            <form id="customer-email" onSubmit={prepare}>
              <fieldset disabled={busy || installing || uploading} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={label}>To<input tabIndex={-1} className={field + ' bg-slate-50 text-slate-500 cursor-default focus:outline-none'} value={customer.email} readOnly /></label>
                  <label className={label}>CC<input className={field} placeholder="Optional, separate addresses with commas" value={cc} onChange={e => setCc(e.target.value)} /></label>
                  <label className={label}>Template<select className={field} value={templateId} onChange={e => {
                    const id = e.target.value;
                    if (hasEdits && !window.confirm('Replace your edits with the selected template?')) return;
                    if (id.startsWith('starter:')) void install(id.slice(8));
                    else selectTemplate(id);
                  }}>
                    <option value="">Custom email</option>
                    {templates.map(t => <option key={t.id} value={t.id}>{t.Template_Name}</option>)}
                    {!!available.length && <optgroup label="Add to organization and use">
                      {available.map(t => <option key={t.code} value={'starter:' + t.code}>{t.name}</option>)}
                    </optgroup>}
                  </select></label>
                  {needsPlan && <label className={label}>Subscription<select required className={field} value={planId} onChange={e => {
                    if (resetCopy()) setPlanId(e.target.value);
                  }}><option value="">{plans.length ? 'Select subscription' : 'No current subscriptions'}</option>{plans.map(p => <option value={p.id} key={p.id}>{p.name} / {p.edition}</option>)}</select></label>}
                  {additional && <label className={label}>Confirmed additional seats<input required className={field} type="number" min={1} value={seats} onChange={e => {
                    if (resetCopy()) setSeats(e.target.value);
                  }} /></label>}
                  {needsRenewal && <label className={label}>Renewal<select required className={field} value={renewalId} onChange={e => {
                    if (resetCopy()) setRenewalId(e.target.value);
                  }}><option value="">Select renewal</option>{renewals.map(r => <option value={r.id} key={r.id}>{r.Renewal_Id} / {r.RenewalDate}</option>)}</select></label>}
                  <label className={label}>Attach invoice PDF<select className={field} value={invoiceId} required={needsInvoice} onChange={e => {
                    if (!needsInvoice || resetCopy()) setInvoiceId(e.target.value);
                  }}>
                    <option value="">{needsInvoice ? 'Select invoice' : 'No invoice'}</option>
                    {purchases.map(i => <option key={i.id} value={i.purchaseInvoiceId} disabled={paymentReminder && !['unpaid','pending','overdue','partial','partially paid'].includes(i.Payment_Status?.toLowerCase() || '')}>{i.Invoice_Id} · {i.Payment_Status} · {invoiceAmount(i.NetAmount, i.Currency)}</option>)}
                  </select></label>
                </div>
                {(isFetching || templatesError || startersError || !!available.length || senderError || (!isFetching && !templatesError && !startersError && !templates.length && !available.length)) && (
                <div className="flex flex-wrap items-center gap-3 text-xs sm:col-span-2">
                  {isFetching && <span>Refreshing templates...</span>}
                  {(templatesError || startersError) && <button type="button" onClick={() => { reloadTemplates(); reloadStarters(); }}>
                    Could not load all templates. Retry
                  </button>}
                  {!!available.length && <>
                    <span>Selecting a starter saves it for your organization.</span>
                    <button type="button" onClick={() => install()} className="font-semibold text-purple-700">
                      {installing ? 'Adding...' : 'Add all available starters'}
                    </button>
                  </>}
                  {!isFetching && !templatesError && !startersError && !templates.length && !available.length &&
                    <span>No active, approved email templates.</span>}
                  {senderError && <span>Sender details unavailable.</span>}
                </div>
                )}
                {unresolved && <p className="text-xs text-amber-700">Select the missing details or replace the remaining placeholders before previewing.</p>}
                <label className={label}>Subject<input required maxLength={300} className={field} value={subjectText} onChange={e => setSubject(e.target.value)} /></label>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="quick-email-message" className={label}>Message</label>
                    {sender?.email_signature && !messageText.includes(sender.email_signature) && (
                      <button type="button" className="text-xs font-semibold text-purple-700 hover:underline cursor-pointer" onClick={() => setMessage([messageText, sender.email_signature].filter(Boolean).join('\n\n'))}>
                        Insert my signature
                      </button>
                    )}
                  </div>
                  <textarea id="quick-email-message" required rows={5} maxLength={20000} className={field} value={messageText} onChange={e => setMessage(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="quick-email-doc" className={label}><Paperclip className="mr-1 inline size-3.5" />Attach customer document</label>
                    {context.refreshDocuments && (
                      <button type="button" disabled={context.documentsLoading} className="text-xs font-semibold text-purple-700 hover:underline cursor-pointer" onClick={() => context.refreshDocuments?.()}>
                        Refresh documents
                      </button>
                    )}
                  </div>
                  <select id="quick-email-doc" className={field} value={documentId} onChange={e => {
                    setDocumentId(e.target.value); setFile(undefined); setError('');
                  }}>
                    <option value="">No document</option>
                    <option value="upload">Upload and attach a new document</option>
                    {!!documents.length && <optgroup label="Saved customer documents">
                      {documents.map(d => <option key={d.id} value={d.id}>{documentName(d)}{d.File_Size ? ' · ' + d.File_Size : ''}</option>)}
                    </optgroup>}
                  </select>
                  {(context.documentsLoading || context.documentsError || !documents.length) && (
                    <p role="status" className="text-[11px] text-slate-500">
                      {context.documentsLoading ? 'Refreshing documents…' : context.documentsError
                        ? 'Could not load customer documents.' : 'No saved files for this customer.'}
                    </p>
                  )}
                  {choosingFile && <div className="space-y-3 rounded-xl border p-3">
                    <p className="text-xs">The file will be saved in Documents for {customer.name}, even if you cancel this email.</p>
                    <input aria-label="New customer document" type="file" className="block w-full text-xs"
                      onChange={e => { setFile(e.target.files?.[0]); setError(''); }} />
                    <Button type="button" size="sm" disabled={!file || uploading} onClick={uploadDocument}>
                      {uploading ? 'Uploading…' : 'Save and attach'}
                    </Button>
                  </div>}
                </div>
                <p className="text-xs text-slate-500">Attachments up to 10 MB combined. {context.invoicesError ? 'Some invoices could not be loaded.' : ''}</p>
              </fieldset>
            </form>
          )}
        </div>
        {error && <p role="alert" className="px-5 py-2 text-sm text-rose-700">{error}</p>}
        <footer className="flex justify-end gap-2 border-t p-4">
          <Button type="button" variant="outline" disabled={busy || uploading} onClick={() => { setError(''); if (preview) setPreview(undefined); else close(); }}>{preview ? 'Edit' : 'Cancel'}</Button>
          {preview ? <Button type="button" disabled={busy} className="bg-[#6222cc] text-white hover:bg-purple-800" onClick={deliver}><Send className="size-4" />{busy ? 'Sending…' : 'Send email'}</Button>
            : <Button className="bg-[#6222cc] text-white hover:bg-purple-800" type="submit" form="customer-email" disabled={busy || installing || uploading || choosingFile || (!!invoice && companyLoading)}>{busy ? 'Preparing…' : 'Preview'}</Button>}
        </footer>
      </SheetContent>
    </Sheet>
  );
}
