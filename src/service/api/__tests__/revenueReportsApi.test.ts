// @vitest-environment node
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, expect, it, vi } from 'vitest';
import { revenueReportsApi as api } from '../revenueReportsApi';

const filters = { start_date: '2026-01-01', end_date: '2026-01-31', tenant_id: '42' };

function setup(...responses: Response[]) {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://example.test');
  const urls: URL[] = [];
  vi.stubGlobal('fetch', async (request: Request) => {
    urls.push(new URL(request.url));
    return responses.shift();
  });
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: getDefault => getDefault().concat(api.middleware),
  });
  return { dispatch: store.dispatch, urls };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('loads dashboard and paginated report with matching filters', async () => {
  const dashboard = { kpis: { total_revenue: { amount: 100 } } };
  const report = { results: [{ name: 'Test', tax: 18 }], count: 11 };
  const { dispatch, urls } = setup(Response.json({ data: dashboard }), Response.json({ data: report }));
  expect(await dispatch(api.endpoints.getRevenueReportsDashboard.initiate(filters)).unwrap()).toEqual(dashboard);
  expect(await dispatch(api.endpoints.getRevenueReportsBreakdown.initiate({
    ...filters, report_type: 'tax', page: 2, page_size: 10,
  })).unwrap()).toEqual(report);
  expect(urls[0].pathname).toMatch(/superadmin\/RevenueReportsDashboardAPI\/$/);
  expect(urls[1].pathname).toMatch(/superadmin\/RevenueReportsBreakdownAPI\/$/);
  for (const url of urls) expect(Object.fromEntries(url.searchParams)).toMatchObject(filters);
  expect(urls[1].searchParams.get('page')).toBe('2');
  expect(urls[1].searchParams.get('report_type')).toBe('tax');
});

it('requests filter options scoped to a partner', async () => {
  const data = { products: [], tenants: [{ id: 42, name: 'Alpha' }], partners: [], revenue_types: [] };
  const { dispatch, urls } = setup(Response.json({ data }));
  const result = await dispatch(api.endpoints.getRevenueReportsFilters.initiate({ partner_id: '5' })).unwrap();
  expect(result).toEqual(data);
  expect(urls[0].pathname).toMatch(/superadmin\/RevenueReportsFiltersAPI\/$/);
  expect(Object.fromEntries(urls[0].searchParams)).toEqual({ partner_id: '5' });
});

it('sends applied filters to export and rejects an HTML login page', async () => {
  const { dispatch, urls } = setup(new Response('Login', { headers: { 'Content-Type': 'text/html' } }));
  const params = { ...filters, product_id: '3', partner_id: '5', revenue_type: 'addon',
    report_type: 'product', format: 'xlsx' } as const;
  await expect(dispatch(api.endpoints.exportRevenueReport.initiate(params)).unwrap())
    .rejects.toMatchObject({ status: 'CUSTOM_ERROR' });
  expect(Object.fromEntries(urls[0].searchParams)).toEqual(params);
});
