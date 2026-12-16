import { baseApi } from '../baseApi';

export type ReportSlug = 'executive-dashboard' | 'product-wise-reports' | 'subscription-revenue'
  | 'partner-performance' | 'customer-growth-retention' | 'addon-sales';
export type Period = 'last_30_days' | 'last_90_days' | 'last_12_months' | 'ytd' | 'custom';
const mime = {
  csv: 'text/csv',
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
export type Format = keyof typeof mime;
export type Selection = {
  date_range: Period;
  from_date?: string;
  to_date?: string;
  product_id?: string;
  partner_id?: string;
  customer_id?: string;
  plan_id?: string;
};
type Option = { id: number; name: string | null };
export type Options = {
  date_ranges: { value: Period; from_date?: string; to_date?: string }[];
  formats: Format[];
  partners: Option[];
  customers?: Option[];
  products?: Option[];
  plans?: { id: number; Plan_Name: string | null; Product: number | null }[];
};
export type Value = string | number | boolean | null | undefined;
export type Row = Record<string, unknown>;
export type Trend = { month: string; [key: string]: Value | Record<string, number> };
export type Dashboard = {
  filters_applied: Selection;
  kpis: Record<string, Value | Row[] | Record<string, number>>;
  products?: Row[];
  trend?: Trend[];
  revenue_trend?: Trend[];
  tenant_growth?: Trend[];
  tenants_by_plan?: Row[];
  by_product?: Row[];
  by_plan?: Row[];
  recent_subscriptions?: Row[];
  by_tier?: Row[];
  by_source?: Row[];
  top_partners?: Row[];
  implementations?: Row[];
  deals_by_stage?: Row[];
  cohorts?: { month: string; size: number; retention: Record<string, number> }[];
  by_category?: Row[];
  top_addons?: Row[];
};
type Request = { report: ReportSlug; filters: Selection };
type Envelope<T> = { data: T };
const path = (report: ReportSlug) => 'superadmin/reports/' + report + '/';

export const usageReportsApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    usageReportFilters: builder.query<Options, ReportSlug>({
      query: report => path(report) + 'filters/',
      transformResponse: (response: Envelope<Options>) => response.data,
      providesTags: ['ProductMasters', 'Plans', 'Accounts'],
    }),
    usageReport: builder.query<Dashboard, Request>({
      query: ({ report, filters }) => ({ url: path(report), params: filters }),
      transformResponse: (response: Envelope<Dashboard>) => response.data,
      providesTags: ['Invoices', 'Payments', 'Subscriptions', 'Accounts', 'ProductMasters'],
    }),
    exportUsageReport: builder.mutation<string, Request & { format: Format }>({
      async queryFn({ report, filters, format }, _api, _extra, request) {
        const result = await request({
          url: path(report) + 'export/',
          params: { ...filters, format },
          responseHandler: response => response.ok ? response.blob() : response.text(),
        });
        if (result.error) return { error: result.error };
        const file = result.data as Blob;
        if (!file?.size || file.type.split(';')[0] !== mime[format]) {
          return { error: { status: 'CUSTOM_ERROR', error: 'Unexpected report file' } };
        }
        const link = document.createElement('a');
        link.download = report + '.' + format;
        link.href = URL.createObjectURL(file);
        try {
          document.body.appendChild(link);
          link.click();
        } finally {
          link.remove();
          setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        }
        return { data: link.download };
      },
    }),
  }),
});

export const { useUsageReportFiltersQuery, useUsageReportQuery, useExportUsageReportMutation } = usageReportsApi;
