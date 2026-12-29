import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import * as screens from '@/components/usage-reports';
import { usageReportsApi as api } from '../usageReportsApi';

const pages = [
  ['executive-dashboard', screens.ExecutiveDashboardReportScreen, 'total_tenants'],
  ['product-wise-reports', screens.ProductWiseReportsScreen, 'active_tenants'],
  ['partner-performance', screens.PartnerPerformanceReportScreen, 'total_partners'],
  ['customer-growth-retention', screens.CustomerGrowthRetentionScreen, 'active_customers'],
  ['subscription-revenue', screens.SubscriptionRevenueReportScreen, 'active_subscriptions'],
  ['addon-sales', screens.AddonSalesReportScreen, 'addons_sold'],
] as const;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function mount(page: typeof pages[number], mode: 'ok' | 'empty' | 'error' | 'bad-file' = 'ok') {
  const [slug, Page, metric] = page;
  const requests: URL[] = [];
  const download = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function(this: HTMLAnchorElement) {
    download(this.download);
  });
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function(this: HTMLElement) {
    return new DOMRect(0, 0, 480, this.classList.contains('recharts-legend-wrapper') ? 20 : 256);
  });
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:test'; }
    static revokeObjectURL() {}
  });
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://example.test');
  vi.stubGlobal('Request', class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, { ...init, signal: undefined });
    }
  });
  let fail = mode === 'error';
  vi.stubGlobal('fetch', async (req: Request) => {
    const url = new URL(req.url);
    requests.push(url);
    const path = url.pathname.split('/superadmin/reports/')[1];
    const dates = { from_date: '2026-03-01', to_date: '2026-03-30' };
    if (path === slug + '/filters/') return Response.json({ data: {
      date_ranges: [{ value: 'last_30_days', ...dates }, { value: 'last_90_days', ...dates, from_date: '2025-12-31' }, { value: 'last_12_months', ...dates, from_date: '2025-04-01' }, { value: 'custom' }],
      formats: ['csv', 'xlsx', 'pdf'], partners: [{ id: 8, name: 'Partner A' }],
      ...(['subscription-revenue', 'customer-growth-retention', 'addon-sales'].includes(slug) && { customers: [{ id: 12, name: 'Customer A' }] }),
      ...(slug !== 'partner-performance' && { products: [{ id: 4, name: 'Product A' }] }),
      ...(!['executive-dashboard', 'partner-performance'].includes(slug) && { plans: [{ id: 7, Product: 4, Plan_Name: 'Plan A' }] }),
    } });
    if (path === slug + '/export/') {
      const type = { csv: 'text/csv', pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
      const format = url.searchParams.get('format') as keyof typeof type;
      return new Response('file', { headers: { 'Content-Type': mode === 'bad-file' ? 'text/html' : type[format] } });
    }
    if (path !== slug + '/') throw new Error('Wrong URL');
    if (fail) {
      fail = false;
      return new Response('Failed', { status: 500 });
    }
    return Response.json({ data: {
      filters_applied: { ...dates, ...(url.searchParams.get('date_range') === 'last_90_days' && { from_date: '2025-12-31' }),
        ...Object.fromEntries(url.searchParams) },
      kpis: mode === 'empty' ? {} : {
        active_subscriptions: 38, due_for_renewal: 19, new_partners: 14, billed_customers: 43,
        eligible_customers: 57, revenue_by_type: { subscription: 12345 },
        [metric]: url.searchParams.has('from_date') ? 432 : 817, retention_rate: null, churn_rate: 0,
        net_customer_growth: -2, avg_tenure_days: '12.5', estimated_lifetime_revenue: ' ',
        renewal_rate: 101, trial_tenants: -1, free_core_tenants: 'invalid',
        ...(slug === 'executive-dashboard' && { active_tenants: 27, paying_tenants: 22, mrr: 500, arr: 6000, total_partners: 9, active_partners: 4 }),
        ...(slug === 'product-wise-reports' && { trial_tenants: 6, free_core_tenants: 0, unclassified_tenants: 2 }),
        ...(slug === 'customer-growth-retention' && url.searchParams.has('customer_id') && { active_customers: 2 }),
      },
      by_product: [{ name: 'Service A', customers: 2 }, { name: 'Service B', customers: 1 }],
      tenants_by_plan: [{ name: 'Enterprise plan', count: 7 }],
      recent_subscriptions: [{ end: '2027-05-24', renewal: true }],
      top_partners: [{ partner_code: 'Partner-123' }],
      trend: [{ month: '2026-03', churned_customers: 3, revenue: 51, revenue_by_type: { plan: 51 } }],
      products: [{ name: 'Product data', trend: [{ month: '2026-02', mrr: 10 }, { month: '2026-03', mrr: 15 }] }],
    } });
  });
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: getDefault => getDefault().concat(api.middleware),
  });
  render(<Provider store={store}><Page /></Provider>);
  return { requests, download };
}

