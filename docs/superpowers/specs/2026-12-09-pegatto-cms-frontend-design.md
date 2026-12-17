# Pegatto Website CMS Frontend (`superadminfe`) — Phase 2 Design Spec

**Date:** 2026-12-09
**Scope:** Phase 2 — Superadmin Frontend UI (`superadminfe`) for **Pegatto Website CMS** (`Website CMS → Pegatto Website`)
**Backend Dependency (Phase 1 Spec):** `superadminbackend/docs/superpowers/specs/2026-12-09-pegatto-cms-backend-design.md` (`<tenant>/pegatto-cms/admin/...`)
**Out of Scope (Later Phases):**
- **Phase 3A & 3B:** Connecting `pegatto-website` Next.js app to `superadminbackend/pegatto_cms/` public APIs, verifying live, and removing Payload/Cloudinary/Nodemailer (without modifying static marketing pages).
- **Future Websites:** Qintra Website CMS.

---

## 1. Intent & Why

Phase 1 moves Pegatto's Payload CMS collections, `email_settings`, encrypted SMTP profiles, and 111 Cloudinary media/video assets into `superadminbackend/pegatto_cms/` + Cloudflare R2 bucket `pegatto-website` (while keeping Superadmin's existing CRM Leads module as the single source of truth for all website leads across Foyertech and Pegatto). Phase 2 builds the dedicated, strictly isolated **Pegatto Website** management UI inside `superadminfe` so editors and admins can manage blogs (with a Payload-style TipTap rich-text editor), 7-tab industry landing pages, demo videos, R2 media, threaded comments moderation, newsletter subscribers, process assessments, and SMTP/notification alerts — all matching Superadmin's shadcn/ui design system and Light/Dark semantic tokens.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Add **`Pegatto Website`** under the existing **`Website CMS`** sidebar group in `src/components/layout/Navigation.tsx` (right beneath `Foyertech Website`) using a clean **5-item grouped structure**:
  1. **Blog & Content** (`/website-cms/pegatto/blog`) — tabbed hub: `Posts`, `Categories`, `Tags`, `Authors`
  2. **Landing Pages & Demos** (`/website-cms/pegatto/landing-pages`) — tabbed hub: `Landing Pages`, `Product Demos`
  3. **Media Library** (`/website-cms/pegatto/media`) — R2 Media Library (images ≤ 2 MB, videos ≤ 80 MB, category/type filter, search, alt/caption/notes edit, 409 safe delete + `?force=true`)
  4. **Engagement** (`/website-cms/pegatto/engagement`) — tabbed hub: `Comments`, `Newsletter`, `Assessments` (Submissions + Templates) *(website leads go directly to Superadmin's single CRM Leads module — no duplicate Leads tab)*
  5. **Email & SMTP** (`/website-cms/pegatto/email`) — tabbed hub: `Notification Settings`, `SMTP Configs`
- Support direct deep-link routes matching Phase 1's operational email alert CTA links (`/website-cms/pegatto/comments`, `/website-cms/pegatto/newsletter`, `/website-cms/pegatto/assessments`), each rendering the `Engagement` tabbed hub pre-selected to that tab and keeping `Engagement` highlighted/expanded in `Navigation.tsx` (`isRouteActive`).
- Build a **Payload-style Blog Post Editor** (`/website-cms/pegatto/blog/posts/new` & `/[id]`):
  - Sticky top save bar with explicit status state machine:
    - When `draft` (or `/new`): `Back`, `Draft` badge, `Unsaved changes` indicator, `Save Draft`, primary `Publish`, `Delete` (edit mode).
    - When `published`: `Back`, `Published` badge, `Unsaved changes` indicator, `Unpublish` (with confirmation dialog → `status: 'draft'`), primary `Update` (keeps `status: 'published'`), `Delete`.
  - 2-column Payload-style layout (zero field duplication between tabs and sidebar):
    - **Main column tabs:**
      - `Content`: Title, Subtitle, Slug (auto-generated on `/new`), Featured Image (`PegattoMediaPickerField`), Excerpt, **TipTap Rich-Text Editor** (`PegattoRichTextEditor.tsx`), and collapsible **In-Article CTA Card** (6 fields: `badge`, `title`, `description`, `label`, `href`, `variant: primary|secondary|accent`, pre-filled with Payload defaults on `/new` and always preserved on edit).
      - `Publishing`: `Published At` (datetime; auto-filled server-side on first publish if blank), `Scheduled At` (datetime, informational metadata), `Featured` / `Must Read` / `Trending` flags, `Views` (read-only badge).
      - `SEO`: `Primary Keyword` (≤ 60), `Secondary Keywords` (≤ 120), `Canonical URL`, `Meta Title`, `Meta Description`, `Meta Image` (`PegattoMediaPickerField`).
    - **Right metadata sidebar:** `Status` read-only pill, `Category` select, `Author` select, `Tags` (`PegattoTagsCombobox`), `Read Time` (default `'5 min read'`).
  - Dedicated **TipTap Rich-Text Editor** (`PegattoRichTextEditor.tsx`) inside `components/website-cms/pegatto/editor/` supporting: Headings (`H1`–`H4` + Paragraph), Bold, Italic, Underline, Strikethrough, Inline Code, Bullet/Numbered Lists, Blockquote, Link (URL + open in new tab), **Table** (insert table, add/delete row, add/delete column, toggle header row, delete table), **Insert Image from R2 Media Library** (opens `PegattoMediaPickerModal`), Horizontal Rule, Undo/Redo, and clean semantic prose styling (Light & Dark mode).
  - Inline **Tags Combobox** (`PegattoTagsCombobox.tsx`): searchable multi-select calling `GET tags/?search=` with 1-click inline tag creation (`POST tags/` auto-normalizing `#lowercase`).
- Build a **Landing Page 7-Tab Editor** (`/website-cms/pegatto/landing-pages/new` & `/[id]`) matching all 7 Payload tabs (`Hero`, `The Problem`, `What Is Inside`, `Built for Every User`, `FAQ`, `Final CTA`, `SEO`), live character counters against exact Phase 1 limits, repeatable array cards (Add, Move Up/Down, Collapse/Expand, Remove, honoring `minRows`/`maxRows` hints), industry selector (5 industries), inline `PegattoTagsCombobox`, and the same `Save Draft`/`Publish` vs `Unpublish`/`Update` sticky bar state machine. Draft saves require only `title`, `slug`, and `industry`; publishing enforces required copy and array row bounds (images remain optional on publish, matching Payload).
- Build a **Comments Master-Detail Moderation View** replacing Payload's `CommentsMasterDetailView`:
  - Left pane: posts list from `GET comments/overview/` sorted by `pending_comments DESC`, showing counts (`Pending`, `Published`, `Spam`) and latest timestamp.
  - Right pane: nested comment thread from `GET comments/thread/<post_id>/` displaying real `commenter_email`, status badges, 1-click `Publish` / `Pending` / `Spam` / `Delete` (cascade warning), and inline **Reply as Author** (`POST comments/reply/` creating `is_author: true` reply).
- Build full management screens for **Product Demos** (video R2 picker + manual optional `custom_thumbnail` R2 picker — Option B, no auto-capture), **Categories**, **Tags**, **Authors** (with R2 avatar picker), **Newsletter Subscribers** (status/source filter, add/unsubscribe/delete), **Assessment Submissions** (score/band badges + submitter contact & CRM Lead ID + detail drawer showing answers, gaps, strengths) & **Assessment Templates** (5 products, inline editor for 1–10 questions with 2–4 options & score `0..2`), and **Email & SMTP** (`PegattoEmailSettings` master/channel toggles + recipient email chips, plus encrypted `PegattoEmailConfig` CRUD drawer + **Send Test Email** dialog).
- Maintain **strict per-website isolation** (`src/app/(authenticated)/website-cms/pegatto/`, `src/components/website-cms/pegatto/`, `src/service/api/pegattoCmsApi.ts`) and reuse `src/components/ui/*` primitives + `src/index.css` semantic theme tokens.

### Non-Goals
- Do not modify `src/components/ui/*` primitives (including `src/components/ui/rich-text-editor.tsx`), `components/website-cms/foyertech/`, `foyertechCmsApi.ts`, or any other Superadmin module.
- Do not implement client-side `<video>`+`<canvas>` automatic video thumbnail extraction (user selected Option B: manual custom thumbnail upload).
- Do not edit static marketing pages of `pegatto-website` (out of scope until a future phase).
- Do not add `superadminfe/AGENTS.md` (user explicitly declined).

### Anti-Goals
- **Never hardcode light-only hex colors** (`#ffffff`, `#0f172a`) in CMS components — use semantic tokens (`bg-card`, `bg-muted`, `bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-destructive`).
- **Never bypass backend HTML sanitization or size limits** — enforce client-side `2 MB` image / `80 MB` video upload checks before posting `FormData`, and surface backend `400` field errors inline.
- **Never modify `FoyertechCms*` RTK Query tags or endpoints** when adding `PegattoCms*` tags.

---

## 3. Architectural Approaches Considered

| Decision Area | Chosen Approach | Alternative Rejected | Why Chosen Wins |
|---|---|---|---|
| **Sidebar Structure** | 5 grouped sub-items under `Website CMS → Pegatto Website` + deep-link route aliases | 13 flat sidebar links | Mirrors Foyertech's clean Option 2 grouped navigation; prevents sidebar bloat while still supporting direct URLs from alert emails. |
| **Rich-Text Editor** | Dedicated **TipTap** editor (`@tiptap/react` + Table + Image + Link + Underline) inside `components/website-cms/pegatto/editor/` | Reuse existing `ui/rich-text-editor.tsx` (`execCommand`) or install Lexical | TipTap supports ProseMirror tables, clean HTML output, custom R2 image insertion, and light/dark styling without deprecated `execCommand` or heavy Lexical custom nodes. |
| **Editor Pattern** | Dedicated typed editors for `PostEditor` (2-column + TipTap) and `LandingPageEditor` (7 tabs) + clean drawers/dialogs for tabular resources | Generic JSON-schema renderer (like Foyertech) | Pegatto's resources are relational CRUD models with distinct UX (rich-text blog, 7-tab landing page, master-detail comments, quiz templates), not uniform JSON blobs. |

---

## 4. Detailed Frontend Design

### 4.1 Touchpoints Outside `pegatto/` Folders (Only 3 Files)
1. **`package.json`** — add TipTap packages (all pinned to compatible TipTap v2/v3 React 19 release):
   - `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-underline`, `@tiptap/extension-link`, `@tiptap/extension-image`, `@tiptap/extension-table`, `@tiptap/extension-table-row`, `@tiptap/extension-table-cell`, `@tiptap/extension-table-header`, `@tiptap/extension-placeholder`.
2. **`src/service/baseApi.ts`** — add 13 `tagTypes`:
   - `"PegattoCmsMedia"`, `"PegattoCmsAuthors"`, `"PegattoCmsCategories"`, `"PegattoCmsTags"`, `"PegattoCmsPosts"`, `"PegattoCmsLandingPages"`, `"PegattoCmsProductDemos"`, `"PegattoCmsComments"`, `"PegattoCmsNewsletter"`, `"PegattoCmsAssessmentTemplates"`, `"PegattoCmsAssessmentSubmissions"`, `"PegattoCmsEmailConfigs"`, `"PegattoCmsEmailSettings"` (13 clean tags, 1 per backend resource — zero duplicate Leads tag).
3. **`src/components/layout/Navigation.tsx`** — add `Pegatto Website` under `Website CMS` (5 sub-items) and extend `isRouteActive()` so:
   - `/website-cms/pegatto/blog` matches `/website-cms/pegatto/blog*` (including `/posts/new`, `/posts/[id]`).
   - `/website-cms/pegatto/landing-pages` matches `/website-cms/pegatto/landing-pages*`.
   - `/website-cms/pegatto/engagement` matches `/website-cms/pegatto/engagement*`, `/website-cms/pegatto/comments`, `/website-cms/pegatto/newsletter`, `/website-cms/pegatto/assessments`.
   - `/website-cms/pegatto/media` and `/website-cms/pegatto/email` match their paths and subpaths.

### 4.2 RTK Query API Layer (`src/service/api/pegattoCmsApi.ts`)
Injected into `baseApi` with base path `pegatto-cms/admin` (resolving to `<host>/<tenant>/pegatto-cms/admin/...`):
- **Constants & Helpers:**
  - `PEGATTO_MAX_IMAGE_BYTES = 2 * 1024 * 1024` (2 MB)
  - `PEGATTO_MAX_VIDEO_BYTES = 80 * 1024 * 1024` (80 MB)
  - `validatePegattoMediaFile(file: File): string | null` (checks image vs video MIME/extension and enforces 2 MB / 80 MB ceiling)
  - `buildPegattoMediaUploadFormData(file, { alt, caption?, notes?, category? })`
  - `buildPegattoQueryString(params)`
- **Endpoints (matching Phase 1 Admin API 1:1; Phase 2 executes strictly after Phase 1 backend is complete):**
  - **Relational Read/Write Contract:** `POST`/`PATCH` payloads send integer FK IDs (`featured_image: number | null`, `tags: number[]`, etc.); `GET` responses return both integer FK IDs and read-only embedded previews (`resolved_media: Record<string, PegattoMediaRef>`, plus `category_summary`, `author_summary`, `tag_summaries` on posts/landing pages) so zero secondary hydration fetches are required. `DELETE media/<id>/` `409 Conflict` returns `referenced_by: Array<{ type: 'author'|'post'|'post_inline'|'landing_page'|'product_demo'; id: number; slug: string | null; title: string; tags: string[] }>`.
  - Media: `getPegattoMediaList`, `getPegattoMedia`, `uploadPegattoMedia`, `updatePegattoMedia`, `deletePegattoMedia` (`{ id, force? }`)
  - Authors: `getPegattoAuthors`, `createPegattoAuthor`, `updatePegattoAuthor`, `deletePegattoAuthor`
  - Categories: `getPegattoCategories`, `createPegattoCategory`, `updatePegattoCategory`, `deletePegattoCategory`
  - Tags: `getPegattoTags` (`{ search? }`), `createPegattoTag`, `updatePegattoTag`, `deletePegattoTag`
  - Posts: `getPegattoPosts`, `getPegattoPost`, `createPegattoPost`, `updatePegattoPost`, `deletePegattoPost`
  - Landing Pages: `getPegattoLandingPages`, `getPegattoLandingPage`, `createPegattoLandingPage`, `updatePegattoLandingPage`, `deletePegattoLandingPage`
  - Product Demos: `getPegattoProductDemos`, `createPegattoProductDemo`, `updatePegattoProductDemo`, `deletePegattoProductDemo`
  - Comments: `getPegattoCommentsOverview`, `getPegattoPostCommentsThread`, `replyPegattoComment`, `updatePegattoCommentStatus`, `deletePegattoComment`
  - Newsletter: `getPegattoNewsletterSubscribers`, `createPegattoNewsletterSubscriber`, `updatePegattoNewsletterSubscriber`, `deletePegattoNewsletterSubscriber`
  - Assessments: `getPegattoAssessmentTemplates`, `createPegattoAssessmentTemplate`, `updatePegattoAssessmentTemplate`, `deletePegattoAssessmentTemplate`, `getPegattoAssessmentSubmissions`, `getPegattoAssessmentSubmission`, `deletePegattoAssessmentSubmission`
  - Email: `getPegattoEmailConfigs`, `createPegattoEmailConfig`, `updatePegattoEmailConfig`, `deletePegattoEmailConfig`, `testPegattoEmailConfig`, `getPegattoEmailSettings`, `updatePegattoEmailSettings`

### 4.3 Component Architecture (`src/components/website-cms/pegatto/`)
- **Shared Pegatto Primitives:**
  - `PegattoPageHeader.tsx` — title, description, breadcrumb (`Website CMS / Pegatto Website / ...`), badges, right action slot.
  - `PegattoMediaPickerField.tsx` & `PegattoMediaPickerModal.tsx` — inline thumbnail/video preview + dialog to browse/search/filter (`All`, `Images`, `Videos`) or upload new R2 assets directly (enforcing 2 MB image / 80 MB video limits + `alt` required; optional `acceptTypes?: 'image' | 'video' | 'all'`).
  - `PegattoTagsCombobox.tsx` — multi-select chips + searchable popover (`GET tags/?search=`) + inline `Create "#<normalized>"` action (`POST tags/`).
  - `PegattoCharCounter.tsx` — subtle `len / max` counter turning amber at ≥ 85% and destructive at > 100%.
- **Blog & Content (`blog/`):**
  - `BlogContentHub.tsx` — 4 tabs (`Posts`, `Categories`, `Tags`, `Authors`).
  - `PostsListTab.tsx` — search, status filter (`All`, `Published`, `Draft`), category filter, featured/mustRead/trending pills, views count, `New Post` CTA, row actions (`Edit`, `Delete`).
  - `PostEditorScreen.tsx` — full-page Payload-style 2-column editor (`Content` | `Publishing` | `SEO` tabs + right metadata sidebar), auto-slug generation from title on new posts (editable anytime), `Save Draft` vs `Publish`/`Update` actions, inline field error mapping, `sonner` toast showing revalidation + IndexNow status.
  - `PegattoRichTextEditor.tsx` — TipTap editor with clean Payload-like toolbar (Heading selector `P/H1/H2/H3/H4`, Bold, Italic, Underline, Strike, Code, Bullet/Ordered List, Blockquote, Link dialog, Table dropdown [Insert 3×3, Add/Del Row, Add/Del Column, Toggle Header, Delete Table], **Insert Image** button launching `PegattoMediaPickerModal` with `acceptTypes="image"`, Horizontal Rule, Undo/Redo) + semantic Light/Dark prose CSS classes (scoped inside the editor wrapper, never polluting global styles).
  - `CategoriesTab.tsx`, `TagsTab.tsx`, `AuthorsTab.tsx` — clean tables with Create/Edit `Sheet` drawers and `ConfirmDeleteDialog`.
- **Landing Pages & Demos (`landing-pages/`):**
  - `LandingDemosHub.tsx` — 2 tabs (`Landing Pages`, `Product Demos`).
  - `LandingPagesListTab.tsx` — industry filter pills (`All`, `Education`, `IT`, `People`, `Retail`, `Real Estate`), status filter, search, `New Landing Page` CTA.
  - `LandingPageEditorScreen.tsx` — sticky save bar (`Save Draft` / `Publish` / `Delete`), top identity strip (`Title` ≤ 60, `Slug`, `Industry`, `Tags`), and exact 7 Payload tabs (`1. Hero`, `2. The Problem`, `3. What Is Inside`, `4. Built for Every User`, `5. FAQ`, `6. Final CTA`, `7. SEO`) with `PegattoMediaPickerField` for images and repeatable card lists for `problem_paragraphs` (1–3), `modules` (4–8), `roles` (3–6), and `faq_items` (3–8) supporting Add, Move Up/Down, Collapse, and Remove.
  - `ProductDemosTab.tsx` — grid/table of product demos (product badge, thumbnail preview, video filename) + Create/Edit `Sheet` drawer with `PegattoMediaPickerField` for `video` (`acceptTypes="video"`, required) and optional `custom_thumbnail` (`acceptTypes="image"`).
- **Media Library (`media/`):**
  - `PegattoMediaLibraryScreen.tsx` — debounced search, `resource_type` filter (`All`, `Images`, `Videos`), `category` filter, pagination, Upload dialog (2 MB image / 80 MB video client-side check + `alt`, `caption`, `notes`, `category`), Edit Metadata dialog, and Safe Delete flow (`DELETE` → on `409 Conflict`, opens dialog listing `referenced_by` items with `Force Delete` calling `DELETE ?force=true`).
- **Engagement (`engagement/`):**
  - `EngagementHub.tsx` — 3 tabs (`Comments`, `Newsletter`, `Assessments`) accepting `initialTab` prop for deep-link routes. *(All website leads are managed centrally in Superadmin's main CRM Leads module.)*
  - `CommentsModerationTab.tsx` — responsive Master-Detail split pane: left post list sorted by pending count (with colored badges), right threaded conversation view showing real `commenter_email`, `Author` verified badge, status selector (`Published`/`Pending`/`Spam`), cascade `Delete` confirmation, and inline **Reply as Author** box.
  - `NewsletterTab.tsx` — searchable table with `status` (`Active`/`Unsubscribed`) & `source` filters + quick Add Subscriber dialog + toggle status / delete.
  - `AssessmentsTab.tsx` — sub-toggle between:
    - **Submissions:** searchable table displaying flat submitter fields (`submitter_name`, `submitter_company`, `submitter_email`, `requested_demo`), `product`, dynamic score `${score} / ${max_score}`, color-coded band badge (`WELL CONNECTED`/`PARTLY CONNECTED`/`MOSTLY MANUAL`), and CRM sync badge (`crm_sync_status` + `crm_lead_id`) + detail `Sheet` rendering `answers` (`Array<{ questionId, questionText, selectedOptionText, score }>`), `gap_findings` (`Array<string | { questionText?, question?, diagnosis? }>`), and `strengths` (`Array<string | { question?, diagnosis? }>`).
    - **Templates:** 5 product tabs with inline editor for `intro_heading` ≤ 100, `intro_lead` ≤ 250, and 1–10 repeatable questions (preserving existing `question.id` on edit and generating `${product}-q${Date.now()}` for new questions) each with 2–4 scored options `0..2` and `gap` ≤ 400.
- **Email & SMTP (`email/`):**
  - `PegattoEmailHub.tsx` — 2 tabs (`Notification Settings`, `SMTP Configs`).
  - `NotificationSettingsTab.tsx` — master `Enabled` toggle, recipient emails list (add/remove email pills, min 1 required), and 6 channel toggle cards (`Contact & Partner Registrations`, `Product Enquiries`, `Assessment Submissions`, `Hot Assessment Demo Requests`, `Newsletter Signups`, `Blog Comments`) with `Save Settings`.
  - `PegattoEmailConfigsTab.tsx` — SMTP profiles table (`Default`, `Active`, `Encrypted ✓`), Add/Edit `Sheet` drawer (password blank on edit = preserve existing), `ConfirmDeleteDialog`, and **Send Test Email** `Dialog`.

### 4.4 App Router Pages (`src/app/(authenticated)/website-cms/pegatto/`)
- `blog/page.tsx` → `BlogContentHub`
- `blog/posts/new/page.tsx` → `PostEditorScreen` (create mode)
- `blog/posts/[id]/page.tsx` → `PostEditorScreen` (edit mode)
- `landing-pages/page.tsx` → `LandingDemosHub`
- `landing-pages/new/page.tsx` → `LandingPageEditorScreen` (create mode)
- `landing-pages/[id]/page.tsx` → `LandingPageEditorScreen` (edit mode)
- `media/page.tsx` → `PegattoMediaLibraryScreen`
- `engagement/page.tsx` → `EngagementHub` (default tab `comments`)
- `comments/page.tsx` → `EngagementHub` (`initialTab="comments"`)
- `newsletter/page.tsx` → `EngagementHub` (`initialTab="newsletter"`)
- `assessments/page.tsx` → `EngagementHub` (`initialTab="assessments"`)
- `email/page.tsx` → `PegattoEmailHub`

### 4.5 Error Handling, Pagination & Revalidation Toasts
- Paginated admin list endpoints (`media`, `posts`, `landing-pages`, `newsletter-subscribers`, `assessment-submissions`) use server-side pagination (`page`, `page_size`) paired with `src/components/ui/pagination.tsx`.
- Unpaginated taxonomy/config lists (`authors`, `categories`, `tags`, `product-demos`, `assessment-templates`, `email-configs`) load directly into tables/pickers.
- On content mutations returning `revalidation` (`{ triggered, tags, error }`), show the exact same 3-state `sonner` toast pattern as Foyertech (`revalidation.error` → warning toast, `revalidation.triggered` → `"Saved and website cache revalidated."`, else → `"Saved."`).
- Backend DRF `400` validation errors map inline beneath matching form fields and jump to the first tab containing an error.

---

## 5. Testing Strategy (Vitest + React Testing Library)
- `src/service/api/__tests__/pegattoCmsApi.test.ts` — URL/method/query/FormData builders, `validatePegattoMediaFile` (2 MB image vs 80 MB video limits), and `baseApi` `tagTypes` wiring.
- `src/components/website-cms/pegatto/__tests__/`:
  - `PegattoNavigation.test.ts` — verifies `isRouteActive` for all 5 Pegatto sidebar links and all deep-link aliases (`/comments`, `/newsletter`, `/assessments`, `/blog/posts/12`).
  - `PegattoRichTextEditor.test.tsx` — toolbar rendering, HTML value sync, heading/table/image button interactions (opening `PegattoMediaPickerModal` and inserting `<img>` HTML).
  - `PostAndLandingEditors.test.tsx` — Post draft vs publish payload, auto-slug, inline tag creation via `PegattoTagsCombobox`, Landing Page 7-tab switching, repeatable array add/reorder/remove, character counters, and inline `400` error display.
  - `PegattoMediaLibraryScreen.test.tsx` — 2 MB image / 80 MB video client-side rejection, search/filter, and `409 Conflict` → `Force Delete (?force=true)` flow.
  - `EngagementAndEmailScreens.test.tsx` — Comments Master-Detail thread rendering (real email visible, reply as author, status update, cascade delete), Newsletter/Assessments filters & template question editor, Email Settings toggles & SMTP test dialog.
- Verification commands: `npx vitest run src/service/api/__tests__/pegattoCmsApi.test.ts src/components/website-cms/pegatto/` and `npx tsc --noEmit`.

---

## 6. What's Left to the Builder
- Exact TipTap extension version pinning compatible with React `19.0.1` and Next.js `16.2.7` (`npm install --legacy-peer-deps` if needed, with `immediatelyRender: false` on `useEditor` to prevent Next.js SSR hydration mismatches).
- Exact TypeScript DTO field names aligned 1:1 with `superadminbackend/pegatto_cms/serializers.py` once Phase 1 is implemented.
- Exact `@base-ui/react` prop wiring for `Select`, `Dialog`, `Sheet`, `Tabs`, and `ConfirmDeleteDialog` matching `components/website-cms/foyertech/`.
