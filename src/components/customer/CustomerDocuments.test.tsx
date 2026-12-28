// @vitest-environment jsdom
import { Blob as NodeBlob } from 'node:buffer';
import React from 'react';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { CustomerDocuments } from './CustomerDocuments';
import { TooltipProvider } from '@/components/ui/tooltip';
import { zipSync, strToU8 } from 'fflate';

vi.mock('@/service/api/superAdminService', () => ({
  useGetAccountLookupsQuery: () => ({}),
  useGetCustomerDocumentListQuery: () => ({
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


