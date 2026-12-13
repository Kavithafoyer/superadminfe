# Foyertech CMS Frontend (`superadminfe`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the dedicated **Foyertech Website CMS** admin screens inside `superadminfe` (Pages, Services, Industries, Site Settings, R2 Media Library, and Email Configs + Test Email) powered by `superadminbackend/foyertech_cms/` admin APIs.

**Architecture:** All Foyertech CMS UI lives inside isolated folders (`src/app/(authenticated)/website-cms/foyertech/`, `src/components/website-cms/foyertech/`, `src/service/api/foyertechCmsApi.ts`), touching only `src/service/baseApi.ts` (cache tags) and `src/components/layout/Navigation.tsx` (sidebar links). A single schema-driven tabbed editor (`SchemaDocumentEditor` + `FieldRenderer`) driven by `GET /admin/schemas/` handles all 9 global pages, 6 services, and 6 industries using existing shadcn/ui `base-nova` (`@base-ui/react`) primitives and semantic Tailwind v4 theme tokens from `src/index.css`.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4, shadcn/ui (`base-nova` / `@base-ui/react`), `lucide-react`, `sonner`, Redux Toolkit / RTK Query (`baseApi`), Vitest + `@testing-library/react`.

**Spec:** `D:\Abdul\CORE\foyertech-website\GIT\superadminfe\docs\superpowers\specs\2026-12-08-foyertech-cms-frontend-design.md`

## Global Constraints

- Only touch two existing files outside Foyertech CMS folders: `src/service/baseApi.ts` (`tagTypes`) and `src/components/layout/Navigation.tsx` (`Website CMS → Foyertech Website` menu group).
- Never modify any existing primitive in `src/components/ui/*` or any other Superadmin module.
- Never hardcode light-only hex colors (`#ffffff`, `#0f172a`, `#4f46e5`) in CMS components — always use semantic Tailwind classes (`bg-card`, `bg-muted`, `bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-primary-foreground`, `text-destructive`).
- Use `font-mono` (`JetBrains Mono`) for slugs, hex values, and character counters.
- Upload file size limit: 50 MB (`50 * 1024 * 1024` bytes) enforced client-side before sending `FormData`.
- Never send `password` when blank on `EmailConfig` edits; never expect `password` or `password_encrypted` in API responses (`has_password: boolean` only).
- Pages, Services, and Industries are update-only (no create/delete UI); `PATCH` sends ONLY dirty top-level section keys (plus `title` if changed).

## Review Focus

1. `nested: false` tabs (e.g., Services/Industries `Hero & Theme` tab with top-level keys `theme` and `hero`) must read/write top-level keys and send `PATCH { content: { theme: ... } }` without wiping untouched tabs (pinned in Tasks 4 & 5).
2. Media `DELETE` returning `409 Conflict` with `referenced_by` must open a confirmation dialog listing every referencing slug and retry with `force: true` on confirm (pinned in Task 6).
3. Editing an `EmailConfig` without typing a new password must omit `password` from the request body so saved encrypted credentials stay intact (pinned in Task 6).
4. Uploading a file > 50 MB or missing `alt` text must be blocked client-side with a clear error message before calling `uploadMedia` (pinned in Tasks 3 & 6).
5. Picking or uploading a new media asset inside `SchemaDocumentEditor` must immediately update the inline preview via local `mediaMap` while storing only the integer `media.id` in draft `content` (pinned in Tasks 3 & 5).

---

## File Structure

- Modify: `src/service/baseApi.ts:70-118` — register 6 `FoyertechCms*` `tagTypes`
- Modify: `src/components/layout/Navigation.tsx:1-614` — add `Website CMS → Foyertech Website` section
- Create: `src/service/api/foyertechCmsApi.ts` + `src/service/api/__tests__/foyertechCmsApi.test.ts`
- Create: `src/components/website-cms/foyertech/CmsPageHeader.tsx`
- Create: `src/components/website-cms/foyertech/DocumentListScreen.tsx` + `__tests__/DocumentListScreen.test.tsx`
- Create: `src/components/website-cms/foyertech/media/MediaPickerField.tsx`, `MediaPickerModal.tsx`, `MediaLibraryScreen.tsx` + `media/__tests__/MediaPicker.test.tsx`, `media/__tests__/MediaLibraryScreen.test.tsx`
- Create: `src/components/website-cms/foyertech/editor/schemaHelpers.ts`, `FieldRenderer.tsx`, `SchemaDocumentEditor.tsx` + `editor/__tests__/FieldRenderer.test.tsx`, `editor/__tests__/SchemaDocumentEditor.test.tsx`
- Create: `src/components/website-cms/foyertech/email/EmailConfigsScreen.tsx`, `EmailConfigDrawer.tsx`, `TestEmailDialog.tsx` + `email/__tests__/EmailConfigsScreen.test.tsx`
- Create: `src/app/(authenticated)/website-cms/foyertech/{pages/page.tsx, pages/[slug]/page.tsx, services/page.tsx, services/[slug]/page.tsx, industries/page.tsx, industries/[slug]/page.tsx, site-settings/page.tsx, media/page.tsx, email-configs/page.tsx}`

