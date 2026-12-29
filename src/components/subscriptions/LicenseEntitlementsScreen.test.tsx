// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LicenseEntitlementsScreen } from './LicenseEntitlementsScreen';

const { createLicenseMock, updateLicenseMock, planItemsQueryMock, existingLicense } = vi.hoisted(() => {
  const lic = {
    id: 7,
    License_Id: 'LIC-7',
    License_Key: 'PGT-CRM-0007',
    Customer_Id: 10,
    customer_name: 'Acme Corp',
    Product_Id: 20,
    product_name: 'Pegatto CRM',
    Plan_Id: 30,
    ProductEdition_id: 40,
    License_Type: 'Subscription' as const,
    Entitled_Users: 25,
    Assigned_Users: 0,
    Valid_From: '2026-01-01',
    Valid_To: '2027-01-01',
    Status: 'Active' as const,
    Auto_Renew: true,
    entitlements: [],
  };
  return {
    existingLicense: lic,
    createLicenseMock: vi.fn(() => ({ unwrap: async () => ({ ...lic, id: 8, License_Key: 'PGT-CRM-0008' }) })),
    updateLicenseMock: vi.fn(() => ({ unwrap: async () => lic })),
    planItemsQueryMock: vi.fn((arg?: { plan_id: number } | symbol) => {
      const pid = arg && typeof arg === 'object' && 'plan_id' in arg ? arg.plan_id : undefined;
      const byPlan: Record<number, { features: Array<{ id: number; name: string }>; modules: Array<{ id: number; name: string }>; addons: Array<{ id: number; name: string }> }> = {
        30: {
          features: [{ id: 101, name: 'Lead Management' }],
          modules: [{ id: 201, name: 'Deal Pipeline' }],
          addons: [{ id: 301, name: 'WhatsApp Pack' }],
        },
        56: {
          features: [{ id: 501, name: 'Payroll Engine' }],
          modules: [{ id: 601, name: 'HR Core' }],
          addons: [{ id: 701, name: 'Biometric Sync' }],
        },
      };
      return {
        currentData: pid != null ? byPlan[pid] : undefined,
        isLoading: false,
        isFetching: false,
        isError: false,
        refetch: vi.fn(),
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
  useGetProductDropdownQuery: () => ({ data: [{ id: 20, name: 'Pegatto CRM' }] }),
  useGetAccountFullListQuery: () => ({ data: [{ id: 10, Organization_Name: 'Acme Corp' }] }),
}));

vi.mock('@/service/api/licenseEntitlementsApi', () => ({
  useGetLicenseMasterKPIQuery: () => ({ data: {}, isLoading: false, refetch: vi.fn() }),
  useGetLicenseMasterPaginatedQuery: () => ({
    data: { count: 1, next: null, previous: null, results: [existingLicense] },
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useSearchLicenseMasterQuery: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useCreateLicenseMasterMutation: () => [createLicenseMock, { isLoading: false }],
  useUpdateLicenseMasterMutation: () => [updateLicenseMock, { isLoading: false }],
  useDeleteLicenseMasterMutation: () => [vi.fn(), { isLoading: false }],
  useExportLicenseMasterQuery: () => ({ data: undefined, isFetching: false }),
  useLazyExportLicenseMasterQuery: () => [vi.fn(), { isFetching: false }],
  downloadLicenseMasterExportCsv: vi.fn(async () => true),
  useGetLicenseEntitlementPaginatedQuery: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useSearchLicenseEntitlementQuery: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useCreateLicenseEntitlementMutation: () => [vi.fn(), { isLoading: false }],
  useUpdateLicenseEntitlementMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteLicenseEntitlementMutation: () => [vi.fn(), { isLoading: false }],
  useGetLicenseLookupsQuery: () => ({
    data: {
      features: [{ id: 101, Feature_Name: 'Lead Management', Product_Id_id: 20 }],
      addons: [],
    },
  }),
  useGetProductPlanEditionsQuery: () => ({
    data: {
      plans: [
        { id: 30, Plan_Name: 'Growth Plan' },
        { id: 56, Plan_Name: 'Enterprise Plan' },
      ],
      editions: [],
    },
  }),
  useGetCustomerProductsQuery: () => ({ data: [{ id: 20, name: 'Pegatto CRM' }] }),
  useLicenseActionMutation: () => [vi.fn(), { isLoading: false }],
  useGetLicenseUsageComplianceQuery: () => ({ data: [], refetch: vi.fn() }),
  useGetLicenseAssignmentsPaginatedQuery: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    refetch: vi.fn(),
  }),
  useCreateLicenseAssignmentMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteLicenseAssignmentMutation: () => [vi.fn(), { isLoading: false }],
  useGetLicenseRenewalsPaginatedQuery: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    refetch: vi.fn(),
  }),
  useGetPlanAddonsModulesFeaturesQuery: planItemsQueryMock,
  useGetLicenseCrmUsersQuery: () => ({
    data: [
      { id: 55, name: 'Jane Smith', email: 'jane@acme.com', role: 'Admin' },
      { id: 56, name: 'Bob Lee', email: 'bob@acme.com', role: 'Standard User' },
    ],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('only calls LicenseMasterCRUD create after completing License, Entitlements, and Seat Allocation steps', async () => {
  render(<LicenseEntitlementsScreen />);

  fireEvent.click(screen.getByRole('button', { name: 'Issue New License' }));

  // Step 1: Select Customer and Product
  const customerSelect = screen.getAllByRole('combobox').find((el) =>
    Array.from((el as HTMLSelectElement).options).some((opt) => opt.text === 'Select Customer')
  ) as HTMLSelectElement;
  fireEvent.change(customerSelect, { target: { value: '10' } });

  const productSelect = screen.getAllByRole('combobox').find((el) =>
    Array.from((el as HTMLSelectElement).options).some((opt) => opt.text === 'Select Product')
  ) as HTMLSelectElement;
  fireEvent.change(productSelect, { target: { value: '20' } });

  const planSelect = screen.getAllByRole('combobox').find((el) =>
    Array.from((el as HTMLSelectElement).options).some((opt) => opt.text === 'Select Plan')
  ) as HTMLSelectElement;
  fireEvent.change(planSelect, { target: { value: '30' } });

  // Advance Step 1 -> Step 2
  fireEvent.click(screen.getByRole('button', { name: /Next/ }));
  expect(await screen.findByText('Plan Features')).toBeTruthy();
  expect(planItemsQueryMock).toHaveBeenCalledWith(
    { plan_id: 30 },
    expect.objectContaining({ refetchOnMountOrArgChange: true }),
  );
  expect(createLicenseMock).not.toHaveBeenCalled();

  // Only Feature, Addon, and Module options exist (Storage and API removed)
  const typeSelect = screen.getByLabelText('Entitlement Type *') as HTMLSelectElement;
  expect(Array.from(typeSelect.options).map((o) => o.value)).toEqual(['Feature', 'Addon', 'Module']);

  // Select a plan feature
  fireEvent.click(screen.getByRole('checkbox', { name: 'Lead Management' }));

  // Switch Entitlement Type to Module -> shows Plan Modules list
  fireEvent.change(typeSelect, { target: { value: 'Module' } });
  expect(await screen.findByText('Plan Modules')).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Deal Pipeline' }));

  // Switch Entitlement Type to Addon -> shows Plan Add-ons list
  fireEvent.change(typeSelect, { target: { value: 'Addon' } });
  expect(await screen.findByText('Plan Add-ons')).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox', { name: 'WhatsApp Pack' }));

  // Add a custom Limited entitlement without mutating previously selected items
  fireEvent.change(typeSelect, { target: { value: 'Feature' } });
  fireEvent.change(screen.getByPlaceholderText('e.g. Lead Management'), { target: { value: 'Custom Rule' } });
  const quotaSelect = screen.getAllByRole('combobox').find((el) =>
    Array.from((el as HTMLSelectElement).options).some((opt) => opt.value === 'Limited')
  ) as HTMLSelectElement;
  fireEvent.change(quotaSelect, { target: { value: 'Limited' } });
  fireEvent.change(screen.getByPlaceholderText('Users, GB, Calls...'), { target: { value: 'GB' } });
  fireEvent.change(screen.getByPlaceholderText('Enter scope...'), { target: { value: 'Tenant' } });
  fireEvent.change(screen.getByPlaceholderText('Brief capability description...'), { target: { value: 'Extra storage' } });
  fireEvent.click(screen.getByRole('button', { name: /Add Entitlement/ }));
  expect(screen.getByText(/Limited: 100 GB/)).toBeTruthy();

  // Clicking Next on Step 2 must move to Step 3 WITHOUT calling LicenseMasterCRUD
  fireEvent.click(screen.getByRole('button', { name: /Next/ }));
  expect(await screen.findByText('Initial User Seat Allocation')).toBeTruthy();
  expect(createLicenseMock).not.toHaveBeenCalled();

  // Even pressing Enter / submitting on Step 2 must advance to Step 3 instead of submitting
  fireEvent.click(screen.getByRole('button', { name: '2. Entitlements' }));
  const entForm = screen.getByPlaceholderText('e.g. Lead Management').closest('form')!;
  fireEvent.submit(entForm);
  expect(await screen.findByText('Initial User Seat Allocation')).toBeTruthy();
  expect(createLicenseMock).not.toHaveBeenCalled();

  // Select a CRM user from useradmin/CRMUserlist/ and verify auto-populated fields
  const userSelect = screen.getByLabelText('Select User') as HTMLSelectElement;
  fireEvent.change(userSelect, { target: { value: '55' } });
  expect((screen.getByPlaceholderText('e.g. John Doe') as HTMLInputElement).value).toBe('Jane Smith');
  expect((screen.getByPlaceholderText('user@company.com') as HTMLInputElement).value).toBe('jane@acme.com');
  expect((screen.getByPlaceholderText('Standard User') as HTMLInputElement).value).toBe('Admin');
  fireEvent.click(screen.getByRole('button', { name: 'Issue Software License' }));

  await waitFor(() => {
    expect(createLicenseMock).toHaveBeenCalledTimes(1);
    expect(createLicenseMock).toHaveBeenCalledWith(
      expect.objectContaining({
        Customer_Id: 10,
        Product_Id: 20,
        Plan_Id: 30,
        Entitled_Users: 50,
        entitlements: [
          expect.objectContaining({
            Entitlement_Name: 'Lead Management',
            Entitlement_Type: 'Feature',
            Feature_Id: 101,
            Qty_Limit: 'Included',
            Status: 'Enabled',
            Is_Active: true,
          }),
          expect.objectContaining({
            Entitlement_Name: 'Deal Pipeline',
            Entitlement_Type: 'Module',
            Module_Id: 201,
            Qty_Limit: 'Included',
            Status: 'Enabled',
            Is_Active: true,
          }),
          expect.objectContaining({
            Entitlement_Name: 'WhatsApp Pack',
            Entitlement_Type: 'Addon',
            Addon_Id: 301,
            Qty_Limit: 'Included',
            Status: 'Enabled',
            Is_Active: true,
          }),
          expect.objectContaining({
            Entitlement_Name: 'Custom Rule',
            Entitlement_Type: 'Feature',
            Qty_Limit: 'Limited',
            Limit_Value: 100,
            Unit: 'GB',
            Status: 'Enabled',
            Is_Active: true,
            Scope: 'Tenant',
            Description: 'Extra storage',
          }),
        ],
        assignments: [
          expect.objectContaining({
            Assigned_User_Id: 55,
            Customer_Id: 10,
            Assignee_Name: 'Jane Smith',
            Assignee_Email: 'jane@acme.com',
            Role_Name: 'Admin',
            Seats_Allocated: 1,
            Status: 'Active',
            Is_Active: true,
          }),
        ],
      }),
    );
  });
});

it('only calls LicenseMasterCRUD update on Step 3 of the Edit License wizard', async () => {
  render(<LicenseEntitlementsScreen />);

  fireEvent.click(screen.getByTitle('Edit License in Right Panel'));

  // Step 1 -> Step 2
  fireEvent.click(await screen.findByRole('button', { name: /Next/ }));
  expect(await screen.findByText(/Attached Entitlements/)).toBeTruthy();
  expect(updateLicenseMock).not.toHaveBeenCalled();

  // Step 2 -> Step 3 must NOT call LicenseMasterCRUD
  fireEvent.click(screen.getByRole('button', { name: /Next/ }));
  expect(await screen.findByText('User Seat Allocation')).toBeTruthy();
  expect(updateLicenseMock).not.toHaveBeenCalled();

  // Enter seat and save on Step 3
  fireEvent.change(screen.getByPlaceholderText('e.g. John Doe'), { target: { value: 'Alex Ray' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  await waitFor(() => {
    expect(updateLicenseMock).toHaveBeenCalledTimes(1);
    expect(updateLicenseMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 7,
        assignments: [expect.objectContaining({ Assignee_Name: 'Alex Ray', Seats_Allocated: 1 })],
      }),
    );
  });
});

it('fetches strictly the selected plan_id list when switching plans (e.g. plan_id=56)', async () => {
  render(<LicenseEntitlementsScreen />);

  fireEvent.click(screen.getByRole('button', { name: 'Issue New License' }));

  const customerSelect = screen.getAllByRole('combobox').find((el) =>
    Array.from((el as HTMLSelectElement).options).some((opt) => opt.text === 'Select Customer')
  ) as HTMLSelectElement;
  fireEvent.change(customerSelect, { target: { value: '10' } });

  const productSelect = screen.getAllByRole('combobox').find((el) =>
    Array.from((el as HTMLSelectElement).options).some((opt) => opt.text === 'Select Product')
  ) as HTMLSelectElement;
  fireEvent.change(productSelect, { target: { value: '20' } });

  const planSelect = screen.getAllByRole('combobox').find((el) =>
    Array.from((el as HTMLSelectElement).options).some((opt) => opt.text === 'Select Plan')
  ) as HTMLSelectElement;
  fireEvent.change(planSelect, { target: { value: '56' } });

  fireEvent.click(screen.getByRole('button', { name: /Next/ }));
  expect(await screen.findByText('Plan Features')).toBeTruthy();
  expect(planItemsQueryMock).toHaveBeenCalledWith(
    { plan_id: 56 },
    expect.objectContaining({ refetchOnMountOrArgChange: true }),
  );
  expect(screen.getByRole('checkbox', { name: 'Payroll Engine' })).toBeTruthy();
  expect(screen.queryByRole('checkbox', { name: 'Lead Management' })).toBeNull();
});
