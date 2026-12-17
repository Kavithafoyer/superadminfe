# Foyertech CMS Frontend (`superadminfe`) — Phase 2 Design

**Date:** 2026-12-08
**Scope:** Phase 2 — Superadmin Frontend UI (`superadminfe`) for Foyertech Website CMS
**Backend Dependency (Complete):** `superadminbackend/foyertech_cms/` (Phase 1, 38/38 tests passing, live Payload data imported)
**Out of Scope (Future Phases):**
- Phase 3: Connecting `foyertech` Next.js website to `superadminbackend` public API and removing Payload CMS
- Future Websites: `website-cms/pegatto/` and `website-cms/qintra/` (each will get its own isolated folder following the same pattern)

---

## 1. Intent & Why

Phase 1 moved Foyertech's Payload CMS data and APIs into `superadminbackend/foyertech_cms/` (35 R2 media assets, 9 global pages, 6 services, 6 industries, and encrypted SMTP email configs). Phase 2 builds the dedicated **Foyertech Website CMS** admin screens inside `superadminfe` so the team can manage all Foyertech website content, media, and SMTP settings from the same Superadmin dashboard with a familiar Payload-like tabbed editing experience and 100% visual consistency with Superadmin's design system.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Add a **`Website CMS → Foyertech Website`** sidebar navigation section with dedicated routes:
  - `/website-cms/foyertech/pages` & `/website-cms/foyertech/pages/[slug]` (8 global pages: Home, About, Careers, Services Hub, Industries Hub, Pegatto, Qintra, Contact)
  - `/website-cms/foyertech/services` & `/website-cms/foyertech/services/[slug]` (6 locked service detail pages, update-only)
  - `/website-cms/foyertech/industries` & `/website-cms/foyertech/industries/[slug]` (6 locked industry detail pages, update-only)
  - `/website-cms/foyertech/site-settings` (direct tabbed editor for `site-settings`)
  - `/website-cms/foyertech/media` (R2 Media Library: search, MIME filter, pagination, upload up to 50 MB, edit `alt`, safe delete with `409 Conflict` usage modal + `?force=true`)
  - `/website-cms/foyertech/email-configs` (SMTP profiles table, Add/Edit `Sheet` drawer preserving saved passwords when blank, Delete confirmation, and **Send Test Email** `Dialog`)
- Build a **reusable schema-driven tabbed editor** inside `src/components/website-cms/foyertech/` powered by `GET /<tenant>/foyertech-cms/admin/schemas/`, supporting every field type returned by Django:
  - `text`, `textarea` (with live character counter `len / maxLength`), `number`, `checkbox`, `select`, `hex_color` (color swatch + `#RRGGBB` input), `media` (thumbnail preview + inline Media Picker modal), `group` (nested cards/grids, including `callout_triplet` helper hint), and `array` (repeatable cards with Add, Move Up/Down, Collapse/Expand, Remove, respecting `minRows`/`maxRows`).
- Save changes cleanly via `PATCH` (sending only modified top-level tab/section keys, preserving untouched tabs), displaying validation errors inline by field path and showing `sonner` toast feedback including cache-revalidation status.
- Maintain **strict per-website folder isolation** (`app/(authenticated)/website-cms/foyertech/`, `components/website-cms/foyertech/`, `service/api/foyertechCmsApi.ts`) and **100% UI consistency** using existing `src/components/ui/*` primitives and `src/index.css` semantic theme tokens (Light & Dark mode, `--primary: #6222cc`).

### Non-Goals
- No rich-text editor or drag-and-drop visual page builder (Foyertech has zero rich-text/blocks).
- No create/delete UI for Pages, Services, or Industries (locked slugs, update-only).
- No changes to `foyertech` public website (Phase 3) or `superadminbackend` (Phase 1 complete).
- No Pegatto or Qintra UI screens yet (only clean folder/sidebar room for them later).

