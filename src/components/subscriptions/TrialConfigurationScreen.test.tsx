// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { TrialConfigurationScreen } from './TrialConfigurationScreen';

const {
  listQueryMock,
  listRefetchMock,
  kpiRefetchMock,
  trialRows,
  mockState,
} = vi.hoisted(() => {
  const rows = [
    {
      id: 1,
      Trial_Id: 'TRL-001',
      Trial_Plan_Name: 'Starter Trial',
      Product_Id: 12,
      product_name: 'Pegatto CRM',
      Edition_Id: 1,
      edition_name: 'Standard',
      Trial_Duration_Days: 14,
      Features_Summary: 'Lead + Contact',
      Status: 'Active' as const,
      Is_Active: true,
    },
  ];
  return {
    trialRows: rows,
    mockState: { error: false },
    listRefetchMock: vi.fn(),
    kpiRefetchMock: vi.fn(),
    listQueryMock: vi.fn((args?: { page?: number; page_size?: number; Status?: string; Product_Id?: string | number } | symbol) => {
      if (mockState.error) {
        return {
          data: undefined,
          isLoading: false,
          isFetching: false,
          isError: true,
          refetch: listRefetchMock,
        };
      }
      const isFiltered =
        args && typeof args === 'object' && ('Product_Id' in args || 'Status' in args);
      const filtered = isFiltered
        ? rows.filter((r) => {
            if ('Product_Id' in args && String(args.Product_Id) !== String(r.Product_Id)) return false;
            if ('Status' in args && args.Status !== r.Status) return false;
            return true;
          })
        : rows;
      return {
        data: { count: filtered.length, next: null, previous: null, results: filtered },
        isLoading: false,
        isFetching: false,
        isError: false,
        refetch: listRefetchMock,
      };
    }),
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('@/service/api/superAdminService', () => ({
  useGetProductDropdownQuery: () => ({
    data: [
      { id: 12, name: 'Pegatto CRM' },
      { id: 99, name: 'IT' },
    ],
  }),
  useGetProductEditionLookupsQuery: () => ({ data: [] }),
}));

vi.mock('@/service/api/trialConfigurationApi', () => ({
  useGetTrialConfigurationKPIQuery: () => ({
    data: { active_trial_plans: 1, trials_in_progress: 3, trial_conversions: 20, average_trial_duration_days: 14 },
    isLoading: false,
    refetch: kpiRefetchMock,
  }),
  useGetTrialConfigurationsPaginatedQuery: listQueryMock,
  useSearchTrialConfigurationsQuery: () => ({
    data: undefined,
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateTrialConfigurationMutation: () => [vi.fn(), { isLoading: false }],
  useUpdateTrialConfigurationMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteTrialConfigurationMutation: () => [vi.fn(), { isLoading: false }],
}));

afterEach(() => {
  cleanup();
  mockState.error = false;
  vi.clearAllMocks();
});

it('shows Reset controls when filters are applied and restores the full list on reset', async () => {
  render(<TrialConfigurationScreen />);

  expect(screen.getByText('Starter Trial')).toBeTruthy();
  expect(screen.getByText('Trial Plans (1)')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();

  // Open filter panel and filter to IT (no matching trial plans)
  fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Active' } });
  fireEvent.change(screen.getByLabelText('Product'), { target: { value: '99' } });

  await waitFor(() => {
    expect(screen.getByText('Trial Plans (0)')).toBeTruthy();
    expect(screen.getByText('No trial plans found')).toBeTruthy();
  });

  // Reset button appears next to Filters, inside filter panel, and in empty state
  expect(screen.getByRole('button', { name: 'Reset' })).toBeTruthy();
  const resetButtons = screen.getAllByRole('button', { name: 'Reset Filters' });
  expect(resetButtons.length).toBe(2);

  // Clicking Refresh triggers both list and KPI refetch
  fireEvent.click(screen.getByRole('button', { name: 'Refresh trial plans' }));
  expect(listRefetchMock).toHaveBeenCalledTimes(1);
  expect(kpiRefetchMock).toHaveBeenCalledTimes(1);

  // Clicking Reset Filters restores full list and resets dropdowns
  fireEvent.click(resetButtons[1]);

  await waitFor(() => {
    expect((screen.getByLabelText('Status') as HTMLSelectElement).value).toBe('All');
    expect((screen.getByLabelText('Product') as HTMLSelectElement).value).toBe('All');
    expect(screen.getByText('Trial Plans (1)')).toBeTruthy();
    expect(screen.getByText('Starter Trial')).toBeTruthy();
  });
});

it('shows an error state with Retry instead of empty state when loading fails', async () => {
  mockState.error = true;
  render(<TrialConfigurationScreen />);

  expect(screen.getByText('Could not load trial plans')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(listRefetchMock).toHaveBeenCalledTimes(1);
  expect(kpiRefetchMock).toHaveBeenCalledTimes(1);
});
