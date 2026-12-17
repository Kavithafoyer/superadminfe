// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CountryCurrencyScreen } from './CountryCurrencyScreen';

const { list, save } = vi.hoisted(() => ({
  list: vi.fn(({ params }: { params: { page: number } }) => ({
    currentData: {
      count: 12,
      next: params.page === 1 ? '?page=2' : null,
      results: [{
        id: params.page,
        Country_Name: params.page === 1 ? 'India' : 'Australia',
        ISO_Code: params.page === 1 ? 'IN' : 'AU',
        Status: 'Active',
      }],
    },
  })),
  save: vi.fn(() => ({ unwrap: async () => ({ id: 3 }) })),
}));

vi.mock('@/service/api/countryCurrencyApi', () => ({
  useCountryCurrencyListQuery: list,
  useCountryCurrencyOptionsQuery: (resource: unknown) => ({
    currentData: resource === 'Currency' ? [{ id: 7, Currency_Name: 'US Dollar', Currency_Code: 'USD' }] : [],
  }),
  useCountryCurrencyDetailQuery: () => ({}),
  useCountryCurrencyKpiQuery: () => ({ currentData: { total_countries: 12, total_currencies: 4, active_countries: 10, active_currencies: 3, tenant_mappings: 6 } }),
  useCountryCurrencyLookupsQuery: () => ({ currentData: { regions: [], exchangeRateSources: [], settingsStatuses: [] } }),
  useSaveCountryCurrencyMutation: () => [save, {}],
  useDeleteCountryCurrencyMutation: () => [vi.fn(), {}],
  exportCountryCurrency: vi.fn(),
}));

vi.mock('@/service/api/superAdminService', () => ({
  useGetStatusLookupQuery: () => ({
    currentData: [{ label: 'Active', value: 'Active' }, { label: 'Inactive', value: 'Inactive' }],
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('paginates the Countries table and resets to page one for searches and filters', () => {
  render(<CountryCurrencyScreen />);
  const countriesRegion = within(screen.getByRole('region', { name: 'Countries' }));
  fireEvent.click(countriesRegion.getByRole('button', { name: 'Next' }));
  expect(countriesRegion.getByRole('button', { name: 'Australia' })).toBeTruthy();
  expect(list).toHaveBeenCalledWith(expect.objectContaining({ resource: 'Country', mode: 'list', params: { page: 2, search: undefined } }));
  fireEvent.change(countriesRegion.getByRole('searchbox', { name: 'Search' }), { target: { value: 'India' } });
  expect(list).toHaveBeenCalledWith(expect.objectContaining({ resource: 'Country', mode: 'search', params: { page: 1, search: 'India' } }));
  fireEvent.change(countriesRegion.getByRole('combobox', { name: 'Status' }), { target: { value: 'Active' } });
  expect(list).toHaveBeenCalledWith(expect.objectContaining({ resource: 'Country', mode: 'filter', params: { page: 1, search: undefined, Status: 'Active' } }));
});

it('saves the Country form with the selected currency code', async () => {
  render(<CountryCurrencyScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Country' }));
  const editor = within(await screen.findByRole('region', { name: 'Add Country' }));
  fireEvent.change(editor.getByLabelText('Country Name'), { target: { value: 'Canada' } });
  fireEvent.change(editor.getByLabelText('ISO Code'), { target: { value: 'ca' } });
  fireEvent.change(editor.getByLabelText('Default Currency'), { target: { value: 'USD' } });
  fireEvent.click(editor.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
    resource: 'Country',
    values: expect.objectContaining({ Country_Name: 'Canada', ISO_Code: 'CA', Default_Currency_Code: 'USD' }),
  })));
});
