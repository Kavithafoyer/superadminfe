import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import { supportDashboardsApi as api } from '@/service/api/supportDashboardsApi';
import { SupportPerformanceDashboardScreen } from './SupportPerformanceDashboardScreen';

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

function mount() {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://example.test');
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('Request', class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, { ...init, signal: undefined });
    }
  });
  const requests: URL[] = [];
  vi.stubGlobal('fetch', async (request: Request) => {
    const url = new URL(request.url);
    requests.push(url);
    const params = url.searchParams;
    if (url.pathname.endsWith('/SupportPerformanceFiltersAPI/')) {
      return Response.json({ data: {
        products: [{ id: 8, name: 'Portal' }], agents: [{ id: 6, name: 'Agent Six' }], groups: ['Team A'],
      } });
    }
    if (url.pathname.endsWith('/SupportPerformanceExportAPI/')) {
      return new Response('file', { headers: { 'Content-Type': 'application/pdf' } });
    }
    if (params.get('support_type') === 'partner') return Response.json({}, { status: 403 });
    if (params.get('support_type') === 'customer') return Response.json({ data: { kpis: { total_tickets: 0 } } });
    return Response.json({ data: {
      kpis: { total_tickets: 23, resolved: 12, in_progress: 11, avg_assignment_minutes: 9,
        avg_resolution_hours: 3, sla_compliance: 75 },
      changes: {}, sla_eligible: 12,
      ticket_trend: [{ day: '2026-01-12', created: 23, resolved: 12, sla: 75 }],
      tickets_by_status: [{ name: 'Fixed', value: 12 }],
      category_breakdown: [{ name: 'Billing', count: 23, pct: 100 }],
      team_performance: [{ id: 6, name: 'Agent Six', assigned: 23, resolved: 12, avg_resolution_hours: 3, sla: 75 }],
      key_insights: ['Billing was the leading category.'],
    } });
  });
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: getDefault => getDefault().concat(api.middleware),
  });
  render(<Provider store={store}><SupportPerformanceDashboardScreen /></Provider>);
  return requests;
}

function select(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

it('loads live options and sends the same filters to the report and download', async () => {
  const requests = mount();
  await screen.findByText('9 min');
  await screen.findByRole('option', { name: 'Portal' });
  select('From', '2025-01-01');
  select('To', '2025-01-31');
  select('Product', '8');
  select('Group', 'Team A');
  select('Agent', '6');
  select('Export format', 'pdf');
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:report'; }
    static revokeObjectURL() {}
  });
  await waitFor(() => expect((screen.getByText('Export') as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByText('Export'));
  await waitFor(() => expect(click).toHaveBeenCalledOnce());
  expect(requests.at(-2)?.pathname).toMatch(/SupportPerformanceDashboardAPI\/$/);
  expect(requests.at(-1)?.pathname).toMatch(/SupportPerformanceExportAPI\/$/);
  for (const url of requests.slice(-2)) {
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      product_id: '8', group: 'Team A', agent_id: '6', start_date: '2025-01-01', end_date: '2025-01-31',
    });
  }
  expect(requests.at(-1)?.searchParams.get('format')).toBe('pdf');
}, 15000);

it('clears metrics on empty, unauthorized and invalid ranges', async () => {
  mount();
  await screen.findByText('Billing was the leading category.');
  select('Support type', 'customer');
  await screen.findByText('No tickets for these filters.');
  expect(screen.queryByText('9 min')).toBeNull();
  select('Support type', 'partner');
  await screen.findByText('Retry');
  select('From', '');
  await screen.findByText(/Choose valid dates/);
  fireEvent.click(screen.getByText('Reset'));
  await screen.findByText('9 min');
}, 15000);
