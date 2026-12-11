import { baseApi } from '../baseApi';

export type AssignmentResource = 'leads' | 'demo-requests' | 'deals';

const recordTags = {
  leads: 'Leads',
  'demo-requests': 'DemoRequests',
  deals: 'PipelineDeals',
} as const;

const api = baseApi.enhanceEndpoints({ addTagTypes: ['PipelineDeals'] }).injectEndpoints({
  endpoints: (builder) => ({
    bulkAssignGrowthRecords: builder.mutation<
      { updated_count: number },
      { resource: AssignmentResource; ids: number[]; assignee_id: number }
    >({
      query: ({ resource, ...body }) => ({
        url: `superadmin/GrowthBulkAssign/${resource}/`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, error, { resource }) => error ? [] : [recordTags[resource]],
    }),
  }),
});

export const { useBulkAssignGrowthRecordsMutation } = api;
