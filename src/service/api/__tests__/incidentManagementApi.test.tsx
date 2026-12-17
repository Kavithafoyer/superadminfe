import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import IncidentManagementPage from '@/app/(authenticated)/system-admin/incident-management/page';
import { incidentManagementApi as api } from '../incidentManagementApi';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function mount(emptyConfig = false, failProducts = false) {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://example.test');
  vi.stubGlobal('Request', class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, { ...init, signal: undefined });
    }
  });
  const requests: URL[] = [];
  const bodies: Record<string, unknown>[] = [];
  vi.stubGlobal('fetch', async (req: Request) => {
    const url = new URL(req.url);
    requests.push(url);
    const path = url.pathname.split('/').at(-2);
    if (req.method === 'POST' || req.method === 'PATCH') bodies.push(await req.json());
    switch (path) {
      case 'IncidentManagementFiltersAPI':
        return Response.json({ users: [], organization_id: null, products: [], statuses: ['Open', 'Resolved'] });
      case 'ProductMasterListWithoutPagination':
        if (failProducts) return Response.json({ detail: 'Unavailable' }, { status: 503 });
        return Response.json([
          { id: 1, label: 'Portal', can_create: true, organization_id: 2 },
          { id: 2, label: 'Mobile', can_create: true, organization_id: 2 },
          { id: 4, label: 'Other scope', can_create: true, organization_id: 7 },
          { id: 3, label: 'Restricted', can_create: false },
        ]);
      case 'IncidentManagementExportAPI':
        return new Response('test', { headers: { 'Content-Type': 'text/csv' } });
      case 'IncidentConfigurationDropdown':
        if (emptyConfig) return Response.json([]);
        return Response.json([
          { id: 3, Organization_Id: 2, Configuration_Type: 'priority', Configuration_Name: 'High' },
          { id: 4, Organization_Id: null, Configuration_Type: 'category', Configuration_Name: 'Network' },
          { id: 5, Organization_Id: 2, Configuration_Type: 'source', Configuration_Name: 'Monitoring' },
          { id: 6, Organization_Id: 7, Configuration_Type: 'category', Configuration_Name: 'Wrong organization' },
          { id: 7, Organization_Id: 2, Configuration_Type: 'priority', Configuration_Name: 'No policy' },
        ]);
      case 'IncidentAffectedTenantDropdown':
        return Response.json(url.searchParams.get('Product_Id') === '1'
          ? { count: 3, results: [
            { id: 11, Organization_Name: 'North' },
            { id: 12, Organization_Name: 'South' },
            { id: 11, product_id: 1, tenant_name: 'East', tenant_code: 'TEN-11' },
          ] }
          : { count: 0, results: [] });
      case 'IncidentMasterCRUD':
        return Response.json({ id: 9, Incident_Id: 'INC-9' });
      case 'IncidentSLAPolicyListwithPagination':
        return Response.json({ count: 2, results: [{
          id: Number(url.searchParams.get('page')), Priority_Id: 3, Status: 'Active', Response_Time: 5,
          Resolution_Time: 30, SLA_Name: url.searchParams.get('page') === '1' ? 'Global' : 'Scoped',
          Organization_Id: url.searchParams.get('page') === '1' ? null : 2,
        }] });
      case 'IncidentMasterFilter':
      case 'IncidentMasterListwithPagination':
        return Response.json({ count: 1, results: [{ id: 8, Incident_Id: 'INC-8', Status: 'Open', Priority_Id: 3 }] });
      case 'IncidentTrend':
      case 'IncidentMasterlistwithoutpaginaton':
        return Response.json([]);
      case 'IncidentSLAOverview':
        return Response.json({ SLA_Compliance: { resolution: { met: 0, pending: 0 } } });
      case 'IncidentDetails':
        return Response.json({ detail: 'Not allowed' }, { status: 403 });
      case 'IncidentReviewListwithPagination':
        return Response.json({ count: 1, results: [{
          id: 6, Review_Type: url.searchParams.get('Review_Type'), Incident_Id: 8, Status: 'Pending',
          Review_Title: 'Draft title', Impact_Analysis: 'Impact', Root_Cause: 'Cause', Corrective_Action: 'Fix',
          Lessons_Learned: 'Review', Preventive_Action: 'Monitor',
        }] });
      default:
        return Response.json({ results: [], count: 0 });
    }
  });
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: getDefault => getDefault().concat(api.middleware),
  });
  render(<Provider store={store}><IncidentManagementPage /></Provider>);
  return { requests, bodies };
}

it('keeps creation unavailable when the product API fails', async () => {
  const { requests, bodies } = mount(false, true);
  fireEvent.click(screen.getByText('Create Incident'));
  const editor = within(screen.getByRole('complementary'));
  const placeholder = await editor.findByText('Products unavailable');
  expect(placeholder.closest('select')?.options.length).toBe(1);
  expect((editor.getByRole('button', { name: 'Create Incident' }) as HTMLButtonElement).disabled).toBe(true);
  expect(requests.some(url => url.pathname.endsWith('/IncidentAffectedTenantDropdown/'))).toBe(false);
  expect(bodies).toHaveLength(0);
});

