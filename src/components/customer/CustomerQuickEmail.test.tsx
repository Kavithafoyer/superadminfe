// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CustomerActions } from './CustomerActions';
import type { CustomerRecord } from './customerData';

const { send, upload } = vi.hoisted(() => ({ send: vi.fn(), upload: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/service/api/superAdminService', () => ({
  useUploadCustomerDocumentMutation: () => [upload, {}],
  useSendCustomerQuickEmailMutation: () => [send],
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

function openDraft(empty = false) {
  const customer = { id: '42', email: 'billing@example.com', name: 'Example', contactPerson: 'Jo' } as CustomerRecord;
  render(<CustomerActions customer={customer} emailContext={{
    invoices: [],
    documents: empty ? [] : [
      { id: 1, File: 'contract.pdf', FileName: 'Contract', Account_Id: { id: 42 } },
      { id: 2, File: 'other.pdf', FileName: 'Other account', Account_Id: { id: 43 } },
    ],
  }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Quick Email' }));
}

const change = (name: RegExp, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });

test('validates CC, attaches scoped customer document, and sends email', async () => {
  send.mockReturnValue({ unwrap: async () => ({ status: true }) });
  openDraft();
  expect(await screen.findByText('billing@example.com')).toBeTruthy();

  fireEvent.click(screen.getByText('Attachments'));
  expect(screen.queryByText('Other account')).toBeNull();
  change(/^Select customer document/, '1');
  expect(await screen.findByText('Contract')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Cc' }));
  change(/^Cc/, 'bad');
  change(/^Subject/, 'Renewal Update');
  change(/^Message/, 'Hello Jo');
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(send).not.toHaveBeenCalled();

  change(/^Cc/, 'admin@example.com');
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));

  const body = send.mock.calls[0][0] as FormData;
  expect(body.get('subject')).toBe('Renewal Update');
  expect(body.get('message')).toBe('Hello Jo');
  expect(body.get('account_id')).toBe('42');
  expect(body.get('recipient')).toBe('billing@example.com');
  expect(body.getAll('cc')).toEqual(['admin@example.com']);
  expect(body.get('document_id')).toBe('1');
});

test('uploads a new customer document and attaches it before sending', async () => {
  upload.mockReturnValue({
    unwrap: async () => ({ status: true, data: { id: 17, Account_Id: { id: 42 }, File: '/media/terms.pdf', FileName: 'Terms.pdf' } }),
  });
  send.mockReturnValue({ unwrap: async () => ({ status: true }) });
  openDraft(true);

  fireEvent.click(screen.getByText('Attachments'));
  fireEvent.change(screen.getByLabelText('New customer document'), {
    target: { files: [new File(['sample'], 'Terms.pdf', { type: 'application/pdf' })] },
  });
  expect(await screen.findByText('Terms.pdf')).toBeTruthy();
  expect(upload.mock.calls[0][0].get('Account_Id')).toBe('42');

  change(/^Subject/, 'Terms');
  change(/^Message/, 'Please review');
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  expect(send.mock.calls[0][0].get('document_id')).toBe('17');
});
