import { toast } from 'sonner';
import {
  type CmsRevalidationResult,
  type FoyertechBlogAuthorRole,
  type FoyertechBlogIndexNowResult,
} from '@/service/api/foyertechCmsApi';

export const FOYERTECH_SERVICE_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'ai-automation', label: 'AI & Intelligent Automation' },
  { value: 'custom-software-development', label: 'Custom Software Development' },
  { value: 'software-testing', label: 'Software Testing & QA' },
  { value: 'saas-product-engineering', label: 'SaaS & Product Engineering' },
  { value: 'data-analytics', label: 'Data Analytics & Business Intelligence' },
  { value: 'it-consulting', label: 'IT Consulting & Digital Transformation' },
];

export const FOYERTECH_PRODUCT_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'pegatto-crm', label: 'Pegatto Platform Suite' },
  { value: 'qintra', label: 'Qintra QA Platform' },
];

export const FOYERTECH_AUTHOR_ROLE_OPTIONS: ReadonlyArray<{
  value: FoyertechBlogAuthorRole;
  label: string;
}> = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'contributor', label: 'Contributor' },
];

const SERVICE_LABEL_MAP = new Map(
  FOYERTECH_SERVICE_OPTIONS.map((item) => [item.value, item.label]),
);
const PRODUCT_LABEL_MAP = new Map(
  FOYERTECH_PRODUCT_OPTIONS.map((item) => [item.value, item.label]),
);
const AUTHOR_ROLE_LABEL_MAP = new Map(
  FOYERTECH_AUTHOR_ROLE_OPTIONS.map((item) => [item.value, item.label]),
);

/** Resolve a Foyertech service slug to its display label, falling back to the raw slug. */
export function getFoyertechServiceLabel(slug: string): string {
  return SERVICE_LABEL_MAP.get(slug) ?? slug;
}

/** Resolve a Foyertech product slug to its display label, falling back to the raw slug. */
export function getFoyertechProductLabel(slug: string): string {
  return PRODUCT_LABEL_MAP.get(slug) ?? slug;
}

/** Resolve an author role enum value to its display label. */
export function getFoyertechAuthorRoleLabel(role: FoyertechBlogAuthorRole): string {
  return AUTHOR_ROLE_LABEL_MAP.get(role) ?? role;
}

/** Convert a display title or name into a lowercase hyphenated URL slug matching backend format_slug. */
export function formatBlogSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Format an ISO timestamp into a readable localized date/time string. */
export function formatBlogDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

/** Convert an ISO datetime string to an `<input type="datetime-local">` value in local time. */
export function isoToDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/** Convert an `<input type="datetime-local">` string back to an ISO string or null when empty. */
export function datetimeLocalToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function normalizeErrorEntry(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || null;
  }
  if (Array.isArray(value)) {
    const parts = value
      .map((item) => normalizeErrorEntry(item))
      .filter((item): item is string => Boolean(item));
    return parts.length > 0 ? parts.join(' ') : null;
  }
  return null;
}

function collectNestedFieldErrors(
  record: Record<string, unknown>,
  prefix: string,
  target: Record<string, string>,
): void {
  for (const [key, rawValue] of Object.entries(record)) {
    const fieldKey = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(rawValue)) {
      const stringParts: string[] = [];
      rawValue.forEach((item, index) => {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          collectNestedFieldErrors(
            item as Record<string, unknown>,
            `${fieldKey}.${index}`,
            target,
          );
        } else {
          const normalized = normalizeErrorEntry(item);
          if (normalized) stringParts.push(normalized);
        }
      });
      if (stringParts.length > 0) {
        target[fieldKey] = stringParts.join(' ');
      }
      continue;
    }
    if (rawValue && typeof rawValue === 'object') {
      collectNestedFieldErrors(rawValue as Record<string, unknown>, fieldKey, target);
      continue;
    }
    const normalized = normalizeErrorEntry(rawValue);
    if (normalized) {
      target[fieldKey] = normalized;
    }
  }
}