it('explains missing configuration and preserves the incident draft during setup', async () => {
  mount(true);
  fireEvent.click(screen.getByText('Create Incident'));
  await screen.findByText('Portal');
  fireEvent.change(screen.getByText('Select product').closest('select')!, { target: { value: '1' } });
  await screen.findByText(/Missing active settings: category, priority, source/);
  fireEvent.change(screen.getByPlaceholderText('Enter incident title'), { target: { value: 'Draft' } });
  fireEvent.click(screen.getByText('Open Configuration'));
  await screen.findByText('Configuration Records');
  fireEvent.click(screen.getByRole('button', { name: 'SLAs' }));
  await screen.findByText('SLA Policy Configuration');
  fireEvent.click(screen.getByRole('button', { name: 'Resume incident' }));
  await screen.findByDisplayValue('Draft');
});

it('opens SLA setup with the missing priority and keeps the draft', async () => {
  mount();
  fireEvent.click(screen.getByText('Create Incident'));
  await screen.findByText('Portal');
  fireEvent.change(screen.getByText('Select product').closest('select')!, { target: { value: '1' } });
  await within(screen.getByRole('complementary')).findByText('No policy');
  fireEvent.change(screen.getByText('Select priority').closest('select')!, { target: { value: '7' } });
  fireEvent.click(await screen.findByText('Open SLAs'));
  await screen.findByText('SLA Policy Configuration');
  expect(screen.getByText('Select priority').closest('select')!.value).toBe('7');
  fireEvent.click(screen.getByRole('button', { name: 'Resume incident' }));
  await screen.findByText('Open SLAs');
});

it.each([true, false])('validates create fields and saves the requested tenant scope (all=%s)', async all => {
  const { bodies, requests } = mount();
  fireEvent.click(screen.getByText('Create Incident'));
  const editor = within(screen.getByRole('complementary'));
  await editor.findByText('Portal');
  expect(requests.find(url => url.pathname.endsWith('/ProductMasterListWithoutPagination/'))?.search).toBe('');
  fireEvent.change(editor.getByText('Select product').closest('select')!, { target: { value: '1' } });
  await editor.findByText('Monitoring');
  expect(editor.queryByText('Wrong organization')).toBeNull();
  expect(editor.queryByText('Restricted')).toBeNull();
  const title = editor.getByPlaceholderText('Enter incident title') as HTMLInputElement;
  const description = editor.getByPlaceholderText('Describe the incident') as HTMLTextAreaElement;
  const submit = editor.getByRole('button', { name: 'Create Incident' }) as HTMLButtonElement;
  const toggle = editor.getByLabelText(/All tenants using/) as HTMLInputElement;
  expect(toggle.disabled).toBe(false);
  expect(title.maxLength).toBe(250);
  expect(title.form?.checkValidity()).toBe(false);
  const choose = (name: string, value: string) =>
    fireEvent.change(editor.getByText('Select ' + name).closest('select')!, { target: { value } });
  choose('product', '1');
  choose('category', '4');
  choose('source', '5');
  choose('priority', '7');
  await editor.findByText(/exactly one applicable/);
  expect(submit.disabled).toBe(true);
  choose('priority', '3');
  await editor.findByText(/respond within 5m, resolve within 30m/);
  fireEvent.change(title, { target: { value: '   ' } });
  fireEvent.change(description, { target: { value: '   ' } });
  fireEvent.click(submit);
  await editor.findByText('Enter an incident title.');
  fireEvent.change(title, { target: { value: '  Outage  ' } });
  fireEvent.click(submit);
  await editor.findByText('Enter an incident description.');
  fireEvent.change(description, { target: { value: '  API down  ' } });
  fireEvent.click(submit);
  await editor.findByText(/Select at least one affected tenant/);
  expect(bodies).toHaveLength(0);
  fireEvent.click(await editor.findByLabelText('North'));
  fireEvent.change(editor.getByLabelText('Search affected tenants'), { target: { value: 'ten-11' } });
  expect(editor.getByText('TEN-11')).toBeTruthy();
  const east = editor.getByLabelText(/East/) as HTMLInputElement;
  expect(east.checked).toBe(false);
  fireEvent.click(east);
  expect(east.checked).toBe(true);
  expect(editor.queryByLabelText('North')).toBeNull();
  expect(requests.find(url => url.pathname.endsWith('/IncidentAffectedTenantDropdown/'))?.searchParams.get('include_profiles')).toBe('1');
  choose('product', '2');
  await editor.findByText('No tenants linked to this product.');
  expect(editor.queryByText('TEN-11')).toBeNull();
  choose('product', '1');
  const north = await editor.findByLabelText('North') as HTMLInputElement;
  expect(north.checked).toBe(false);
  const profile = editor.getByLabelText(/East/) as HTMLInputElement;
  expect(profile.checked).toBe(false);
  fireEvent.click(profile);
  expect(north.checked).toBe(false);
  fireEvent.click(north);
  fireEvent.click(editor.getByLabelText('South'));
  if (all) fireEvent.click(toggle);
  fireEvent.click(submit);
  await screen.findByText('Created INC-9.');
  expect(bodies).toEqual([{
    Incident_Title: 'Outage', Description: 'API down', Product_Id: 1, Category_Id: 4, Priority_Id: 3,
    Organization_Id: 2, Source_Id: 5, Affected_Tenants: all ? [] : [11, 12], All_Tenants_Affected: all,
    Affected_Profiles: all ? [] : [11],
  }]);
  expect(requests.find(url => url.pathname.endsWith('IncidentAffectedTenantDropdown/'))?.searchParams.get('Organization_Id')).toBe('2');
  expect(screen.queryByRole('complementary')).toBeNull();
}, 15000);

