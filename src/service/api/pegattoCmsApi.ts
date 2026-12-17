import { baseApi } from "../baseApi";
import { type CmsDocumentSchema } from "./foyertechCmsApi";

/** Client-side upload limit for Pegatto CMS images (2 MB). */
export const PEGATTO_MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Client-side upload limit for Pegatto CMS videos (80 MB). */
export const PEGATTO_MAX_VIDEO_BYTES = 80 * 1024 * 1024;

const PEGATTO_ADMIN_BASE = "pegatto-cms/admin";

const IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".svg",
  ".avif",
]);

const VIDEO_EXTENSIONS = new Set([
  ".mp4",
  ".webm",
  ".mov",
  ".mkv",
  ".avi",
  ".m4v",
]);

export type PegattoAuthorRole =
  | "super_admin"
  | "admin"
  | "content_manager"
  | "author"
  | "reviewer";

export type PegattoMediaResourceType = "image" | "video";

export type PegattoPublishStatus = "draft" | "published";

export type PegattoCtaVariant = "primary" | "secondary" | "accent";

export type PegattoLandingIndustry =
  | "pegatto-education"
  | "pegatto-it"
  | "pegatto-people"
  | "pegatto-retail"
  | "pegatto-real-estate";

export type PegattoProductDemoOption =
  | "education"
  | "it"
  | "retail"
  | "real-estate"
  | "people"
  | "qintra";

export type PegattoAssessmentProduct =
  | "education"
  | "it"
  | "retail"
  | "real-estate"
  | "people";

export type PegattoCommentStatus = "published" | "pending" | "spam";

export type PegattoCrmSyncStatus = "pending" | "synced" | "failed";

export type PegattoNewsletterStatus = "active" | "unsubscribed";

export type PegattoNewsletterSource =
  | "blog_cta"
  | "contact_form"
  | "product_enquiry"
  | "footer"
  | "other";

export type PegattoAssessmentBand =
  | "WELL CONNECTED"
  | "PARTLY CONNECTED"
  | "MOSTLY MANUAL";

export type PegattoEmailPurpose =
  | "default"
  | "notifications"
  | "newsletters"
  | "partners"
  | "other";

export interface PegattoChoiceOption<T extends string = string> {
  value: T;
  label: string;
}

export const PEGATTO_AUTHOR_ROLES: readonly PegattoChoiceOption<PegattoAuthorRole>[] = [
  { value: "super_admin", label: "Super Admin" },
  { value: "admin", label: "Admin" },
  { value: "content_manager", label: "Content Manager" },
  { value: "author", label: "Author" },
  { value: "reviewer", label: "Reviewer" },
];

export const PEGATTO_PUBLISH_STATUSES: readonly PegattoChoiceOption<PegattoPublishStatus>[] = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
];

export const PEGATTO_CTA_VARIANTS: readonly PegattoChoiceOption<PegattoCtaVariant>[] = [
  { value: "primary", label: "Primary" },
  { value: "secondary", label: "Secondary" },
  { value: "accent", label: "Accent" },
];

export const PEGATTO_LANDING_INDUSTRIES: readonly PegattoChoiceOption<PegattoLandingIndustry>[] = [
  { value: "pegatto-education", label: "Pegatto Education" },
  { value: "pegatto-it", label: "Pegatto IT" },
  { value: "pegatto-people", label: "Pegatto People" },
  { value: "pegatto-retail", label: "Pegatto Retail" },
  { value: "pegatto-real-estate", label: "Pegatto Real Estate" },
];

export const PEGATTO_PRODUCT_DEMO_OPTIONS: readonly PegattoChoiceOption<PegattoProductDemoOption>[] = [
  { value: "education", label: "Education" },
  { value: "it", label: "IT" },
  { value: "retail", label: "Retail" },
  { value: "real-estate", label: "Real Estate" },
  { value: "people", label: "People" },
  { value: "qintra", label: "Qintra" },
];

export const PEGATTO_ASSESSMENT_PRODUCTS: readonly PegattoChoiceOption<PegattoAssessmentProduct>[] = [
  { value: "education", label: "Education" },
  { value: "it", label: "IT" },
  { value: "retail", label: "Retail" },
  { value: "real-estate", label: "Real Estate" },
  { value: "people", label: "People" },
];

export const PEGATTO_COMMENT_STATUSES: readonly PegattoChoiceOption<PegattoCommentStatus>[] = [
  { value: "published", label: "Published" },
  { value: "pending", label: "Pending" },
  { value: "spam", label: "Spam" },
];

export const PEGATTO_NEWSLETTER_STATUSES: readonly PegattoChoiceOption<PegattoNewsletterStatus>[] = [
  { value: "active", label: "Active" },
  { value: "unsubscribed", label: "Unsubscribed" },
];

export const PEGATTO_NEWSLETTER_SOURCES: readonly PegattoChoiceOption<PegattoNewsletterSource>[] = [
  { value: "blog_cta", label: "Blog CTA" },
  { value: "contact_form", label: "Contact Form" },
  { value: "product_enquiry", label: "Product Enquiry" },
  { value: "footer", label: "Footer" },
  { value: "other", label: "Other" },
];

export const PEGATTO_EMAIL_PURPOSES: readonly PegattoChoiceOption<PegattoEmailPurpose>[] = [
  { value: "default", label: "Default" },
  { value: "notifications", label: "Notifications" },
  { value: "newsletters", label: "Newsletters" },
  { value: "partners", label: "Partners" },
  { value: "other", label: "Other" },
];

