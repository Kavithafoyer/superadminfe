// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CustomerActions } from './CustomerActions';
import type { CustomerRecord } from './customerData';

const { send, view, setup, upload } = vi.hoisted(() => ({ send: vi.fn(), view: vi.fn(), setup: vi.fn(), upload: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('./invoiceEmailPdf', () => ({ invoiceEmailPdf: async () => new Blob(['%PDF-1.7'], { type: 'application/pdf' }) }));
vi.mock('@/service/api/superAdminService', () => ({
  useGetCustomerMailTemplatesQuery: () => ({ data: [
    { id: 11, Template_Name: 'Personal greeting', Subject: 'Welcome {{customer_name}}', Body_Template: 'Hello {{contact_name}}\n{{email_signature}}' },
    { id: 12, Template_Name: 'Accounts payable', Subject: 'Invoice {{invoice_number}}', Body_Template: 'Total {{invoice_total}}' },
    { id: 13, Template_Name: 'Missing field', Subject: 'Test', Body_Template: '{{unknown}}' },
  ] }),
  useGetCustomerMailSenderQuery: () => ({ isFetching: true, data: { email_signature: 'Morgan Lee\nOperations' } }),
  useGetCustomerMailStartersQuery: () => ({ data: [{ code: 'CUSTOMER_WELCOME', name: 'Welcome email' }] }),
  useSetupCustomerMailTemplatesMutation: () => [setup, {}],
  useUploadCustomerDocumentMutation: () => [upload, {}],
  useSendCustomerQuickEmailMutation: () => [send],
  usePurchaseInvoiceActionMutation: () => [view],
  useGetCompanyDetailsQuery: () => ({ data: {} }),
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

function openDraft(empty = false) {
  const customer = { id: '42', email: 'billing@example.com', name: 'Example', contactPerson: 'Jo' } as CustomerRecord;
  render(<CustomerActions customer={customer} emailContext={{
    invoices: [{ id: 'purchase-8', purchaseInvoiceId: 8, Customer_Id: 42, Invoice_Id: 'INV8',
      NetAmount: 500, InvoiceAmount: 500, Invoice_Date: '2026-01-01', Payment_Status: 'Pending' }],
    documents: empty ? [] : [{ id: 1, File: 'contract.pdf', FileName: 'Contract', Account_Id: { id: 42 } },
      { id: 2, File: 'other.pdf', FileName: 'Other account', Account_Id: { id: 43 } }],
  }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Quick Email' }));
}
const change = (name: RegExp, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });

test('previews a scoped message, validates CC and requires explicit sending', async () => {
  send.mockReturnValue({ unwrap: async () => ({ status: true }) });
  openDraft();
  expect(await screen.findByDisplayValue('billing@example.com')).toBeTruthy();
  expect(screen.queryByText('Other account')).toBeNull();
  change(/^Template/, '11');
  change(/^CC/, 'bad');
  change(/^Attach customer document/, '1');
  fireEvent.click(screen.getByText('Preview'));
  expect(await screen.findByRole('alert')).toBeTruthy();
  change(/^CC/, 'admin@example.com');
  fireEvent.click(screen.getByText('Preview'));
  expect(await screen.findByText(/Hello Jo/)).toBeTruthy();
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Send email'));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  const body = send.mock.calls[0][0] as FormData;
  expect(body.get('template_id')).toBe('11');
  expect(body.get('subject')).toBe('Welcome Example');
  expect(body.get('message')).toBe('Hello Jo\nMorgan Lee\nOperations');
  expect(body.get('account_id')).toBe('42');
  expect(body.get('recipient')).toBe('billing@example.com');
  expect(body.getAll('cc')).toEqual(['admin@example.com']);
  expect(body.get('document_id')).toBe('1');
});

test('previews and sends the selected invoice PDF and preserves failed drafts', async () => {
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = () => 'blob:invoice';
    static revokeObjectURL = vi.fn();
  });
  view.mockReturnValue({ unwrap: async () => ({ status: true, data: { id: 8, Invoice_No: 'INV8', Customer_Id: 42 } }) });
  send.mockReturnValue({ unwrap: async () => { throw { data: { message: 'Mail unavailable' } }; } });
  openDraft();
  await screen.findByDisplayValue('billing@example.com');
  change(/^Template/, '12');
  change(/^Attach invoice PDF/, '8');
  fireEvent.click(screen.getByText('Preview'));
  expect(await screen.findByText('Review INV8.pdf')).toBeTruthy();
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Send email'));
  expect(await screen.findByText('Mail unavailable')).toBeTruthy();
  const body = send.mock.calls[0][0] as FormData;
  expect(body.get('invoice_id')).toBe('8');
  expect(body.get('invoice_pdf')).toBeInstanceOf(Blob);
  fireEvent.click(screen.getByText('Edit'));
  expect(screen.getByDisplayValue('Invoice INV8')).toBeTruthy();
});

test('blocks unresolved fields and supports custom email with the sender signature', async () => {
  openDraft();
  await screen.findByDisplayValue('billing@example.com');
  change(/^Template/, '13');
  fireEvent.click(screen.getByText('Preview'));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(send).not.toHaveBeenCalled();
  change(/^Template/, '');
  change(/^Subject/, 'Custom');
  change(/^Message/, 'Hello');
  fireEvent.click(screen.getByText('Insert my signature'));
  fireEvent.click(screen.getByText('Preview'));
  expect(await screen.findByText(/Hello Morgan Lee Operations/)).toBeTruthy();
  expect(send).not.toHaveBeenCalled();
});

test('selects a starter directly while the sender profile refreshes', async () => {
  setup.mockReturnValue({ unwrap: async () => ({ created: 1, template: {
    id: 99, Template_Name: 'Welcome email', Subject: 'Welcome {{customer_name}}',
    Body_Template: 'Hi {{contact_name}}', Channel_Metadata: { quick_email_code: 'CUSTOMER_WELCOME' },
  } }) });
  openDraft();
  await screen.findByText('Welcome email');
  expect((screen.getByLabelText(/^Template/) as HTMLSelectElement).disabled).toBe(false);
  change(/^Template/, 'starter:CUSTOMER_WELCOME');
  expect(await screen.findByDisplayValue('Hi Jo')).toBeTruthy();
  expect(setup).toHaveBeenCalledWith('CUSTOMER_WELCOME');
  expect((screen.getByLabelText(/^Template/) as HTMLSelectElement).value).toBe('99');
  expect(send).not.toHaveBeenCalled();
});

test('uploads for a customer with no documents and selects the saved file before sending', async () => {
  upload.mockReturnValue({ unwrap: async () => ({ status: true, data: {
    id: 17, Account_Id: { id: 42 }, File: '/media/terms.pdf', FileName: 'Terms.pdf',
  } }) });
  send.mockReturnValue({ unwrap: async () => ({ status: true }) });
  openDraft(true);
  expect(await screen.findByText('No saved files for this customer.')).toBeTruthy();
  change(/^Template/, '11');
  change(/^Attach customer document/, 'upload');
  fireEvent.change(screen.getByLabelText('New customer document'), {
    target: { files: [new File(['sample'], 'Terms.pdf', { type: 'application/pdf' })] },
  });
  fireEvent.click(screen.getByText('Save and attach'));
  expect(await screen.findByDisplayValue('Terms.pdf')).toBeTruthy();
  expect(upload.mock.calls[0][0].get('Account_Id')).toBe('42');
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Preview'));
  expect(await screen.findByText('Attached document: Terms.pdf')).toBeTruthy();
  fireEvent.click(screen.getByText('Send email'));
  expect(send.mock.calls[0][0].get('document_id')).toBe('17');
});

test('rejects an upload result for a different account', async () => {
  upload.mockReturnValue({ unwrap: async () => ({ status: true, data: {
    id: 17, Account_Id: 43, File: '/media/other.pdf', FileName: 'Other.pdf',
  } }) });
  openDraft(true);
  await screen.findByText('No saved files for this customer.');
  change(/^Attach customer document/, 'upload');
  fireEvent.change(screen.getByLabelText('New customer document'), {
    target: { files: [new File(['sample'], 'Terms.pdf')] },
  });
  fireEvent.click(screen.getByText('Save and attach'));
  expect(await screen.findByText(/Could not confirm the upload/)).toBeTruthy();
  expect(screen.queryByText('Other.pdf')).toBeNull();
  expect(send).not.toHaveBeenCalled();
});
