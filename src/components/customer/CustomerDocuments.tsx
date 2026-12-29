'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useState, useEffect } from 'react';
import { Search, Filter, Eye, Download, Clock, FileText, LayoutGrid, User, X, Loader2, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CustomerRecord } from './customerData';
import { useGetAccountLookupsQuery, useGetCustomerDocumentListQuery, useUploadCustomerDocumentMutation, useDeleteCustomerDocumentMutation, DocumentMasterRecord } from '@/service/api/superAdminService';
import { normalizeApiUrl } from '@/service/baseApi';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { useRestoreCustomerDocumentMutation } from '@/service/api/superAdminService';

export function documentUrl(doc: DocumentMasterRecord) {
  const raw = String(doc.File || '').trim();
  const resolved = /^https?:\/\//i.test(raw)
    ? raw
    : `${normalizeApiUrl().replace(/\/+$/, '')}/${raw.replace(/^\/+/, '')}`;
  return `/api/download-document?url=${encodeURIComponent(resolved)}&name=${encodeURIComponent(doc.FileName || 'document')}`;
}

async function wordText(blob: Blob) {
  const { unzipSync, strFromU8 } = await import('fflate');
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()), {
    filter: entry => entry.name === 'word/document.xml' && entry.originalSize <= 5 * 1024 * 1024,
  });
  if (!files['word/document.xml']) return '';
  const xml = new DOMParser().parseFromString(strFromU8(files['word/document.xml']), 'application/xml');
  return Array.from(xml.getElementsByTagNameNS('*', 'p'), paragraph =>
    Array.from(paragraph.getElementsByTagNameNS('*', 't'), node => node.textContent).join('')
  ).join('\n').trim();
}

type PreviewProps = { doc: DocumentMasterRecord; onRestored: (doc: DocumentMasterRecord) => void };

function MissingDocument({ doc, onRestored }: PreviewProps) {
  const [restore, { isLoading }] = useRestoreCustomerDocumentMutation();
  const [file, setFile] = useState<File>();
  async function attach() {
    if (!file) return;
    const body = new FormData();
    body.set('id', String(doc.id));
    body.set('File', file);
    body.set('FileName', doc.FileName || file.name);
    body.set('File_Type', doc.File_Type || 'Other');
    try {
      const updated = await restore(body).unwrap();
      if (!updated?.File) throw new Error();
      onRestored(updated);
      toast.success('File reattached.');
    } catch {
      toast.error('Could not reattach the file. Check your permissions and try again.');
    }
  }
  return (
    <div className="space-y-3 p-5">
      <p role="alert">The file is missing from storage. Select the original file to restore this document.</p>
      <input aria-label="Original file" type="file" disabled={isLoading} onChange={e => setFile(e.target.files?.[0])} />
      <Button type="button" size="sm" disabled={!file || isLoading} onClick={attach}>
        {isLoading ? 'Uploading…' : 'Reattach file'}
      </Button>
    </div>
  );
}