---

### Task 1: RTK Query API Slice & Types (`foyertechCmsApi.ts` + `baseApi.ts`)

**Files:**
- Modify: `src/service/baseApi.ts:70-118`
- Create: `src/service/api/foyertechCmsApi.ts`
- Test: `src/service/api/__tests__/foyertechCmsApi.test.ts`

**Interfaces:**
- Produces in `src/service/api/foyertechCmsApi.ts`:
  - Constants: `FOYERTECH_MAX_UPLOAD_BYTES = 50 * 1024 * 1024`
  - Types matching `superadminbackend/foyertech_cms/{serializers.py, views.py, schemas/base.py}`:
    - `CmsFieldType = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'hex_color' | 'media' | 'group' | 'array'`
    - `CmsSelectOption = { label: string; value: string }`
    - `CmsFieldDef`, `CmsTabDef`, `CmsDocumentSchema`, `CmsAllSchemasResponse`
    - `CmsMediaRef` (`id`, `url`, `alt`, `filename`, `mimeType`, `filesize`, `width`, `height`)
    - `CmsMediaItem` (`id`, `alt`, `filename`, `r2_key`, `url`, `mime_type`, `filesize`, `width`, `height`, `created_at`, `updated_at`, optional `referenced_by`)
    - `CmsMediaListResponse` (`count`, `next`, `previous`, `results: CmsMediaItem[]`)
    - `CmsMediaReference` (`type: 'page' | 'service' | 'industry'`, `slug: string`, `tags: string[]`)
    - `CmsRevalidationResult` (`triggered: boolean`, `tags: string[]`, `error: string | null`)
    - `CmsDocumentSummary` (`id`, `slug`, `title`, `display_order?`, `updated_at`, `updated_by`)
    - `CmsDocumentDetail` (`id`, `slug`, `title`, `display_order?`, `content: Record<string, unknown>`, `resolved_media: Record<string, CmsMediaRef>`, `updated_at`, `updated_by`, `revalidation?: CmsRevalidationResult`)
    - `CmsEmailPurpose = 'default' | 'notifications' | 'newsletters' | 'careers' | 'other'`
    - `CmsEmailConfig` (`id`, `name`, `purpose`, `is_active`, `is_default`, `host`, `port`, `secure`, `user`, `has_password`, `from_name`, `from_email`, `reply_to`, `created_at`, `updated_at`)
    - `CmsEmailConfigPayload` (all editable fields + optional `password?: string`)
    - `CmsTestEmailResult` (`ok: boolean`, `error: string | null`)
  - Exported RTK Query hooks from `foyertechCmsApi = baseApi.injectEndpoints(...)`:
    - `useGetFoyertechSchemasQuery` (`GET foyertech-cms/admin/schemas/`)
    - `useGetFoyertechPagesQuery`, `useGetFoyertechPageQuery`, `usePatchFoyertechPageMutation`
    - `useGetFoyertechServicesQuery`, `useGetFoyertechServiceQuery`, `usePatchFoyertechServiceMutation`
    - `useGetFoyertechIndustriesQuery`, `useGetFoyertechIndustryQuery`, `usePatchFoyertechIndustryMutation`
    - `useGetFoyertechMediaListQuery` (`?page=&page_size=&search=&mime_type=`), `useGetFoyertechMediaQuery`, `useUploadFoyertechMediaMutation` (`POST` with `FormData`), `useUpdateFoyertechMediaAltMutation` (`PATCH`), `useDeleteFoyertechMediaMutation` (`DELETE`, appends `?force=true` when `force: true`)
    - `useGetFoyertechEmailConfigsQuery`, `useCreateFoyertechEmailConfigMutation`, `useUpdateFoyertechEmailConfigMutation` (`PATCH`), `useDeleteFoyertechEmailConfigMutation`, `useTestFoyertechEmailConfigMutation` (`POST .../test/`)
  - Helper `buildMediaUploadFormData(file: File, alt: string): FormData` and `buildDeleteMediaUrl(id: number, force?: boolean): string` (pure helpers for crisp unit testing).