it('combines search, dates and status/priority filters for the list and full export', async () => {
  const { requests, bodies } = mount();
  fireEvent.click(screen.getByText('Incidents'));
  await screen.findByText('INC-8');
  fireEvent.change(screen.getByLabelText('Reporting period'), { target: { value: 'Custom' } });
  fireEvent.change(screen.getByLabelText('From date'), { target: { value: '2025-01-01' } });
  fireEvent.change(screen.getByLabelText('To date'), { target: { value: '2025-01-31' } });
  fireEvent.change(screen.getByText('All Priorities').closest('select')!, { target: { value: '3' } });
  fireEvent.change(screen.getByText('All Statuses').closest('select')!, { target: { value: 'Open' } });
  fireEvent.change(screen.getByPlaceholderText(/Search by incident/), { target: { value: 'billing' } });
  const expected = { From_Date: '2025-01-01', To_Date: '2025-01-31', Search: 'billing', Priority_Id: '3', Status: 'Open' };
  await waitFor(() => expect(bodies.at(-1)).toMatchObject(expected));
  await screen.findByText('INC-8');
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:report'; }
    static revokeObjectURL() {}
  });
  fireEvent.click(screen.getByText('Export'));
  await waitFor(() => expect(click).toHaveBeenCalledOnce());
  expect(Object.fromEntries(requests.at(-1)!.searchParams)).toEqual({ ...expected, format: 'csv' });
  fireEvent.click(screen.getByTitle('View incident'));
  await screen.findByText(/Could not load this incident/);
}, 15000);

it('updates draft reviews without changing the linked incident', async () => {
  const { bodies } = mount();
  for (const tab of ['Root Cause', 'Post-Incident']) {
    fireEvent.click(screen.getByRole('button', { name: tab }));
    fireEvent.click(await screen.findByText('Edit'));
    fireEvent.change(screen.getByDisplayValue('Draft title'), { target: { value: tab } });
    fireEvent.click(screen.getByText('Save changes'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(bodies.at(-1)).toMatchObject({ id: 6, Review_Title: tab });
    expect(bodies.at(-1)).not.toHaveProperty('Incident_Id');
  }
}, 15000);

it('loads all policy pages for the editor and prefers the organization policy', async () => {
  const { requests } = mount();
  fireEvent.click(screen.getByText('Create Incident'));
  await screen.findByText('Portal');
  fireEvent.change(screen.getByText('Select product').closest('select')!, { target: { value: '1' } });
  fireEvent.change(screen.getByText('Select priority').closest('select')!, { target: { value: '3' } });
  await screen.findByText(/SLA \(Scoped\)/);
  expect(requests.filter(u => u.pathname.includes('SLAPolicy')).map(u => u.searchParams.get('page'))).toEqual(['1', '2']);
  expect(requests.some(u => u.pathname.includes('UserAdditional'))).toBe(false);
}, 15000);

it('loads each register and only offers incidents still needing the selected review', async () => {
  const { requests } = mount();
  for (const [tab, heading] of [
    ['Overview', 'Incidents Trend'], ['Incidents', 'Incident Register'], ['Service Health', 'All / Host Metrics'],
    ['SLAs', 'SLA Breach Monitoring'], ['Root Cause', 'Recent Root Cause Reports'],
    ['Post-Incident', 'Post-Incident Review Register'], ['Configuration', 'Configuration Records'],
  ]) {
    fireEvent.click(screen.getByRole('button', { name: tab }));
    await screen.findByText(heading);
  }
  expect(requests.filter(u => u.searchParams.has('Needs_Review')).map(u => u.searchParams.get('Needs_Review')))
    .toEqual(['root_cause', 'post_incident']);
  for (const url of requests.filter(u => u.pathname.includes('ReviewList'))) {
    expect(url.searchParams.has('From_Date')).toBe(true);
    expect(url.searchParams.has('To_Date')).toBe(true);
  }
}, 15000);