### Anti-Goals
- **Never modify existing `src/components/ui/*` primitives** or other Superadmin modules (`products`, `tenants`, `addons`, etc.).
- **Never hardcode light-only hex colors** (`#ffffff`, `#0f172a`, `#4f46e5`) in CMS components — always use semantic Tailwind classes (`bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-destructive`).
- **Never wipe untouched tabs on save** — use `PATCH` with only dirty top-level section keys (plus `title` if changed).

---

## 3. Architectural Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **A. Schema-driven tabbed editor powered by `/admin/schemas/`** | Single recursive renderer in `components/website-cms/foyertech/editor/` renders all 9 pages, 6 services, and 6 industries from Django's schema API. | Zero duplication across 21 documents; automatic parity with backend field limits, tabs, and select options; easy to test. | **Selected** |
| **B. 21 hand-coded per-page React forms** | Separate bespoke form component for each global page, service, and industry. | High boilerplate (thousands of lines), drifts out of sync with backend validation schemas whenever a field changes. | Rejected |
| **C. Generic shared `components/website-cms/shared/` engine upfront** | Build a cross-website CMS framework before Pegatto/Qintra exist. | Premature abstraction — Pegatto's blog/comments/assessments UI will look very different from Foyertech's structured page editor. | Rejected |

---

## 4. Detailed Frontend Design

### 4.1 Folder Structure & Touchpoints
- **Only 2 existing files modified:**
  1. `src/service/baseApi.ts` — add 6 `tagTypes`: `"FoyertechCmsSchemas"`, `"FoyertechCmsPages"`, `"FoyertechCmsServices"`, `"FoyertechCmsIndustries"`, `"FoyertechCmsMedia"`, `"FoyertechCmsEmailConfigs"`.
  2. `src/components/layout/Navigation.tsx` — add `Website CMS` section with collapsible `Foyertech Website` item (`Pages`, `Services`, `Industries`, `Site Settings`, `Media Library`, `Email Configs`).
- **New dedicated files:**
  - `src/service/api/foyertechCmsApi.ts` — TypeScript DTOs + RTK Query endpoints injected into `baseApi` for all 12 admin endpoints (`getSchemas`, `getPages`, `getPage`, `patchPage`, `getServices`, `getService`, `patchService`, `getIndustries`, `getIndustry`, `patchIndustry`, `getMediaList`, `getMedia`, `uploadMedia`, `updateMediaAlt`, `deleteMedia`, `getEmailConfigs`, `createEmailConfig`, `updateEmailConfig`, `deleteEmailConfig`, `testEmailConfig`).
  - `src/components/website-cms/foyertech/`:
    - `CmsPageHeader.tsx` — consistent page title, description, breadcrumb trail, slug badge, and right-aligned action slot
    - `DocumentListScreen.tsx` — reusable card/table grid for Pages (8, excluding `site-settings` which has its own direct nav item), Services (6, ordered by `display_order`), and Industries (6, ordered by `display_order`) with loading `Skeleton`s and error retry state
    - `editor/SchemaDocumentEditor.tsx` — sticky save bar (`Back`, title, slug `Badge`, `Unsaved changes` badge, `Discard`, `Save Changes`), `Tabs` bar, dirty-section tracking (`dirtySections: Set<string>`), server-side validation error mapping (`content.<path>` -> inline error message under the field), and `sonner` toast with revalidation feedback
    - `editor/FieldRenderer.tsx` — recursive field renderer for `text`, `textarea`, `number`, `checkbox`, `select`, `hex_color`, `media`, `group`, and `array` (with live character counter `len / maxLength`, `Move Up/Down`, `Add`, `Remove`, `minRows`/`maxRows` bounds)
    - `media/MediaPickerField.tsx` & `media/MediaPickerModal.tsx` — inline R2 thumbnail/video preview + `Dialog` to search, filter, select, or upload new R2 media directly without leaving the page editor
    - `media/MediaLibraryScreen.tsx` — full R2 Media Library with debounced search, MIME filter (`All`, `Images`, `Videos`), `Pagination`, drag-and-drop/file upload dialog (validates <= 50 MB client-side + required `alt`), Edit Alt dialog, and Safe Delete flow (calls `DELETE`; on `409 Conflict`, opens `ConfirmDeleteDialog` listing `referenced_by` slugs with a `Force Delete` action calling `DELETE ?force=true`)
    - `email/EmailConfigsScreen.tsx`, `email/EmailConfigDrawer.tsx`, `email/TestEmailDialog.tsx` — SMTP profiles table (`Default` & `Active` badges, `Encrypted ✓` pill), right-side `Sheet` drawer for create/edit (password blank on edit = keep existing), `ConfirmDeleteDialog` for delete, and **Send Test Email** `Dialog`
  - `src/app/(authenticated)/website-cms/foyertech/`:
    - `pages/page.tsx`, `pages/[slug]/page.tsx`
    - `services/page.tsx`, `services/[slug]/page.tsx`
    - `industries/page.tsx`, `industries/[slug]/page.tsx`
    - `site-settings/page.tsx`
    - `media/page.tsx`
    - `email-configs/page.tsx`

