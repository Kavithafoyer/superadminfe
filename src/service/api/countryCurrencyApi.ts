import { baseApi } from '../baseApi';
import { downloadSuperAdminExportCsv } from './exportCsvHelper';

export type CountryCurrencyResource = 'Country' | 'Currency' | 'ExchangeRate' | 'CountryCurrencyMapping' | 'CountryCurrencySettings';
export type CountryCurrencyRecord = { id: number | string } & Record<string, unknown>;
export type CountryCurrencyValues = Record<string, string | number | boolean | null>;
type ListParams = Record<string, string | number | undefined>;

interface CountryCurrencyPage {
  results: CountryCurrencyRecord[];
  count: number;
  next?: string | null;
}

export interface CountryCurrencyKpi {
  total_countries: number;
  total_currencies: number;
  active_countries: number;
  active_currencies: number;
  tenant_mappings: number;
}

interface ListArgs {
  resource: CountryCurrencyResource;
  mode: 'list' | 'search' | 'filter';
  params: ListParams;
}

const listActions = { list: 'ListwithPagination', search: 'Search', filter: 'Filter' };
const tag = (id: CountryCurrencyResource) => ({ type: 'CountryCurrency' as const, id });

function endpoint(resource: CountryCurrencyResource, action: string) {
  return `superadmin/${resource}${action}/`;
}

function toPage(response: CountryCurrencyPage | CountryCurrencyRecord[] | { data: CountryCurrencyPage | CountryCurrencyRecord[] }): CountryCurrencyPage {
  const data = 'data' in response ? response.data : response;
  return Array.isArray(data) ? { results: data, count: data.length, next: null } : data;
}

export const countryCurrencyApi = baseApi.enhanceEndpoints({ addTagTypes: ['CountryCurrency'] }).injectEndpoints({
  endpoints: (builder) => ({
    countryCurrencyList: builder.query<CountryCurrencyPage, ListArgs>({
      query: ({ resource, mode, params }) => ({
        url: endpoint(resource, listActions[mode]),
        ...(mode === 'filter' ? { method: 'POST', body: params } : { params }),
      }),
      transformResponse: toPage,
      providesTags: (_result, _error, { resource }) => [tag(resource)],
    }),
    countryCurrencyOptions: builder.query<CountryCurrencyRecord[], CountryCurrencyResource>({
      query: (resource) => endpoint(resource, 'listwithoutpaginaton'),
      transformResponse: (response: Parameters<typeof toPage>[0]) => toPage(response).results,
      providesTags: (_result, _error, resource) => [tag(resource)],
    }),
    countryCurrencyKpi: builder.query<CountryCurrencyKpi, void>({
      query: () => 'superadmin/CountryCurrencyKPI/',
      transformResponse: (res: CountryCurrencyKpi | { data: CountryCurrencyKpi }) =>
        'data' in res ? res.data : res,
      providesTags: ['CountryCurrency'],
    }),
    countryCurrencyLookups: builder.query<{
      regions: string[];
      exchangeRateSources: string[];
      settingsStatuses: string[];
    }, void>({
      query: () => 'superadmin/CountryCurrencyLookups/',
      transformResponse: (res: {
        regions?: string[];
        exchange_rate_sources?: string[];
        settings_statuses?: string[];
        data?: {
          regions?: string[];
          exchange_rate_sources?: string[];
          settings_statuses?: string[];
        };
      }) => {
        const data = res?.data ?? res;
        return {
          regions: Array.isArray(data?.regions) ? data.regions : [],
          exchangeRateSources: Array.isArray(data?.exchange_rate_sources) ? data.exchange_rate_sources : [],
          settingsStatuses: Array.isArray(data?.settings_statuses) ? data.settings_statuses : [],
        };
      },
      providesTags: ['CountryCurrency'],
    }),
    countryCurrencyDetail: builder.query<CountryCurrencyRecord, { resource: CountryCurrencyResource; id: CountryCurrencyRecord['id'] }>({
      query: ({ resource, id }) => ({ url: endpoint(resource, 'CRUD'), params: { id } }),
      transformResponse: (response: CountryCurrencyRecord | { data: CountryCurrencyRecord }) =>
        ('id' in response ? response : response.data),
      providesTags: (_result, _error, { resource }) => [tag(resource)],
    }),
    saveCountryCurrency: builder.mutation<unknown, { resource: CountryCurrencyResource; id?: CountryCurrencyRecord['id']; values: CountryCurrencyValues }>({
      query: ({ resource, id, values }) => ({
        url: endpoint(resource, 'CRUD'),
        method: id === undefined ? 'POST' : 'PATCH',
        body: id === undefined ? values : { ...values, id },
      }),
      invalidatesTags: (_result, error, { resource }) => error ? [] : [tag(resource)],
    }),
    deleteCountryCurrency: builder.mutation<unknown, { resource: CountryCurrencyResource; id: CountryCurrencyRecord['id'] }>({
      query: ({ resource, id }) => ({ url: endpoint(resource, 'CRUD'), method: 'DELETE', params: { id } }),
      invalidatesTags: (_result, error, { resource }) => error ? [] : [tag(resource)],
    }),
  }),
});

export function exportCountryCurrency(resource: CountryCurrencyResource, query: ListParams) {
  return downloadSuperAdminExportCsv({
    endpoint: `${resource}Export/`,
    query,
    defaultFilename: `${resource}.csv`,
  });
}

export const {
  useCountryCurrencyListQuery, useCountryCurrencyOptionsQuery, useCountryCurrencyLookupsQuery,
  useCountryCurrencyKpiQuery, useCountryCurrencyDetailQuery, useSaveCountryCurrencyMutation,
  useDeleteCountryCurrencyMutation,
} = countryCurrencyApi;