export interface PegattoMediaRef {
  id: number;
  url: string;
  alt: string;
  filename: string;
  mime_type: string;
  resource_type: PegattoMediaResourceType;
  filesize: number;
  width: number | null;
  height: number | null;
}

export interface PegattoMediaReference {
  type:
    | "author"
    | "post"
    | "post_inline"
    | "landing_page"
    | "product_demo"
    | "page"
    | "product_page";
  id: number;
  slug: string | null;
  title: string;
  tags: string[];
}

export interface PegattoRevalidationResult {
  triggered: boolean;
  tags: string[];
  error: string | null;
}

export interface PegattoIndexNowResult {
  pinged: boolean;
  url: string | null;
  error: string | null;
}

export interface PegattoPaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface PegattoMediaItem {
  id: number;
  alt: string;
  caption: string;
  notes: string;
  category: number | null;
  filename: string;
  r2_key: string;
  url: string;
  mime_type: string;
  resource_type: PegattoMediaResourceType;
  filesize: number;
  width: number | null;
  height: number | null;
  legacy_cloudinary_url: string;
  legacy_payload_id: number | null;
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  referenced_by?: PegattoMediaReference[];
  revalidation?: PegattoRevalidationResult;
}

export interface PegattoMediaUploadMeta {
  alt: string;
  caption?: string;
  notes?: string;
  category?: number | null;
}

export interface PegattoMediaUpdatePayload {
  alt?: string;
  caption?: string;
  notes?: string;
  category?: number | null;
}

export interface PegattoMediaListParams {
  page?: number;
  page_size?: number;
  search?: string;
  resource_type?: PegattoMediaResourceType | "";
  category?: number | string;
}

