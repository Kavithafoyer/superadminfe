// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FeaturesModulesScreen } from './FeaturesModulesScreen';

const {
  lookupMock,
  saveModuleMock,
  categoriesData,
  dropdownProductsData,
  allLookupProducts,
  moduleRow,
} = vi.hoisted(() => {
  const categories = [
    { id: 5, Category_Name: 'CRM', Category_Code: 'CRM' },
    { id: 6, Category_Name: 'Education', Category_Code: 'EDU' },
  ];
  const products = [
    {
      id: 12,
      Product_Name: 'Pegatto IT',
      Product_Code: 'PIT',
      Description: 'IT CRM',
      Is_Active: true,
      Category_id: 5,
      Category: 'CRM',
    },
    {
      id: 13,
      Product_Name: 'Pegatto Sales',
      Product_Code: 'PSALES',
      Description: 'Sales CRM',
      Is_Active: true,
      Category_id: 5,
      Category: 'CRM',
    },
    {
      id: 29,
      Product_Name: 'Pegatto Campus',
      Product_Code: 'CAMPUS',
      Description: 'Campus ERP',
      Is_Active: true,
      Category_id: 6,
      Category: 'Education',
    },
  ];
  const mod = {
    id: 101,
    Product_Id: 12,
    Product_Edition_id: [],
    feature_count: 0,
    edition_count: 0,
    Module_name: 'Deal Management',
    Module_Code: 'MOD-101',
    Module_Type: 'Core',
    Description: 'Manage deals',
    Is_active: true,
    Status: 'Active',
  };
  return {
    categoriesData: categories,
    dropdownProductsData: products,
    allLookupProducts: products.map(({ id, Product_Name, Product_Code, Category_id, Category }) => ({
      id,
      Product_Name,
      Product_Code,
      Category_id,
      Category,
    })),
    moduleRow: mod,
    lookupMock: vi.fn((args?: { Category_id?: number } | symbol) => {
      const list =
        args && typeof args === 'object' && 'Category_id' in args && args.Category_id != null
          ? products.filter(item => item.Category_id === args.Category_id)
          : products;
      return {
        currentData: list.map(({ id, Product_Name, Product_Code, Category_id, Category }) => ({
          id,
          Product_Name,
          Product_Code,
          Category_id,
          Category,
        })),
        isFetching: false,
        isError: false,
        refetch: vi.fn(),
      };
    }),
    saveModuleMock: vi.fn((payload: Record<string, unknown>) => ({
      unwrap: async () => ({
        ...mod,
        ...payload,
        id: (payload.id as number | undefined) ?? 101,
      }),
    })),
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/products/modules',
  useSearchParams: () => new URLSearchParams('product=12'),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/service/api/productEditionApi', () => ({
  useGetEditionProductsQuery: () => ({
    currentData: dropdownProductsData,
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useGetEditionProductCategoriesQuery: () => ({
    currentData: categoriesData,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useGetEditionProductQuery: () => ({ currentData: undefined, isFetching: false }),
  useGetProductEditionsQuery: () => ({ currentData: [], isError: false, refetch: vi.fn() }),
  useGetProductModulesQuery: () => ({
    currentData: [moduleRow],
    isError: false,
    refetch: vi.fn(),
  }),
  useGetProductFeaturesQuery: () => ({
    currentData: [],
    isError: false,
    refetch: vi.fn(),
  }),
  useSaveProductModuleMutation: () => [saveModuleMock, { isLoading: false }],
  useDeleteProductModuleMutation: () => [vi.fn(), { isLoading: false }],
  useSaveProductFeatureMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteProductFeatureMutation: () => [vi.fn(), { isLoading: false }],
}));

vi.mock('@/service/api/superAdminService', () => ({
  useGetProductMasterLookupsQuery: lookupMock,
  useGetStatusLookupQuery: () => ({
    data: [{ label: 'Active', value: 'Active' }, { label: 'Inactive', value: 'Inactive' }],
  }),
  useCreateProductMasterMutation: () => [vi.fn(), { isLoading: false }],
  useGetProductStatusLookupQuery: () => ({ data: [] }),
  useGetProductLifecycleStageLookupQuery: () => ({ data: [] }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('enables editing Product Category and Product for an existing module and saves updated Product_Id', async () => {
  render(<FeaturesModulesScreen initialTab="details" />);

  fireEvent.click(await screen.findByRole('button', { name: 'Edit Deal Management' }));

  const categorySelect = (await screen.findByLabelText('Product Category')) as HTMLSelectElement;
  const productSelect = (await screen.findByLabelText('Product')) as HTMLSelectElement;

  expect(categorySelect.disabled).toBe(false);
  expect(productSelect.disabled).toBe(false);
  expect(categorySelect.value).toBe('5');
  expect(productSelect.value).toBe('12');
  expect(lookupMock).toHaveBeenLastCalledWith({ Category_id: 5 });

  // Switch category to Education -> clears product until one is chosen
  fireEvent.change(categorySelect, { target: { value: '6' } });

  await waitFor(() => {
    expect(lookupMock).toHaveBeenLastCalledWith({ Category_id: 6 });
    expect(categorySelect.value).toBe('6');
    expect(productSelect.value).toBe('');
  });

  const updateButton = screen.getByRole('button', { name: 'Update Module' }) as HTMLButtonElement;
  expect(updateButton.disabled).toBe(true);

  // Select Pegatto Campus and save
  fireEvent.change(productSelect, { target: { value: '29' } });
  expect(updateButton.disabled).toBe(false);

  fireEvent.click(updateButton);

  await waitFor(() => {
    expect(saveModuleMock).toHaveBeenCalledWith({
      id: 101,
      Product_Id: 29,
      Module_name: 'Deal Management',
      Module_Type: 'Core',
      Description: 'Manage deals',
      Status: 'Active',
      feature_editions: undefined,
      features: undefined,
    });
  });

  await waitFor(() => {
    expect((screen.getByLabelText('Product Category') as HTMLSelectElement).value).toBe('6');
    expect((screen.getByLabelText('Product') as HTMLSelectElement).value).toBe('29');
  });
});

it('allows switching Product Category to All categories while editing without clearing the current product', async () => {
  render(<FeaturesModulesScreen initialTab="details" />);

  fireEvent.click(await screen.findByRole('button', { name: 'Edit Deal Management' }));

  const categorySelect = (await screen.findByLabelText('Product Category')) as HTMLSelectElement;
  const productSelect = (await screen.findByLabelText('Product')) as HTMLSelectElement;

  fireEvent.change(categorySelect, { target: { value: '' } });

  await waitFor(() => {
    expect(lookupMock).toHaveBeenLastCalledWith(undefined);
    expect(categorySelect.value).toBe('');
    expect(productSelect.value).toBe('12');
    expect(productSelect.options.length).toBe(allLookupProducts.length + 1);
  });

  // Switch directly to a product from another category
  fireEvent.change(productSelect, { target: { value: '29' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Module' }));

  await waitFor(() => {
    expect(saveModuleMock).toHaveBeenCalledWith(expect.objectContaining({ id: 101, Product_Id: 29 }));
  });

  await waitFor(() => {
    expect((screen.getByLabelText('Product Category') as HTMLSelectElement).value).toBe('6');
    expect((screen.getByLabelText('Product') as HTMLSelectElement).value).toBe('29');
  });
});

it('keeps the left list product filter populated with all products even when editor category is filtered', async () => {
  render(<FeaturesModulesScreen initialTab="details" />);

  fireEvent.click(await screen.findByRole('button', { name: 'Edit Deal Management' }));

  const filterSelect = screen.getByLabelText('Filter by product') as HTMLSelectElement;
  expect(filterSelect.options.length).toBe(dropdownProductsData.length + 1);
});
