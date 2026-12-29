import { baseApi } from '../baseApi';

export interface AccessReviewCampaign {
  id: number;
  Organization_Id: number;
  Review_Name: string;
  Description?: string | null;
  Scope: string;
  Frequency: string;
  Due_Date: string;
  Reviewer: number;
  Reviewer_Name?: string;
  Users_Count?: number;
  Status: string;
  Completed_Date?: string | null;
  Created_Date?: string;
  Updated_Date?: string;
}

export interface AccessReviewDetailRecord {
  id: number;
  AccessReview_Id: number;
  Review_Name?: string;
  User_Id: number;
  User_Name?: string;
  User_Full_Name?: string;
  User_Email?: string;
  User_Designation?: string;
  User_Initials?: string;
  Reviewer: number;
  Reviewer_Name?: string;
  Reviewer_Initials?: string;
  Current_Access?: {
    Roles?: number[];
    Permissions?: number[];
    Product_Admin_Access?: Array<{ id: number; Product_Id: number; Role_Id: number }>;
    Partner_Admin_Access?: Array<{ id: number; Partner_Id: number; Role_Id: number }>;
    Access_Groups?: number[];
  };
  Updated_Access?: Record<string, any>;
  Review_Status: string;
  Remarks?: string | null;
  Reviewed_Date?: string | null;
  Created_Date?: string;
}

export interface AccessReviewDashboardResponse {
  Status: string;
  Reviews_Due: number;
  Completed: number;
  In_Progress: number;
  Overdue: number;
  Users_Under_Review: number;
  Exceptions: number;
  Review_Progress: {
    Total_Reviews: number;
    Completed: number;
    Completed_Percentage: number;
    In_Progress: number;
    In_Progress_Percentage: number;
    Pending: number;
    Pending_Percentage: number;
    Overdue: number;
    Overdue_Percentage: number;
    Not_Started: number;
    Not_Started_Percentage: number;
  };
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export const accessReviewsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAccessReviewDashboard: builder.query<AccessReviewDashboardResponse, void>({
      query: () => 'superadmin/AccessReviewDashboard/',
      providesTags: ['AccessReviews'],
    }),

    getAccessReviewsList: builder.query<PaginatedResponse<AccessReviewCampaign> | AccessReviewCampaign[], { page?: number }>({
      query: ({ page = 1 } = {}) => `superadmin/AccessReviewListwithPagination/?page=${page}`,
      providesTags: ['AccessReviews'],
    }),

    createAccessReview: builder.mutation<
      AccessReviewCampaign,
      {
        Review_Name: string;
        Description?: string;
        Scope: string;
        Frequency: string;
        Due_Date: string;
        Reviewer?: number;
        Organization_Id?: number;
      }
    >({
      query: (body) => ({
        url: 'superadmin/AccessReviewCRUD/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AccessReviews'],
    }),

    deleteAccessReview: builder.mutation<any, number>({
      query: (id) => ({
        url: `superadmin/AccessReviewCRUD/?id=${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['AccessReviews'],
    }),

    startAccessReview: builder.mutation<any, { AccessReview_Id: number }>({
      query: (body) => ({
        url: 'superadmin/StartAccessReview/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AccessReviews'],
    }),

    completeAccessReview: builder.mutation<any, { AccessReview_Id: number }>({
      query: (body) => ({
        url: 'superadmin/CompleteAccessReview/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AccessReviews'],
    }),

    getAccessReviewDetails: builder.query<
      PaginatedResponse<AccessReviewDetailRecord>,
      { AccessReview_Id?: number; page?: number; page_size?: number }
    >({
      query: ({ AccessReview_Id, page = 1, page_size = 10 }) => {
        const params = new URLSearchParams({ page: String(page), page_size: String(page_size) });
        if (AccessReview_Id) params.set('AccessReview_Id', String(AccessReview_Id));
        return `superadmin/AccessReviewDetailList/?${params.toString()}`;
      },
      providesTags: ['AccessReviews'],
    }),

    searchAccessReviewDetails: builder.query<
      PaginatedResponse<AccessReviewDetailRecord>,
      { AccessReview_Id?: number; search: string; page?: number; page_size?: number }
    >({
      query: ({ AccessReview_Id, search, page = 1, page_size = 10 }) => {
        const params = new URLSearchParams({
          search,
          page: String(page),
          page_size: String(page_size),
        });
        if (AccessReview_Id) params.set('AccessReview_Id', String(AccessReview_Id));
        return `superadmin/AccessReviewDetailSearch/?${params.toString()}`;
      },
      providesTags: ['AccessReviews'],
    }),

    performAccessReviewAction: builder.mutation<
      any,
      {
        AccessReviewDetail_Id: number;
        Action: 'Approve' | 'Revoke' | 'Modify' | 'Needs Action' | 'In Review';
        Remarks?: string;
        Revoke_All?: boolean;
        Product_Admin_Access_Ids?: number[];
        Partner_Admin_Access_Ids?: number[];
      }
    >({
      query: (body) => ({
        url: 'superadmin/AccessReviewAction/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AccessReviews'],
    }),

    getAccessReviewHistory: builder.query<
      PaginatedResponse<AccessReviewDetailRecord>,
      { AccessReview_Id?: number; User_Id?: number; page?: number; page_size?: number }
    >({
      query: ({ AccessReview_Id, User_Id, page = 1, page_size = 10 } = {}) => {
        const params = new URLSearchParams({ page: String(page), page_size: String(page_size) });
        if (AccessReview_Id) params.set('AccessReview_Id', String(AccessReview_Id));
        if (User_Id) params.set('User_Id', String(User_Id));
        return `superadmin/AccessReviewHistory/?${params.toString()}`;
      },
      providesTags: ['AccessReviews'],
    }),
  }),
});

export const {
  useGetAccessReviewDashboardQuery,
  useGetAccessReviewsListQuery,
  useCreateAccessReviewMutation,
  useDeleteAccessReviewMutation,
  useStartAccessReviewMutation,
  useCompleteAccessReviewMutation,
  useGetAccessReviewDetailsQuery,
  useSearchAccessReviewDetailsQuery,
  usePerformAccessReviewActionMutation,
  useGetAccessReviewHistoryQuery,
} = accessReviewsApi;
