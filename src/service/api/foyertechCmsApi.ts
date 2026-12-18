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
  type: "page" | "service" | "industry" | "blog_post" | "blog_author";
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

export type FoyertechBlogPostStatus = "draft" | "published";

export type FoyertechBlogAuthorRole =
  | "super_admin"
  | "admin"
  | "editor"
  | "contributor";

export interface FoyertechFaqItem {
  question: string;
  answer: string;
}

export interface FoyertechPostCta {
  eyebrow?: string;
  heading?: string;
  description?: string;
  buttonText?: string;
  buttonHref?: string;
}

export interface FoyertechBlogIndexNowResult {
  pinged: boolean;
  status_code?: number | null;
  url?: string | null;
  error?: string | null;
}

export interface FoyertechBlogCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  display_order: number;
  post_count: number;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  revalidation?: CmsRevalidationResult;
}

export interface FoyertechBlogCategoryPayload {
  name: string;
  slug?: string;
  description?: string;
  display_order?: number;
}

export interface FoyertechBlogTag {
  id: number;
  name: string;
  slug: string;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  revalidation?: CmsRevalidationResult;
}

export interface FoyertechBlogTagPayload {
  name: string;
  slug?: string;
}

export interface FoyertechBlogTagsListParams {
  search?: string;
}

export interface FoyertechBlogAuthor {
  id: number;
  name: string;
  slug: string;
  email: string;
  role: FoyertechBlogAuthorRole;
  job_title: string;
  credentials: string;
  avatar: number | null;
  resolved_avatar: CmsMediaRef | null;
  bio: string;
  linkedin: string;
  post_count: number;
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  revalidation?: CmsRevalidationResult;
}

export interface FoyertechBlogAuthorPayload {
  name: string;
  email: string;
  slug?: string;
  role?: FoyertechBlogAuthorRole;
  job_title?: string;
  credentials?: string;
  avatar?: number | null;
  bio?: string;
  linkedin?: string;
}

export interface FoyertechBlogAuthorSummary {
  id: number;
  name: string;
  slug: string;
  job_title: string;
  credentials: string;
  avatar_url: string | null;
}

export interface FoyertechBlogSummaryRef {
  id: number;
  name: string;
  slug: string;
}

export interface FoyertechBlogResolvedMedia {
  featured_image?: CmsMediaRef;
  meta_image?: CmsMediaRef;
}

export interface FoyertechBlogPost {
  id: number;
  title: string;
  subtitle: string;
  slug: string;
  featured_image: number | null;
  excerpt: string;
  content_html: string;
  word_count: number;
  read_time: string;
  category: number | null;
  tags: number[];
  author: number | null;
  related_services: string[];
  related_products: string[];
  faq_items: FoyertechFaqItem[];
  cta: FoyertechPostCta;
  status: FoyertechBlogPostStatus;
  published_at: string | null;
  featured: boolean;
  primary_keyword: string;
  secondary_keywords: string;
  canonical_url: string;
  meta_title: string;
  meta_description: string;
  meta_image: number | null;
  resolved_media: FoyertechBlogResolvedMedia;
  category_summary: FoyertechBlogSummaryRef | null;
  author_summary: FoyertechBlogAuthorSummary | null;
  tag_summaries: FoyertechBlogSummaryRef[];
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  revalidation?: CmsRevalidationResult;
  indexnow?: FoyertechBlogIndexNowResult;
}

export interface FoyertechBlogPostListParams {
  page?: number;
  page_size?: number;
  status?: FoyertechBlogPostStatus | "";
  category?: number | string;
  author?: number | string;
  featured?: boolean;
  search?: string;
}

export interface FoyertechBlogPostListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: FoyertechBlogPost[];
}

export interface FoyertechBlogPostPayload {
  title: string;
  subtitle?: string;
  slug?: string;
  featured_image?: number | null;
  excerpt?: string;
  content_html?: string;
  read_time?: string;
  category?: number | null;
  tags?: number[];
  author?: number | null;
  related_services?: string[];
  related_products?: string[];
  faq_items?: FoyertechFaqItem[];
  cta?: FoyertechPostCta;
  status?: FoyertechBlogPostStatus;
  published_at?: string | null;
  featured?: boolean;
  primary_keyword?: string;
  secondary_keywords?: string;
  canonical_url?: string;
  meta_title?: string;
  meta_description?: string;
  meta_image?: number | null;
}

const CMS_ADMIN_BASE = "foyertech-cms/admin";
const CMS_DOCUMENT_LIST_TAGS = [
  "FoyertechCmsPages",
  "FoyertechCmsServices",
  "FoyertechCmsIndustries",
] as const;

