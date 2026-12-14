// @vitest-environment node
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { baseApi } from '../../baseApi';
import { countryCurrencyApi, exportCountryCurrency, type CountryCurrencyResource } from '../countryCurrencyApi';
import { downloadSuperAdminExportCsv } from '../exportCsvHelper';

vi.mock('../exportCsvHelper', () => ({ downloadSuperAdminExportCsv: vi.fn() }));

const { countryCurrencyList, countryCurrencyOptions, countryCurrencyDetail, saveCountryCurrency, deleteCountryCurrency } = countryCurrencyApi.endpoints;
const resources: CountryCurrencyResource[] = ['Country', 'Currency', 'ExchangeRate', 'CountryCurrencyMapping', 'CountryCurrencySettings'];

function createStore() {
  return configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (defaults) => defaults().concat(baseApi.middleware),
  });
}

const requests: { path: string; method: string; body: unknown }[] = [];
let store: ReturnType<typeof createStore>;

beforeEach(() => {
  requests.length = 0;
  store = createStore();
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:8000');
  vi.stubEnv('NEXT_PUBLIC_TENANT_NAME', 'test_tenant');
  vi.stubGlobal('fetch', vi.fn(async (request: Request) => {
    const url = new URL(request.url);
    requests.push({
      path: url.pathname.split('/superadmin/')[1] + url.search,
      method: request.method,
      body: request.method === 'POST' || request.method === 'PATCH' ? await request.json() : undefined,
    });
    const data = url.pathname.includes('listwithoutpaginaton') ? [{ id: 1 }]
      : url.pathname.includes('CRUD') ? { data: { id: 1 } }
        : { count: 25, next: '?page=3', results: [{ id: 1 }] };
    return Response.json(data);
  }));
});

afterEach(() => {
  store.dispatch(baseApi.util.resetApiState());
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each(resources)('uses the paginated, search, filter, CRUD, and export routes for %s', async (resource) => {
  const page = await store.dispatch(countryCurrencyList.initiate({ resource, mode: 'list', params: { page: 2 } }, { subscribe: false })).unwrap();
  expect(page.count).toBe(25);
  await store.dispatch(countryCurrencyList.initiate({ resource, mode: 'search', params: { page: 1, search: 'test' } }, { subscribe: false })).unwrap();
  await store.dispatch(countryCurrencyList.initiate({ resource, mode: 'filter', params: { page: 1, Status: 'Active' } }, { subscribe: false })).unwrap();
  const detail = await store.dispatch(countryCurrencyDetail.initiate({ resource, id: 1 }, { subscribe: false })).unwrap();
  expect(detail.id).toBe(1);
  await store.dispatch(saveCountryCurrency.initiate({ resource, values: { Status: 'Active' } })).unwrap();
  await store.dispatch(saveCountryCurrency.initiate({ resource, id: 1, values: { Status: 'Inactive' } })).unwrap();
  await store.dispatch(deleteCountryCurrency.initiate({ resource, id: 1 })).unwrap();
  expect(requests).toEqual([
    { path: `${resource}ListwithPagination/?page=2`, method: 'GET', body: undefined },
    { path: `${resource}Search/?page=1&search=test`, method: 'GET', body: undefined },
    { path: `${resource}Filter/`, method: 'POST', body: { page: 1, Status: 'Active' } },
    { path: `${resource}CRUD/?id=1`, method: 'GET', body: undefined },
    { path: `${resource}CRUD/`, method: 'POST', body: { Status: 'Active' } },
    { path: `${resource}CRUD/`, method: 'PATCH', body: { id: 1, Status: 'Inactive' } },
    { path: `${resource}CRUD/?id=1`, method: 'DELETE', body: undefined },
  ]);
  await exportCountryCurrency(resource, { search: 'test' });
  expect(downloadSuperAdminExportCsv).toHaveBeenCalledWith({
    endpoint: `${resource}Export/`, query: { search: 'test' }, defaultFilename: `${resource}.csv`,
  });
});

it.each(['Country', 'Currency'] as const)('loads %s dropdown options without a page parameter', async (resource) => {
  expect(await store.dispatch(countryCurrencyOptions.initiate(resource, { subscribe: false })).unwrap()).toEqual([{ id: 1 }]);
  expect(requests).toEqual([{ path: `${resource}listwithoutpaginaton/`, method: 'GET', body: undefined }]);
});
