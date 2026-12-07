import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { getUsageTrend } from '@/service/api/usageApi';
import { OverviewUsageTrend } from './OverviewUsageTrend';

vi.mock('@/service/api/usageApi', () => ({
  getUsageTrend: vi.fn(),
  invalidateUsageCache: vi.fn(),
}));

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => children,
  LineChart: ({ data }: { data: unknown }) => <div data-testid="trend-data">{JSON.stringify(data)}</div>,
  CartesianGrid: () => null,
  Line: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it('requests the selected product and range and preserves gaps and measured zeros', async () => {
  const points = [
    { Date: '2026-12-01', API_Requests: 0 },
    { Date: '2026-12-02', API_Requests: null },
    { Date: '2026-12-03', API_Requests: 6 },
  ];
  const getTrend = vi.mocked(getUsageTrend);
  getTrend.mockResolvedValue({
    Status: 'Success',
    Product_Id: 'Education',
    Start_Date: '2026-12-01',
    End_Date: '2026-12-03',
    Points: points,
  });
  render(<OverviewUsageTrend productId="Education" refreshSignal={0} />);

  expect(JSON.parse((await screen.findByTestId('trend-data')).textContent ?? '')).toEqual(points);
  expect(getTrend).toHaveBeenLastCalledWith({ Product_Id: 'Education', duration: '30d' });

  fireEvent.change(screen.getByRole('combobox', { name: 'Usage trend date range' }), {
    target: { value: '7d' },
  });
  expect(getTrend).toHaveBeenLastCalledWith({ Product_Id: 'Education', duration: '7d' });
  await screen.findByTestId('trend-data');
});
