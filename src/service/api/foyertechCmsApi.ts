import { baseApi } from "../baseApi";

/** Client-side upload limit enforced before dispatching multipart media uploads (50 MB). */
export const FOYERTECH_MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export type CmsFieldType =
  | "text"
  | "textarea"
  | "number"
  | "checkbox"
  | "select"
  | "hex_color"
  | "media"
  | "group"
  | "array";

export interface CmsSelectOption {
  label: string;
  value: string;
}

export interface CmsFieldDef {
  name: string;
  label: string;
  type: CmsFieldType;
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  minRows?: number;
  maxRows?: number;
  accept?: "image" | "video" | "any";
  hint?: string;
  rows?: number;
  itemLabel?: string;
  description?: string;
  options?: CmsSelectOption[];
  fields?: CmsFieldDef[];
  callout_triplet?: boolean;
  default?: unknown;
  defaultValue?: unknown;
}

export interface CmsTabDef {
  name: string;
  label: string;
  description?: string;
  nested?: boolean;
  fields: CmsFieldDef[];
}

export interface CmsDocumentSchema {
  slug: string;
  title: string;
  tabs: CmsTabDef[];
}

export interface CmsAllSchemasResponse {
  pages: Record<string, CmsDocumentSchema>;
  service: CmsDocumentSchema;
  industry: CmsDocumentSchema;
}

export interface CmsMediaRef {
  id: number;
  url: string;
  alt: string;
  filename: string;
  mimeType: string;
  filesize: number;
  width: number | null;
  height: number | null;
}

export interface CmsMediaReference {
  type: "page" | "service" | "industry";
  slug: string;
  tags: string[];
}

export interface CmsRevalidationResult {
  triggered: boolean;
  tags: string[];
  error: string | null;
}

export interface CmsMediaItem {
  id: number;
  alt: string;
  filename: string;
  r2_key: string;
  url: string;
  mime_type: string;
  filesize: number;
  width: number | null;
  height: number | null;
  created_at: string;
  updated_at: string;
  referenced_by?: CmsMediaReference[];
  revalidation?: CmsRevalidationResult;
}

export interface CmsMediaListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: CmsMediaItem[];
}

export interface CmsMediaListParams {
  page?: number;
  page_size?: number;
  search?: string;
  mime_type?: string;
}

export interface CmsDocumentSummary {
  id: number;
  slug: string;
  title: string;
  display_order?: number;
  updated_at: string;
  updated_by: number | null;
}

export interface CmsDocumentDetail {
  id: number;
  slug: string;
  title: string;
  display_order?: number;
  content: Record<string, unknown>;
  resolved_media: Record<string, CmsMediaRef>;
  updated_at: string;
  updated_by: number | null;
  revalidation?: CmsRevalidationResult;
}

export interface CmsPatchDocumentPayload {
  title?: string;
  content?: Record<string, unknown>;
}

export type CmsEmailPurpose =
  | "default"
  | "notifications"
  | "newsletters"
  | "careers"
  | "other";

export interface CmsEmailConfig {
  id: number;
  name: string;
  purpose: CmsEmailPurpose;
  is_active: boolean;
  is_default: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  has_password: boolean;
  from_name: string;
  from_email: string;
  reply_to: string;
  created_at: string;
  updated_at: string;
}

export interface CmsEmailConfigPayload {
  name: string;
  purpose: CmsEmailPurpose;
  is_active: boolean;
  is_default: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password?: string;
  from_name?: string;
  from_email: string;
  reply_to?: string;
}

export interface CmsTestEmailResult {
  ok: boolean;
  error: string | null;
}

export interface FoyertechEmailSettings {
  id: number;
  enabled: boolean;
  recipient_emails: string[];
  notify_contact: boolean;
  send_visitor_confirmation: boolean;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface FoyertechEmailSettingsPayload {
  enabled: boolean;
  recipient_emails: string[];
  notify_contact: boolean;
  send_visitor_confirmation: boolean;
}

const CMS_ADMIN_BASE = "foyertech-cms/admin";
const CMS_DOCUMENT_LIST_TAGS = [
  "FoyertechCmsPages",
  "FoyertechCmsServices",
  "FoyertechCmsIndustries",
] as const;

type CmsDocumentTagType = (typeof CMS_DOCUMENT_LIST_TAGS)[number];

/** Build multipart FormData for uploading an asset with trimmed alt text. */
export function buildMediaUploadFormData(file: File, alt: string): FormData {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("alt", alt.trim());
  return formData;
}

/** Build the media DELETE endpoint path, appending `?force=true` when forcing removal. */
export function buildDeleteMediaUrl(id: number, force = false): string {
  const base = `${CMS_ADMIN_BASE}/media/${id}/`;
  return force ? `${base}?force=true` : base;
}

/** Serialize non-empty media list filters into a URL query string without a leading `?`. */
export function buildMediaListQueryParams(params?: CmsMediaListParams): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  if (params.page !== undefined && params.page !== null) {
    searchParams.set("page", String(params.page));
  }
  if (params.page_size !== undefined && params.page_size !== null) {
    searchParams.set("page_size", String(params.page_size));
  }
  const search = params.search?.trim();
  if (search) {
    searchParams.set("search", search);
  }
  const mimeType = params.mime_type?.trim();
  if (mimeType) {
    searchParams.set("mime_type", mimeType);
  }
  return searchParams.toString();
}

