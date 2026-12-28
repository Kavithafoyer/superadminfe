// @vitest-environment jsdom
import { Blob as NodeBlob } from 'node:buffer';
import React from 'react';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CustomerInvoiceDialog } from './CustomerInvoiceDialog';
import { CustomerDocuments } from './CustomerDocuments';
import { TooltipProvider } from '@/components/ui/tooltip';
import { zipSync, strToU8 } from 'fflate';

const { list } = vi.hoisted(() => ({ list: vi.fn() }));

vi.mock('@/service/api/superAdminService', () => ({
  useGetAccountLookupsQuery: () => ({}),
  useGetCustomerDocumentListQuery: list.mockReturnValue({
    currentData: [{ id: 1, FileName: 'Contract', File: 'https://example.invalid/file' }],
  }),
  useUploadCustomerDocumentMutation: () => [vi.fn(), {}],
  useRestoreCustomerDocumentMutation: () => [() => ({ unwrap: async () => ({
    id: 1, FileName: 'Contract', File: 'https://example.invalid/restored',
  }) }), {}],
  useDeleteCustomerDocumentMutation: () => [vi.fn(), {}],
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('restores a missing file and previews the Word text on the same record', async () => {
  const bytes = zipSync({ 'word/document.xml': strToU8('<w:document xmlns:w="urn:word"><w:p><w:t>Sample contract</w:t></w:p></w:document>') });
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce({ status: 404, ok: false })
    .mockResolvedValueOnce({ status: 200, ok: true, blob: async () => new NodeBlob([Uint8Array.from(bytes)]) }));
  render(<TooltipProvider><CustomerDocuments fullCustomers={[]} onBack={vi.fn()} /></TooltipProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'View document' }));
  const input = await screen.findByLabelText('Original file');
  expect(screen.queryByRole('link')).toBeNull();
  fireEvent.change(input, { target: { files: [new File(['sample'], 'contract.docx')] } });
  fireEvent.click(screen.getByText('Reattach file'));
  await screen.findByText('Sample contract');
});

test.each(['pdf', 'image', 'unsupported'])('previews extensionless files: %s', async kind => {
  const header = kind === 'pdf' ? '%PDF-1.7' : kind === 'image' ? 'GIF89a' : '<html>';
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => new NodeBlob([header]) })));
  const revoke = vi.fn();
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = () => 'blob:preview';
    static revokeObjectURL = revoke;
  });
  render(<TooltipProvider><CustomerDocuments fullCustomers={[]} onBack={vi.fn()} /></TooltipProvider>);
  const view = screen.getByRole('button', { name: 'View document' });
  fireEvent.click(view);
  const dialog = await screen.findByRole('dialog');
  if (kind === 'unsupported') {
    await screen.findByText(/Preview unavailable/);
    expect(screen.getByRole('link').getAttribute('href')).toContain('/api/download-document');
  } else {
    const element = kind === 'pdf' ? await within(dialog).findByTitle('Contract') : await screen.findByRole('img');
    await waitFor(() => expect(element.getAttribute('src')).toBe('blob:preview'));
    cleanup();
    expect(revoke).toHaveBeenCalledWith('blob:preview');
  }
});



test('uses the upload account ID and distinguishes errors from empty results', () => {
  list.mockReturnValueOnce({ isError: true });
  const account = { id: '42', customerId: 'ACC-42' } as import('./customerData').CustomerRecord;
  render(<TooltipProvider><CustomerDocuments fullCustomers={[account]} fixedCustomer={account} onBack={vi.fn()} /></TooltipProvider>);
  expect(list).toHaveBeenCalledWith(expect.objectContaining({ accountId: '42' }), expect.anything());
  expect(screen.getByRole('alert').textContent).toContain('Unable to load documents');
  expect(screen.queryByText('0 Documents')).toBeNull();
});

test('opens only the PDF attached to this account and invoice', async () => {
  const doc = { Account_Id: { id: 42 }, File_Type: 'Invoice', Description: 'Issued invoice #7 / INV-A',
    FileName: 'issued.pdf', File: 'https://example.invalid/issued.pdf' };
  list.mockReturnValue({ currentData: [
    { ...doc, Account_Id: { id: 99 }, File: 'https://example.invalid/wrong.pdf' }, doc,
  ] });
  const bytes = new NodeBlob(['%PDF-1.7 original bytes']);
  const fetchPdf = vi.fn(async () => ({ ok: true, blob: async () => bytes }));
  vi.stubGlobal('fetch', fetchPdf);
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = () => 'blob:issued';
    static revokeObjectURL = vi.fn();
  });
  render(<CustomerInvoiceDialog invoice={{ id: 7, Invoice_Id: 'INV-A', Customer_Id: { id: 42 },
    Invoice_Date: '2026-01-01', InvoiceAmount: 100, NetAmount: 100 }} onClose={vi.fn()} />);
  expect((await screen.findByTitle('Attached invoice PDF')).getAttribute('src')).toBe('blob:issued');
  expect(fetchPdf).toHaveBeenCalledWith(expect.stringContaining('issued.pdf'), expect.anything());
  expect(screen.getByRole('link').getAttribute('download')).toBe('issued.pdf');
});
