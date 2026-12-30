import { baseApi } from '../baseApi';

export type ContentKind = 'article' | 'faq';
export type KbVisibility = 'Internal' | 'Public' | 'All Customers' | 'Product Customers' | 'Selected Tenants';
export const KB_VISIBILITIES: KbVisibility[] = ['Internal', 'Public', 'All Customers', 'Product Customers', 'Selected Tenants'];
export const KB_PAGE_SIZE = 10;

export interface ArticleInput {
  version?: string;
  Article_Title: string;
  Article_Content: string;
  Content_Kind: ContentKind;
  Category: number;
  Content_Type: number;
  Summary: string;
  Visibility: KbVisibility;
  Products: number[];
  Tenants: number[];
  Tags: string[];
  Related_Articles?: number[];
  Display_Order: number;
  Status?: string;
}

export interface Article extends Omit<ArticleInput, 'Category' | 'Content_Type'> {
  id: number;
  Article_Id: string;
  Article_Code: string;
  Category: number | null;
  Content_Type: number | null;
  Current_Version: number | null;
  Published_Version: number | null;
  Current_Version_Status?: string | null;
  Current_Version_Number?: string | null;
  Published_Version_Number?: string | null;
  Status: string;
  Updated_Date: string;
}

export interface CategoryInput {
  Category_Name: string;
  Category_Code: string;
  Parent_Category: number | null;
  Description: string;
  Products: number[];
  Category_Icon: string;
  Display_Order: number;
  Status: 'Active' | 'Inactive';
}

export interface Category extends CategoryInput {
  id: number;
  Category_Id: string;
}

export interface CategoryNode extends Category {
  Article_Count: number;
  Children: CategoryNode[];
}

export interface ContentTypeInput {
  ContentType_Name: string;
  ContentType_Code: string;
  Content_Kind: ContentKind;
  Description: string;
  ContentType_Icon: string;
  Display_Order: number;
  Approval_Required?: boolean;
  Status: 'Active' | 'Inactive';
}

export interface ContentType extends ContentTypeInput {
  id: number;
  ContentType_Id: string;
}

export interface Version {
  id: number;
  Article: number;
  Article_Code?: string;
  Article_Title: string;
  Content_Kind?: ContentKind | string;
  Category_Name?: string | null;
  Content_Type_Name?: string | null;
  Article_Content: string;
  Summary: string | null;
  Version_Number: string;
  Version_Sequence: number;
  Status: string;
  Approval_Status?: string;
  Publication_Status?: string;
  Is_Published_Version?: boolean;
  Change_Description: string | null;
  Created_By_Name?: string | null;
  Created_Date: string;
  Updated_Date?: string;
}

export interface ApprovalRecord {
  id: number;
  Approval_Id: string;
  Version: number;
  Reviewer: number | null;
  Reviewed_By: number | null;
  Submitted_By: number | null;
  Status: string;
  Submitted_Date: string;
  Reviewed_Date: string | null;
  Submission_Remarks: string | null;
  Review_Remarks: string | null;
}

export interface KbSettings {
  Is_Enabled: boolean;
  Article_Approval_Required: boolean;
  FAQ_Approval_Required: boolean;
  Auto_Publish_After_Approval: boolean;
  Default_Visibility: KbVisibility | null;
  Allow_Attachments: boolean;
  Max_Attachment_Size_MB: number;
  Enable_Related_Articles: boolean;
  Enable_Customer_Search: boolean;
  Enable_Approval_Notifications: boolean;
}

export interface KbResources {
  Article: Article;
  Category: Category;
  ContentType: ContentType;
  Version: Version;
  Approval: ApprovalRecord;
}

export type KbResource = keyof KbResources;
export type KbItem = KbResources[KbResource];
export type KbParams = Record<string, string | number | undefined>;
export type WorkflowAction = 'submit' | 'publish' | 'archive' | 'restore' | 'request_changes';

export interface KbListArgs {
  resource: KbResource;
  mode: 'list' | 'search' | 'filter' | 'all';
  params?: KbParams;
}

interface KbPage {
  count: number;
  results: KbItem[];
}

type SaveRecord =
  | { resource: 'Article'; id?: number; body: ArticleInput }
  | { resource: 'Category'; id?: number; body: CategoryInput }
  | { resource: 'ContentType'; id?: number; body: ContentTypeInput | Pick<ContentTypeInput, 'Status'> };

export interface KbStatusOption {
  label: string;
  value: string;
  isDefault: boolean;
}

export interface KbLookups {
  articleStatuses: KbStatusOption[];
  entryStatuses: KbStatusOption[];
  masterStatuses: KbStatusOption[];
  versionStatuses: KbStatusOption[];
  approvalStatuses: KbStatusOption[];
  visibilities: KbVisibility[];
  contentKinds: { label: string; value: ContentKind }[];
}

function lookupOptions(rows: unknown[], names: string[]): KbStatusOption[] {
  const match = rows.find((item: any) =>
    typeof item?.Lookupname === 'string' &&
    !item?.Is_Deleted &&
    names.includes(item.Lookupname.trim().toLowerCase()),
  ) as { Values?: unknown[]; Defaultvalue?: string } | undefined;
  if (!match || !Array.isArray(match.Values)) return [];
  const options = new Map<string, KbStatusOption>();
  for (const raw of match.Values) {
    const item = typeof raw === 'string' ? { value: raw } : raw as { value?: string; label?: string; name?: string } | null;
    const value = String(item?.value ?? item?.label ?? item?.name ?? '').trim();
    if (!value || options.has(value)) continue;
    const label = String(item?.label ?? item?.name ?? '').trim() || value;
    options.set(value, { value, label, isDefault: match.Defaultvalue === value || match.Defaultvalue === label });
  }
  return Array.from(options.values());
}