function documentListTags(
  tagType: CmsDocumentTagType,
  result?: CmsDocumentSummary[],
) {
  const base = [{ type: tagType, id: "LIST" as const }];
  if (!result) return base;
  return [
    ...result.map((doc) => ({ type: tagType, id: doc.slug })),
    ...base,
  ];
}

function documentPatchInvalidationTags(
  tagType: CmsDocumentTagType,
  error: unknown,
  slug: string,
) {
  return error
    ? []
    : [
        { type: tagType, id: slug },
        { type: tagType, id: "LIST" as const },
      ];
}

export const foyertechCmsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFoyertechSchemas: builder.query<CmsAllSchemasResponse, void>({
      query: () => `${CMS_ADMIN_BASE}/schemas/`,
      providesTags: ["FoyertechCmsSchemas"],
    }),

    getFoyertechPages: builder.query<CmsDocumentSummary[], void>({
      query: () => `${CMS_ADMIN_BASE}/pages/`,
      providesTags: (result) => documentListTags("FoyertechCmsPages", result),
    }),
    getFoyertechPage: builder.query<CmsDocumentDetail, string>({
      query: (slug) => `${CMS_ADMIN_BASE}/pages/${slug}/`,
      providesTags: (_result, _error, slug) => [
        { type: "FoyertechCmsPages", id: slug },
      ],
    }),
    patchFoyertechPage: builder.mutation<
      CmsDocumentDetail,
      { slug: string; body: CmsPatchDocumentPayload }
    >({
      query: ({ slug, body }) => ({
        url: `${CMS_ADMIN_BASE}/pages/${slug}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { slug }) =>
        documentPatchInvalidationTags("FoyertechCmsPages", error, slug),
    }),

    getFoyertechServices: builder.query<CmsDocumentSummary[], void>({
      query: () => `${CMS_ADMIN_BASE}/services/`,
      providesTags: (result) => documentListTags("FoyertechCmsServices", result),
    }),
    getFoyertechService: builder.query<CmsDocumentDetail, string>({
      query: (slug) => `${CMS_ADMIN_BASE}/services/${slug}/`,
      providesTags: (_result, _error, slug) => [
        { type: "FoyertechCmsServices", id: slug },
      ],
    }),
    patchFoyertechService: builder.mutation<
      CmsDocumentDetail,
      { slug: string; body: CmsPatchDocumentPayload }
    >({
      query: ({ slug, body }) => ({
        url: `${CMS_ADMIN_BASE}/services/${slug}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { slug }) =>
        documentPatchInvalidationTags("FoyertechCmsServices", error, slug),
    }),

    getFoyertechIndustries: builder.query<CmsDocumentSummary[], void>({
      query: () => `${CMS_ADMIN_BASE}/industries/`,
      providesTags: (result) =>
        documentListTags("FoyertechCmsIndustries", result),
    }),
    getFoyertechIndustry: builder.query<CmsDocumentDetail, string>({
      query: (slug) => `${CMS_ADMIN_BASE}/industries/${slug}/`,
      providesTags: (_result, _error, slug) => [
        { type: "FoyertechCmsIndustries", id: slug },
      ],
    }),
    patchFoyertechIndustry: builder.mutation<
      CmsDocumentDetail,
      { slug: string; body: CmsPatchDocumentPayload }
    >({
      query: ({ slug, body }) => ({
        url: `${CMS_ADMIN_BASE}/industries/${slug}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { slug }) =>
        documentPatchInvalidationTags("FoyertechCmsIndustries", error, slug),
    }),

    getFoyertechMediaList: builder.query<
      CmsMediaListResponse,
      CmsMediaListParams | void
    >({
      query: (params) => {
        const qs = buildMediaListQueryParams(params ?? undefined);
        return qs
          ? `${CMS_ADMIN_BASE}/media/?${qs}`
          : `${CMS_ADMIN_BASE}/media/`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.results.map((item) => ({
                type: "FoyertechCmsMedia" as const,
                id: item.id,
              })),
              { type: "FoyertechCmsMedia" as const, id: "LIST" },
            ]
          : [{ type: "FoyertechCmsMedia" as const, id: "LIST" }],
    }),
    getFoyertechMedia: builder.query<CmsMediaItem, number>({
      query: (id) => `${CMS_ADMIN_BASE}/media/${id}/`,
      providesTags: (_result, _error, id) => [
        { type: "FoyertechCmsMedia", id },
      ],
    }),
    uploadFoyertechMedia: builder.mutation<
      CmsMediaItem,
      FormData | { file: File; alt: string }
    >({
      query: (arg) => ({
        url: `${CMS_ADMIN_BASE}/media/`,
        method: "POST",
        body:
          arg instanceof FormData
            ? arg
            : buildMediaUploadFormData(arg.file, arg.alt),
      }),
      invalidatesTags: (_result, error) =>
        error ? [] : [{ type: "FoyertechCmsMedia", id: "LIST" }],
    }),
    updateFoyertechMediaAlt: builder.mutation<
      CmsMediaItem,
      { id: number; alt: string }
    >({
      query: ({ id, alt }) => ({
        url: `${CMS_ADMIN_BASE}/media/${id}/`,
        method: "PATCH",
        body: { alt: alt.trim() },
      }),
      invalidatesTags: (_result, error, { id }) =>
        error
          ? []
          : [
              { type: "FoyertechCmsMedia", id },
              { type: "FoyertechCmsMedia", id: "LIST" },
              ...CMS_DOCUMENT_LIST_TAGS,
            ],
    }),
    deleteFoyertechMedia: builder.mutation<
      void,
      { id: number; force?: boolean }
    >({
      query: ({ id, force }) => ({
        url: buildDeleteMediaUrl(id, force),
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, { id }) =>
        error
          ? []
          : [
              { type: "FoyertechCmsMedia", id },
              { type: "FoyertechCmsMedia", id: "LIST" },
              ...CMS_DOCUMENT_LIST_TAGS,
            ],
    }),

    getFoyertechEmailConfigs: builder.query<CmsEmailConfig[], void>({
      query: () => `${CMS_ADMIN_BASE}/email-configs/`,
      providesTags: (result) =>
        result
          ? [
              ...result.map((cfg) => ({
                type: "FoyertechCmsEmailConfigs" as const,
                id: cfg.id,
              })),
              { type: "FoyertechCmsEmailConfigs" as const, id: "LIST" },
            ]
          : [{ type: "FoyertechCmsEmailConfigs" as const, id: "LIST" }],
    }),
    createFoyertechEmailConfig: builder.mutation<
      CmsEmailConfig,
      CmsEmailConfigPayload
    >({
      query: (body) => ({
        url: `${CMS_ADMIN_BASE}/email-configs/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        error ? [] : [{ type: "FoyertechCmsEmailConfigs", id: "LIST" }],
    }),
    updateFoyertechEmailConfig: builder.mutation<
      CmsEmailConfig,
      { id: number; body: Partial<CmsEmailConfigPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${CMS_ADMIN_BASE}/email-configs/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        error
          ? []
          : [
              { type: "FoyertechCmsEmailConfigs", id },
              { type: "FoyertechCmsEmailConfigs", id: "LIST" },
            ],
    }),
    deleteFoyertechEmailConfig: builder.mutation<void, number>({
      query: (id) => ({
        url: `${CMS_ADMIN_BASE}/email-configs/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        error
          ? []
          : [
              { type: "FoyertechCmsEmailConfigs", id },
              { type: "FoyertechCmsEmailConfigs", id: "LIST" },
            ],
    }),
    testFoyertechEmailConfig: builder.mutation<
      CmsTestEmailResult,
      { id: number; to: string }
    >({
      query: ({ id, to }) => ({
        url: `${CMS_ADMIN_BASE}/email-configs/${id}/test/`,
        method: "POST",
        body: { to },
      }),
    }),

    getFoyertechEmailSettings: builder.query<FoyertechEmailSettings, void>({
      query: () => `${CMS_ADMIN_BASE}/email-settings/`,
      providesTags: ["FoyertechCmsEmailSettings"],
    }),
    updateFoyertechEmailSettings: builder.mutation<
      FoyertechEmailSettings,
      FoyertechEmailSettingsPayload
    >({
      query: (body) => ({
        url: `${CMS_ADMIN_BASE}/email-settings/`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, error) =>
        error ? [] : ["FoyertechCmsEmailSettings"],
    }),
  }),
});

export const {
  useGetFoyertechSchemasQuery,
  useGetFoyertechPagesQuery,
  useGetFoyertechPageQuery,
  usePatchFoyertechPageMutation,
  useGetFoyertechServicesQuery,
  useGetFoyertechServiceQuery,
  usePatchFoyertechServiceMutation,
  useGetFoyertechIndustriesQuery,
  useGetFoyertechIndustryQuery,
  usePatchFoyertechIndustryMutation,
  useGetFoyertechMediaListQuery,
  useGetFoyertechMediaQuery,
  useUploadFoyertechMediaMutation,
  useUpdateFoyertechMediaAltMutation,
  useDeleteFoyertechMediaMutation,
  useGetFoyertechEmailConfigsQuery,
  useCreateFoyertechEmailConfigMutation,
  useUpdateFoyertechEmailConfigMutation,
  useDeleteFoyertechEmailConfigMutation,
  useTestFoyertechEmailConfigMutation,
  useGetFoyertechEmailSettingsQuery,
  useUpdateFoyertechEmailSettingsMutation,
} = foyertechCmsApi;