- [ ] **Step 1: Write failing unit tests in `src/service/api/__tests__/foyertechCmsApi.test.ts`**
  - Verify `baseApi` contains all 6 `FoyertechCms*` tagTypes.
  - Verify `foyertechCmsApi.endpoints` exposes all 20 endpoints.
  - Verify `buildMediaUploadFormData` appends `file` and trimmed `alt`.
  - Verify `buildDeleteMediaUrl(7, false)` -> `'foyertech-cms/admin/media/7/'` and `buildDeleteMediaUrl(7, true)` -> `'foyertech-cms/admin/media/7/?force=true'`.
  - Verify `FOYERTECH_MAX_UPLOAD_BYTES === 50 * 1024 * 1024`.

- [ ] **Step 2: Run test to verify RED**
  Run: `npx vitest run src/service/api/__tests__/foyertechCmsApi.test.ts`
  Expected: FAIL (`Cannot find module '../foyertechCmsApi'`).

- [ ] **Step 3: Update `src/service/baseApi.ts` and implement `src/service/api/foyertechCmsApi.ts`**
  - Add the 6 `FoyertechCms*` tags to `baseApi.ts`.
  - Implement `foyertechCmsApi.ts` with proper `providesTags` / `invalidatesTags` (e.g. `deleteMedia` invalidates `FoyertechCmsMedia` and pages/services/industries lists; `create/update/deleteEmailConfig` invalidates `FoyertechCmsEmailConfigs`).

- [ ] **Step 4: Run test to verify GREEN**
  Run: `npx vitest run src/service/api/__tests__/foyertechCmsApi.test.ts`
  Expected: PASS (all tests green).

- [ ] **Step 5: Commit**
  `git add src/service/baseApi.ts src/service/api/foyertechCmsApi.ts src/service/api/__tests__/foyertechCmsApi.test.ts && git commit -m "feat(foyertech-cms): add RTK Query API slice and cache tags"`

---

### Task 2: Sidebar Navigation, Page Header & Document List Screen

**Files:**
- Modify: `src/components/layout/Navigation.tsx:8-614`
- Create: `src/components/website-cms/foyertech/CmsPageHeader.tsx`
- Create: `src/components/website-cms/foyertech/DocumentListScreen.tsx`
- Test: `src/components/website-cms/foyertech/__tests__/DocumentListScreen.test.tsx`

**Interfaces:**
- Consumes: `foyertechCmsApi` (`useGetFoyertechPagesQuery`, `useGetFoyertechServicesQuery`, `useGetFoyertechIndustriesQuery`), `src/components/ui/{card, badge, button, skeleton, breadcrumb}`
- Produces:
  - `Navigation.tsx`: new `Website CMS` section in `getMenuGroups()` with collapsible `Foyertech Website` item (`icon: Globe`, `path: '/website-cms/foyertech/pages'`) and 6 `subItems`: `Pages` (`/website-cms/foyertech/pages`), `Services` (`/website-cms/foyertech/services`), `Industries` (`/website-cms/foyertech/industries`), `Site Settings` (`/website-cms/foyertech/site-settings`), `Media Library` (`/website-cms/foyertech/media`), `Email Configs` (`/website-cms/foyertech/email-configs`).
  - `CmsPageHeader`: props `{ title: string; description?: string; breadcrumbs: Array<{ label: string; href?: string }>; badge?: string; actions?: React.ReactNode }`.
  - `DocumentListScreen`: props `{ kind: 'pages' | 'services' | 'industries' }`:
    - When `kind === 'pages'`: fetches `useGetFoyertechPagesQuery()`, filters out `slug === 'site-settings'` (which has its own sidebar link), links cards to `/website-cms/foyertech/pages/${slug}`.
    - When `kind === 'services'`: fetches `useGetFoyertechServicesQuery()`, displays `#${display_order}` badge and `/services/${slug}` chip, links to `/website-cms/foyertech/services/${slug}`.
    - When `kind === 'industries'`: fetches `useGetFoyertechIndustriesQuery()`, displays `#${display_order}` badge and `/industries/${slug}` chip, links to `/website-cms/foyertech/industries/${slug}`.
    - Renders `Skeleton` cards while loading and an error card with Retry button on failure.

