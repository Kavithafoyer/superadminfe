// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ProductEditionsScreen } from './ProductEditionsScreen';

const {
  listPageMock,
  loadEditionMock,
  saveEditionMock,
  editionRow,
} = vi.hoisted(() => {
  const row = {
    id: 101,
    Product_Id: 29,
    Category_id: 5,
    Category_Name: 'Education',
    product_name: 'Pegatto Campus',
    Edition_Id: 'ED-101',
    Is_Deleted: false,
    Edition_Name: 'Standard Edition',
    Edition_Code: 'STD',
    Description: 'Core edition',
    Is_Active: true,
  };
  return {
    editionRow: row,
    listPageMock: vi.fn((args: { Product_Id?: number }) => ({
      currentData: {
        count: 1,
        results: args.Product_Id === undefined || args.Product_Id === 29 ? [row] : [],
      },
      isError: false,
      refetch: vi.fn(),
    })),
    loadEditionMock: vi.fn(() => ({
      unwrap: async () => ({ ...row, Product_Id: '29' as unknown as number }),
    })),
    saveEditionMock: vi.fn((payload: Record<string, unknown>) => ({
      unwrap: async () => ({
        id: payload.id ?? 101,
        Product_Id: payload.Product_Id,
        Edition_Id: 'ED-101',
        Is_Deleted: false,
        Edition_Name: payload.Edition_Name,
        Edition_Code: payload.Edition_Code,
        Description: payload.Description,
        Is_Active: payload.Is_Active,
      }),
    })),
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/products/editions',
  useSearchParams: () => new URLSearchParams('product=29'),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/service/api/productEditionApi', () => ({
  useGetEditionProductsQuery: () => ({
    currentData: [{
      id: 29,
      Product_Name: 'Pegatto Campus',
      Product_Code: 'CAMPUS',
      Description: 'Campus ERP',
      Is_Active: true,
      Category_id: 5,
      Category: 'Education',
    }],
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useGetEditionProductCategoriesQuery: () => ({
    currentData: [{ id: 5, Category_Name: 'Education', Category_Code: 'EDU' }],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useGetEditionProductQuery: () => ({ currentData: undefined, isFetching: false }),
  useGetProductEditionsQuery: () => ({ currentData: [editionRow] }),
  useGetProductEditionPageQuery: listPageMock,
  useLazyGetProductEditionQuery: () => [loadEditionMock, { isFetching: false }],
  useSaveProductEditionMutation: () => [saveEditionMock, { isLoading: false }],
  useDeleteProductEditionMutation: () => [vi.fn(), { isLoading: false }],
}));

vi.mock('@/service/api/superAdminService', () => ({
  useGetProductMasterLookupsQuery: () => ({
    currentData: [{ id: 29, Product_Name: 'Pegatto Campus', Product_Code: 'CAMPUS' }],
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useGetStatusLookupQuery: () => ({
    data: [{ label: 'Active', value: 'active' }, { label: 'Inactive', value: 'inactive' }],
  }),
  useCreateProductMasterMutation: () => [vi.fn(), { isLoading: false }],
  useGetProductStatusLookupQuery: () => ({ data: [] }),
  useGetProductLifecycleStageLookupQuery: () => ({ data: [] }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('scopes to product=29 and preserves edit metadata on update and cancel', async () => {
  render(<ProductEditionsScreen />);

  await waitFor(() => {
    expect(listPageMock).toHaveBeenLastCalledWith({ Product_Id: 29, page: 1, page_size: 10 });
  });

  fireEvent.click(screen.getByRole('button', { name: 'Edit Standard Edition' }));

  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Update Edition' })).toBeTruthy();
  });

  expect(loadEditionMock).toHaveBeenCalledWith({ id: 101, Product_Id: 29 });

  const nameInput = screen.getByLabelText('Edition Name') as HTMLInputElement;
  fireEvent.change(nameInput, { target: { value: 'Standard Plus' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Edition' }));

  await waitFor(() => {
    expect(saveEditionMock).toHaveBeenCalledWith({
      id: 101,
      Product_Id: 29,
      Edition_Name: 'Standard Plus',
      Edition_Code: 'STD',
      Description: 'Core edition',
      Is_Active: true,
    });
  });

  await waitFor(() => {
    expect((screen.getByLabelText('Edition Name') as HTMLInputElement).value).toBe('Standard Plus');
  });

  expect((screen.getByLabelText('Product Category') as HTMLSelectElement).value).toBe('5');
  expect((screen.getByLabelText('Product') as HTMLSelectElement).value).toBe('29');

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => {
    expect((screen.getByLabelText('Product') as HTMLSelectElement).value).toBe('29');
  });
});
