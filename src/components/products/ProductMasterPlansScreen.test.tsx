// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ProductMasterPlansScreen } from './ProductMasterPlansScreen';

const {
  featuresQueryMock,
  createPlanMock,
  updatePlanMock,
  productsData,
  featuresData,
  plansData,
} = vi.hoisted(() => {
  const products = [
    { id: 12, Product_Name: 'Pegatto People', Product_Code: 'HRMS', Category: 'HR' },
    { id: 29, Product_Name: 'Pegatto Campus', Product_Code: 'CAMPUS', Category: 'Education' },
  ];
  const features = [
    { id: 101, Product_Id: 12, Feature_Name: 'Payroll', Feature_Code: 'PAY', Is_Active: true },
    { id: 102, Product_Id: 12, Feature_Name: 'Attendance', Feature_Code: 'ATT', Is_Active: true },
    { id: 201, Product_Id: 29, Feature_Name: 'Admissions', Feature_Code: 'ADM', Is_Active: true },
  ];
  const plans = [
    {
      id: 50,
      Plan_Id: 'PLA-50',
      Plan_Name: 'Starter',
      Product: 12,
      Product_id: 12,
      Product_name: 'Pegatto People',
      Plantype: 'Paid',
      Planmonth_price: 999,
      Planyear_price: 9990,
      Currency_Type: 'INR',
      billing_cycle: 'monthly',
      No_Of_Users: 25,
      AllocatedStorage: 50,
      Trialperiod: 14,
      Description: 'Starter plan',
      Is_Active_Flg: true,
      Product_Feature: [101],
    },
  ];
  return {
    productsData: products,
    featuresData: features,
    plansData: plans,
    featuresQueryMock: vi.fn((args?: { Product_Id?: string | number; product?: string | number }) => {
      const pid = args?.Product_Id ?? args?.product;
      const list = pid != null && String(pid) !== ''
        ? features.filter((f) => String(f.Product_Id) === String(pid))
        : features;
      return {
        data: list,
        isLoading: false,
        isFetching: false,
        isError: false,
        refetch: vi.fn(),
      };
    }),
    createPlanMock: vi.fn(() => ({ unwrap: async () => ({ id: 51 }) })),
    updatePlanMock: vi.fn(() => ({ unwrap: async () => ({ id: 50 }) })),
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('@/service/api/superAdminService', () => ({
  useFilterPlansQuery: () => ({
    data: plansData,
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useCreatePlanMutation: () => [createPlanMock, { isLoading: false }],
  useUpdatePlanMutation: () => [updatePlanMock, { isLoading: false }],
  useDeletePlanMutation: () => [vi.fn(), { isLoading: false }],
  useGetProductMasterLookupsQuery: () => ({ data: productsData }),
  useGetStatusLookupQuery: () => ({
    data: [{ label: 'Active', value: 'Active' }, { label: 'Inactive', value: 'Inactive' }],
  }),
  useGetProductEditionsListQuery: () => ({ data: [] }),
  useGetProductFeaturesListQuery: featuresQueryMock,
  downloadPlanComparisonExportCsv: vi.fn(async () => true),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('loads ProductFeaturelistwithoutpaginaton features for the selected product and maps IDs to Product_Feature on create', async () => {
  render(<ProductMasterPlansScreen />);

  // Resolved feature name from Product_Feature: [101] shows on the plan card
  expect(screen.getByText('Payroll')).toBeTruthy();

  fireEvent.click(screen.getAllByRole('button', { name: 'Add Plan' })[0]);

  await waitFor(() => {
    expect(featuresQueryMock).toHaveBeenCalledWith(
      { Product_Id: '12' },
      expect.objectContaining({ skip: false }),
    );
  });

  // Only Pegatto People features appear
  const payrollCheckbox = screen.getByRole('checkbox', { name: 'Payroll' }) as HTMLInputElement;
  const attendanceCheckbox = screen.getByRole('checkbox', { name: 'Attendance' }) as HTMLInputElement;
  expect(screen.queryByRole('checkbox', { name: 'Admissions' })).toBeNull();

  fireEvent.change(screen.getByPlaceholderText('e.g. Professional'), { target: { value: 'Professional' } });
  fireEvent.click(payrollCheckbox);
  fireEvent.click(attendanceCheckbox);
  expect(screen.getByText('2 selected')).toBeTruthy();

  // Search filter narrows visible checkboxes without losing selection
  fireEvent.change(screen.getByLabelText('Search product features'), { target: { value: 'att' } });
  expect(screen.queryByRole('checkbox', { name: 'Payroll' })).toBeNull();
  expect(screen.getByRole('checkbox', { name: 'Attendance' })).toBeTruthy();
  expect(screen.getByText('2 selected')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Create Plan' }));

  await waitFor(() => {
    expect(createPlanMock).toHaveBeenCalledWith(
      expect.objectContaining({
        Plan_Name: 'Professional',
        Product: 12,
        Product_Feature: [101, 102],
      }),
    );
  });
  expect((createPlanMock.mock.calls[0] as unknown as [Record<string, unknown>])[0]).not.toHaveProperty('features');
});

it('clears selected Product_Feature IDs when switching Product and pre-checks IDs when editing', async () => {
  render(<ProductMasterPlansScreen />);

  fireEvent.click(screen.getAllByRole('button', { name: 'Edit Plan' })[0]);

  const payrollCheckbox = (await screen.findByRole('checkbox', { name: 'Payroll' })) as HTMLInputElement;
  const attendanceCheckbox = screen.getByRole('checkbox', { name: 'Attendance' }) as HTMLInputElement;
  expect(payrollCheckbox.checked).toBe(true);
  expect(attendanceCheckbox.checked).toBe(false);

  // Save without changing product sends updated Product_Feature
  fireEvent.click(attendanceCheckbox);
  fireEvent.click(screen.getByRole('button', { name: 'Update Plan' }));

  await waitFor(() => {
    expect(updatePlanMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 50,
        Product: 12,
        Product_Feature: [101, 102],
      }),
    );
  });

  // Re-open edit modal and switch product to confirm old feature IDs are cleared
  fireEvent.click(screen.getAllByRole('button', { name: 'Edit Plan' })[0]);
  const formProductSelect = (await screen.findAllByRole('combobox')).find((el) =>
    Array.from((el as HTMLSelectElement).options).some((opt) => opt.text === 'Select Product')
  ) as HTMLSelectElement;
  fireEvent.change(formProductSelect, { target: { value: '29' } });

  await waitFor(() => {
    expect(screen.getByText('0 selected')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Admissions' })).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: 'Payroll' })).toBeNull();
  });
});