- [ ] **Step 1: Write failing tests in `src/components/website-cms/foyertech/__tests__/DocumentListScreen.test.tsx`**
  - Verify `getMenuGroups()` includes `'Website CMS'` with `'Foyertech Website'` and all 6 sub-routes.
  - Verify `DocumentListScreen kind="pages"` renders global pages and excludes `site-settings`.
  - Verify `DocumentListScreen kind="services"` renders items sorted by `display_order` with `/services/<slug>` chips.
  - Verify loading skeleton state and error retry button call `refetch()`.

- [ ] **Step 2: Run test to verify RED**
  Run: `npx vitest run src/components/website-cms/foyertech/__tests__/DocumentListScreen.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Update `Navigation.tsx` and implement `CmsPageHeader.tsx` & `DocumentListScreen.tsx`**
  - Use only semantic Tailwind tokens (`bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`) and `font-mono` for slugs.

- [ ] **Step 4: Run test to verify GREEN**
  Run: `npx vitest run src/components/website-cms/foyertech/__tests__/DocumentListScreen.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/components/layout/Navigation.tsx src/components/website-cms/foyertech/CmsPageHeader.tsx src/components/website-cms/foyertech/DocumentListScreen.tsx src/components/website-cms/foyertech/__tests__/DocumentListScreen.test.tsx && git commit -m "feat(foyertech-cms): add Website CMS sidebar navigation and document list screen"`

---

### Task 3: Media Picker Field & Modal (`MediaPickerField.tsx` + `MediaPickerModal.tsx`)

**Files:**
- Create: `src/components/website-cms/foyertech/media/MediaPickerField.tsx`
- Create: `src/components/website-cms/foyertech/media/MediaPickerModal.tsx`
- Test: `src/components/website-cms/foyertech/media/__tests__/MediaPicker.test.tsx`

**Interfaces:**
- Consumes: `foyertechCmsApi` (`useGetFoyertechMediaListQuery`, `useUploadFoyertechMediaMutation`, `FOYERTECH_MAX_UPLOAD_BYTES`, `CmsMediaRef`, `CmsMediaItem`), `src/components/ui/{dialog, button, input, label, badge, skeleton}`, `useDebounce` (`@/hooks/use-debounce`)
- Produces:
  - `MediaPickerField`: props `{ label: string; value: number | null; media?: CmsMediaRef | null; required?: boolean; error?: string; onChange: (mediaId: number | null, mediaRef?: CmsMediaRef) => void }`:
    - Displays image thumbnail (`<img>`) or video badge (`Film` icon) + filename + alt + dimensions/size when `media` is present, or empty placeholder prompt when null.
    - Buttons: `Choose / Upload` (opens `MediaPickerModal`) and `Remove` (when `value !== null`, calls `onChange(null)`).
  - `MediaPickerModal`: props `{ open: boolean; onOpenChange: (open: boolean) => void; selectedId: number | null; onSelect: (media: CmsMediaRef) => void }`:
    - Tabbed or dual-mode modal: **Browse R2 Library** (search, MIME filter `All | Images | Videos`, paginated grid, click card to select) + **Upload New** (file input, required `alt`, enforces `file.size <= FOYERTECH_MAX_UPLOAD_BYTES` client-side with clear inline error before calling `uploadMedia`, auto-selects uploaded item on success and closes modal).
    - Helper `toMediaRef(item: CmsMediaItem): CmsMediaRef`.

- [ ] **Step 1: Write failing tests in `src/components/website-cms/foyertech/media/__tests__/MediaPicker.test.tsx`**
  - Verify `MediaPickerField` renders thumbnail + filename when `media` is supplied and calls `onChange(null)` on `Remove`.
  - Verify selecting an item in `MediaPickerModal` invokes `onSelect` with normalized `CmsMediaRef` (camelCase `mimeType`).
  - Verify uploading a file > 50 MB or blank `alt` shows inline validation error and does NOT call `uploadMedia`.
  - Verify valid upload calls `uploadMedia` with `FormData` and invokes `onSelect` with the returned asset.

- [ ] **Step 2: Run test to verify RED**
  Run: `npx vitest run src/components/website-cms/foyertech/media/__tests__/MediaPicker.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `MediaPickerModal.tsx` and `MediaPickerField.tsx`**
  - Use `@/components/ui/dialog` (`@base-ui/react` `open`/`onOpenChange`), semantic Tailwind classes, and `sonner` toasts.

