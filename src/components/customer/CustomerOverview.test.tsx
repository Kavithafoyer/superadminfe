import React from 'react';
import { test, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { customerReturn } from './customerReturn';
import { CustomerOverviewScreen } from './CustomerOverviewScreen';

const { push, usage, overview, invoices, purchases } = vi.hoisted(() => ({ push: vi.fn(), usage: vi.fn(), overview: vi.fn(), invoices: vi.fn(), purchases: vi.fn() }));
const { viewInvoice } = vi.hoisted(() => ({ viewInvoice: vi.fn() }));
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
    useGetCompanyDetailsQuery: () => ({ data: { company_name: 'Issuer' } }),
    usePurchaseInvoiceActionMutation: () => [viewInvoice, {}],
    useUploadCustomerDocumentMutation: () => [vi.fn(), {}],
    useGetPurchaseInvoiceListWithoutPaginationQuery: purchases.mockImplementation(empty), useGetInvoiceFullListQuery: invoices.mockImplementation(empty), useGetCustomerDocumentListQuery: empty,
    useGetCustomerAuditHistoryQuery: empty, useGetTicketsListQuery: empty,
    useGetProductDropdownQuery: empty, useGetPurchaseActivationListWithoutPaginationQuery: empty,
    buildUniqueProductLabels: () => [],
    useGetCustomerOverviewAnalyticsQuery: overview.mockReturnValue({ currentData: { kpis: { licensed_seats: 4, tenants_count: 1, arr: 0, arr_source: 'subscriptions' },
      subscribed_products: [{ id: 1, name: 'Education', edition: 'Professional', seats: 4, status: 'Active' }],
      scheduled_products: [{ id: 2, name: 'Future product', edition: 'Enterprise', status: 'Scheduled', start_date: '2027-01-05' }] } }),
    useGetCustomerUsageHealthAnalyticsQuery: usage,
  };
});
afterEach(cleanup);

test('uses live contract values and scoped quick actions without requesting usage', () => {
  render(<CustomerOverviewScreen />);
  expect(screen.getAllByText('₹0').length).toBeGreaterThan(0);
  expect(screen.queryByText('View Additional Users')).toBeNull();
  fireEvent.click(screen.getByText('View Add-ons'));
  expect(push).toHaveBeenCalledWith('/customer/addon-subscription?account=42&overviewScroll=0');
  expect(screen.getByText('Quick Email')).toBeTruthy();
  expect(screen.getByText('View Plan')).toBeTruthy();
  expect(screen.getByText('View Tickets')).toBeTruthy();
  expect(usage).not.toHaveBeenCalled();
});
test('View Plan separates scheduled records from current subscriptions', () => {
  render(<CustomerOverviewScreen />);
  expect(screen.queryByText('Future product')).toBeNull();
  fireEvent.click(screen.getByText('View Plan'));
  expect(screen.getByText('Current subscriptions (1)')).toBeTruthy();
  expect(screen.getByText('Scheduled subscriptions (1)')).toBeTruthy();
  expect(screen.getByText('Future product')).toBeTruthy();
  expect(screen.getByText('Start: 2027-01-05')).toBeTruthy();
});