const change = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
const exportButton = () => screen.getByRole('button', { name: 'Export' }) as HTMLButtonElement;

const expectedValues = {
  'executive-dashboard': ['27', '22', '₹500', '₹6,000', 'Total partners', '9', 'Active partners', '4', 'Product data'],
  'product-wise-reports': ['38', '19', 'Enterprise plan'],
  'partner-performance': ['43', 'Partner-123'],
  'customer-growth-retention': ['Churned'],
  'subscription-revenue': ['₹12,345', 'Service A', '2027-05-24', 'Yes'],
  'addon-sales': ['57'],
};

it('keeps the executive overview focused on tenant cards, partner performance and one table', async () => {
  mount(pages[0]);
  const total = await screen.findByText('Total tenants', { selector: 'p' });
  expect(total.closest('.grid')?.children).toHaveLength(5);
  expect(screen.getAllByRole('table')).toHaveLength(1);
  expect(screen.getByText('Partner Performance')).toBeTruthy();
});

it('uses the filtered product response for tenant classifications', async () => {
  const { requests } = mount(pages[1]);
  await screen.findByText('Plan A');
  change('Plan', '7');
  await waitFor(() => expect(requests.at(-1)?.searchParams.get('plan_id')).toBe('7'));
  fireEvent.click(await screen.findByText('Show tenant breakdown'));
  await screen.findByText('Trial tenants');
  expect(requests.every(url => url.pathname.includes('/product-wise-reports/'))).toBe(true);
});

