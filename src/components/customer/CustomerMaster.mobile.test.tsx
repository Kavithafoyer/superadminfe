import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import CustomerTooltips from './CustomerTooltips';
import { CustomerMasterScreen } from './CustomerMasterScreen';

const profile = vi.hoisted(() => ({ managed: true }));
const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }), useSearchParams: () => new URLSearchParams() }));
vi.mock('@/service/api/slaEscalationsApi', () => ({ useGetSLAPoliciesWithoutPaginationQuery: () => ({}) }));
vi.mock('@/service/api/leadsApi', () => ({ useGetLeadOwnersDropdownQuery: () => ({}) }));
vi.mock('@/service/api/superAdminService', () => {
  const accounts = [{ id: 1, Account_Id: 'ACC001', GST_No: '29ABCDE1234F1Z5', PAN_No: 'ABCDE1234F', Organization_Name: 'Example Company', Licensed_User_Seats: '50', Subscribed_Plan: 'Enterprise', Account_Status: 'Active' }];
  const products = [{id: 3, product_name: 'Education'}, {id: 4, product_name: 'Realestate'}];
  const plans = [{ id: 1, Product_id: 3, name: 'Enterprise', includedSeats: 100 },
    { id: 2, Product_id: 4, name: 'Standard', includedSeats: 80 }];
  const empty = () => ({});
  const mutation = () => [vi.fn(), {}];
  return {
    useGetAccountsPaginatedListQuery: () => ({ data: { results: accounts, count: 1 } }),
    useGetAccountFullListQuery: () => ({ data: accounts }),
    useGetPlansListQuery: () => ({ data: plans }),
    useGetCustomerOverviewAnalyticsQuery: () => ({ currentData: { kpis: { arr_source: profile.managed ? 'subscriptions' : 'account', licensed_seats: 100, arr: 120000 } } }),
    useGetProductDropdownQuery: () => ({data: products}), useGetAccountLookupsQuery: empty,
    useSearchCustomerAccountsPaginatedQuery: empty, useGetCustomerKpiAnalyticsQuery: vi.fn(empty),
    useGetCustomerAuditHistoryQuery: empty, useGetRenewalDueListQuery: empty,
    useGetPurchaseInvoiceListWithoutPaginationQuery: empty, useGetInvoiceFullListQuery: empty, useCreateAccountMutation: mutation,
    useUpdateAccountMutation: mutation, useDeleteAccountMutation: mutation,
  };
});

afterEach(() => {
  profile.managed = true;
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
});

test('mobile opens the selected account, switches tabs and returns to the list', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  HTMLElement.prototype.scrollIntoView = vi.fn();
  const { container } = render(<CustomerMasterScreen />);
  expect(screen.queryByText('Customer Profile')).toBeNull();
  fireEvent.click(screen.getByLabelText('Edit Customer in Panel'));
  expect(screen.getByDisplayValue('29ABCDE1234F1Z5')).toBeTruthy();
  expect(screen.getByDisplayValue('ABCDE1234F')).toBeTruthy();
  fireEvent.click(screen.getByText('Subscriptions & Plan'));
  expect(screen.getByDisplayValue('100')).toBeTruthy();
  expect(screen.getByDisplayValue('1,20,000')).toBeTruthy();
  expect(container.querySelector('form')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Collapse side panel'));
  expect(screen.queryByText('Customer Profile')).toBeNull();
  fireEvent.click(screen.getAllByText('Add Customer')[0]);
  expect(screen.getByText('Customer Profile').getAttribute('aria-pressed')).toBe('true');
  for (const key of ['gst', 'pan']) {
    const field = container.querySelector<HTMLInputElement>('#customer-' + key);
    expect(field?.required).toBe(true);
    expect(field?.value).toBe('');
  }
  fireEvent.click(screen.getByText('Cancel'));
  expect(screen.queryByText('Customer Profile')).toBeNull();
});

test('desktop opens Add Customer beside the list and restores the list on cancel', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const { container } = render(<CustomerMasterScreen />);
  fireEvent.click(screen.getAllByText('Add Customer')[0]);
  const list = screen.getByLabelText('Edit Customer in Panel').closest('[class~="lg:col-span-7"]');
  expect(list).toBeTruthy();
  expect(list?.nextElementSibling?.classList.contains('lg:col-span-5')).toBe(true);
  expect(list?.nextElementSibling?.contains(container.querySelector('form'))).toBe(true);
  fireEvent.click(screen.getByText('Cancel'));
  expect(list?.classList.contains('lg:col-span-12')).toBe(true);
});

