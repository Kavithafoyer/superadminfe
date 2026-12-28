import React from 'react';
import { test, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { CustomerOverviewScreen } from './CustomerOverviewScreen';

const { push, usage } = vi.hoisted(() => ({ push: vi.fn(), usage: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }), usePathname: () => '/customer/overview',
  useSearchParams: () => new URLSearchParams('id=42'),
}));
vi.mock('recharts', () => ({
  ResponsiveContainer: () => null, AreaChart: () => null, Area: () => null,
  XAxis: () => null, YAxis: () => null, CartesianGrid: () => null, Tooltip: () => null,
}));
vi.mock('@/service/api/superAdminService', () => {
  const empty = () => ({ currentData: [], refetch: vi.fn() });
  return {
    useGetAccountFullListQuery: () => ({ data: [{ id: 42, Account_Id: 'ACC42',
      Organization_Name: 'Example', Annual_Contract_ARR: 999999, Mail: 'example@example.com' }] }),
    useGetSubscriptionsListQuery: empty, useGetRenewalDueListQuery: empty,
    useGetInvoiceFullListQuery: empty, useGetCustomerDocumentListQuery: empty,
    useGetCustomerAuditHistoryQuery: empty, useGetTicketsListQuery: empty,
    useGetProductDropdownQuery: empty, useGetPurchaseActivationListWithoutPaginationQuery: empty,
    buildUniqueProductLabels: () => [],
    useGetCustomerOverviewAnalyticsQuery: () => ({ currentData: { kpis: { arr: 0, arr_source: 'subscriptions' },
      subscribed_products: [{ id: 1, name: 'Education', edition: 'Professional', seats: 4, status: 'Active' }],
      scheduled_products: [{ id: 2, name: 'Future product', edition: 'Enterprise', status: 'Scheduled', start_date: '2027-01-05' }] } }),
    useGetCustomerUsageHealthAnalyticsQuery: usage,
  };
});
afterEach(cleanup);

test('uses zero ARR, scoped quick actions and recorded usage', () => {
  usage.mockReturnValue({ currentData: {
    period_days: 30, usage_and_adoption: { active_users: { current: 2, total: 4, pct: 50 } },
    customer_health: { score: 68, checklist: [] },
  }, refetch: vi.fn() });
  render(<CustomerOverviewScreen />);
  expect(screen.getAllByText('₹0').length).toBeGreaterThan(0);
  expect(usage.mock.calls[0][0]).toMatchObject({ customer_id: 42, days: 30 });
  fireEvent.click(screen.getByText('View Additional Users'));
  expect(push).toHaveBeenCalledWith('/customer/additional-license?account=42');
  fireEvent.click(screen.getByText('View Add-ons'));
  expect(push).toHaveBeenCalledWith('/customer/addon-subscription?account=42');
  expect(screen.getByText('Quick Email')).toBeTruthy();
  expect(screen.getByText('View Plan')).toBeTruthy();
  expect(screen.getByText('View Tickets')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Usage & Adoption' }));
  expect(screen.getByText(/50% seat utilization/)).toBeTruthy();
});

test('an unlinked account shows verified license details and setup actions', () => {
  usage.mockReturnValue({ currentData: {
    period_days: 30, linked_tenants: 0, licenses: [],
    account_assignment: { product: 'Pegatto CRM', plan: 'Professional', seats: 50 },
    usage_and_adoption: { active_users: { current: 0, total: 50, pct: 0 } },
    customer_health: { score: 50, status: 'At Risk', checklist: [] },
    usage_trend: { monthly_data: [{ month: 'Dec', active_users: 0 }] },
  }, refetch: vi.fn() });
  render(<CustomerOverviewScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Usage & Adoption' }));
  expect(screen.getByText(/No tenant is linked/)).toBeTruthy();
  expect(screen.getByText('Pegatto CRM · Professional')).toBeTruthy();
  expect(screen.getByText('50 seats on file')).toBeTruthy();
  expect(screen.queryByText(/At Risk/)).toBeNull();
  fireEvent.click(screen.getByText('Manage subscriptions'));
  expect(push).toHaveBeenLastCalledWith('/sales/subscriptions?account=42');
  fireEvent.click(screen.getByText('View tenants'));
  expect(push).toHaveBeenLastCalledWith('/tenant-management/all');
});

test('View Plan separates scheduled records from current subscriptions', () => {
  usage.mockReturnValue({ currentData: undefined });
  render(<CustomerOverviewScreen />);
  expect(screen.queryByText('Future product')).toBeNull();
  fireEvent.click(screen.getByText('View Plan'));
  expect(screen.getByText('Current subscriptions (1)')).toBeTruthy();
  expect(screen.getByText('Scheduled subscriptions (1)')).toBeTruthy();
  expect(screen.getByText('Future product')).toBeTruthy();
  expect(screen.getByText('Start: 2027-01-05')).toBeTruthy();
});
