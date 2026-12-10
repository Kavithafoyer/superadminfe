import { toast } from 'sonner';
import { type PegattoRevalidationResult } from '@/service/api/pegattoCmsApi';

/** Convert a display title or name into a lowercase hyphenated URL slug matching backend format_slug. */
export function formatPegattoSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Format an ISO timestamp into a readable localized date/time string. */
export function formatPegattoDateTime(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) return '—';
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return isoTimestamp;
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
    if (rawValue && typeof rawValue === 'object' && !Array.isArray(rawValue)) {
      collectNestedFieldErrors(rawValue as Record<string, unknown>, fieldKey, target);
      continue;
    }
    const normalized = normalizeErrorEntry(rawValue);
    if (normalized) {
      target[fieldKey] = normalized;
    }
  }
}

/** Extract flattened DRF 400 field error messages (`field` or `nested.field` -> message). */
export function extractPegattoFieldErrors(error: unknown): Record<string, string> {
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

/** Emit the 3-state revalidation toast matching Foyertech CMS conventions. */
export function showPegattoRevalidationToast(
  response: unknown,
  baseSuccessMessage: string,
): void {
  const revalidation =
    response && typeof response === 'object' && 'revalidation' in response
      ? (response as { revalidation?: PegattoRevalidationResult }).revalidation
      : undefined;

  if (revalidation?.error) {
    toast.warning(
      `${baseSuccessMessage} Cache revalidation failed: ${revalidation.error}`,
    );
  } else if (revalidation?.triggered) {
    toast.success(`${baseSuccessMessage} Cache revalidated.`);
  } else {
    toast.success(baseSuccessMessage);
  }
}
