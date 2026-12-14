// @vitest-environment jsdom
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { baseApi } from '@/service/baseApi';
import { taxPage, taxRequest } from '@/service/api/taxMastersApi';
import { filterRows, needsLocalTaxFilter } from './useTaxTable';
import { TaxMastersScreen } from './TaxMastersScreen';

vi.mock('@/service/tenant', () => ({
  normalizeApiUrl: () => 'https://test.invalid',
  getTenantName: () => 'test',
}));

afterEach(() => {
  cleanup();
  localStorage.removeItem('OrganizationId');
  localStorage.removeItem('UserId');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('routes list, search, filter and lookup requests and converts nested data', () => {
  expect(taxRequest('TaxRate', { page: 1 }).url).toBe('superadmin/TaxRateListwithPagination/');
  expect(taxRequest('TaxRule', { search: 'gst' }).url).toBe('superadmin/TaxRuleSearch/');
  expect(taxRequest('TaxMapping', { Status: 'Published' })).toEqual({
    url: 'superadmin/TaxMappingFilter/', method: 'POST', body: { Status: 'Published' },
  });
  expect(taxRequest('TaxExemption', {}, true).url).toBe('superadmin/TaxExemptionlistwithoutpaginaton/');
  expect(taxPage('TaxRate', { data: { count: 12, results: [{ id: 1, Tax_Id: { id: 4 }, Rate: '18' }] } }))
    .toMatchObject({ count: 12, rows: [{ id: '1', taxMasterId: '4', rate: '18' }] });
});

it('loads a tax, retains a failed edit, saves it and opens all dependent tabs', async () => {
  const tax = { id: 4, Tax_Name: 'India GST', Tax_Code: 'GST18', Tax_Type: 'GST',
    Country: 'India', Applicability: 'Both', Tax_Category: 'Standard', Is_Active: true };
  const requests: string[] = [];
  localStorage.setItem('OrganizationId', '5');
  localStorage.setItem('UserId', '7');
  const writes: unknown[] = [];
  // Node's Request does not accept jsdom's AbortSignal.
  vi.stubGlobal('Request', class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, { ...init, signal: undefined });
    }
  });
  const metrics: Record<string, Record<string, number>> = {
    TaxRate: { total: 101, published: 102, draft: 103, expiring: 104, inactive: 105 },
    TaxRule: { total: 201, active: 202, draft: 203, product: 204, service: 205 },
    TaxMapping: { total: 301, product_mappings: 302, plan_mappings: 303, active_mappings: 304, unmapped: 2 },
    TaxExemption: { total: 401, pending: 402, approved: 403, rejected: 404, expiring: 405 },
  };
  const uploads: Record<string, unknown>[] = [];
  vi.stubGlobal('fetch', async (request: Request, init?: RequestInit) => {
    const path = new URL(typeof request === 'string' ? request : request.url).pathname;
    if (path.endsWith('UserFilesandUrlsCRUD/')) {
      uploads.push(JSON.parse(String(init?.body)));
      if (uploads.length === 1) return Response.json({ detail: 'Try again' }, { status: 400 });
      return Response.json({ File: '/media/test.pdf' }, { status: 201 });
    }
    if (path.endsWith('AccountFullList/')) return Response.json([{ id: 25, Organization_Name: 'Alpha' }]);
    if (path.endsWith('TaxRulelistwithoutpaginaton/')) return Response.json([
      { id: 9, Tax_Id: 4, Rule_Name: 'Rule one', Priority: 1, Status: 'Published' },
    ]);
    requests.push(path);
    if (path.endsWith('/TaxUnmappedItems/')) return Response.json({
      products: [{ id: 17, Product_Name: 'Alpha CRM', Product_Code: 'CRM' }],
      plans: writes.length > 7 ? [] : [{ id: 33, Plan_Name: 'Premium', Plan_Id: 'P33', parent_id: 17, parent_name: 'Alpha CRM' }],
    });
    if (path.endsWith('/TaxMappingKPI/') && writes.length > 7) {
      return Response.json({ ...metrics.TaxMapping, unmapped: 1 });
    }
    const kpi = Object.keys(metrics).find(resource => path.endsWith('/' + resource + 'KPI/'));
    if (kpi) return Response.json(metrics[kpi]);
    if (request.method === 'POST') writes.push(await request.json());
    if (request.method === 'DELETE') writes.push(request.url);
    if (request.method === 'PATCH') {
      writes.push(await request.json());
      if (writes.length === 1) return Response.json({ detail: 'Try again' }, { status: 400 });
    }
    if (path.endsWith('TaxMasterCRUD/')) return Response.json({ data: tax });
    if (path.endsWith('TaxMasterLookups/')) {
      return Response.json({
        status: true,
        tax_types: ['GST', 'VAT'],
        applicabilities: ['Goods', 'Services', 'Both'],
        categories: ['Standard', 'Reduced'],
      });
    }
    if (path.endsWith('Countrylistwithoutpaginaton/')) {
      return Response.json({ results: [{ id: 1, Country_Name: 'India', ISO_Code: 'IN', Status: 'Active' }] });
    }
    if (path.endsWith('TaxReportSummary/')) return Response.json({ data: { summary: { total_tax_amount: '123.00' }, tax_breakdown: [], exemption_summary: {} } });
    return Response.json({ results: path.includes('/TaxMaster') ? [tax] : [] });
  });
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: get => get().concat(baseApi.middleware),
  });
  render(<Provider store={store}><TaxMastersScreen /></Provider>);
  fireEvent.click(await screen.findByText('Edit'));
  fireEvent.change(await screen.findByDisplayValue('India GST'), { target: { value: 'GST revised' } });
  fireEvent.click(screen.getByText('Save Tax'));
  await waitFor(() => expect(writes).toHaveLength(1));
  await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  expect(screen.getByDisplayValue('GST revised')).toBeTruthy();
  fireEvent.click(screen.getByText('Save Tax'));
  await waitFor(() => expect(screen.queryByDisplayValue('GST revised')).toBeNull());
  expect(writes[1]).toMatchObject({ id: '4', Tax_Name: 'GST revised', Is_Active: true });
  fireEvent.click(screen.getByText('Add Tax'));
  fireEvent.change(screen.getByLabelText(/Tax Name/), { target: { value: 'GST reduced' } });
  fireEvent.change(screen.getByLabelText(/Tax Code/), { target: { value: 'GST5' } });
  fireEvent.click(screen.getByText('Save Tax'));
  await waitFor(() => expect(screen.queryByDisplayValue('GST reduced')).toBeNull());
  expect(writes[2]).toMatchObject({ Tax_Code: 'GST5', Is_Active: true });
  expect(writes[1]).toMatchObject({ Updated_By: 7 });
  expect(writes[1]).not.toHaveProperty('Created_By');
  expect(writes[1]).not.toHaveProperty('Organization_Id');
  expect(writes[2]).not.toHaveProperty('id');
  expect(writes[2]).not.toHaveProperty('Is_Draft');
  expect(writes[2]).not.toHaveProperty('Tax_Rate');
  fireEvent.click(screen.getByText('Delete'));
  const confirmDialog = await screen.findByRole('alertdialog');
  fireEvent.click(confirmDialog.querySelector('button:last-of-type')!);
  await waitFor(() => expect(writes[3]).toContain('TaxMasterCRUD/?id=4'));
  function change(label: string, value: string) {
    const element = Array.from(document.querySelectorAll('label')).find(l => l.querySelector('span')?.textContent?.replace('*', '') === label);
    expect(element, label).toBeTruthy();
    fireEvent.change(element!.querySelector('input,select,textarea')!, { target: { value } });
  }
  for (const [tab, resource] of [['Tax Rates','TaxRate'], ['Tax Rules','TaxRule'], ['Tax Mapping','TaxMapping'],
    ['Exemptions','TaxExemption'], ['Reports','InvoiceTaxDetail']]) {
    fireEvent.click(screen.getByRole('button', { name: tab }));
    await waitFor(() => expect(requests).toContain('/test/superadmin/' + resource + 'ListwithPagination/'));
    if (metrics[resource]) {
      expect(requests).toContain('/test/superadmin/' + resource + 'KPI/');
      for (const value of Object.values(metrics[resource])) expect(await screen.findByText(String(value))).toBeTruthy();
    }
    if (resource === 'TaxRate') {
      change('Rate (%)', '12.3456');
      change('Effective From', '2026-01-01');
      change('Status', 'Inactive');
      fireEvent.click(screen.getByText('Save Rate'));
      await waitFor(() => expect(writes[4]).toMatchObject({ Tax_Id: 4, Rate: '12.3456', Version: 1, Status: 'Inactive', Is_Active: false }));
    }
    if (resource === 'TaxRule') {
      change('Rule Name', 'Rule one');
      change('Transaction Type', 'Addon');
      change('Effective From', '2026-01-01');
      change('Status', 'Published');
      fireEvent.click(screen.getByText('Save Rule'));
      await waitFor(() => expect(writes[5]).toMatchObject({ Tax_Id: 4, Rule_Name: 'Rule one', Transaction_Type: 'Addon', Status: 'Published' }));
    }
    if (resource === 'TaxMapping') {
      expect(requests).not.toContain('/test/superadmin/TaxUnmappedItems/');
      change('Mapping Name', 'Support tax');
      change('Mapping Type', 'Service');
      change('Service', 'Support');
      change('Tax Rule', '9');
      change('Effective From', '2026-01-01');
      fireEvent.click(screen.getByText('Save Mapping'));
      await waitFor(() => expect(writes[6]).toMatchObject({ TaxRule_Id: 9, Mapping_Reference_Id: 'Support', Status: 'Published' }));
      await waitFor(() => expect(screen.queryByDisplayValue('Support tax')).toBeNull());
      fireEvent.click(screen.getByRole('button', { name: /Unmapped Items/ }));
      await screen.findByRole('button', { name: 'Assign tax rule to Premium' });
      fireEvent.change(screen.getByLabelText('Unmapped item type'), { target: { value: 'Plan' } });
      expect(screen.queryByRole('button', { name: 'Assign tax rule to Alpha CRM' })).toBeNull();
      fireEvent.change(screen.getByLabelText('Search unmapped items'), { target: { value: 'P33' } });
      fireEvent.click(screen.getByRole('button', { name: 'Assign tax rule to Premium' }));
      expect(screen.getByDisplayValue('Alpha CRM')).toBeTruthy();
      expect(screen.getAllByDisplayValue('Premium')).toHaveLength(2);
      expect(writes).toHaveLength(7);
      change('Tax Rule', '9');
      change('Effective From', '2026-01-01');
      fireEvent.click(screen.getByText('Save Mapping'));
      await waitFor(() => expect(writes[7]).toMatchObject({
        Mapping_Type: 'Plan', Product_Id: 17, Plan_Id: 33, TaxRule_Id: 9, Mapping_Name: 'Premium',
      }));
      await screen.findByRole('button', { name: /^1 Unmapped Items/ });
      fireEvent.click(screen.getByRole('button', { name: /Unmapped Items/ }));
      fireEvent.click(await screen.findByRole('button', { name: 'Assign tax rule to Alpha CRM' }));
      expect(screen.getAllByDisplayValue('Alpha CRM')).toHaveLength(2);
      expect(screen.queryByDisplayValue('Premium')).toBeNull();
    }
    if (resource === 'TaxExemption') {
      await screen.findAllByText('Alpha');
      change('Exemption Name', 'Education');
      change('Customer / Account', '25');
      change('Valid From', '2026-01-01');
      fireEvent.change(screen.getByLabelText('Upload certificate'), {
        target: { files: [new File(['%PDF-1.4'], 'test.pdf', { type: 'application/pdf' })] },
      });
      fireEvent.click(screen.getByText('Submit for Approval'));
      await screen.findByText('Submit for Approval');
      expect(uploads[0]).toMatchObject({ File: btoa('%PDF-1.4'), Organization_Id: 5, Created_By: 7, Updated_By: 7 });
      expect(writes).toHaveLength(8);
      fireEvent.click(screen.getByText('Submit for Approval'));
      await waitFor(() => expect(writes[8]).toMatchObject({ Customer_Id: 25, Certificate_Document: '/media/test.pdf', Tax_Id: 4, Exemption_Name: 'Education', Approval_Status: 'Pending' }));
    }
  }
  expect(requests).not.toContain('/test/superadmin/TaxMappinglistwithoutpaginaton/');
  expect(requests).not.toContain('/test/superadmin/TaxExemptionlistwithoutpaginaton/');
  for (const index of [2, 4, 5, 6, 7, 8]) {
    expect(writes[index]).toMatchObject({ Organization_Id: 5, Created_By: 7, Updated_By: 7 });
  }
  expect(await screen.findByText(/123\.00/)).toBeTruthy();
}, 15000);

it('applies combined filters to all rows and separates GST from IGST', () => {
  const taxes = [
    { id: '1', name: 'Central', code: 'C', type: 'GST', applies: 'Both', country: 'India', active: true, category: '', description: '' },
    { id: '2', name: 'Interstate', code: 'I', type: 'IGST', applies: 'Both', country: 'India', active: false, category: '', description: '' },
  ];
  expect(needsLocalTaxFilter('TaxMaster', { Tax_Type: 'GST' })).toBe(true);
  expect(filterRows('TaxMaster', taxes, { Tax_Type: 'GST' }, taxes)).toEqual([taxes[0]]);
  expect(filterRows('TaxMaster', taxes, { Is_Active: 'False', search: 'inter' }, taxes)).toEqual([taxes[1]]);
  const rate = { id: '1', taxMasterId: '1', rate: '18', version: '1', status: 'Published' as const,
    effectiveFrom: '2026-01-01', effectiveTo: '', changeReason: '' };
  expect(filterRows('TaxRate', [rate], { Tax_Type: 'GST', Country: 'India', Status: 'Published' }, taxes)).toEqual([rate]);
  expect(filterRows('TaxRate', [rate], { Tax_Type: 'IGST' }, taxes)).toEqual([]);
});