/** Extract flattened DRF 400 field error messages (`field`, `cta.*`, `faq_items.*`). */
export function extractBlogFieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') return {};
  const errObj = error as { status?: unknown; data?: unknown };
  if (errObj.status !== 400) return {};
  if (!errObj.data || typeof errObj.data !== 'object' || Array.isArray(errObj.data)) {
    return {};
  }
  const result: Record<string, string> = {};
  collectNestedFieldErrors(errObj.data as Record<string, unknown>, '', result);
  return result;
}

function summarizeHtmlErrorBody(html: string, status: unknown, fallback: string): string {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1]?.replace(/\s+/g, ' ').trim();
  const statusLabel =
    typeof status === 'number' || (typeof status === 'string' && status.trim())
      ? `HTTP ${String(status).trim()}`
      : '';
  const detail = [statusLabel, title].filter(Boolean).join(': ');
  return detail ? `${fallback} (${detail})` : fallback;
}

/** Extract a human-readable error message from RTK Query / DRF error payloads. */
export function getFoyertechBlogApiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  const status = 'status' in error ? (error as { status?: unknown }).status : undefined;
  if ('data' in error && error.data !== undefined && error.data !== null) {
    if (typeof error.data === 'string' && error.data.trim()) {
      const trimmed = error.data.trim();
      if (/^<!doctype\s+html|^<html[\s>]/i.test(trimmed)) {
        return summarizeHtmlErrorBody(trimmed, status, fallback);
      }
      return trimmed;
    }
    if (typeof error.data === 'object' && !Array.isArray(error.data)) {
      const data = error.data as Record<string, unknown>;
      for (const key of ['detail', 'message', 'error', 'non_field_errors']) {
        const normalized = normalizeErrorEntry(data[key]);
        if (normalized) return normalized;
      }
      for (const value of Object.values(data)) {
        const normalized = normalizeErrorEntry(value);
        if (normalized) return normalized;
      }
    }
  }
  if ('message' in error && typeof (error as { message?: unknown }).message === 'string') {
    const msg = (error as { message: string }).message.trim();
    if (msg) return msg;
  }
  return fallback;
}

/** Apply DRF 400 field errors inline or fall back to form error + toast notification. */
export function applyBlogFormMutationError(
  error: unknown,
  fallbackMessage: string,
  setFieldErrors: (errors: Record<string, string>) => void,
  setFormError: (message: string | null) => void,
): void {
  const extracted = extractBlogFieldErrors(error);
  if (Object.keys(extracted).length > 0) {
    setFieldErrors(extracted);
    if (extracted.non_field_errors || extracted.detail) {
      setFormError(extracted.non_field_errors ?? extracted.detail);
    }
    return;
  }
  const message = getFoyertechBlogApiErrorMessage(error, fallbackMessage);
  setFormError(message);
  toast.error(message);
}

/** Emit 3-state cache revalidation toast and optional IndexNow warning from a blog mutation response. */
export function showBlogRevalidationToast(
  response: unknown,
  baseSuccessMessage: string,
): void {
  const record =
    response && typeof response === 'object'
      ? (response as {
          revalidation?: CmsRevalidationResult;
          indexnow?: FoyertechBlogIndexNowResult;
        })
      : undefined;

  const revalidation = record?.revalidation;
  const indexnow = record?.indexnow;

  if (revalidation?.error) {
    toast.warning(`${baseSuccessMessage} Cache revalidation failed: ${revalidation.error}`);
  } else if (revalidation?.triggered) {
    toast.success(`${baseSuccessMessage} Cache revalidated.`);
  } else {
    toast.success(baseSuccessMessage);
  }

  const indexNowError = typeof indexnow?.error === 'string' ? indexnow.error.trim() : '';
  if (indexNowError) {
    toast.warning(`IndexNow ping failed: ${indexNowError}`);
  }
}

/** Strip HTML tags and collapse whitespace to count plain-text words in article content. */
export function countPlainWordsFromHtml(html: string): number {
  if (!html) return 0;
  const plainText = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plainText) return 0;
  return plainText.split(' ').length;
}
