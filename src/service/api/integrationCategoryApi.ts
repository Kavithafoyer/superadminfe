import { baseApi } from '../baseApi';
import { downloadSuperAdminExportCsv } from './exportCsvHelper';

export interface IntegrationCategoryRecord {
  id: number;
  Category_Id: string;
  Organization_Id: number | null;
  Category_Name: string;
  Category_Code: string | null;
  Description: string | null;
  Provider_Count?: number;
  Is_Active: boolean;
  Is_Deleted: boolean;
  Created_By: number | null;
  Created_Date: string | null;
  Updated_By: number | null;
  Updated_Date: string | null;
}

export interface IntegrationCategoryPayload {
  id?: number;
  Category_Name: string;
  Category_Code?: string | null;
  Description?: string | null;
  Is_Active?: boolean;
}

export interface IntegrationCategoryPage {
  results: IntegrationCategoryRecord[];
  count: number;
  next?: string | null;
  previous?: string | null;
}

export interface IntegrationCategoryFilterPayload {
  Is_Active?: boolean;
  Category_Name?: string;
  Category_Code?: string;
  page?: number;
  page_size?: number;
}

function toPage(raw: unknown): IntegrationCategoryPage {
  const payload =
    raw && typeof raw === 'object' && 'data' in raw && (raw as { data?: unknown }).data !== undefined
      ? (raw as { data: unknown }).data
      : raw;
  if (Array.isArray(payload)) {
    return { results: payload as IntegrationCategoryRecord[], count: payload.length, next: null, previous: null };
  }
  const obj = payload as Partial<IntegrationCategoryPage> | undefined;
  const results = Array.isArray(obj?.results) ? obj.results : [];
  return {
    results,
    count: typeof obj?.count === 'number' ? obj.count : results.length,
    next: obj?.next ?? null,
    previous: obj?.previous ?? null,
  };
}

function toArray(raw: unknown): IntegrationCategoryRecord[] {
  const payload =
    raw && typeof raw === 'object' && 'data' in raw && (raw as { data?: unknown }).data !== undefined
      ? (raw as { data: unknown }).data
      : raw;
  if (Array.isArray(payload)) return payload as IntegrationCategoryRecord[];
  if (payload && typeof payload === 'object' && Array.isArray((payload as { results?: unknown }).results)) {
    return (payload as { results: IntegrationCategoryRecord[] }).results;
  }
  return [];
}

export const integrationCategoryApi = baseApi
  .enhanceEndpoints({ addTagTypes: ['IntegrationCategory'] })
  .injectEndpoints({
    endpoints: (builder) => ({
      integrationCategoryList: builder.query<
        IntegrationCategoryPage,
        { page?: number; page_size?: number } | void
      >({
        query: (params) => ({
          url: 'superadmin/IntegrationCategoryListwithPagination/',
          params: { page: params?.page ?? 1, ...(params?.page_size ? { page_size: params.page_size } : {}) },
        }),
        transformResponse: (res: unknown) => toPage(res),
        providesTags: ['IntegrationCategory'],
      }),
      integrationCategorySearch: builder.query<
        IntegrationCategoryPage,
        { search: string; page?: number }
      >({
        query: ({ search, page = 1 }) => ({
          url: 'superadmin/IntegrationCategorySearch/',
          params: { search, page },
        }),
        transformResponse: (res: unknown) => toPage(res),
        providesTags: ['IntegrationCategory'],
      }),
      integrationCategoryWithoutPagination: builder.query<
        IntegrationCategoryRecord[],
        void
      >({
        query: () => 'superadmin/IntegrationCategorylistwithoutpaginaton/',
        transformResponse: (res: unknown) => toArray(res),
        providesTags: ['IntegrationCategory'],
      }),
      integrationCategoryFilter: builder.query<
        IntegrationCategoryPage,
        IntegrationCategoryFilterPayload
      >({
        query: (body) => ({
          url: 'superadmin/IntegrationCategoryFilter/',
          method: 'POST',
          body,
        }),
        transformResponse: (res: unknown) => toPage(res),
        providesTags: ['IntegrationCategory'],
      }),
      integrationCategoryGet: builder.query<IntegrationCategoryRecord, number>({
        query: (id) => ({
          url: 'superadmin/IntegrationCategoryCRUD/',
          params: { id },
        }),
        providesTags: ['IntegrationCategory'],
      }),
      integrationCategoryCreate: builder.mutation<
        IntegrationCategoryRecord,
        IntegrationCategoryPayload
      >({
        query: (body) => ({
          url: 'superadmin/IntegrationCategoryCRUD/',
          method: 'POST',
          body,
        }),
        invalidatesTags: ['IntegrationCategory'],
      }),
      integrationCategoryUpdate: builder.mutation<
        IntegrationCategoryRecord,
        IntegrationCategoryPayload & { id: number }
      >({
        query: (body) => ({
          url: 'superadmin/IntegrationCategoryCRUD/',
          method: 'PATCH',
          body,
        }),
        invalidatesTags: ['IntegrationCategory'],
      }),
      integrationCategoryDelete: builder.mutation<unknown, number>({
        query: (id) => ({
          url: 'superadmin/IntegrationCategoryCRUD/',
          method: 'DELETE',
          params: { id },
        }),
        invalidatesTags: ['IntegrationCategory'],
      }),
    }),
    overrideExisting: false,
  });

export async function exportIntegrationCategoriesCsv() {
  return downloadSuperAdminExportCsv({
    endpoint: 'superadmin/IntegrationCategoryExport/',
    defaultFilename: 'integration-categories.csv',
  });
}

export const {
  useIntegrationCategoryListQuery,
  useIntegrationCategorySearchQuery,
  useIntegrationCategoryWithoutPaginationQuery,
  useIntegrationCategoryFilterQuery,
  useIntegrationCategoryGetQuery,
  useIntegrationCategoryCreateMutation,
  useIntegrationCategoryUpdateMutation,
  useIntegrationCategoryDeleteMutation,
} = integrationCategoryApi;