- [ ] **Step 4: Run test to verify GREEN**
  Run: `npx vitest run src/components/website-cms/foyertech/media/__tests__/MediaPicker.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/components/website-cms/foyertech/media/MediaPickerField.tsx src/components/website-cms/foyertech/media/MediaPickerModal.tsx src/components/website-cms/foyertech/media/__tests__/MediaPicker.test.tsx && git commit -m "feat(foyertech-cms): add inline media picker field and R2 upload modal"`

---

### Task 4: Schema Helpers & Recursive Field Renderer (`schemaHelpers.ts` + `FieldRenderer.tsx`)

**Files:**
- Create: `src/components/website-cms/foyertech/editor/schemaHelpers.ts`
- Create: `src/components/website-cms/foyertech/editor/FieldRenderer.tsx`
- Test: `src/components/website-cms/foyertech/editor/__tests__/FieldRenderer.test.tsx`

**Interfaces:**
- Consumes: `CmsFieldDef`, `CmsTabDef`, `CmsMediaRef` (Task 1), `MediaPickerField` (Task 3), `src/components/ui/{input, textarea, label, checkbox, select, button, card, badge}`
- Produces:
  - `schemaHelpers.ts`:
    - `getTabTopLevelKeys(tab: CmsTabDef): string[]` (if `tab.nested === false`, returns `tab.fields.map(f => f.name)`; else `[tab.name]`)
    - `getTabSectionErrorCount(tab: CmsTabDef, errors: Record<string, string[]>): number`
    - `createDefaultValueForField(field: CmsFieldDef): unknown` & `createDefaultArrayItem(fields: CmsFieldDef[]): Record<string, unknown>`
    - `getCharCountState(length: number, maxLength: number): 'normal' | 'warn' | 'over'` (`over` if `> maxLength`, `warn` if `>= maxLength * 0.85`)
    - `buildDirtyPatchContent(draft: Record<string, unknown>, dirtyKeys: Set<string>): Record<string, unknown>`
    - `extractFieldErrors(apiError: unknown): Record<string, string[]>` (parses Django `400` `{ content: { "hero.headline": ["..."] } }` into a flat map)
  - `FieldRenderer`: props `{ field: CmsFieldDef; path: string; value: unknown; mediaMap: Record<string, CmsMediaRef>; errors: Record<string, string[]>; onChange: (nextValue: unknown) => void; onMediaResolved: (media: CmsMediaRef) => void }`:
    - Handles all 9 types:
      - `text`: `Input` + live `font-mono` character counter when `field.maxLength` set
      - `textarea`: `Textarea` + live `font-mono` character counter when `field.maxLength` set
      - `number`: numeric `Input` (respects `min`/`max`)
      - `checkbox`: `Checkbox` + `Label`
      - `select`: shadcn `Select` (`SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`) using `field.options`
      - `hex_color`: native `<input type="color">` swatch synced with `font-mono` `#RRGGBB` `Input`
      - `media`: `MediaPickerField` resolving `mediaMap[String(value)]`, calling `onMediaResolved` + `onChange(id)`
      - `group`: semantic `Card`/section box rendering nested `field.fields` (2-col grid for simple fields, full-width for textarea/media/group/array; shows helper banner when `field.callout_triplet` is true)
      - `array`: repeatable collapsible cards with index badge, summary label, Move Up (`↑`), Move Down (`↓`), Remove (disabled at `minRows` if desired or shows hint), and `+ Add` button (disabled when `maxRows` reached)
    - Displays `errors[path]` in `text-destructive` below the field.