const FOYERTECH_BLOG_TAG_TYPES = [
  "FoyertechBlogPosts",
  "FoyertechBlogCategories",
  "FoyertechBlogTags",
  "FoyertechBlogAuthors",
] as const;

type CmsDocumentTagType = (typeof CMS_DOCUMENT_LIST_TAGS)[number];
type FoyertechBlogTagType = (typeof FOYERTECH_BLOG_TAG_TYPES)[number];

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

function serializeQueryParams(
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(params)) {
    if (rawValue === undefined || rawValue === null) continue;
    if (typeof rawValue === "string") {
      const trimmed = rawValue.trim();
      if (!trimmed) continue;
      searchParams.set(key, trimmed);
      continue;
    }
    searchParams.set(key, String(rawValue));
  }
  return searchParams.toString();
}

function withQueryParams(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  const qs = serializeQueryParams(params);
  return qs ? `${path}?${qs}` : path;
}

/** Serialize non-empty media list filters into a URL query string without a leading `?`. */
export function buildMediaListQueryParams(params?: CmsMediaListParams): string {
  return serializeQueryParams(params ? { ...params } : undefined);
}

/** Serialize non-empty blog post list filters into a URL query string without a leading `?`. */
export function buildFoyertechBlogPostsQueryParams(
  params?: FoyertechBlogPostListParams,
): string {
  return serializeQueryParams(params ? { ...params } : undefined);
}

function blogListTags(
  tagType: FoyertechBlogTagType,
  items?: Array<{ id: number }>,
) {
  const base = [{ type: tagType, id: "LIST" as const }];
  if (!items) return base;
  return [...items.map((item) => ({ type: tagType, id: item.id })), ...base];
}

