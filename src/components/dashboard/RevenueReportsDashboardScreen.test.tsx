import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import { revenueReportsApi as api } from '@/service/api/revenueReportsApi';
import { RevenueReportsDashboardScreen } from './RevenueReportsDashboardScreen';
import { RevenueReportsScreen } from '../finance-suite/RevenueReportsScreen';

// jsdom has no layout engine, so give the charts a fixed viewport.
vi.mock('recharts', async importOriginal => {
  const charts = await importOriginal<typeof import('recharts')>();
  return {
    ...charts,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) =>
      <charts.ResponsiveContainer width={360} height={180}>{children}</charts.ResponsiveContainer>,
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function mount(Screen: typeof RevenueReportsScreen, fail = false) {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://example.test');
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  // Node's Request does not accept jsdom AbortSignal objects.
  vi.stubGlobal('Request', class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, { ...init, signal: undefined });
    }
  });
  const requests: URL[] = [];
  vi.stubGlobal('fetch', async (request: Request) => {
    const url = new URL(request.url);
    requests.push(url);
    const query = url.searchParams;
    if (fail) return Response.json({}, { status: 403 });
    if (url.pathname.endsWith('/RevenueReportsFiltersAPI/')) {
      return Response.json({ data: {
        products: [{ id: 4, name: 'product-1' }],
        partners: [{ id: 4, name: 'partner-1' }],
        tenants: query.has('partner_id') ? [{ id: 4, name: 'tenant-1' }] : [{ id: 3, name: 'Alpha' }],
        revenue_types: [{ id: 'addon', name: 'Add-on' }, { id: 'subscription', name: 'Plan billing' }],
      } });
    }
    if (url.pathname.endsWith('/RevenueReportsExportAPI/')) {
      const mime = {
        csv: 'text/csv; charset=utf-8',
        pdf: 'application/pdf',
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }[query.get('format') ?? ''];
      return new Response('server file', { headers: { 'Content-Type': mime ?? 'text/plain' } });
    }
    const report = query.get('report_type');
    const page = query.get('page');
    if (query.get('revenue_type') === 'addon') {
      return Response.json({ data: report ? { results: [], count: 0 } : {
        kpis: {}, charts: { revenue_trend: [], revenue_by_product: [], revenue_by_type: [] },
      } });
    }
    const data = report ? {
      results: [{ id: 4, name: report + '-' + page, total: 125, tax: 5, arr: 1500 }],
      count: query.get('page_size') === '10' ? 11 : 1,
    } : {
      kpis: { total_revenue: { amount: 125, growth_percentage: 10 } },
      charts: {
        revenue_trend: [{ month: '2026-01', revenue: 125 }],
        revenue_by_product: [{ name: 'Sample', revenue: 125 }],
        revenue_by_type: [{ type: 'subscription', revenue: 125 }],
      },
    };
    return Response.json({ data });
  });
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: getDefault => getDefault().concat(api.middleware),
  });
  render(<Provider store={store}><Screen /></Provider>);
  return requests;
}

it('switches reports, resets pagination and exports the selected tab', async () => {
  const requests = mount(RevenueReportsDashboardScreen);
  await screen.findByText('summary-1');
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '2025-03-01' } });
  fireEvent.change(screen.getByLabelText('To'), { target: { value: '2025-03-31' } });
  expect((screen.getByText('Export') as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByText('Apply'));
  await screen.findByText(/Revenue Summary · 2025-03-01/);
  await screen.findByText('summary-1');
  fireEvent.click(screen.getByText('Next'));
  await screen.findByText('summary-2');
  for (const [title, report] of [
    ['Recurring Revenue (MRR/ARR)', 'recurring'], ['Product-wise Revenue', 'product'],
    ['Partner-wise Revenue', 'partner'], ['Tenant-wise Revenue', 'tenant'],
    ['Payment & Collection', 'collection'], ['Tax & GST', 'tax'],
  ]) {
    fireEvent.click(screen.getAllByText(title)[0]);
    await screen.findByText(report + '-1');
  }
  const downloads: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push(this.download);
  });
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:report'; }
    static revokeObjectURL() {}
  });
  for (const format of ['csv', 'xlsx', 'pdf']) {
    fireEvent.change(screen.getByLabelText('Export format'), { target: { value: format } });
    const quick = format === 'pdf';
    const before = requests.length;
    fireEvent.click(quick ? screen.getAllByText('Tenant-wise Revenue')[1] : screen.getByText('Export'));
    await waitFor(() => expect(downloads.at(-1)).toMatch(new RegExp('\\.' + format + '$')));
    expect(requests.length).toBe(before + 1);
    const url = requests.at(-1)!;
    expect(url.pathname).toMatch(/superadmin\/RevenueReportsExportAPI\/$/);
    expect(url.searchParams.get('report_type')).toBe(quick ? 'tenant' : 'tax');
    expect(url.searchParams.get('format')).toBe(format);
    expect(url.searchParams.get('start_date')).toBe('2025-03-01');
    expect(url.searchParams.get('end_date')).toBe('2025-03-31');
    expect(url.searchParams.has('page')).toBe(false);
  }
}, 15000);

it('applies and resets filters on finance totals and results', async () => {
  const requests = mount(RevenueReportsScreen);
  await screen.findByText('summary-1');
  await screen.findByText(/Sample –/);
  await screen.findByText(/Plan billing –/);
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-01-01' } });
  fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-01-31' } });
  await screen.findByRole('option', { name: 'Alpha' });
  fireEvent.change(screen.getByLabelText('Tenant'), { target: { value: '3' } });
  for (const label of ['Partner', 'Tenant', 'Product']) {
    const select = screen.getByLabelText(label);
    fireEvent.focus(select);
    await screen.findByRole('option', { name: label.toLowerCase() + '-1' });
    if (label === 'Tenant') expect((select as HTMLSelectElement).value).toBe('');
    fireEvent.change(select, { target: { value: '4' } });
  }
  fireEvent.change(screen.getByLabelText('Revenue type'), { target: { value: 'addon' } });
  fireEvent.click(screen.getByText('Apply'));
  await waitFor(() => expect(requests.filter(url => url.searchParams.get('revenue_type') === 'addon')).toHaveLength(2));
  for (const url of requests.slice(-2)) {
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      start_date: '2026-01-01', end_date: '2026-01-31',
      product_id: '4', tenant_id: '4', partner_id: '4', revenue_type: 'addon',
    });
  }
  await screen.findByText('No results for these filters.');
  expect(screen.queryByText('summary-1')).toBeNull();
  expect(screen.queryByText(/Sample –/)).toBeNull();
  expect(screen.queryByText(/₹(125|0)/)).toBeNull();
  fireEvent.click(screen.getByText('Reset'));
  await screen.findByText('summary-1');
  expect((screen.getByLabelText('Revenue type') as HTMLSelectElement).value).toBe('');
});

it('shows retry actions for authorization failures', async () => {
  mount(RevenueReportsScreen, true);
  await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(3));
  expect(screen.getAllByText('Retry')).toHaveLength(3);
  expect(screen.queryByText(/₹/)).toBeNull();
  expect(screen.queryByText('summary-1')).toBeNull();
});