function DocumentPreview({ doc, onRestored, missing, setMissing }: PreviewProps & {
  missing: boolean; setMissing: (missing: boolean) => void;
}) {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<{ url: string; pdf: boolean }>();
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!doc.File) return;
    const controller = new AbortController();
    let url = '';
    async function load() {
      setMessage('');
      setFailed(false);
      setPreview(undefined);
      setText('');
      try {
        const response = await fetch(documentUrl(doc), { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setMissing(true);
          return;
        }
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        const header = String.fromCharCode(...new Uint8Array(await blob.slice(0, 12).arrayBuffer()));
        if (controller.signal.aborted) return;
        const type = header.startsWith('%PDF-') ? 'application/pdf'
          : header.startsWith('\x89PNG\r\n\x1a\n') ? 'image/png'
          : header.startsWith('\xff\xd8\xff') ? 'image/jpeg'
          : /^GIF8[79]a/.test(header) ? 'image/gif'
          : /^RIFF....WEBP/s.test(header) ? 'image/webp' : '';
        if (header.startsWith('PK\x03\x04')) {
          const content = await wordText(blob);
          if (controller.signal.aborted) return;
          if (content) {
            setText(content);
            return;
          }
        }
        if (!type) {
          setMessage('Preview unavailable for this file type. Download the document to open it.');
          return;
        }
        url = URL.createObjectURL(blob.slice(0, blob.size, type));
        setPreview({ url, pdf: type === 'application/pdf' });
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc, attempt, setMissing]);

  const title = doc.FileName || 'Document preview';
  return (
    <div className="flex min-h-40 items-center justify-center rounded-xl border bg-slate-50 text-center text-sm text-slate-600">
      {missing || !doc.File ? <MissingDocument doc={doc} onRestored={onRestored} />
        : text ? <article className="max-h-[60vh] w-full overflow-auto rounded-xl bg-white p-6 text-left">
            <p className="mb-4 text-xs text-slate-500">Word document · Text preview</p>
            <div className="whitespace-pre-wrap break-words leading-7 text-slate-900">{text}</div>
          </article>
        : failed ? <div role="alert">Could not load the preview. <Button size="sm" variant="outline" onClick={() => setAttempt(n => n + 1)}>Retry</Button></div>
        : message ? <p className="p-4">{message}</p>
        : !preview ? <span role="status">Loading preview…</span>
        : preview.pdf ? <iframe title={title} src={preview.url} className="h-[65vh] w-full rounded-xl" />
        : <img alt={title} src={preview.url} className="max-h-[65vh] max-w-full object-contain" onError={() => setFailed(true)} />}
    </div>
  );
}

