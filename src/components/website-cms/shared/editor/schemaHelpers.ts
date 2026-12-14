import type { CmsFieldDef, CmsTabDef } from '@/service/api/foyertechCmsApi';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cloneDefaultValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(cloneDefaultValue);
  }
  if (isPlainRecord(value)) {
    const copy: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      copy[key] = cloneDefaultValue(val);
    }
    return copy;
  }
  return value;
}

/** Return top-level content keys owned by a schema tab. */
export function getTabTopLevelKeys(tab: CmsTabDef): string[] {
  if (tab.nested === false) {
    return tab.fields.map((field) => field.name);
  }
  return [tab.name];
}

/** Count error entries matching any top-level key in the tab (exact, `.`, or `[` prefix). */
export function getTabSectionErrorCount(
  tab: CmsTabDef,
  errors: Record<string, string[]>,
): number {
  const topKeys = getTabTopLevelKeys(tab);
  let count = 0;

  for (const [errorKey, messages] of Object.entries(errors)) {
    if (!Array.isArray(messages) || messages.length === 0) continue;
    const matchesTab = topKeys.some(
      (key) =>
        errorKey === key ||
        errorKey.startsWith(`${key}.`) ||
        errorKey.startsWith(`${key}[`),
    );
    if (matchesTab) {
      count += 1;
    }
  }

  return count;
}

/** Build the initial default value for a schema field definition. */
export function createDefaultValueForField(field: CmsFieldDef): unknown {
  const explicitDefault = field.defaultValue ?? field.default;
  if (explicitDefault !== undefined) {
    return cloneDefaultValue(explicitDefault);
  }

  switch (field.type) {
    case 'text':
    case 'textarea':
    case 'hex_color':
    case 'select':
      return '';
    case 'number':
    case 'media':
      return null;
    case 'checkbox':
      return false;
    case 'group':
      return createDefaultArrayItem(field.fields ?? []);
    case 'array':
      return [];
    default:
      return '';
  }
}

/** Build a new default item object for an array/group field from its child field definitions. */
export function createDefaultArrayItem(fields: CmsFieldDef[]): Record<string, unknown> {
  const item: Record<string, unknown> = {};
  for (const field of fields) {
    item[field.name] = createDefaultValueForField(field);
  }
  return item;
}

/** Determine character counter visual state relative to a field's maxLength. */
export function getCharCountState(
  length: number,
  maxLength: number,
): 'normal' | 'warn' | 'over' {
  if (length > maxLength) {
    return 'over';
  }
  if (length >= maxLength * 0.85) {
    return 'warn';
  }
  return 'normal';
}

/** Extract only dirty top-level keys from the current content draft for a PATCH payload. */
export function buildDirtyPatchContent(
  draft: Record<string, unknown>,
  dirtyKeys: Set<string>,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const key of dirtyKeys) {
    if (Object.prototype.hasOwnProperty.call(draft, key)) {
      patch[key] = draft[key];
    }
  }
  return patch;
}

function normalizeErrorMessages(value: unknown): string[] {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }
  if (Array.isArray(value)) {
    return value
      .flatMap((entry) => normalizeErrorMessages(entry))
      .filter((msg) => msg.length > 0);
  }
  return [];
}

function collectNestedErrors(
  obj: Record<string, unknown>,
  prefix: string,
  target: Record<string, string[]>,
): void {
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (isPlainRecord(val)) {
      collectNestedErrors(val, fullKey, target);
    } else {
      const normalized = normalizeErrorMessages(val);
      if (normalized.length > 0) {
        target[fullKey] = normalized;
      }
    }
  }
}

/** Extract normalized field-level errors (`path -> string[]`) from an RTK Query / Django 400 error. */
export function extractFieldErrors(apiError: unknown): Record<string, string[]> {
  if (!isPlainRecord(apiError) || !isPlainRecord(apiError.data)) {
    return {};
  }

  const data = apiError.data;
  const extracted: Record<string, string[]> = {};

  if (isPlainRecord(data.content)) {
    collectNestedErrors(data.content, '', extracted);
  } else if (data.content !== undefined) {
    const contentMessages = normalizeErrorMessages(data.content);
    if (contentMessages.length > 0) {
      extracted.content = contentMessages;
    }
  }

  for (const [key, val] of Object.entries(data)) {
    if (key === 'content' || key === 'detail') continue;
    const normalized = normalizeErrorMessages(val);
    if (normalized.length > 0) {
      extracted[key] = normalized;
    }
  }

  return extracted;
}
