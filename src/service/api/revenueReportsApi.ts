import { baseApi } from '../baseApi';

export type ReportType = 'summary' | 'recurring' | 'product' | 'partner' | 'tenant' | 'collection' | 'tax';
export type RevenueFilters = {
  start_date: string;
  end_date: string;
  product_id?: string;
  partner_id?: string;
  tenant_id?: string;
  revenue_type?: string;
};

export type RevenueRow = {
  id: number | null;
  name: string | null;
  tenants?: number;
  subscription?: number;
  addon?: number;
  implementation?: number;
  other?: number;
  total?: number;
  percentage?: number;
  mrr?: number;
  arr?: number;
  collected?: number;
  outstanding?: number;
  tax?: number;
  gross?: number;
};

type Dashboard = {
  kpis: Record<string, { amount: number; growth_percentage: number | null }>;
  charts: {
    revenue_trend: { month: string; revenue: number }[];
    revenue_by_product: { name: string | null; revenue: number }[];
    revenue_by_type: { type: string; revenue: number }[];
  };
};
type Option = { id: number; name: string };
type FilterOptions = {
  products: Option[];
  partners: Option[];
  tenants: Option[];
  revenue_types: { id: string; name: string }[];
};

type Report = RevenueFilters & { report_type: ReportType };
const fileTypes = {
  csv: 'text/csv',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
};
export type ExportFormat = keyof typeof fileTypes;
type Page = { results: RevenueRow[]; count: number; page: number; page_size: number };
type Envelope<T> = { data: T };
const breakdownUrl = 'superadmin/RevenueReportsBreakdownAPI/';
const tags = ['Invoices', 'Payments', 'Subscriptions'] as const;

export const revenueReportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    exportRevenueReport: builder.mutation<string, Report & { format: ExportFormat }>({
      async queryFn(params, _api, _extra, request) {
        const result = await request({
          url: 'superadmin/RevenueReportsExportAPI/',
          params,
          responseHandler: (response) => response.ok ? response.blob() : response.text(),
        });
        if (result.error) return { error: result.error };
        const file = result.data as Blob;
        if (!file.size || file.type.split(';')[0] !== fileTypes[params.format]) {
          return { error: { status: 'CUSTOM_ERROR', error: 'Unexpected report file' } };
        }
        // Keep binary data out of the Redux cache.
        const { report_type, start_date, end_date, format } = params;
        const filename = `revenue-${report_type}-${start_date}-${end_date}.${format}`;
        const link = document.createElement('a');
        const url = URL.createObjectURL(file);
        try {
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
        } finally {
          link.remove();
          setTimeout(URL.revokeObjectURL.bind(URL, url), 1000);
        }
        return { data: filename };
      },
    }),
    getRevenueReportsDashboard: builder.query<Dashboard, RevenueFilters>({
      query: (params) => ({ url: 'superadmin/RevenueReportsDashboardAPI/', params }),
      transformResponse: (response: Envelope<Dashboard>) => response.data,
      providesTags: [...tags],
    }),
    getRevenueReportsBreakdown: builder.query<Page, Report & { page: number; page_size: number }>({
      query: (params) => ({ url: breakdownUrl, params }),
      transformResponse: (response: Envelope<Page>) => response.data,
      providesTags: [...tags],
    }),
    getRevenueReportsFilters: builder.query<FilterOptions, { partner_id?: string }>({
      query: (params) => ({ url: 'superadmin/RevenueReportsFiltersAPI/', params }),
      transformResponse: (response: Envelope<FilterOptions>) => response.data,
      providesTags: ['Accounts', 'ProductMasters'],
    }),
  }),
});

export const {
  useGetRevenueReportsDashboardQuery,
  useGetRevenueReportsBreakdownQuery,
  useGetRevenueReportsFiltersQuery,
  useExportRevenueReportMutation,
} = revenueReportsApi;
