'use client';

import React, { useRef, useState } from 'react';
import { Loader2, Mail, Paperclip, Send, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  useSendCustomerQuickEmailMutation,
  useUploadCustomerDocumentMutation,
  type RenewalDueRecord,
  type CustomerOverviewAnalyticsData,
  type DocumentMasterRecord,
  type InvoiceRecord,
} from '@/service/api/superAdminService';
import type { CustomerRecord } from './customerData';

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

function documentName(doc: DocumentMasterRecord) {
  return doc.FileName || doc.Document_Id || doc.File?.split('?')[0].split('/').pop() || String(doc.id);
}

export function CustomerQuickEmail({
  customer,
  context,
  close,
}: {
  customer: CustomerRecord;
  context: EmailContext;
  close: () => void;
}) {
  const [send] = useSendCustomerQuickEmailMutation();
  const [upload, { isLoading: uploading }] = useUploadCustomerDocumentMutation();

  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [newDocuments, setNewDocuments] = useState<DocumentMasterRecord[]>([]);
  const [attachOpen, setAttachOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const belongsToCustomer = (d: DocumentMasterRecord) =>
    d.id != null && d.File && !d.Is_Deleted && String(d.Account_Id?.id ?? d.Account_Id) === customer.id;
  const documents = [
    ...context.documents,
    ...newDocuments.filter((added) => !context.documents.some((d) => String(d.id) === String(added.id))),
  ].filter(belongsToCustomer);
  const doc = documents.find((d) => String(d.id) === documentId);

  async function uploadDocument(selectedFile?: File) {
    if (!selectedFile || uploading) return;
    setError('');
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('Each attachment must be 10 MB or smaller.');
      return;
    }
    const form = new FormData();
    form.set('Account_Id', customer.id);
    form.set('File', selectedFile);
    form.set('FileName', selectedFile.name);
    form.set('Category', 'Other');
    try {
      const response = await upload(form).unwrap();
      const savedDoc = (response?.data ?? response) as DocumentMasterRecord | undefined;
      if (!savedDoc?.id || !savedDoc?.File || String(savedDoc.Account_Id?.id ?? savedDoc.Account_Id) !== customer.id) {
        setError('Could not confirm the uploaded file.');
        return;
      }
      setNewDocuments((prev) => [savedDoc, ...prev]);
      setDocumentId(String(savedDoc.id));
      setAttachOpen(false);
      context.refreshDocuments?.();
    } catch {
      setError('Could not upload the file. Check the size and file type.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (lock.current) return;
    const addresses = cc
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const bccAddresses = bcc
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (addresses.some((a) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a))) {
      setError('Enter valid CC email addresses separated by commas.');
      return;
    }
    if (bccAddresses.some((a) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a))) {
      setError('Enter valid BCC email addresses separated by commas.');
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setError('Enter a subject and message.');
      return;
    }
    if (documentId && !doc) {
      setError('Select the attachment again.');
      return;
    }

    lock.current = true;
    setBusy(true);
    setError('');

    const body = new FormData();
    body.set('request_id', crypto.randomUUID());
    body.set('account_id', customer.id);
    body.set('recipient', customer.email.trim());
    addresses.forEach((address) => body.append('cc', address));
    bccAddresses.forEach((address) => body.append('bcc', address));
    body.set('subject', subject.trim());
    body.set('message', message.trim());
    if (documentId) body.set('document_id', documentId);

    try {
      await send(body).unwrap();
      toast.success('Email accepted by the mail server.');
      close();
    } catch (err) {
      const detail = (err as { data?: { message?: string } }).data?.message;
      setError(detail || 'Could not confirm sending. Check Activity History before retrying.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Sheet open onOpenChange={(open) => { if (!open && !busy && !uploading) close(); }}>
      <SheetContent
        showCloseButton={!busy && !uploading}
        className="w-full gap-0 overflow-hidden bg-white dark:bg-slate-950 data-[side=right]:w-full data-[side=right]:sm:inset-y-4 data-[side=right]:sm:right-4 data-[side=right]:sm:h-[calc(100vh-2rem)] data-[side=right]:sm:max-w-[34rem] data-[side=right]:sm:rounded-2xl data-[side=right]:sm:border data-[side=right]:sm:border-slate-200/90 data-[side=right]:sm:shadow-2xl"
      >
        <SheetHeader className="flex-row items-center gap-3 border-b border-slate-200/80 bg-gradient-to-r from-[#f8f5ff] to-white px-5 py-4 pr-12 dark:border-slate-800 dark:from-purple-950/40 dark:to-slate-950">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6222cc] text-white shadow-xs">
            <Mail className="size-4" />
          </div>
          <div className="min-w-0">
            <SheetTitle className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              New Message
            </SheetTitle>
            <SheetDescription className="truncate text-xs text-slate-500">
              {customer.name}
            </SheetDescription>
          </div>
        </SheetHeader>

        <form id="customer-email" onSubmit={handleSend} className="flex min-h-0 flex-1 flex-col">
          <fieldset disabled={busy || uploading} className="flex min-h-0 flex-1 flex-col">
            {/* To */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 text-sm dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-16 shrink-0 text-xs font-medium text-slate-400">To</span>
                <span className="inline-flex items-center gap-1.5 truncate rounded-md border border-purple-200/80 bg-purple-50/70 px-2.5 py-0.5 text-xs font-medium text-[#521bb0] dark:border-purple-800 dark:bg-purple-950/50 dark:text-purple-200">
                  {customer.email}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-500">
                {!showCc && (
                  <button type="button" onClick={() => setShowCc(true)} className="hover:text-[#6222cc] cursor-pointer">
                    Cc
                  </button>
                )}
                {!showBcc && (
                  <button type="button" onClick={() => setShowBcc(true)} className="hover:text-[#6222cc] cursor-pointer">
                    Bcc
                  </button>
                )}
              </div>
            </div>

            {/* CC */}
            {showCc && (
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-2.5 text-sm transition-colors focus-within:bg-slate-50/60 dark:border-slate-800">
                <label htmlFor="quick-email-cc" className="w-16 shrink-0 text-xs font-medium text-slate-400">
                  Cc
                </label>
                <input
                  id="quick-email-cc"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  placeholder="Optional, separate addresses with commas"
                  className="w-full bg-transparent py-0.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
                />
              </div>
            )}

            {/* BCC */}
            {showBcc && (
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-2.5 text-sm transition-colors focus-within:bg-slate-50/60 dark:border-slate-800">
                <label htmlFor="quick-email-bcc" className="w-16 shrink-0 text-xs font-medium text-slate-400">
                  Bcc
                </label>
                <input
                  id="quick-email-bcc"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  placeholder="Optional, separate addresses with commas"
                  className="w-full bg-transparent py-0.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
                />
              </div>
            )}

            {/* Subject */}
            <div className="flex items-center gap-3 border-b border-slate-200/80 px-5 py-3 text-sm transition-colors focus-within:bg-slate-50/60 dark:border-slate-800">
              <label htmlFor="quick-email-subject" className="w-16 shrink-0 text-xs font-medium text-slate-400">
                Subject
              </label>
              <input
                id="quick-email-subject"
                required
                maxLength={300}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter email subject..."
                className="w-full bg-transparent py-0.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
              />
            </div>

            {/* Message Body */}
            <div className="flex min-h-0 flex-1 flex-col px-5 py-4">
              <textarea
                id="quick-email-message"
                aria-label="Message"
                required
                maxLength={20000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message..."
                className="min-h-[200px] w-full flex-1 resize-none bg-transparent text-sm leading-6 text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
              />
            </div>

            {/* Selected Attachment Chip */}
            {doc && (
              <div className="mx-5 mb-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <span className="flex items-center gap-1.5 truncate font-medium text-slate-700 dark:text-slate-200">
                  <Paperclip className="size-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{documentName(doc)}</span>
                </span>
                <button
                  type="button"
                  aria-label="Remove attachment"
                  onClick={() => setDocumentId('')}
                  className="ml-2 text-slate-400 hover:text-slate-700"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}

            {/* Attachment Drawer */}
            {attachOpen && (
              <div className="mx-5 mb-3 space-y-2.5 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                {documents.length > 0 && (
                  <select
                    aria-label="Select customer document"
                    value={documentId}
                    onChange={(e) => {
                      setDocumentId(e.target.value);
                      if (e.target.value) setAttachOpen(false);
                    }}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#6222cc] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    <option value="">Choose from saved customer documents...</option>
                    {documents.map((d) => (
                      <option key={d.id} value={d.id}>
                        {documentName(d)}
                        {d.File_Size ? ` · ${d.File_Size}` : ''}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  ref={fileInputRef}
                  aria-label="New customer document"
                  type="file"
                  className="sr-only"
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    setError('');
                    if (picked) void uploadDocument(picked);
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-[#6222cc] hover:bg-purple-50/40 hover:text-[#6222cc] disabled:opacity-60 cursor-pointer dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin text-[#6222cc]" />
                      <span>Uploading &amp; attaching…</span>
                    </>
                  ) : (
                    <>
                      <Upload className="size-3.5 text-[#6222cc]" />
                      <span>Browse file from computer (max 10 MB)</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </fieldset>

          {error && (
            <p role="alert" className="px-5 pb-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}

          <footer className="flex items-center justify-between gap-2 border-t border-slate-200/80 px-5 py-3 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAttachOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Paperclip className="size-3.5" />
                Attachments
              </button>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" disabled={busy || uploading} onClick={close}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busy || uploading}
                className="gap-1.5 bg-[#6222cc] text-white hover:bg-[#521bb0]"
              >
                <Send className="size-3.5" />
                {busy ? 'Sending…' : 'Send'}
              </Button>
            </div>
          </footer>
        </form>
      </SheetContent>
    </Sheet>
  );
}