test('create blocks Next, tab shortcuts and submit until the profile is complete', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const { container } = render(<CustomerMasterScreen initialMode="add_customer" />);
  const expectProfile = () => expect(screen.getByText('Customer Profile').getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByText('Next'));
  expectProfile();
  fireEvent.click(screen.getByText('SLA & Governance'));
  expectProfile();
  fireEvent.change(container.querySelector('input[required]')!, { target: { value: 'Example' } });
  fireEvent.change(container.querySelector('#customer-gst')!, { target: { value: '29ABCDE1234F1Z5' } });
  fireEvent.change(container.querySelector('#customer-pan')!, { target: { value: 'ABCDE1234F' } });
  fireEvent.click(screen.getByText('Contact & HQ'));
  expectProfile();
  fireEvent.submit(container.querySelector('form')!);
  expectProfile();
});

test('hovering an adoption bar includes expiring customers in the count and tooltip', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const { useGetCustomerKpiAnalyticsQuery } = await import('@/service/api/superAdminService');
  const hook = vi.mocked(useGetCustomerKpiAnalyticsQuery);
  const data = {
    total_customers: 3, active_customers: 2, adoption_customers: 3, total_arr: 0, expiring_customers: 1, overdue_customers: 0,
    active_pct: 100, expiring_pct: 0, overdue_pct: 0,
    account_metrics: { '1': { status: 'Expiring', adoption_eligible: true, products: ['CRM'], arr: 0 } },
    product_adoption: [{ label: 'CRM', count: 1, pct: 33.3, customer_ids: ['1'] }],
  };
  hook.mockReturnValue({ currentData: data } as unknown as ReturnType<typeof hook>);
  try {
    render(<CustomerTooltips><CustomerMasterScreen /></CustomerTooltips>);
    const row = screen.getByRole('group', { name: /CRM\s+1 of 3/ });
    expect(row.textContent).toContain('1 of 3 (33.3%)');
    fireEvent.pointerOver(row.querySelector('[style*="width"]')!);
    expect((await screen.findByRole('tooltip')).textContent).toBe('CRM\n1 of 3 customers (33.3%)\nExample Company');
  } finally {
    hook.mockRestore();
  }
});

test('Master keeps its original quick actions separate from Overview', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  render(<CustomerMasterScreen />);
  expect(screen.queryByText('Quick Email')).toBeNull();
  expect(screen.getByText('Download Customer List')).toBeTruthy();
  fireEvent.click(screen.getByText('Manage Subscription'));
  expect(push).toHaveBeenLastCalledWith('/subscriptions/lifecycle?account=1');
  fireEvent.click(screen.getByText('Renewal Reminder'));
  expect(push).toHaveBeenLastCalledWith('/subscriptions/renewals?tab=reminders');
  fireEvent.click(screen.getByText('View Usage'));
  expect(push).toHaveBeenLastCalledWith('/customer/overview?tab=usage&id=1');
});

test('account assignments filter plans by product and sums seats without duplicate products', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  profile.managed = false;
  const { container } = render(<CustomerMasterScreen />);
  fireEvent.click(screen.getByLabelText('Edit Customer in Panel'));
  fireEvent.click(screen.getByText('Subscriptions & Plan'));
  const select = (field: string) => container.querySelector('#customer-' + field)?.parentElement?.querySelector('select')!;
  fireEvent.change(select('product-0'), { target: { value: '3' } });
  expect(select('plan-0').textContent).not.toContain('Standard');
  fireEvent.change(select('plan-0'), { target: { value: '1' } });
  fireEvent.click(screen.getByText('+ Add Product'));
  expect(select('product-1').querySelector<HTMLOptionElement>('option[value="3"]')?.disabled).toBe(true);
  fireEvent.change(select('product-1'), { target: { value: '4' } });
  fireEvent.change(select('plan-1'), { target: { value: '2' } });
  expect(screen.getByDisplayValue('180')).toBeTruthy();
  fireEvent.click(screen.getAllByText('Remove product')[1]);
  expect(screen.getByDisplayValue('100')).toBeTruthy();
});