- [ ] **Step 1: Write failing tests in `src/components/website-cms/foyertech/editor/__tests__/FieldRenderer.test.tsx`**
  - Verify `getTabTopLevelKeys` handles both `nested: true` (`['hero']`) and `nested: false` (`['theme', 'hero']`).
  - Verify `buildDirtyPatchContent` includes ONLY dirty top-level keys.
  - Verify `extractFieldErrors` parses Django `400` `{ data: { content: { 'hero.headline': ['Too long'] } } }`.
  - Verify `FieldRenderer` renders live character counter (`normal`/`warn`/`over`), syncs `hex_color` text input, renders inline error for `path`, and adds/reorders/removes `array` items while disabling `+ Add` at `maxRows`.

- [ ] **Step 2: Run test to verify RED**
  Run: `npx vitest run src/components/website-cms/foyertech/editor/__tests__/FieldRenderer.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `schemaHelpers.ts` and `FieldRenderer.tsx`**

- [ ] **Step 4: Run test to verify GREEN**
  Run: `npx vitest run src/components/website-cms/foyertech/editor/__tests__/FieldRenderer.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/components/website-cms/foyertech/editor/schemaHelpers.ts src/components/website-cms/foyertech/editor/FieldRenderer.tsx src/components/website-cms/foyertech/editor/__tests__/FieldRenderer.test.tsx && git commit -m "feat(foyertech-cms): add schema helpers and recursive field renderer"`

---

### Task 5: Schema Document Editor (`SchemaDocumentEditor.tsx`)

**Files:**
- Create: `src/components/website-cms/foyertech/editor/SchemaDocumentEditor.tsx`
- Test: `src/components/website-cms/foyertech/editor/__tests__/SchemaDocumentEditor.test.tsx`

**Interfaces:**
- Consumes: `foyertechCmsApi` (`useGetFoyertechSchemasQuery`, `useGetFoyertechPageQuery`, `usePatchFoyertechPageMutation`, `useGetFoyertechServiceQuery`, `usePatchFoyertechServiceMutation`, `useGetFoyertechIndustryQuery`, `usePatchFoyertechIndustryMutation`), `CmsPageHeader`, `FieldRenderer`, `schemaHelpers`, `src/components/ui/{tabs, button, badge, card, input, skeleton}`, `sonner` (`toast`)
- Produces:
  - `SchemaDocumentEditor`: props `{ kind: 'page' | 'service' | 'industry'; slug: string; backHref?: string }`:
    - Loads schema (`schemas.pages[slug]` | `schemas.service` | `schemas.industry`) + document detail.
    - Hydrates `draftContent`, `draftTitle`, and `mediaMap` from server response; resets on `Discard`.
    - Tracks `dirtyKeys: Set<string>` (top-level keys modified in `content`) and `titleDirty: boolean` (editable `title` input shown for `service`/`industry`).
    - Renders sticky top bar (`Back` link when `backHref` set, document title, `font-mono` slug `Badge`, `Unsaved changes` badge when dirty, `Discard`, `Save Changes` disabled when clean or saving).
    - Renders `Tabs` (`TabsList` + `TabsTrigger` with red error dot/count badge when a tab has validation errors + `TabsContent`).
    - For `tab.nested !== false`: renders `tab.fields` reading/writing under `draftContent[tab.name]` and marks `tab.name` dirty.
    - For `tab.nested === false`: renders each top-level `field` in `tab.fields` reading/writing `draftContent[field.name]` and marks `field.name` dirty.
    - On Save: calls `patch*({ slug, body })` sending ONLY dirty `content` keys (plus `title` if `titleDirty`).
      - On 200: clears `dirtyKeys` + `fieldErrors`, updates local state from response, and shows `toast.success` (if `revalidation.triggered` -> `"Saved & cache revalidated"`; if `revalidation.error` -> `toast.warning("Saved, but cache revalidation failed: ...")`; else `"Changes saved"`).
      - On 400: populates `fieldErrors` via `extractFieldErrors`, switches to the first tab containing an error if current tab has none, and shows `toast.error("Please fix validation errors")`.

- [ ] **Step 1: Write failing tests in `src/components/website-cms/foyertech/editor/__tests__/SchemaDocumentEditor.test.tsx`**
  - Verify `nested: false` tab (Services `Hero & Theme`) edits `theme.accent` and sends `PATCH { content: { theme: { accent: '#112233' } } }` without including untouched `hero` or `faq` sections.
  - Verify `Discard` restores original server values and disables `Save Changes`.
  - Verify picking a new media item updates `mediaMap` immediately and submits the integer ID in `PATCH`.
  - Verify Django `400` validation error renders inline error message under the field and displays error indicator on its tab.
  - Verify `200 OK` with `revalidation: { triggered: false, error: 'timeout' }` clears dirty state and calls `toast.warning` (does not claim save failed).

- [ ] **Step 2: Run test to verify RED**
  Run: `npx vitest run src/components/website-cms/foyertech/editor/__tests__/SchemaDocumentEditor.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `SchemaDocumentEditor.tsx`**