test('counts distinct products and excludes trials from active subscriptions', () => {
  overview.mockReturnValue({ currentData: {
    kpis: { licensed_seats: 585, tenants_count: 2 },
    subscribed_products: [
      { id: 1, name: 'CRM', status: 'Active', seats: 500 },
      { id: 2, name: 'CRM', status: 'Trial', seats: 85 },
    ],
  } });
  render(<CustomerOverviewScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Products & License Overview' }));
  expect(screen.getByText('Licensed users').parentElement?.textContent).toContain('585');
  expect(screen.getByText('Active subscriptions').parentElement?.textContent).toContain('1');
  expect(screen.getByText('Subscribed products').parentElement?.textContent).toContain('1');
  expect(screen.getByText('Linked tenants').parentElement?.textContent).toContain('2');
  expect(screen.getAllByText('CRM')).toHaveLength(2);
  expect(usage).not.toHaveBeenCalled();
});

test('shows failed license requests without false zero counts', () => {
  overview.mockReturnValue({ isError: true });
  render(<CustomerOverviewScreen />);
  expect(screen.getByRole('alert').textContent).toContain('Could not load product');
  expect(screen.getByText('Linked tenants').parentElement?.textContent).not.toContain('0');
});

test.each([
  [0, 100, 'At Risk', '0%'],
  [85, 100, 'Healthy', '85%'],
  [null, 35, 'Insufficient data', 'Insufficient data'],
] as const)('shows the business health score %s on Overview', (score, available_weight, status, expected) => {
  overview.mockReturnValueOnce({ currentData: { customer_health: {
    score, status, available_weight, checklist: [{ label: 'Payment standing', weight: 35, passed: true }],
  } } });
  render(<CustomerOverviewScreen />);
  const card = screen.getByRole('region', { name: 'Customer Health' });
  expect(card.textContent).toContain(expected);
  expect(card.textContent).toContain('Payment standing');
  expect(card.textContent).toContain(status);
});

test('does not display a legacy adoption-based health score', () => {
  overview.mockReturnValueOnce({ currentData: { customer_health: { score: 93, status: 'Healthy', checklist: [] } } });
  render(<CustomerOverviewScreen />);
  expect(screen.getByText('Business health score unavailable.')).toBeTruthy();
  expect(screen.queryByText('93%')).toBeNull();
});

test('keeps 55 verified points at 55% even with a normalized API response', () => {
  overview.mockReturnValueOnce({ currentData: { customer_health: {
    score: 100, available_weight: 55, status: 'Healthy',
    checklist: [
      { label: 'Payment standing', weight: 35, passed: null },
      { label: 'Active or trial subscription', weight: 25, passed: true },
      { label: 'No open critical tickets', weight: 20, passed: true },
      { label: 'Last renewal completed', weight: 10, passed: true },
      { label: 'No pending cancellation', weight: 10, passed: null },
    ],
  } } });
  render(<CustomerOverviewScreen />);
  expect(screen.getByText('55%')).toBeTruthy();
  expect(screen.getByText('Needs Attention')).toBeTruthy();
  expect(screen.queryByText('100%')).toBeNull();
});

test.each(['loaded', 'failed', 'empty'])('shows the correct billing state when invoices are %s', state => {
  invoices.mockReturnValue({
    currentData: state === 'loaded' ? [{ id: 7, Customer_Id: { id: 42 }, Invoice_Id: 'INV-A', Payment_Status: 'Paid', items: [{ id: 3, Description: 'Annual license' }] }, { id: 8, Invoice_Id: 'INV-B' }] : [],
    isError: state === 'failed',
    refetch: vi.fn(),
  });
  render(<CustomerOverviewScreen />);
  expect(invoices).toHaveBeenCalledWith({ customerId: '42' }, expect.objectContaining({ skip: false }));
  fireEvent.click(screen.getByRole('button', { name: /Renewal & Billing/ }));
  fireEvent.click(screen.getByRole('button', { name: /Invoices & Billing/ }));
  if (state === 'loaded') {
    expect(screen.getByText('INV-A')).toBeTruthy();
    expect(screen.getByText('INV-B')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'View invoice INV-A' }));
    const preview = screen.getByRole('dialog');
    expect(preview.textContent).toContain('Paid');
    expect(preview.textContent).toContain('Net Amount');
    expect(preview.querySelector('input[type=file]')).toBeNull();
    expect(preview.textContent).toContain('Print / Save PDF');
    expect(preview.textContent).not.toContain('INV-B');
  } else if (state === 'failed') {
    expect(screen.getByText(/Could not load invoices/)).toBeTruthy();
    expect(screen.queryByText(/No billing invoices/)).toBeNull();
  } else {
    expect(screen.getByText(/No billing invoices/)).toBeTruthy();
  }
});

test('shows purchase invoices for the selected account even without sales invoices', async () => {
  invoices.mockReturnValue({ currentData: [], refetch: vi.fn() });
  purchases.mockReturnValue({ currentData: [
    ...[1, 2, 3, 5, 6].map(id => ({ id, Customer_Id: 42, Invoice_No: 'PUR-' + id, Total_Amount: 100, Status: 'Paid' })),
    { id: 4, Customer_Id: 99, Invoice_No: 'OTHER' },
  ], refetch: vi.fn() });
  render(<CustomerOverviewScreen />);
  fireEvent.click(screen.getByRole('button', { name: /Renewal & Billing/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Invoices & Billing (5)' }));
  expect(purchases).toHaveBeenCalledWith({ customer_id: '42' }, expect.objectContaining({ skip: false }));
  expect(screen.getAllByRole('button', { name: /View invoice PUR-/ })).toHaveLength(5);
  expect(screen.queryByText('OTHER')).toBeNull();
  viewInvoice.mockReturnValue({ abort: vi.fn(), unwrap: async () => ({
    status: true, data: { id: 5, Customer_Id: 42, Invoice_No: 'PUR-5', Customer_Name: 'Invoice customer', Total_Amount: 100 },
  }) });
  fireEvent.click(screen.getByRole('button', { name: 'View invoice PUR-5' }));
  expect(viewInvoice).toHaveBeenCalledWith({ action: 'view_pdf', id: 5, Invoice_No: 'PUR-5' });
  expect(await screen.findByText('Print / Save PDF')).toBeTruthy();
  expect(screen.getByRole('dialog').textContent).toContain('Invoice customer');
  expect(screen.queryByText('Attach original PDF')).toBeNull();
});

test.each(['View Plan', 'View Tickets'])('returns from %s to the same overview position', async action => {
  const { container } = render(<div className="app-page-shell"><CustomerOverviewScreen /></div>);
  const shell = container.firstElementChild!;
  shell.scrollTop = 385;
  fireEvent.click(screen.getByText(action));
  shell.scrollTop = 0;
  fireEvent.click(screen.getByRole('button', { name: 'Back to Customer Overview' }));
  await waitFor(() => expect(shell.scrollTop).toBe(385));
  expect(screen.getByText('Quick Email')).toBeTruthy();
});

test('preserves the customer and scroll offset through request routes', () => {
  const params = new URLSearchParams('account=42&overviewScroll=385&mode=edit');
  const { suffix, overviewUrl } = customerReturn(params);
  expect(suffix).toBe('?account=42&overviewScroll=385');
  expect(overviewUrl).toBe('/customer/overview?id=42&tab=overview&overviewScroll=385');
  expect(customerReturn(new URLSearchParams('account=42')).overviewUrl).toBeUndefined();
});