function blogMutationTags(
  tagType: FoyertechBlogTagType,
  error: unknown,
  id?: number,
  extra: readonly FoyertechBlogTagType[] = [],
) {
  if (error) return [];
  const tags: Array<
    { type: FoyertechBlogTagType; id: number | "LIST" } | FoyertechBlogTagType
  > = [{ type: tagType, id: "LIST" }, ...extra];
  if (id !== undefined) {
    tags.unshift({ type: tagType, id });
  }
  return tags;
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

export const foyertechCmsApi = baseApi
  .enhanceEndpoints({ addTagTypes: FOYERTECH_BLOG_TAG_TYPES })
  .injectEndpoints({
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
              "FoyertechBlogPosts",
              "FoyertechBlogAuthors",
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
              "FoyertechBlogPosts",
              "FoyertechBlogAuthors",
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

    // Blog Posts
    getFoyertechBlogPosts: builder.query<
      FoyertechBlogPostListResponse,
      FoyertechBlogPostListParams | void
    >({
      query: (params) => {
        const qs = buildFoyertechBlogPostsQueryParams(params ?? undefined);
        return qs
          ? `${CMS_ADMIN_BASE}/blog/posts/?${qs}`
          : `${CMS_ADMIN_BASE}/blog/posts/`;
      },
      providesTags: (result) =>
        blogListTags("FoyertechBlogPosts", result?.results),
    }),
    getFoyertechBlogPost: builder.query<FoyertechBlogPost, number>({
      query: (id) => `${CMS_ADMIN_BASE}/blog/posts/${id}/`,
      providesTags: (_result, _error, id) => [
        { type: "FoyertechBlogPosts", id },
      ],
    }),
    createFoyertechBlogPost: builder.mutation<
      FoyertechBlogPost,
      FoyertechBlogPostPayload
    >({
      query: (body) => ({
        url: `${CMS_ADMIN_BASE}/blog/posts/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        blogMutationTags("FoyertechBlogPosts", error, undefined, [
          "FoyertechBlogCategories",
          "FoyertechBlogAuthors",
        ]),
    }),
    updateFoyertechBlogPost: builder.mutation<
      FoyertechBlogPost,
      { id: number; body: Partial<FoyertechBlogPostPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${CMS_ADMIN_BASE}/blog/posts/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        blogMutationTags("FoyertechBlogPosts", error, id, [
          "FoyertechBlogCategories",
          "FoyertechBlogAuthors",
        ]),
    }),
    deleteFoyertechBlogPost: builder.mutation<void, number>({
      query: (id) => ({
        url: `${CMS_ADMIN_BASE}/blog/posts/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        blogMutationTags("FoyertechBlogPosts", error, id, [
          "FoyertechBlogCategories",
          "FoyertechBlogAuthors",
        ]),
    }),

    // Blog Categories
    getFoyertechBlogCategories: builder.query<FoyertechBlogCategory[], void>({
      query: () => `${CMS_ADMIN_BASE}/blog/categories/`,
      providesTags: (result) =>
        blogListTags("FoyertechBlogCategories", result),
    }),
    createFoyertechBlogCategory: builder.mutation<
      FoyertechBlogCategory,
      FoyertechBlogCategoryPayload
    >({
      query: (body) => ({
        url: `${CMS_ADMIN_BASE}/blog/categories/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        blogMutationTags("FoyertechBlogCategories", error, undefined, [
          "FoyertechBlogPosts",
        ]),
    }),
    updateFoyertechBlogCategory: builder.mutation<
      FoyertechBlogCategory,
      { id: number; body: Partial<FoyertechBlogCategoryPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${CMS_ADMIN_BASE}/blog/categories/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        blogMutationTags("FoyertechBlogCategories", error, id, [
          "FoyertechBlogPosts",
        ]),
    }),
    deleteFoyertechBlogCategory: builder.mutation<void, number>({
      query: (id) => ({
        url: `${CMS_ADMIN_BASE}/blog/categories/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        blogMutationTags("FoyertechBlogCategories", error, id, [
          "FoyertechBlogPosts",
        ]),
    }),

    // Blog Tags
    getFoyertechBlogTags: builder.query<
      FoyertechBlogTag[],
      FoyertechBlogTagsListParams | void
    >({
      query: (params) =>
        withQueryParams(
          `${CMS_ADMIN_BASE}/blog/tags/`,
          params ? { ...params } : undefined,
        ),
      providesTags: (result) => blogListTags("FoyertechBlogTags", result),
    }),
    createFoyertechBlogTag: builder.mutation<
      FoyertechBlogTag,
      FoyertechBlogTagPayload
    >({
      query: (body) => ({
        url: `${CMS_ADMIN_BASE}/blog/tags/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        blogMutationTags("FoyertechBlogTags", error, undefined, [
          "FoyertechBlogPosts",
        ]),
    }),
    updateFoyertechBlogTag: builder.mutation<
      FoyertechBlogTag,
      { id: number; body: Partial<FoyertechBlogTagPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${CMS_ADMIN_BASE}/blog/tags/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        blogMutationTags("FoyertechBlogTags", error, id, [
          "FoyertechBlogPosts",
        ]),
    }),
    deleteFoyertechBlogTag: builder.mutation<void, number>({
      query: (id) => ({
        url: `${CMS_ADMIN_BASE}/blog/tags/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        blogMutationTags("FoyertechBlogTags", error, id, [
          "FoyertechBlogPosts",
        ]),
    }),

    // Blog Authors
    getFoyertechBlogAuthors: builder.query<FoyertechBlogAuthor[], void>({
      query: () => `${CMS_ADMIN_BASE}/blog/authors/`,
      providesTags: (result) => blogListTags("FoyertechBlogAuthors", result),
    }),
    createFoyertechBlogAuthor: builder.mutation<
      FoyertechBlogAuthor,
      FoyertechBlogAuthorPayload
    >({
      query: (body) => ({
        url: `${CMS_ADMIN_BASE}/blog/authors/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        blogMutationTags("FoyertechBlogAuthors", error, undefined, [
          "FoyertechBlogPosts",
        ]),
    }),
    updateFoyertechBlogAuthor: builder.mutation<
      FoyertechBlogAuthor,
      { id: number; body: Partial<FoyertechBlogAuthorPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${CMS_ADMIN_BASE}/blog/authors/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        blogMutationTags("FoyertechBlogAuthors", error, id, [
          "FoyertechBlogPosts",
        ]),
    }),
    deleteFoyertechBlogAuthor: builder.mutation<void, number>({
      query: (id) => ({
        url: `${CMS_ADMIN_BASE}/blog/authors/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        blogMutationTags("FoyertechBlogAuthors", error, id, [
          "FoyertechBlogPosts",
        ]),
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
  useGetFoyertechBlogPostsQuery,
  useGetFoyertechBlogPostQuery,
  useCreateFoyertechBlogPostMutation,
  useUpdateFoyertechBlogPostMutation,
  useDeleteFoyertechBlogPostMutation,
  useGetFoyertechBlogCategoriesQuery,
  useCreateFoyertechBlogCategoryMutation,
  useUpdateFoyertechBlogCategoryMutation,
  useDeleteFoyertechBlogCategoryMutation,
  useGetFoyertechBlogTagsQuery,
  useCreateFoyertechBlogTagMutation,
  useUpdateFoyertechBlogTagMutation,
  useDeleteFoyertechBlogTagMutation,
  useGetFoyertechBlogAuthorsQuery,
  useCreateFoyertechBlogAuthorMutation,
  useUpdateFoyertechBlogAuthorMutation,
  useDeleteFoyertechBlogAuthorMutation,
} = foyertechCmsApi;