- [ ] **Step 4: Run test to verify GREEN**
  Run: `npx vitest run src/components/website-cms/foyertech/editor/__tests__/SchemaDocumentEditor.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/components/website-cms/foyertech/editor/SchemaDocumentEditor.tsx src/components/website-cms/foyertech/editor/__tests__/SchemaDocumentEditor.test.tsx && git commit -m "feat(foyertech-cms): add schema-driven tabbed document editor"`

---

### Task 6: Media Library & Email Configs Screens

**Files:**
- Create: `src/components/website-cms/foyertech/media/MediaLibraryScreen.tsx`
- Create: `src/components/website-cms/foyertech/email/EmailConfigsScreen.tsx`
- Create: `src/components/website-cms/foyertech/email/EmailConfigDrawer.tsx`
- Create: `src/components/website-cms/foyertech/email/TestEmailDialog.tsx`
- Test: `src/components/website-cms/foyertech/media/__tests__/MediaLibraryScreen.test.tsx`
- Test: `src/components/website-cms/foyertech/email/__tests__/EmailConfigsScreen.test.tsx`

**Interfaces:**
- Consumes: `foyertechCmsApi` (media + email config hooks), `CmsPageHeader`, `src/components/ui/{card, table, dialog, sheet, ConfirmDeleteDialog, button, input, label, select, checkbox, badge, skeleton}`, `useDebounce`, `sonner`
- Produces:
  - `MediaLibraryScreen`:
    - Debounced search (`?search=`), MIME filter (`All | image/ | video/`), server-side page navigation (`page`, `count`, `next`, `previous`).
    - Upload `Dialog` (file input, required `alt`, enforces `<= 50 MB` client-side).
    - Edit Alt `Dialog` calling `updateMediaAlt({ id, alt })` + toast feedback.
    - Safe Delete flow: clicking Delete calls `deleteMedia({ id, force: false })`; if backend responds `409 Conflict` with `{ referenced_by }`, opens a dedicated `Dialog` listing every referencing document (`page`/`service`/`industry` + `slug`) with a destructive `Force Delete` button calling `deleteMedia({ id, force: true })`.
  - `EmailConfigsScreen`, `EmailConfigDrawer`, `TestEmailDialog`:
    - Table of SMTP profiles showing `name`, `Default` badge, `purpose`, `host:port` (+ `SSL` badge when `secure`), `from_email`, `Encrypted ✓` badge when `has_password`, `Active`/`Inactive` badge, and actions (`Test Email`, `Edit`, `Delete`).
    - `EmailConfigDrawer` (`Sheet` right drawer): creates or edits profile; on edit, password field is optional with placeholder `"Leave blank to keep existing password"` — omits `password` key from PATCH body whenever blank!
    - `ConfirmDeleteDialog` for deleting an SMTP profile.
    - `TestEmailDialog` (`Dialog`): email input -> calls `testEmailConfig({ id, to })` -> displays inline success/error banner + `sonner` toast.

- [ ] **Step 1: Write failing tests in `MediaLibraryScreen.test.tsx` and `EmailConfigsScreen.test.tsx`**
  - `MediaLibraryScreen.test.tsx`:
    - Search/filter passes query args; >50 MB upload blocked client-side.
    - Delete returning `409` with `referenced_by: [{ type: 'page', slug: 'home-page', tags: ['global:home-page'] }]` opens Force Delete dialog showing `home-page`, and confirming invokes `deleteMedia({ id, force: true })`.
  - `EmailConfigsScreen.test.tsx`:
    - Renders `Foyer Default` with `Default` and `Encrypted ✓` badges.
    - Editing `host` without typing a password calls `updateEmailConfig` WITHOUT a `password` property in the payload.
    - Submitting `TestEmailDialog` calls `testEmailConfig({ id: 1, to: 'ops@foyertech.com' })` and shows success feedback.