function DocumentAction({ label, ...props }: React.ComponentProps<'button'> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<button {...props} aria-label={label} />} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function CustomerDocuments({ fullCustomers, documentAccount, fixedCustomer, onBack }: {
  fullCustomers: CustomerRecord[];
  documentAccount?: string | null;
  fixedCustomer?: CustomerRecord;
  onBack: () => void;
}) {
  const { data: accountLookups } = useGetAccountLookupsQuery();
  // Customer Documents state & query (triggered by "Documents" subtab)
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [debouncedDocSearch, setDebouncedDocSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState<string>('ALL');
  const [debouncedDocTypeFilter, setDebouncedDocTypeFilter] = useState<string>('ALL');
  const [customerFilter, setSelectedDocCustomerId] = useState<string>(documentAccount || 'ALL');
  const selectedDocCustomerId = fixedCustomer ? fixedCustomer.id || fixedCustomer.customerId : customerFilter;
  const [isUploadDocModalOpen, setIsUploadDocModalOpen] = useState(false);
  const [selectedDocDetail, setSelectedDocDetail] = useState<DocumentMasterRecord | null>(null);
  const [missing, setMissing] = useState(false);

  const [uploadFormData, setUploadFormData] = useState<{
    accountId: string;
    fileName: string;
    fileType: string;
    description: string;
    file: File | null;
  }>({
    accountId: '',
    fileName: '',
    fileType: 'Contract',
    description: '',
    file: null,
  });

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedDocSearch(docSearchQuery);
    }, 350);
    return () => clearTimeout(handler);
  }, [docSearchQuery]);

  useEffect(() => {
    if (docTypeFilter === 'ALL' || !docTypeFilter.trim()) {
      setDebouncedDocTypeFilter('ALL');
      return;
    }
    const handler = setTimeout(() => {
      setDebouncedDocTypeFilter(docTypeFilter.trim());
    }, 300);
    return () => clearTimeout(handler);
  }, [docTypeFilter]);

  const {
    currentData: customerDocumentsData = [],
    isLoading: isDocLoading,
    isError: isDocError,
    isFetching: isDocFetching,
    refetch: refetchDocuments,
  } = useGetCustomerDocumentListQuery(
    {
      accountId: selectedDocCustomerId !== 'ALL' ? selectedDocCustomerId : undefined,
      fileType: debouncedDocTypeFilter !== 'ALL' ? debouncedDocTypeFilter : undefined,
      search: debouncedDocSearch.trim() || undefined,
    },
    { refetchOnMountOrArgChange: true }
  );

  const [uploadCustomerDoc, { isLoading: isUploadingDoc }] = useUploadCustomerDocumentMutation();
  const [deleteCustomerDoc, { isLoading: isDeletingDoc }] = useDeleteCustomerDocumentMutation();

  const handleUploadDocumentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const accountId = fixedCustomer ? fixedCustomer.id : uploadFormData.accountId;
    if (!accountId) {
      toast.error('Please select a customer account');
      return;
    }
    if (!uploadFormData.fileName.trim()) {
      toast.error('Please enter a document title or filename');
      return;
    }

    try {
      let fileBase64 = '';
      if (uploadFormData.file) {
        fileBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = String(reader.result || '');
            const base64 = res.includes(',') ? res.split(',')[1] : res;
            resolve(base64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(uploadFormData.file!);
        });
      }

      await uploadCustomerDoc({
        Account_Id: accountId,
        FileName: uploadFormData.fileName.trim(),
        File_Type: uploadFormData.fileType.trim() || 'Other',
        Description: uploadFormData.description.trim(),
        File: fileBase64,
      }).unwrap();

      toast.success('Document uploaded successfully');
      setIsUploadDocModalOpen(false);
      setUploadFormData({
        accountId: '',
        fileName: '',
        fileType: 'Contract',
        description: '',
        file: null,
      });
      refetchDocuments();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to upload document');
    }
  };

  const handleDeleteDocument = async (id: string | number, name?: string) => {
    if (!confirm(`Are you sure you want to delete "${name || 'this document'}"?`)) return;
    try {
      await deleteCustomerDoc({ id }).unwrap();
      toast.success('Document deleted successfully');
      refetchDocuments();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to delete document');
    }
  };

  function openUpload() {
    const account = fullCustomers.find(c => (c.customerId || c.id) === selectedDocCustomerId);
    setUploadFormData(prev => ({ ...prev, accountId: account?.id || '' }));
    setIsUploadDocModalOpen(true);
  }

  return (
    <>
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 text-[#5046e5] rounded-xl border border-purple-100 shrink-0">
                <FileText className="h-5 w-5 stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Customer Documents &amp; Contracts
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-[#5046e5]">
                    {isDocError || isDocLoading ? 'Documents' : customerDocumentsData.length + ' Documents'}
                  </span>
                  {isDocFetching && (
                    <span className="flex items-center gap-1 text-[11px] text-[#5046e5] font-semibold">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Syncing...
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Centralized repository for Master Service Agreements (MSA), NDAs, SLA contracts, compliance certificates, and invoices
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  try {
                    refetchDocuments();
                  } catch (_) {}
                }}
                disabled={isDocFetching}
                className="h-8.5 gap-1.5 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer shadow-xs"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 text-slate-500', isDocFetching && 'animate-spin')} />
                <span>{isDocFetching ? 'Syncing...' : 'Refresh'}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={openUpload}
                className="h-8.5 gap-1.5 text-xs font-semibold bg-[#5046e5] hover:bg-[#4338ca] text-white rounded-lg cursor-pointer shadow-xs"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                <span>Upload Document</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBack}
                className="h-8.5 gap-1.5 text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer shadow-xs"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Back to Customer List</span>
              </Button>
            </div>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1">Category:</span>
              {['ALL', ...(accountLookups?.document_categories || [])].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDocTypeFilter(cat)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                    docTypeFilter === cat
                      ? 'bg-[#5046e5] text-white shadow-2xs'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                  )}
                >
                  {cat === 'ALL' ? 'All Types' : cat}
                </button>
              ))}

              {/* Custom Category Filter Input */}
              <div className="relative w-44">
                <Input
                  list="filter-doc-category-options"
                  placeholder="Filter category..."
                  value={docTypeFilter === 'ALL' ? '' : docTypeFilter}
                  onChange={(e) => setDocTypeFilter(e.target.value ? e.target.value : 'ALL')}
                  className="h-7.5 pr-7 text-xs bg-white border-slate-200/90 rounded-lg"
                />
                {docTypeFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setDocTypeFilter('ALL')}
                    aria-label="Clear category filter"
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <datalist id="filter-doc-category-options">
                  {(accountLookups?.document_categories || []).map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              {/* Customer Selector Dropdown */}
              {!fixedCustomer && (
                <div className="flex items-center gap-1.5 ml-0 md:ml-3">
                  <span className="text-xs font-semibold text-slate-500">Customer:</span>
                  <CustomerSelect
                    value={selectedDocCustomerId}
                    onChange={(e) => setSelectedDocCustomerId(e.target.value)}
                    className="h-7.5 px-2.5 text-xs bg-white border border-slate-200/90 rounded-lg font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5] cursor-pointer"
                  >
                    <option value="ALL">All Customers</option>
                    {fullCustomers.map((c) => (
                      <option key={c.id} value={c.customerId || c.id}>
                        {c.name} ({c.customerId})
                      </option>
                    ))}
                  </CustomerSelect>
                </div>
              )}
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Search documents by name or notes..."
                value={docSearchQuery}
                onChange={(e) => setDocSearchQuery(e.target.value)}
                className="pl-8 h-8.5 text-xs bg-white border-slate-200 rounded-lg"
              />
              {docSearchQuery && (
                <button aria-label="Clear search"
                  type="button"
                  onClick={() => setDocSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-5">
          <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/90 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Doc ID</th>
                  <th className="py-2.5 px-3">Document Name</th>
                  <th className="py-2.5 px-3">Customer Account</th>
                  <th className="py-2.5 px-3 text-center">Type</th>
                  <th className="py-2.5 px-3 text-right">Size</th>
                  <th className="py-2.5 px-3">Uploaded Date</th>
                  <th className="py-2.5 px-3">Uploaded By</th>
                  <th className="py-2.5 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isDocError ? (
                  <tr>
                    <td colSpan={8} role="alert" className="py-12 text-center text-red-700">
                      Unable to load documents. Select Refresh to try again.
                    </td>
                  </tr>
                ) : isDocLoading || (isDocFetching && !customerDocumentsData.length) ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-[#5046e5]" />
                        <p className="text-xs font-medium text-slate-500">Loading documents from server...</p>
                      </div>
                    </td>
                  </tr>
                ) : customerDocumentsData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText className="h-8 w-8 text-slate-300" />
                        <p className="font-semibold text-slate-600 text-sm">No Documents Found</p>
                        <p className="text-xs text-slate-400">
                          {fixedCustomer
                            ? 'Try clearing the filters or upload a document for this customer.'
                            : selectedDocCustomerId !== 'ALL' || docTypeFilter !== 'ALL' || docSearchQuery
                            ? 'Try clearing your filters or select "All Customers" to see all files.'
                            : 'Upload contracts, SLAs, NDAs, and compliance documents for customer accounts.'}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={openUpload}
                          className="mt-2 h-8 text-xs font-semibold bg-[#5046e5] text-white hover:bg-[#4338ca] rounded-lg gap-1.5"
                        >
                          <UploadCloud className="h-3.5 w-3.5" />
                          <span>Upload First Document</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  customerDocumentsData.map((doc) => {
                    const matchedCustomer = fullCustomers.find(
                      (c) =>
                        c.customerId === doc.Account_Id?.Account_Id ||
                        c.id === doc.Account_Id?.id ||
                        c.id === String(doc.Account_Id) ||
                        c.customerId === String(doc.Account_Id)
                    );
                    const custName =
                      typeof doc.Account_Id === 'object' && doc.Account_Id !== null
                        ? doc.Account_Id.Organization_Name || doc.Account_Id.name || matchedCustomer?.name
                        : matchedCustomer?.name || 'Customer Account';

                    const custId =
                      typeof doc.Account_Id === 'object' && doc.Account_Id !== null
                        ? doc.Account_Id.Account_Id || matchedCustomer?.customerId
                        : matchedCustomer?.customerId || doc.Account_Id || '—';

                    const formattedDate = doc.Created_Date
                      ? new Date(doc.Created_Date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—';

                    const uploaderName =
                      typeof doc.Created_By === 'object' && doc.Created_By !== null
                        ? doc.Created_By.username || doc.Created_By.email || 'Admin'
                        : 'SuperAdmin';

                    const fileExt = (doc.FileName || '').split('.').pop()?.toUpperCase() || doc.File_Type || 'PDF';

                    return (
                      <tr key={doc.id} className="hover:bg-purple-50/30 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                          {doc.Document_Id || `DOC-${doc.id}`}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-slate-100 text-slate-600 rounded-lg shrink-0">
                              <FileText className="h-4 w-4 text-[#5046e5]" />
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 block truncate max-w-[220px]" title={doc.FileName}>
                                {doc.FileName || 'Untitled Document'}
                              </span>
                              {doc.Description && (
                                <span className="text-[11px] text-slate-400 block truncate max-w-[220px]">
                                  {doc.Description}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-slate-800 block">{custName}</span>
                          <span className="text-[11px] font-mono text-slate-400">{custId}</span>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <span
                            className={cn(
                              'inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                              String(doc.File_Type).toLowerCase().includes('contract') && 'bg-purple-100 text-[#5046e5]',
                              String(doc.File_Type).toLowerCase().includes('nda') && 'bg-blue-100 text-blue-700',
                              String(doc.File_Type).toLowerCase().includes('compliance') && 'bg-emerald-100 text-emerald-700',
                              String(doc.File_Type).toLowerCase().includes('invoice') && 'bg-amber-100 text-amber-700',
                              !['contract', 'nda', 'compliance', 'invoice'].some((k) => String(doc.File_Type).toLowerCase().includes(k)) &&
                                'bg-slate-100 text-slate-700'
                            )}
                          >
                            {doc.File_Type || fileExt}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600 whitespace-nowrap">
                          {doc.File_Size || '\u2014'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>{formattedDate}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>{uploaderName}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            {doc.File && (
                              <DocumentAction
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await fetch(documentUrl(doc));
                                    if (!res.ok) throw new Error(`Download failed (${res.status})`);
                                    const blob = await res.blob();
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement('a');
                                    link.href = url;
                                    const encodedName = res.headers.get('Content-Disposition')?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
                                    link.download = encodedName ? decodeURIComponent(encodedName) : doc.FileName || 'document';
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                                  } catch (err) {
                                    toast.error(err instanceof Error ? err.message : 'Failed to download document');
                                  }
                                }}
                                className="p-1 rounded-md text-[#5046e5] hover:bg-purple-50 transition-colors cursor-pointer"
                                label="Download document"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </DocumentAction>
                            )}
                            <DocumentAction
                              type="button"
                              onClick={() => { setMissing(false); setSelectedDocDetail(doc); }}
                              className="p-1 rounded-md text-slate-600 hover:text-[#5046e5] hover:bg-purple-50 transition-colors cursor-pointer"
                              label="View document"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </DocumentAction>
                            <DocumentAction
                              type="button"
                              onClick={() => handleDeleteDocument(doc.id, doc.FileName)}
                              disabled={isDeletingDoc}
                              className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              label="Delete document"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </DocumentAction>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {isUploadDocModalOpen && (
            <div className="order-first rounded-xl border border-[#5046e5]/25 bg-[#f3eafa]/60 p-4 space-y-3.5 shadow-xs">
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#5046e5]/15">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <UploadCloud className="h-4 w-4 text-[#5046e5]" />
                    <span>Upload Customer Document</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Attach agreements, contracts, NDAs, or compliance certificates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsUploadDocModalOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-white/80 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleUploadDocumentSubmit} className="space-y-3">
                {!fixedCustomer && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Customer Account <span className="text-red-500">*</span>
                    </label>
                    <CustomerSelect
                      value={uploadFormData.accountId}
                      onChange={(e) => setUploadFormData({ ...uploadFormData, accountId: e.target.value })}
                      required
                      className="w-full h-8.5 px-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 outline-none focus:ring-1 focus:ring-[#5046e5]"
                    >
                      <option value="">Select Customer Account...</option>
                      {fullCustomers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.customerId})
                        </option>
                      ))}
                    </CustomerSelect>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Document Title / Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    placeholder="e.g. Master Services Agreement 2026.pdf"
                    value={uploadFormData.fileName}
                    onChange={(e) => setUploadFormData({ ...uploadFormData, fileName: e.target.value })}
                    required
                    className="h-8.5 text-xs bg-white border-slate-200 rounded-lg"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Document Category / Type</label>
                  <Input
                    list="upload-doc-category-options"
                    placeholder="Type or select category (e.g. Contract, NDA, SLA)..."
                    value={uploadFormData.fileType}
                    onChange={(e) => setUploadFormData({ ...uploadFormData, fileType: e.target.value })}
                    className="h-8.5 text-xs bg-white border-slate-200 rounded-lg"
                  />
                  <datalist id="upload-doc-category-options">
                    {(accountLookups?.document_categories || []).map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                  {(accountLookups?.document_categories || []).length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {(accountLookups?.document_categories || []).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setUploadFormData({ ...uploadFormData, fileType: cat })}
                          className={cn(
                            'px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer',
                            uploadFormData.fileType === cat
                              ? 'bg-[#5046e5] text-white border-[#5046e5]'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          )}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">File Attachment</label>
                  <div className="border-2 border-dashed border-slate-200 hover:border-[#5046e5] bg-white rounded-xl p-3 text-center transition-colors">
                    <input
                      type="file"
                      id="doc-file-upload"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        if (file) {
                          setUploadFormData((prev) => ({
                            ...prev,
                            file,
                            fileName: prev.fileName ? prev.fileName : file.name,
                          }));
                        }
                      }}
                    />
                    <label htmlFor="doc-file-upload" className="cursor-pointer flex flex-col items-center justify-center gap-1">
                      <UploadCloud className="h-5 w-5 text-slate-400" />
                      <span className="text-xs font-semibold text-slate-700 break-all">
                        {uploadFormData.file ? uploadFormData.file.name : 'Click to select a file'}
                      </span>
                      <span className="text-[10px] text-slate-400">PDF, DOCX, XLSX, ZIP, PNG, JPG (up to 25MB)</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Description / Notes</label>
                  <Textarea
                    placeholder="Optional notes regarding the document or contract terms..."
                    value={uploadFormData.description}
                    onChange={(e) => setUploadFormData({ ...uploadFormData, description: e.target.value })}
                    rows={2}
                    className="text-xs bg-white border-slate-200 rounded-lg"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#5046e5]/15">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsUploadDocModalOpen(false)}
                    className="h-8.5 px-3.5 text-xs font-semibold bg-white border-slate-200 text-slate-700"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isUploadingDoc}
                    className="h-8.5 px-4 bg-[#5046e5] hover:bg-[#4338ca] text-white text-xs font-semibold gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isUploadingDoc ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
                    <span>{isUploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
                  </Button>
                </div>
              </form>
            </div>
          )}
          </div>
        </div>
      {/* View Document Details Modal */}
      <Dialog open={!!selectedDocDetail} onOpenChange={(open) => !open && setSelectedDocDetail(null)}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#5046e5]" />
              <span className="truncate pr-6">{selectedDocDetail?.FileName || 'Document preview'}</span>
            </DialogTitle>
          </DialogHeader>

          {selectedDocDetail && (
            <div className="space-y-3 pt-1 text-xs">
              <DocumentPreview key={selectedDocDetail.id} doc={selectedDocDetail}
                missing={missing} setMissing={setMissing}
                onRestored={updated => {
                  setMissing(false);
                  setSelectedDocDetail(updated);
                }} />
              <details>
                <summary className="cursor-pointer font-semibold text-slate-700">Document details</summary>
                <div className="mt-2 p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-100">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">Document ID:</span>
                    <span className="font-mono font-bold text-slate-800">{selectedDocDetail.Document_Id || `DOC-${selectedDocDetail.id}`}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">File Name:</span>
                    <span className="font-semibold text-slate-800 text-right max-w-[200px] truncate">{selectedDocDetail.FileName || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">File Type:</span>
                    <span className="font-semibold text-[#5046e5]">{selectedDocDetail.File_Type || 'PDF'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">File Size:</span>
                    <span className="font-mono text-slate-700">{selectedDocDetail.File_Size || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">Uploaded Date:</span>
                    <span className="text-slate-700">{selectedDocDetail.Created_Date || '—'}</span>
                  </div>
                </div>

                {selectedDocDetail.Description && (
                  <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100">
                    <span className="text-[11px] font-semibold text-[#5046e5] block mb-0.5">Description</span>
                    <p className="text-slate-700 font-medium">{selectedDocDetail.Description}</p>
                  </div>
                )}

              </details>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                {selectedDocDetail.File && !missing && (
                  <a
                    href={documentUrl(selectedDocDetail)}
                    download
                    className="inline-flex items-center gap-1.5 h-8.5 px-3.5 bg-[#5046e5] hover:bg-[#4338ca] text-white text-xs font-semibold rounded-lg shadow-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download File</span>
                  </a>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedDocDetail(null)}
                  className="h-8.5 px-3.5 text-xs font-semibold border-slate-200 text-slate-700"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