### 4.2 Tab & Data Mapping Details (Important Backend Contract)
- In `foyertech_cms/schemas/base.py`, some tabs have `nested: false` (their fields sit at the top level of `content`, e.g., `Hero & Theme` tab on Services contains top-level keys `theme` and `hero`, while `Hero` tab on HomePage has `nested: true` so its fields sit under `content.hero`).
- `SchemaDocumentEditor` must respect `tab.nested` (default `true`):
  - If `tab.nested !== false`: tab fields read/write under `content[tab.name]` and mark `tab.name` dirty on change.
  - If `tab.nested === false`: each child field in `tab.fields` reads/writes at `content[field.name]` and marks `field.name` dirty on change.
- On **Save Changes**, `PATCH` sends ONLY `{ content: { [dirtyKey]: currentValue, ... } }` (plus `title` if edited on Services/Industries), matching `foyertech_cms`'s partial validation semantics cleanly.
- `resolved_media` from the backend detail response hydrates `MediaPickerField` previews initially, and newly picked/uploaded media objects are merged into local `mediaMap` state so previews update instantaneously before saving.

### 4.3 Error Handling & UX States
- Loading states use `Skeleton` cards/rows.
- Backend `400` validation errors (`{ content: { "hero.headline": ["..."] } }`) render red inline messages directly beneath the offending field and show a summary `toast.error` indicating which tab has errors.
- Unsaved-changes protection: clicking `Discard` resets draft state to the last fetched server snapshot; leaving with dirty changes shows a browser/confirm prompt or clear visual dirty badge.
- Media upload enforces `50 * 1024 * 1024` bytes client-side before sending `FormData`.

---

## 5. Testing Strategy (Vitest + React Testing Library)
- Unit tests for `foyertechCmsApi` URL/method/FormData construction and `tagTypes` wiring.
- Component tests for:
  - `FieldRenderer` & `SchemaDocumentEditor`: `nested: true` vs `nested: false` tab mapping, character counter thresholds, `hex_color` input, repeatable `array` add/reorder/remove, dirty-only `PATCH` payload, and inline server validation error display.
  - `MediaLibraryScreen`: search/filter, 50 MB upload rejection, and `409 Conflict` -> `Force Delete (?force=true)` flow.
  - `EmailConfigsScreen`: password hidden/optional on edit, `TestEmailDialog` submission and success/error toast.
- TypeScript & Next.js build verification (`npx vitest run`, `npx tsc --noEmit`).

---

## 6. What's Left to the Builder
- Exact TypeScript interface details in `src/service/api/foyertechCmsApi.ts` aligned with `superadminbackend/foyertech_cms/serializers.py` and `views.py`.
- Exact Tailwind spacing/responsive grid classes using semantic tokens from `src/index.css`.
- Wiring `base-nova` `@base-ui/react` props for `Select`, `Dialog`, `Sheet`, `Tabs`, and `ConfirmDeleteDialog` matching how existing `superadminfe` screens use them.