- [ ] **Step 2: Run tests to verify RED**
  Run: `npx vitest run src/components/website-cms/foyertech/media/__tests__/MediaLibraryScreen.test.tsx src/components/website-cms/foyertech/email/__tests__/EmailConfigsScreen.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `MediaLibraryScreen.tsx`, `EmailConfigsScreen.tsx`, `EmailConfigDrawer.tsx`, `TestEmailDialog.tsx`**

- [ ] **Step 4: Run tests to verify GREEN**
  Run: `npx vitest run src/components/website-cms/foyertech/media/__tests__/MediaLibraryScreen.test.tsx src/components/website-cms/foyertech/email/__tests__/EmailConfigsScreen.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/components/website-cms/foyertech/media/MediaLibraryScreen.tsx src/components/website-cms/foyertech/media/__tests__/MediaLibraryScreen.test.tsx src/components/website-cms/foyertech/email/ && git commit -m "feat(foyertech-cms): add R2 media library and SMTP email configs screens"`

---

### Task 7: Next.js App Router Pages & Full Verification

**Files:**
- Create:
  - `src/app/(authenticated)/website-cms/foyertech/pages/page.tsx`
  - `src/app/(authenticated)/website-cms/foyertech/pages/[slug]/page.tsx`
  - `src/app/(authenticated)/website-cms/foyertech/services/page.tsx`
  - `src/app/(authenticated)/website-cms/foyertech/services/[slug]/page.tsx`
  - `src/app/(authenticated)/website-cms/foyertech/industries/page.tsx`
  - `src/app/(authenticated)/website-cms/foyertech/industries/[slug]/page.tsx`
  - `src/app/(authenticated)/website-cms/foyertech/site-settings/page.tsx`
  - `src/app/(authenticated)/website-cms/foyertech/media/page.tsx`
  - `src/app/(authenticated)/website-cms/foyertech/email-configs/page.tsx`

**Interfaces:**
- Consumes: `DocumentListScreen`, `SchemaDocumentEditor`, `MediaLibraryScreen`, `EmailConfigsScreen`
- Note on Next.js 16 dynamic route `params`: In Next.js 16 App Router, `params` in Server Components is a `Promise<{ slug: string }>` (`const { slug } = await params;`) — unwrap with `await params` and pass `slug` prop to the client component!

- [ ] **Step 1: Create all 9 App Router route pages**
  - `pages/page.tsx` -> `<DocumentListScreen kind="pages" />`
  - `pages/[slug]/page.tsx` -> `await params` -> `<SchemaDocumentEditor kind="page" slug={slug} backHref="/website-cms/foyertech/pages" />`
  - `services/page.tsx` -> `<DocumentListScreen kind="services" />`
  - `services/[slug]/page.tsx` -> `await params` -> `<SchemaDocumentEditor kind="service" slug={slug} backHref="/website-cms/foyertech/services" />`
  - `industries/page.tsx` -> `<DocumentListScreen kind="industries" />`
  - `industries/[slug]/page.tsx` -> `await params` -> `<SchemaDocumentEditor kind="industry" slug={slug} backHref="/website-cms/foyertech/industries" />`
  - `site-settings/page.tsx` -> `<SchemaDocumentEditor kind="page" slug="site-settings" />`
  - `media/page.tsx` -> `<MediaLibraryScreen />`
  - `email-configs/page.tsx` -> `<EmailConfigsScreen />`

- [ ] **Step 2: Run the full Foyertech CMS Vitest suite**
  Run: `npx vitest run src/service/api/__tests__/foyertechCmsApi.test.ts src/components/website-cms/foyertech/`
  Expected: ALL tests PASS with 0 failures.

- [ ] **Step 3: Verify TypeScript compilation on all new/modified files**
  Run: `npx tsc --noEmit` (confirm 0 errors in any `foyertechCmsApi.ts`, `website-cms/foyertech/**`, `Navigation.tsx`, or `baseApi.ts` file).

- [ ] **Step 4: Commit**
  `git add src/app/\(authenticated\)/website-cms/foyertech/ && git commit -m "feat(foyertech-cms): add Next.js App Router pages for Foyertech Website CMS"`