export interface PegattoAuthor {
  id: number;
  name: string;
  email: string;
  role: PegattoAuthorRole;
  job_title: string;
  avatar: number | null;
  resolved_media: Record<string, PegattoMediaRef>;
  bio: string;
  linkedin: string;
  legacy_payload_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface PegattoAuthorPayload {
  name: string;
  email: string;
  role?: PegattoAuthorRole;
  job_title?: string;
  avatar?: number | null;
  bio?: string;
  linkedin?: string;
}

export interface PegattoCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  legacy_payload_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface PegattoCategoryPayload {
  name: string;
  slug?: string;
  description?: string;
}

export interface PegattoTag {
  id: number;
  name: string;
  slug: string;
  legacy_payload_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface PegattoTagPayload {
  name: string;
  slug?: string;
}

export interface PegattoPostCta {
  badge?: string;
  title?: string;
  description?: string;
  label?: string;
  href?: string;
  variant?: PegattoCtaVariant;
}

export interface PegattoPostCategorySummary {
  id: number;
  name: string;
  slug: string;
}

export interface PegattoPostAuthorSummary {
  id: number;
  name: string;
  email: string;
}

export interface PegattoTagSummary {
  id: number;
  name: string;
  slug: string;
}

export interface PegattoPost {
  id: number;
  title: string;
  subtitle: string;
  slug: string;
  featured_image: number | null;
  excerpt: string;
  category: number | null;
  tags: number[];
  author: number | null;
  read_time: string;
  content_html: string;
  cta: PegattoPostCta;
  status: PegattoPublishStatus;
  published_at: string | null;
  scheduled_at: string | null;
  featured: boolean;
  must_read: boolean;
  trending: boolean;
  views: number;
  primary_keyword: string;
  secondary_keywords: string;
  canonical_url: string;
  meta_title: string;
  meta_description: string;
  meta_image: number | null;
  resolved_media: Record<string, PegattoMediaRef>;
  category_summary: PegattoPostCategorySummary | null;
  author_summary: PegattoPostAuthorSummary | null;
  tag_summaries: PegattoTagSummary[];
  legacy_payload_id: number | null;
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  revalidation?: PegattoRevalidationResult;
  indexnow?: PegattoIndexNowResult;
}

export interface PegattoPostPayload {
  title: string;
  subtitle?: string;
  slug?: string;
  featured_image?: number | null;
  excerpt?: string;
  category?: number | null;
  tags?: number[];
  author?: number | null;
  read_time?: string;
  content_html?: string;
  cta?: PegattoPostCta;
  status?: PegattoPublishStatus;
  published_at?: string | null;
  scheduled_at?: string | null;
  featured?: boolean;
  must_read?: boolean;
  trending?: boolean;
  primary_keyword?: string;
  secondary_keywords?: string;
  canonical_url?: string;
  meta_title?: string;
  meta_description?: string;
  meta_image?: number | null;
}

export interface PegattoPostListParams {
  status?: PegattoPublishStatus | "";
  category?: number | string;
  featured?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface PegattoProblemParagraph {
  text: string;
}

export interface PegattoLandingModule {
  name: string;
  description: string;
}

export interface PegattoLandingRole {
  role: string;
  description: string;
}

export interface PegattoLandingFaqItem {
  question: string;
  answer: string;
}

export interface PegattoLandingPage {
  id: number;
  title: string;
  slug: string;
  industry: PegattoLandingIndustry;
  tags: number[];
  status: PegattoPublishStatus;
  hero_h1: string;
  hero_tagline: string;
  hero_description: string;
  hero_image: number | null;
  primary_cta_text: string;
  primary_cta_href: string;
  secondary_cta_text: string;
  secondary_cta_href: string;
  problem_h2: string;
  problem_paragraphs: PegattoProblemParagraph[];
  problem_pull_out: string;
  inside_h2: string;
  inside_intro: string;
  inside_image: number | null;
  modules: PegattoLandingModule[];
  roles_h2: string;
  roles_image: number | null;
  roles: PegattoLandingRole[];
  faq_h2: string;
  faq_items: PegattoLandingFaqItem[];
  cta_h2: string;
  cta_description: string;
  cta_button_text: string;
  cta_button_href: string;
  cta_reassurance: string;
  primary_keyword: string;
  secondary_keywords: string;
  canonical_url: string;
  meta_title: string;
  meta_description: string;
  meta_image: number | null;
  resolved_media: Record<string, PegattoMediaRef>;
  tag_summaries: PegattoTagSummary[];
  legacy_payload_id: number | null;
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  revalidation?: PegattoRevalidationResult;
  indexnow?: PegattoIndexNowResult;
}

export interface PegattoLandingPagePayload {
  title: string;
  slug?: string;
  industry: PegattoLandingIndustry;
  tags?: number[];
  status?: PegattoPublishStatus;
  hero_h1?: string;
  hero_tagline?: string;
  hero_description?: string;
  hero_image?: number | null;
  primary_cta_text?: string;
  primary_cta_href?: string;
  secondary_cta_text?: string;
  secondary_cta_href?: string;
  problem_h2?: string;
  problem_paragraphs?: PegattoProblemParagraph[];
  problem_pull_out?: string;
  inside_h2?: string;
  inside_intro?: string;
  inside_image?: number | null;
  modules?: PegattoLandingModule[];
  roles_h2?: string;
  roles_image?: number | null;
  roles?: PegattoLandingRole[];
  faq_h2?: string;
  faq_items?: PegattoLandingFaqItem[];
  cta_h2?: string;
  cta_description?: string;
  cta_button_text?: string;
  cta_button_href?: string;
  cta_reassurance?: string;
  primary_keyword?: string;
  secondary_keywords?: string;
  canonical_url?: string;
  meta_title?: string;
  meta_description?: string;
  meta_image?: number | null;
}

export interface PegattoLandingPageListParams {
  industry?: PegattoLandingIndustry | "";
  status?: PegattoPublishStatus | "";
  search?: string;
  page?: number;
  page_size?: number;
}

export interface PegattoProductDemo {
  id: number;
  title: string;
  slug: string;
  product: PegattoProductDemoOption;
  video: number | null;
  custom_thumbnail: number | null;
  thumbnail_url: string;
  resolved_media: Record<string, PegattoMediaRef>;
  legacy_payload_id: number | null;
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  revalidation?: PegattoRevalidationResult;
}

export interface PegattoProductDemoPayload {
  title: string;
  slug?: string;
  product: PegattoProductDemoOption;
  video: number;
  custom_thumbnail?: number | null;
}

export interface PegattoCommentOverviewItem {
  id: number;
  title: string;
  slug: string;
  total_comments: number;
  pending_comments: number;
  published_comments: number;
  spam_comments: number;
  latest_comment_at: string | null;
}

export interface PegattoAdminComment {
  id: number;
  post: number;
  parent: number | null;
  commenter_name: string;
  commenter_email: string;
  content: string;
  status: PegattoCommentStatus;
  is_author: boolean;
  likes_count: number;
  legacy_payload_id: number | null;
  created_at: string;
  updated_at: string;
  replies: PegattoAdminComment[];
  revalidation?: PegattoRevalidationResult;
}

export interface PegattoCommentReplyPayload {
  post_id: number;
  parent_id?: number | null;
  content: string;
}

export interface PegattoCommentStatusPayload {
  status: PegattoCommentStatus;
}

export interface PegattoNewsletterSubscriber {
  id: number;
  email: string;
  name: string;
  status: PegattoNewsletterStatus;
  source: PegattoNewsletterSource;
  unsubscribed_at: string | null;
  legacy_payload_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface PegattoNewsletterSubscriberPayload {
  email: string;
  name?: string;
  status?: PegattoNewsletterStatus;
  source?: PegattoNewsletterSource;
  unsubscribed_at?: string | null;
}

export interface PegattoNewsletterListParams {
  status?: PegattoNewsletterStatus | "";
  source?: PegattoNewsletterSource | "";
  search?: string;
  page?: number;
  page_size?: number;
}

export interface PegattoAssessmentQuestionOption {
  text: string;
  score: 0 | 1 | 2 | number;
}

export interface PegattoAssessmentQuestion {
  id?: string;
  question: string;
  options: PegattoAssessmentQuestionOption[];
  gap: string;
}

export interface PegattoAssessmentTemplate {
  id: number;
  product: PegattoAssessmentProduct;
  intro_heading: string;
  intro_lead: string;
  questions: PegattoAssessmentQuestion[];
  legacy_payload_id: number | null;
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
  revalidation?: PegattoRevalidationResult;
}

export interface PegattoAssessmentTemplatePayload {
  product: PegattoAssessmentProduct;
  intro_heading: string;
  intro_lead: string;
  questions: PegattoAssessmentQuestion[];
}

export interface PegattoAssessmentAnswerItem {
  questionId?: string;
  questionText?: string;
  selectedOptionText?: string;
  score?: number;
  [key: string]: unknown;
}

export type PegattoAssessmentDiagnosisItem =
  | string
  | {
      questionText?: string;
      question?: string;
      diagnosis?: string;
      [key: string]: unknown;
    };

export interface PegattoAssessmentSubmission {
  id: number;
  submitter_name: string;
  submitter_email: string;
  submitter_company: string;
  submitter_phone: string;
  country_code: string;
  page_url: string;
  requested_demo: boolean;
  demo_requested_at: string | null;
  product: PegattoAssessmentProduct;
  score: number;
  max_score: number;
  band: PegattoAssessmentBand;
  answers: PegattoAssessmentAnswerItem[];
  gap_findings: PegattoAssessmentDiagnosisItem[];
  strengths: PegattoAssessmentDiagnosisItem[];
  crm_sync_status: PegattoCrmSyncStatus;
  crm_lead_id: string;
  crm_error: string;
  legacy_payload_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface PegattoAssessmentSubmissionListParams {
  product?: PegattoAssessmentProduct | "";
  band?: PegattoAssessmentBand | string;
  requested_demo?: boolean;
  crm_sync_status?: PegattoCrmSyncStatus | "";
  search?: string;
  page?: number;
  page_size?: number;
}

export interface PegattoEmailConfig {
  id: number;
  name: string;
  purpose: PegattoEmailPurpose;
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
  created_by: number | null;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface PegattoEmailConfigPayload {
  name: string;
  purpose: PegattoEmailPurpose;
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

export interface PegattoTestEmailResult {
  ok: boolean;
  error: string | null;
}

export interface PegattoEmailSettings {
  id: number;
  enabled: boolean;
  recipient_emails: string[];
  notify_contact: boolean;
  notify_product_enquiry: boolean;
  notify_assessment_submission: boolean;
  notify_assessment_demo: boolean;
  notify_newsletter: boolean;
  notify_comments: boolean;
  updated_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface PegattoEmailSettingsPayload {
  enabled?: boolean;
  recipient_emails?: string[];
  notify_contact?: boolean;
  notify_product_enquiry?: boolean;
  notify_assessment_submission?: boolean;
  notify_assessment_demo?: boolean;
  notify_newsletter?: boolean;
  notify_comments?: boolean;
}

export interface PegattoAllSchemasResponse {
  pages: Record<string, CmsDocumentSchema>;
  product: CmsDocumentSchema;
}

export interface PegattoPageSummary {
  id: number;
  slug: string;
  title: string;
  updated_at: string;
  updated_by: number | null;
}

export interface PegattoPageDetail extends PegattoPageSummary {
  content: Record<string, unknown>;
  resolved_media: Record<string, PegattoMediaRef>;
  revalidation?: PegattoRevalidationResult;
}

export interface PegattoProductPageSummary extends PegattoPageSummary {
  display_order: number;
}

export interface PegattoProductPageDetail extends PegattoPageDetail {
  display_order: number;
}

export interface PegattoPatchDocumentPayload {
  title?: string;
  content?: Record<string, unknown>;
}

/** Validate media file extension/MIME and enforce 2 MB image / 80 MB video limits before upload. */
export function validatePegattoMediaFile(file: File): string | null {
  if (!file || file.size <= 0) {
    return "Uploaded file cannot be empty.";
  }

  const mime = (file.type || "").split(";", 1)[0].trim().toLowerCase();
  const dotIdx = file.name.lastIndexOf(".");
  const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : "";

  const isVideo = mime.startsWith("video/") || VIDEO_EXTENSIONS.has(ext);
  const isImage = !isVideo && (mime.startsWith("image/") || IMAGE_EXTENSIONS.has(ext));

  if (isVideo) {
    if (file.size > PEGATTO_MAX_VIDEO_BYTES) {
      return "Video exceeds the maximum allowed size of 80 MB.";
    }
    return null;
  }

  if (isImage) {
    if (file.size > PEGATTO_MAX_IMAGE_BYTES) {
      return "Image exceeds the maximum allowed size of 2 MB.";
    }
    return null;
  }

  return "Unsupported file type. Upload an image (JPG, PNG, WebP, GIF, SVG, AVIF) or video (MP4, WebM, MOV, MKV, AVI, M4V).";
}

/** Build multipart FormData for uploading Pegatto media with metadata. */
export function buildPegattoMediaUploadFormData(
  file: File,
  meta: PegattoMediaUploadMeta,
): FormData {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("alt", meta.alt.trim());
  if (meta.caption !== undefined) {
    formData.append("caption", meta.caption.trim());
  }
  if (meta.notes !== undefined) {
    formData.append("notes", meta.notes.trim());
  }
  if (meta.category !== undefined && meta.category !== null) {
    formData.append("category", String(meta.category));
  }
  return formData;
}

/** Build the media DELETE endpoint path, appending `?force=true` when forcing removal. */
export function buildPegattoDeleteMediaUrl(id: number, force = false): string {
  const base = `${PEGATTO_ADMIN_BASE}/media/${id}/`;
  return force ? `${base}?force=true` : base;
}

/** Serialize non-empty filter parameters into a URL query string without a leading `?`. */
export function buildPegattoQueryString(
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

function withQuery(path: string, params?: object): string {
  const qs = buildPegattoQueryString(
    params as Record<string, string | number | boolean | null | undefined> | undefined,
  );
  return qs ? `${path}?${qs}` : path;
}

type PegattoListTagType =
  | "PegattoCmsMedia"
  | "PegattoCmsAuthors"
  | "PegattoCmsCategories"
  | "PegattoCmsTags"
  | "PegattoCmsPosts"
  | "PegattoCmsLandingPages"
  | "PegattoCmsProductDemos"
  | "PegattoCmsNewsletter"
  | "PegattoCmsAssessmentTemplates"
  | "PegattoCmsAssessmentSubmissions"
  | "PegattoCmsEmailConfigs"
  | "PegattoCmsPages"
  | "PegattoCmsProductPages";

type PegattoSlugTagType = "PegattoCmsPages" | "PegattoCmsProductPages";

function listTags(tagType: PegattoListTagType, items?: { id: number }[]) {
  const base = [{ type: tagType, id: "LIST" as const }];
  if (!items) return base;
  return [...items.map((item) => ({ type: tagType, id: item.id })), ...base];
}

function slugListTags(tagType: PegattoSlugTagType, items?: { slug: string }[]) {
  const base = [{ type: tagType, id: "LIST" as const }];
  if (!items) return base;
  return [...items.map((item) => ({ type: tagType, id: item.slug })), ...base];
}

function slugPatchTags(
  tagType: PegattoSlugTagType,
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

function itemMutationTags(
  tagType: PegattoListTagType,
  error: unknown,
  id?: number,
  extra: PegattoListTagType[] = [],
) {
  if (error) return [];
  const tags: Array<{ type: PegattoListTagType; id: number | "LIST" } | PegattoListTagType> = [
    { type: tagType, id: "LIST" },
  ];
  if (id !== undefined) {
    tags.unshift({ type: tagType, id });
  }
  return [...tags, ...extra];
}

export const pegattoCmsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Media
    getPegattoMediaList: builder.query<
      PegattoPaginatedResponse<PegattoMediaItem>,
      PegattoMediaListParams | void
    >({
      query: (params) => withQuery(`${PEGATTO_ADMIN_BASE}/media/`, params ?? undefined),
      providesTags: (result) => listTags("PegattoCmsMedia", result?.results),
    }),
    getPegattoMedia: builder.query<PegattoMediaItem, number>({
      query: (id) => `${PEGATTO_ADMIN_BASE}/media/${id}/`,
      providesTags: (_result, _error, id) => [{ type: "PegattoCmsMedia", id }],
    }),
    uploadPegattoMedia: builder.mutation<
      PegattoMediaItem,
      FormData | ({ file: File } & PegattoMediaUploadMeta)
    >({
      query: (arg) => ({
        url: `${PEGATTO_ADMIN_BASE}/media/`,
        method: "POST",
        body:
          arg instanceof FormData
            ? arg
            : buildPegattoMediaUploadFormData(arg.file, {
                alt: arg.alt,
                caption: arg.caption,
                notes: arg.notes,
                category: arg.category,
              }),
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsMedia", error),
    }),
    updatePegattoMedia: builder.mutation<
      PegattoMediaItem,
      { id: number; body: PegattoMediaUpdatePayload }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/media/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsMedia", error, id, [
          "PegattoCmsAuthors",
          "PegattoCmsPosts",
          "PegattoCmsLandingPages",
          "PegattoCmsProductDemos",
          "PegattoCmsPages",
          "PegattoCmsProductPages",
        ]),
    }),
    deletePegattoMedia: builder.mutation<void, { id: number; force?: boolean }>({
      query: ({ id, force }) => ({
        url: buildPegattoDeleteMediaUrl(id, force),
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsMedia", error, id, [
          "PegattoCmsAuthors",
          "PegattoCmsPosts",
          "PegattoCmsLandingPages",
          "PegattoCmsProductDemos",
          "PegattoCmsPages",
          "PegattoCmsProductPages",
        ]),
    }),

    // Authors
    getPegattoAuthors: builder.query<PegattoAuthor[], void>({
      query: () => `${PEGATTO_ADMIN_BASE}/authors/`,
      providesTags: (result) => listTags("PegattoCmsAuthors", result),
    }),
    createPegattoAuthor: builder.mutation<PegattoAuthor, PegattoAuthorPayload>({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/authors/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsAuthors", error),
    }),
    updatePegattoAuthor: builder.mutation<
      PegattoAuthor,
      { id: number; body: Partial<PegattoAuthorPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/authors/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsAuthors", error, id, ["PegattoCmsPosts"]),
    }),
    deletePegattoAuthor: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/authors/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsAuthors", error, id, ["PegattoCmsPosts"]),
    }),