for (const page of pages) {
  it('renders response details for ' + page[0], async () => {
    mount(page);
    await screen.findByText('817');
    for (const value of expectedValues[page[0]]) {
      expect((await screen.findAllByText(value)).length).toBeGreaterThan(0);
    }
  });

  it('connects the dashboard, filters and export for ' + page[0], async () => {
    const { requests, download } = mount(page);
    await screen.findByText('817');
    if (page[0] === 'customer-growth-retention') {
      expect(screen.getByText('Retention rate', { selector: 'p' })).toBeTruthy();
      expect(screen.getByText('Estimated lifetime revenue')).toBeTruthy();
      expect(screen.getByText('-2')).toBeTruthy();
      expect(screen.getByText('12.5 days')).toBeTruthy();
      expect(screen.getAllByText('0%').length).toBeGreaterThan(0);
    }
    if (['product-wise-reports', 'subscription-revenue'].includes(page[0])) {
      expect(screen.getByText('Renewal rate', { selector: 'p' })).toBeTruthy();
    }
    if (page[0] === 'executive-dashboard') {
      expect(screen.getByText('Trial tenants')).toBeTruthy();
      expect(screen.getByText('Free core tenants')).toBeTruthy();
    } else {
      expect(screen.queryByText('Trial tenants')).toBeNull();
      expect(screen.queryByText('Free core tenants')).toBeNull();
    }
    const byCustomer = ['subscription-revenue', 'customer-growth-retention', 'addon-sales'].includes(page[0]);
    const byPartner = page[0] === 'partner-performance';
    await screen.findByText(byPartner ? 'Partner A' : 'Product A');
    expect(!!screen.queryByLabelText('Partner')).toBe(byPartner);
    expect(!!screen.queryByLabelText('Customer')).toBe(byCustomer);
    expect(!!screen.queryByLabelText('Plan')).toBe(byCustomer || page[0] === 'product-wise-reports');
    const beforeRefresh = requests.length;
    fireEvent.click(screen.getByLabelText('Refresh report'));
    await waitFor(() => expect(requests.length).toBe(beforeRefresh + 2));
    await waitFor(() => expect(exportButton().disabled).toBe(false));
    for (const format of ['xlsx', 'pdf']) {
      change('Export format', format);
      fireEvent.click(exportButton());
      await waitFor(() => expect(download).toHaveBeenCalledWith(page[0] + '.' + format));
      await waitFor(() => expect(exportButton().disabled).toBe(false));
    }
    change('Export format', 'csv');
    change('Date range', 'last_90_days');
    await screen.findByText(/Showing 2025-12-31 to 2026-03-30/);
    expect(requests.at(-1)?.search).toBe('?date_range=last_90_days');
    change('From', '2026-03-30');
    await screen.findByText('432');
    expect(screen.queryByText('817')).toBeNull();
    expect(Object.fromEntries(requests.at(-1)!.searchParams)).toEqual({
      date_range: 'custom', from_date: '2026-03-30', to_date: '2026-03-30',
    });
    fireEvent.click(screen.getByText('Reset filters'));
    await screen.findByText('817');
    expect((screen.getByLabelText('Date range') as HTMLSelectElement).value).toBe('last_12_months');
    if (page[0] === 'product-wise-reports') {
      await waitFor(() => expect(document.querySelector('.recharts-line-curve')).toBeTruthy());
    }
    if (page[0] === 'partner-performance') expect(screen.queryByLabelText('Product')).toBeNull();
    const [label, key, id] = byCustomer ? ['Customer', 'customer_id', '12']
      : byPartner ? ['Partner', 'partner_id', '8']
      : page[0] === 'product-wise-reports' ? ['Plan', 'plan_id', '7'] : ['Product', 'product_id', '4'];
    change(label, id);
    await waitFor(() => expect(exportButton().disabled).toBe(false));
    const scope = { [key]: id };
    expect(Object.fromEntries(requests.at(-1)!.searchParams)).toEqual({ ...scope, date_range: 'last_12_months' });
    if (page[0] === 'customer-growth-retention') {
      await screen.findByText('2 (100%)');
      expect(screen.getByText('1 (50%)')).toBeTruthy();
    }
    fireEvent.click(exportButton());
    await waitFor(() => expect(download).toHaveBeenCalledWith(page[0] + '.csv'));
    const exported = requests.at(-1)!;
    expect(Object.fromEntries(exported.searchParams)).toEqual({ ...scope, date_range: 'last_12_months', format: 'csv' });
    if (byCustomer) {
      fireEvent.click(screen.getByText('Reset filters'));
      expect((screen.getByLabelText('Customer') as HTMLSelectElement).value).toBe('');
    }
  });
}

it('exports custom dates, product and plan and skips invalid ranges', async () => {
  const { requests, download } = mount(pages[5]);
  await screen.findByText('817');
  await screen.findByText('Product A');
  change('Date range', 'custom');
  change('From', '2026-04-01');
  expect(exportButton().disabled).toBe(true);
  change('To', '2026-04-30');
  change('Product', '4');
  change('Plan', '7');
  await waitFor(() => expect(exportButton().disabled).toBe(false));
  const dashboard = requests.at(-1)!;
  expect(Object.fromEntries(dashboard.searchParams)).toEqual({
    date_range: 'custom', from_date: '2026-04-01', to_date: '2026-04-30', product_id: '4', plan_id: '7',
  });
  for (const format of ['pdf', 'xlsx']) {
    change('Export format', format);
    fireEvent.click(exportButton());
    await waitFor(() => expect(download).toHaveBeenCalledWith('addon-sales.' + format));
    expect(Object.fromEntries(requests.at(-1)!.searchParams)).toEqual({ ...Object.fromEntries(dashboard.searchParams), format });
  }
  change('Product', '');
  expect((screen.getByLabelText('Plan') as HTMLSelectElement).value).toBe('');
});

for (const page of pages) {
  it(page[0] + ' retries a failed dashboard', async () => {
    mount(page, 'error');
    fireEvent.click(await screen.findByText('Retry report'));
    await screen.findByText('817');
  });

  it(page[0] + ' renders empty results without sample data', async () => {
    mount(page, 'empty');
    await screen.findByText('No data for these filters.');
    expect(screen.queryByText('817')).toBeNull();
  });

  it(page[0] + ' rejects a non-file export response', async () => {
    const { download } = mount(page, 'bad-file');
    await screen.findByText('817');
    await waitFor(() => expect(exportButton().disabled).toBe(false));
    fireEvent.click(exportButton());
    await screen.findByText(/Export failed/);
    expect(download).not.toHaveBeenCalled();
  });
}