function extractLookupValues(rows: unknown[], names: string[]): string[] {
  return lookupOptions(rows, names).map(option => option.value);
}

const suffixes = {
  list: 'ListwithPagination',
  search: 'Search',
  filter: 'Filter',
  all: 'listwithoutpaginaton',
};

function endpoint(resource: string, action: string) {
  return `superadmin/KnowledgeBase${resource}${action}/`;
}

export const knowledgeBaseApi = baseApi.enhanceEndpoints({ addTagTypes: ['KnowledgeBase'] }).injectEndpoints({
  endpoints: (builder) => ({
    kbList: builder.query<KbPage, KbListArgs>({
      query: ({ resource, mode, params }) => ({
        url: endpoint(resource, suffixes[mode]),
        ...(mode === 'filter' ? { method: 'POST', body: params } : { params }),
      }),
      transformResponse: (response: KbPage | KbItem[]) => Array.isArray(response)
        ? { count: response.length, results: response }
        : response,
      providesTags: ['KnowledgeBase'],
    }),
    kbDetail: builder.query<KbItem, { resource: KbResource; id: number }>({
      query: ({ resource, id }) => ({ url: endpoint(resource, 'CRUD'), params: { id } }),
      providesTags: ['KnowledgeBase'],
    }),
    kbCategoryTree: builder.query<CategoryNode[], void>({
      query: () => endpoint('Category', 'Tree'),
      providesTags: ['KnowledgeBase'],
    }),
    kbSaveRecord: builder.mutation<KbItem, SaveRecord>({
      query: ({ resource, id, body }) => ({
        url: endpoint(resource, 'CRUD'), method: id ? 'PATCH' : 'POST', body: id ? { ...body, id } : body,
      }),
      invalidatesTags: (_result, error) => error ? [] : ['KnowledgeBase'],
    }),
    kbDeleteRecord: builder.mutation<KbItem, { resource: 'Article' | 'Category' | 'ContentType'; id: number }>({
      query: ({ resource, id }) => ({ url: endpoint(resource, 'CRUD'), method: 'DELETE', params: { id } }),
      invalidatesTags: (_result, error) => error ? [] : ['KnowledgeBase'],
    }),
    kbWorkflow: builder.mutation<Article, { id: number; Action: WorkflowAction; Version?: number; Version_Number?: string; Remarks?: string }>({
      query: (body) => ({ url: endpoint('Article', 'Workflow'), method: 'POST', body }),
      invalidatesTags: (_result, error) => error ? [] : ['KnowledgeBase', 'Approvals', 'Notifications'],
    }),
    kbCompare: builder.query<Record<string, { before: unknown; after: unknown }>, { id: number; compare_id: number }>({
      query: (params) => ({ url: endpoint('Version', 'Compare'), params }),
      providesTags: ['KnowledgeBase'],
    }),
    kbReorderFaqs: builder.mutation<Article[], { id: number; Display_Order: number }[]>({
      query: (body) => ({ url: endpoint('FAQ', 'Reorder'), method: 'POST', body }),
      invalidatesTags: (_result, error) => error ? [] : ['KnowledgeBase'],
    }),
    kbSettings: builder.query<KbSettings, void>({
      query: () => endpoint('Settings', 'CRUD'),
      providesTags: ['KnowledgeBase'],
    }),
    kbLookups: builder.query<KbLookups, void>({
      query: () => 'useradmin/Userlookuplist/',
      transformResponse: (res: unknown): KbLookups => {
        const raw = (res as { data?: unknown; results?: unknown })?.data ??
          (res as { results?: unknown })?.results ??
          res;
        const nested = (raw as { results?: unknown })?.results;
        const rows = Array.isArray(raw) ? raw : Array.isArray(nested) ? nested : [];
        const articleStatuses = lookupOptions(rows, [
          'knowledge base status',
          'knowledgebase status',
          'kb status',
          'article status',
        ]);
        const visibilities = extractLookupValues(rows, [
          'knowledge base visibility',
          'knowledgebase visibility',
          'kb visibility',
          'visibility',
        ]) as KbVisibility[];
        const rawKinds = extractLookupValues(rows, [
          'knowledge base content kind',
          'content kind',
        ]);
        const contentKinds = rawKinds.map((value) => ({
          label: value.toLowerCase() === 'faq' ? 'FAQ' : value.charAt(0).toUpperCase() + value.slice(1),
          value: (value.toLowerCase() === 'faq' ? 'faq' : 'article') as ContentKind,
        }));
        return {
          articleStatuses, visibilities, contentKinds,
          entryStatuses: lookupOptions(rows, ['knowledge base entry status']),
          masterStatuses: lookupOptions(rows, ['knowledge base master status']),
          versionStatuses: lookupOptions(rows, ['knowledge base version status']),
          approvalStatuses: lookupOptions(rows, ['knowledge base approval status']),
        };
      },
      providesTags: ['KnowledgeBase'],
    }),
    kbUpdateSettings: builder.mutation<KbSettings, KbSettings>({
      query: (body) => ({ url: endpoint('Settings', 'CRUD'), method: 'PATCH', body }),
      invalidatesTags: (_result, error) => error ? [] : ['KnowledgeBase'],
    }),
  }),
});

export const {
  useKbListQuery, useKbDetailQuery, useKbCategoryTreeQuery, useKbSaveRecordMutation,
  useKbDeleteRecordMutation, useKbWorkflowMutation, useKbCompareQuery, useKbReorderFaqsMutation,
  useKbSettingsQuery, useKbUpdateSettingsMutation, useKbLookupsQuery,
} = knowledgeBaseApi;