    // Categories
    getPegattoCategories: builder.query<PegattoCategory[], void>({
      query: () => `${PEGATTO_ADMIN_BASE}/categories/`,
      providesTags: (result) => listTags("PegattoCmsCategories", result),
    }),
    createPegattoCategory: builder.mutation<PegattoCategory, PegattoCategoryPayload>({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/categories/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsCategories", error),
    }),
    updatePegattoCategory: builder.mutation<
      PegattoCategory,
      { id: number; body: Partial<PegattoCategoryPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/categories/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsCategories", error, id, [
          "PegattoCmsPosts",
          "PegattoCmsMedia",
        ]),
    }),
    deletePegattoCategory: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/categories/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsCategories", error, id, [
          "PegattoCmsPosts",
          "PegattoCmsMedia",
        ]),
    }),

    // Tags
    getPegattoTags: builder.query<PegattoTag[], { search?: string } | void>({
      query: (params) => withQuery(`${PEGATTO_ADMIN_BASE}/tags/`, params ?? undefined),
      providesTags: (result) => listTags("PegattoCmsTags", result),
    }),
    createPegattoTag: builder.mutation<PegattoTag, PegattoTagPayload>({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/tags/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsTags", error),
    }),
    updatePegattoTag: builder.mutation<
      PegattoTag,
      { id: number; body: Partial<PegattoTagPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/tags/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsTags", error, id, [
          "PegattoCmsPosts",
          "PegattoCmsLandingPages",
        ]),
    }),
    deletePegattoTag: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/tags/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsTags", error, id, [
          "PegattoCmsPosts",
          "PegattoCmsLandingPages",
        ]),
    }),

    // Posts
    getPegattoPosts: builder.query<
      PegattoPaginatedResponse<PegattoPost>,
      PegattoPostListParams | void
    >({
      query: (params) => withQuery(`${PEGATTO_ADMIN_BASE}/posts/`, params ?? undefined),
      providesTags: (result) => listTags("PegattoCmsPosts", result?.results),
    }),
    getPegattoPost: builder.query<PegattoPost, number>({
      query: (id) => `${PEGATTO_ADMIN_BASE}/posts/${id}/`,
      providesTags: (_result, _error, id) => [{ type: "PegattoCmsPosts", id }],
    }),
    createPegattoPost: builder.mutation<PegattoPost, PegattoPostPayload>({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/posts/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        error
          ? []
          : [
              { type: "PegattoCmsPosts", id: "LIST" },
              { type: "PegattoCmsComments", id: "OVERVIEW" },
            ],
    }),
    updatePegattoPost: builder.mutation<
      PegattoPost,
      { id: number; body: Partial<PegattoPostPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/posts/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        error
          ? []
          : [
              { type: "PegattoCmsPosts", id },
              { type: "PegattoCmsPosts", id: "LIST" },
              { type: "PegattoCmsComments", id: "OVERVIEW" },
            ],
    }),
    deletePegattoPost: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/posts/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        error
          ? []
          : [
              { type: "PegattoCmsPosts", id },
              { type: "PegattoCmsPosts", id: "LIST" },
              { type: "PegattoCmsComments", id: "OVERVIEW" },
            ],
    }),

    // Landing Pages
    getPegattoLandingPages: builder.query<
      PegattoPaginatedResponse<PegattoLandingPage>,
      PegattoLandingPageListParams | void
    >({
      query: (params) =>
        withQuery(`${PEGATTO_ADMIN_BASE}/landing-pages/`, params ?? undefined),
      providesTags: (result) => listTags("PegattoCmsLandingPages", result?.results),
    }),
    getPegattoLandingPage: builder.query<PegattoLandingPage, number>({
      query: (id) => `${PEGATTO_ADMIN_BASE}/landing-pages/${id}/`,
      providesTags: (_result, _error, id) => [{ type: "PegattoCmsLandingPages", id }],
    }),
    createPegattoLandingPage: builder.mutation<
      PegattoLandingPage,
      PegattoLandingPagePayload
    >({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/landing-pages/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsLandingPages", error),
    }),
    updatePegattoLandingPage: builder.mutation<
      PegattoLandingPage,
      { id: number; body: Partial<PegattoLandingPagePayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/landing-pages/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsLandingPages", error, id),
    }),
    deletePegattoLandingPage: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/landing-pages/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsLandingPages", error, id),
    }),

    // Product Demos
    getPegattoProductDemos: builder.query<PegattoProductDemo[], void>({
      query: () => `${PEGATTO_ADMIN_BASE}/product-demos/`,
      providesTags: (result) => listTags("PegattoCmsProductDemos", result),
    }),
    createPegattoProductDemo: builder.mutation<
      PegattoProductDemo,
      PegattoProductDemoPayload
    >({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/product-demos/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsProductDemos", error),
    }),
    updatePegattoProductDemo: builder.mutation<
      PegattoProductDemo,
      { id: number; body: Partial<PegattoProductDemoPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/product-demos/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsProductDemos", error, id),
    }),
    deletePegattoProductDemo: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/product-demos/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsProductDemos", error, id),
    }),

    // Comments
    getPegattoCommentsOverview: builder.query<PegattoCommentOverviewItem[], void>({
      query: () => `${PEGATTO_ADMIN_BASE}/comments/overview/`,
      providesTags: [{ type: "PegattoCmsComments", id: "OVERVIEW" }],
    }),
    getPegattoPostCommentsThread: builder.query<PegattoAdminComment[], number>({
      query: (postId) => `${PEGATTO_ADMIN_BASE}/comments/thread/${postId}/`,
      providesTags: (_result, _error, postId) => [
        { type: "PegattoCmsComments", id: postId },
        { type: "PegattoCmsComments", id: "THREAD_LIST" },
      ],
    }),
    replyPegattoComment: builder.mutation<
      PegattoAdminComment,
      PegattoCommentReplyPayload
    >({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/comments/reply/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error, { post_id }) =>
        error
          ? []
          : [
              { type: "PegattoCmsComments", id: post_id },
              { type: "PegattoCmsComments", id: "OVERVIEW" },
            ],
    }),
    updatePegattoCommentStatus: builder.mutation<
      PegattoAdminComment,
      { id: number; status: PegattoCommentStatus }
    >({
      query: ({ id, status }) => ({
        url: `${PEGATTO_ADMIN_BASE}/comments/${id}/status/`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (_result, error) =>
        error
          ? []
          : [
              { type: "PegattoCmsComments", id: "OVERVIEW" },
              { type: "PegattoCmsComments", id: "THREAD_LIST" },
            ],
    }),
    deletePegattoComment: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/comments/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error) =>
        error
          ? []
          : [
              { type: "PegattoCmsComments", id: "OVERVIEW" },
              { type: "PegattoCmsComments", id: "THREAD_LIST" },
            ],
    }),

    // Newsletter Subscribers
    getPegattoNewsletterSubscribers: builder.query<
      PegattoPaginatedResponse<PegattoNewsletterSubscriber>,
      PegattoNewsletterListParams | void
    >({
      query: (params) =>
        withQuery(`${PEGATTO_ADMIN_BASE}/newsletter-subscribers/`, params ?? undefined),
      providesTags: (result) => listTags("PegattoCmsNewsletter", result?.results),
    }),
    createPegattoNewsletterSubscriber: builder.mutation<
      PegattoNewsletterSubscriber,
      PegattoNewsletterSubscriberPayload
    >({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/newsletter-subscribers/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsNewsletter", error),
    }),
    updatePegattoNewsletterSubscriber: builder.mutation<
      PegattoNewsletterSubscriber,
      { id: number; body: Partial<PegattoNewsletterSubscriberPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/newsletter-subscribers/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsNewsletter", error, id),
    }),
    deletePegattoNewsletterSubscriber: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/newsletter-subscribers/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsNewsletter", error, id),
    }),

    // Assessment Templates
    getPegattoAssessmentTemplates: builder.query<PegattoAssessmentTemplate[], void>({
      query: () => `${PEGATTO_ADMIN_BASE}/assessment-templates/`,
      providesTags: (result) => listTags("PegattoCmsAssessmentTemplates", result),
    }),
    createPegattoAssessmentTemplate: builder.mutation<
      PegattoAssessmentTemplate,
      PegattoAssessmentTemplatePayload
    >({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/assessment-templates/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsAssessmentTemplates", error),
    }),
    updatePegattoAssessmentTemplate: builder.mutation<
      PegattoAssessmentTemplate,
      { id: number; body: Partial<PegattoAssessmentTemplatePayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/assessment-templates/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsAssessmentTemplates", error, id),
    }),
    deletePegattoAssessmentTemplate: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/assessment-templates/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsAssessmentTemplates", error, id),
    }),

    // Assessment Submissions
    getPegattoAssessmentSubmissions: builder.query<
      PegattoPaginatedResponse<PegattoAssessmentSubmission>,
      PegattoAssessmentSubmissionListParams | void
    >({
      query: (params) =>
        withQuery(`${PEGATTO_ADMIN_BASE}/assessment-submissions/`, params ?? undefined),
      providesTags: (result) =>
        listTags("PegattoCmsAssessmentSubmissions", result?.results),
    }),
    getPegattoAssessmentSubmission: builder.query<PegattoAssessmentSubmission, number>({
      query: (id) => `${PEGATTO_ADMIN_BASE}/assessment-submissions/${id}/`,
      providesTags: (_result, _error, id) => [
        { type: "PegattoCmsAssessmentSubmissions", id },
      ],
    }),
    deletePegattoAssessmentSubmission: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/assessment-submissions/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsAssessmentSubmissions", error, id),
    }),

    // Email Configs
    getPegattoEmailConfigs: builder.query<PegattoEmailConfig[], void>({
      query: () => `${PEGATTO_ADMIN_BASE}/email-configs/`,
      providesTags: (result) => listTags("PegattoCmsEmailConfigs", result),
    }),
    createPegattoEmailConfig: builder.mutation<
      PegattoEmailConfig,
      PegattoEmailConfigPayload
    >({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/email-configs/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) =>
        itemMutationTags("PegattoCmsEmailConfigs", error),
    }),
    updatePegattoEmailConfig: builder.mutation<
      PegattoEmailConfig,
      { id: number; body: Partial<PegattoEmailConfigPayload> }
    >({
      query: ({ id, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/email-configs/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { id }) =>
        itemMutationTags("PegattoCmsEmailConfigs", error, id),
    }),
    deletePegattoEmailConfig: builder.mutation<void, number>({
      query: (id) => ({
        url: `${PEGATTO_ADMIN_BASE}/email-configs/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) =>
        itemMutationTags("PegattoCmsEmailConfigs", error, id),
    }),
    testPegattoEmailConfig: builder.mutation<
      PegattoTestEmailResult,
      { id: number; to: string }
    >({
      query: ({ id, to }) => ({
        url: `${PEGATTO_ADMIN_BASE}/email-configs/${id}/test/`,
        method: "POST",
        body: { to },
      }),
    }),

    // Email Settings
    getPegattoEmailSettings: builder.query<PegattoEmailSettings, void>({
      query: () => `${PEGATTO_ADMIN_BASE}/email-settings/`,
      providesTags: ["PegattoCmsEmailSettings"],
    }),
    updatePegattoEmailSettings: builder.mutation<
      PegattoEmailSettings,
      PegattoEmailSettingsPayload
    >({
      query: (body) => ({
        url: `${PEGATTO_ADMIN_BASE}/email-settings/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error) =>
        error ? [] : ["PegattoCmsEmailSettings"],
    }),

    // Schemas, Pages & Product Pages
    getPegattoSchemas: builder.query<PegattoAllSchemasResponse, void>({
      query: () => `${PEGATTO_ADMIN_BASE}/schemas/`,
      providesTags: ["PegattoCmsSchemas"],
    }),
    getPegattoPages: builder.query<PegattoPageSummary[], void>({
      query: () => `${PEGATTO_ADMIN_BASE}/pages/`,
      providesTags: (result) => slugListTags("PegattoCmsPages", result),
    }),
    getPegattoPage: builder.query<PegattoPageDetail, string>({
      query: (slug) => `${PEGATTO_ADMIN_BASE}/pages/${slug}/`,
      providesTags: (_result, _error, slug) => [
        { type: "PegattoCmsPages", id: slug },
      ],
    }),
    patchPegattoPage: builder.mutation<
      PegattoPageDetail,
      { slug: string; body: PegattoPatchDocumentPayload }
    >({
      query: ({ slug, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/pages/${slug}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { slug }) =>
        slugPatchTags("PegattoCmsPages", error, slug),
    }),
    getPegattoProductPages: builder.query<PegattoProductPageSummary[], void>({
      query: () => `${PEGATTO_ADMIN_BASE}/product-pages/`,
      providesTags: (result) => slugListTags("PegattoCmsProductPages", result),
    }),
    getPegattoProductPage: builder.query<PegattoProductPageDetail, string>({
      query: (slug) => `${PEGATTO_ADMIN_BASE}/product-pages/${slug}/`,
      providesTags: (_result, _error, slug) => [
        { type: "PegattoCmsProductPages", id: slug },
      ],
    }),
    patchPegattoProductPage: builder.mutation<
      PegattoProductPageDetail,
      { slug: string; body: PegattoPatchDocumentPayload }
    >({
      query: ({ slug, body }) => ({
        url: `${PEGATTO_ADMIN_BASE}/product-pages/${slug}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, error, { slug }) =>
        slugPatchTags("PegattoCmsProductPages", error, slug),
    }),
  }),
});

export const {
  useGetPegattoMediaListQuery,
  useGetPegattoMediaQuery,
  useUploadPegattoMediaMutation,
  useUpdatePegattoMediaMutation,
  useDeletePegattoMediaMutation,
  useGetPegattoAuthorsQuery,
  useCreatePegattoAuthorMutation,
  useUpdatePegattoAuthorMutation,
  useDeletePegattoAuthorMutation,
  useGetPegattoCategoriesQuery,
  useCreatePegattoCategoryMutation,
  useUpdatePegattoCategoryMutation,
  useDeletePegattoCategoryMutation,
  useGetPegattoTagsQuery,
  useCreatePegattoTagMutation,
  useUpdatePegattoTagMutation,
  useDeletePegattoTagMutation,
  useGetPegattoPostsQuery,
  useGetPegattoPostQuery,
  useCreatePegattoPostMutation,
  useUpdatePegattoPostMutation,
  useDeletePegattoPostMutation,
  useGetPegattoLandingPagesQuery,
  useGetPegattoLandingPageQuery,
  useCreatePegattoLandingPageMutation,
  useUpdatePegattoLandingPageMutation,
  useDeletePegattoLandingPageMutation,
  useGetPegattoProductDemosQuery,
  useCreatePegattoProductDemoMutation,
  useUpdatePegattoProductDemoMutation,
  useDeletePegattoProductDemoMutation,
  useGetPegattoCommentsOverviewQuery,
  useGetPegattoPostCommentsThreadQuery,
  useReplyPegattoCommentMutation,
  useUpdatePegattoCommentStatusMutation,
  useDeletePegattoCommentMutation,
  useGetPegattoNewsletterSubscribersQuery,
  useCreatePegattoNewsletterSubscriberMutation,
  useUpdatePegattoNewsletterSubscriberMutation,
  useDeletePegattoNewsletterSubscriberMutation,
  useGetPegattoAssessmentTemplatesQuery,
  useCreatePegattoAssessmentTemplateMutation,
  useUpdatePegattoAssessmentTemplateMutation,
  useDeletePegattoAssessmentTemplateMutation,
  useGetPegattoAssessmentSubmissionsQuery,
  useGetPegattoAssessmentSubmissionQuery,
  useDeletePegattoAssessmentSubmissionMutation,
  useGetPegattoEmailConfigsQuery,
  useCreatePegattoEmailConfigMutation,
  useUpdatePegattoEmailConfigMutation,
  useDeletePegattoEmailConfigMutation,
  useTestPegattoEmailConfigMutation,
  useGetPegattoEmailSettingsQuery,
  useUpdatePegattoEmailSettingsMutation,
  useGetPegattoSchemasQuery,
  useGetPegattoPagesQuery,
  useGetPegattoPageQuery,
  usePatchPegattoPageMutation,
  useGetPegattoProductPagesQuery,
  useGetPegattoProductPageQuery,
  usePatchPegattoProductPageMutation,
} = pegattoCmsApi;
