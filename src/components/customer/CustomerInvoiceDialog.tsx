'use client';

import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { StandardInvoiceTemplate, printStandardInvoice, type StandardInvoiceData } from '../Purchase & Activation/StandardInvoiceTemplate';
import { useGetCompanyDetailsQuery, usePurchaseInvoiceActionMutation, useGetCustomerDocumentListQuery,
  type InvoiceRecord, type DocumentMasterRecord } from '@/service/api/superAdminService';
import { documentUrl } from './CustomerDocuments';

import { SalesInvoiceStatement } from './SalesInvoiceStatement';
export { invoiceAmount } from './SalesInvoiceStatement';

export function CustomerInvoiceDialog({ invoice, onClose }: {
  invoice?: InvoiceRecord | null;
  onClose: () => void;
}) {
  if (!invoice) return null;
  const account = invoice.Customer_Id?.id ?? invoice.Customer_Id;
  const accountId = typeof account === 'number' || typeof account === 'string' ? String(account) : '';
  if (invoice.purchaseInvoiceId == null) {
    return (
      <SalesInvoiceStatement invoice={invoice} onClose={onClose}>
        {invoice.id && invoice.Invoice_Id && /^\d+$/.test(accountId) &&
          <InvoiceAttachment key={invoice.id} invoice={invoice} accountId={accountId} />}
      </SalesInvoiceStatement>
    );
  }
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-w-4xl gap-4 p-6">
        <DialogTitle className="pr-8 text-xl font-bold">Invoice {invoice.Invoice_Id || invoice.id}</DialogTitle>
        <p className="text-sm text-slate-600">{invoice.Customer_Name}</p>
        <PurchaseInvoicePreview key={invoice.id} id={invoice.purchaseInvoiceId} number={invoice.Invoice_Id} accountId={accountId} />
      </DialogContent>
    </Dialog>
  );
}

function PurchaseInvoicePreview({ id, number, accountId }: {
  id: number | string;
  number: string;
  accountId: string;
}) {
  const [viewInvoice] = usePurchaseInvoiceActionMutation();
  const { data: companyDetails, isLoading } = useGetCompanyDetailsQuery();
  const [invoice, setInvoice] = useState<StandardInvoiceData>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setFailed(false);
    setInvoice(undefined);
    const request = viewInvoice({ action: 'view_pdf', id, Invoice_No: number });
    request.unwrap().then(response => {
      if (!current) return;
      const record = response?.data;
      if (response?.status !== true || String(record?.id) !== String(id) ||
          record?.Invoice_No !== number || String(record.Customer_Id?.id ?? record.Customer_Id) !== accountId) {
        setFailed(true);
        return;
      }
      setInvoice(record);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; request.abort(); };
  }, [id, number, accountId, viewInvoice, attempt]);

  if (failed) return <p role="alert">Could not load this purchase invoice. <button type="button"
    className="text-indigo-700 underline" onClick={() => setAttempt(n => n + 1)}>Retry</button></p>;
  if (!invoice || isLoading) return <p role="status">Loading tax invoice?</p>;
  return (
    <>
      <button type="button" className="ml-auto rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white"
        onClick={() => printStandardInvoice(invoice, companyDetails)}>Print / Save PDF</button>
      <div className="overflow-auto rounded-xl bg-slate-50 p-4">
        <StandardInvoiceTemplate invoice={invoice} companyDetails={companyDetails} />
      </div>
    </>
  );
}

function InvoiceAttachment({ invoice, accountId }: { invoice: InvoiceRecord; accountId: string }) {
  const reference = 'Issued invoice #' + invoice.id + ' / ' + invoice.Invoice_Id;
  const { currentData, isFetching, isError, refetch } = useGetCustomerDocumentListQuery(
    { accountId, search: reference }, { refetchOnMountOrArgChange: true }
  );
  const matches = (doc: DocumentMasterRecord) =>
    !doc.Is_Deleted && String(doc.Account_Id?.id ?? doc.Account_Id) === accountId &&
    doc.File_Type === 'Invoice' && doc.Description === reference;
  const docs = currentData?.filter(matches) ?? [];
  if (isError) return <p role="alert">Could not check invoice files. <button onClick={() => refetch()}>Retry</button></p>;
  if (isFetching || docs.length !== 1 || !docs[0].File) return null;
  return <InvoicePdf key={docs[0].File} doc={docs[0]} />;
}

function InvoicePdf({ doc }: { doc: DocumentMasterRecord }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = '';
    async function load() {
      try {
        const response = await fetch(documentUrl(doc), { signal: controller.signal });
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        if (await blob.slice(0, 5).text() !== '%PDF-') throw new Error();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob.slice(0, blob.size, 'application/pdf'));
        setUrl(objectUrl);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc]);
  if (failed) return <p role="alert">The attached PDF could not be opened. Check the file in Documents.</p>;
  if (!url) return <p role="status">Opening invoice PDF?</p>;
  return <>
    <iframe title="Attached invoice PDF" className="h-[65vh] w-full" src={url} />
    <a className="font-semibold text-indigo-700" href={url} download={doc.FileName || 'invoice.pdf'}>Download attached PDF</a>
  </>;
}
