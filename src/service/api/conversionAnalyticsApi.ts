import { baseApi } from '../baseApi';

export const conversionDimensions = ['product', 'channel', 'campaign', 'region', 'partner'] as const;
export type ConversionDimension = typeof conversionDimensions[number];

type DateRange = { fromdate: string; todate: string };
export type ConversionFilters = ({ days: number } | DateRange) & { Product_Id?: number };

export interface ConversionRow {
  rank: number;
  name: string;
  leads: number;
  qualified: number;
  demos: number;
  proposals: number;
  customers: number;
  conversion_rate: number;
  deal_value: number;
  trend_pp: number;
}

export type MetricKey = 'leads' | 'qualified' | 'demos' | 'proposals' | 'converted_customers' | 'overall_conversion_rate' | 'converted_deal_value';

interface ConversionOverview {
  date_range: DateRange;
  cards: { key: MetricKey; label: string; value: number }[];
  funnel: { key: string; label: string; count: number; percentage: number }[];
  conversion_by_product: ConversionRow[];
  conversion_by_channel: { overall: number; breakdown: ConversionRow[] };
  key_conversion_metrics: {
    lead_to_qualified: number;
    qualified_to_demo: number;
    demo_to_proposal: number;
    proposal_to_customer: number;
  };
  insights: string[];
}

interface ConversionBreakdown {
  date_range: DateRange;
  by: ConversionDimension;
  count: number;
  results: ConversionRow[];
}

interface ConversionTrend {
  granularity: 'day' | 'month' | 'year';
  series: { date: string; month: string; year: number; leads: number; customers: number; conversion_rate: number }[];
}

interface ConversionComparison {
  previous_date_range: DateRange;
  metrics: Record<MetricKey, { current: number; previous: number; delta: number }>;
}

const api = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    conversionOverview: builder.query<ConversionOverview, ConversionFilters>({
      query: (params) => ({ url: 'superadmin/ConversionAnalyticsOverview/', params }),
    }),
    conversionBreakdown: builder.query<ConversionBreakdown, ConversionFilters & { by: ConversionDimension }>({
      query: (params) => ({ url: 'superadmin/ConversionAnalyticsBreakdown/', params }),
    }),
    conversionTrend: builder.query<ConversionTrend, ConversionFilters>({
      query: (params) => ({ url: 'superadmin/ConversionAnalyticsTrend/', params }),
    }),
    conversionComparison: builder.query<ConversionComparison, ConversionFilters>({
      query: (params) => ({ url: 'superadmin/ConversionAnalyticsComparison/', params }),
    }),
    conversionExport: builder.mutation<string, ConversionFilters & { by: ConversionDimension }>({
      query: (params) => ({
        url: 'superadmin/ConversionAnalyticsExport/',
        params,
        responseHandler: (response) => response.ok ? response.text() : response.json(),
      }),
    }),
  }),
});

export const {
  useConversionOverviewQuery, useConversionBreakdownQuery, useConversionTrendQuery,
  useConversionComparisonQuery, useConversionExportMutation,
} = api;
