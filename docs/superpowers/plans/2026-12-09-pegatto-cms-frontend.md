# Pegatto Website CMS Frontend (`superadminfe`) — Phase 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the isolated **Pegatto Website** CMS admin screens under `superadminfe` (`Website CMS → Pegatto Website`) covering Blog & TipTap rich-text editing, Categories/Tags/Authors, 7-tab Landing Pages, Product Demos, R2 Media Library, Engagement (Comments Master-Detail moderation, Newsletter, Assessments), and Email & SMTP Settings — executed strictly after Phase 1 (`superadminbackend/pegatto_cms/`) is complete.

**Architecture:** Strictly isolated frontend module (`src/service/api/pegattoCmsApi.ts`, `src/components/website-cms/pegatto/`, `src/app/(authenticated)/website-cms/pegatto/`) reusing existing `src/components/ui/*` shadcn/ui (`base-nova` `@base-ui/react`) primitives and Tailwind v4 semantic tokens. Only 3 existing files are touched (`package.json` for TipTap, `src/service/baseApi.ts` for 13 `PegattoCms*` tag types, `src/components/layout/Navigation.tsx` for the 5-item `Pegatto Website` sidebar group and `isRouteActive` deep-link matching).

**Tech Stack:** Next.js 16.2.7, React 19, TypeScript 5.8, Tailwind CSS v4, `@base-ui/react`, RTK Query, TipTap (`@tiptap/react` + StarterKit + Underline + Link + Image + Table + Placeholder), `lucide-react`, `sonner`, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-09-pegatto-cms-frontend-design.md`
**Backend Spec:** `../superadminbackend/docs/superpowers/specs/2026-12-09-pegatto-cms-backend-design.md`

## Global Constraints
- **Prerequisite:** Execute strictly AFTER Phase 1 (`superadminbackend/pegatto_cms/`) is implemented so TypeScript DTOs match `pegatto_cms/serializers.py` 1:1.
- **Strict isolation:** Only `package.json`, `package-lock.json`, `src/service/baseApi.ts`, and `src/components/layout/Navigation.tsx` may be edited outside `pegatto/` folders. Never modify `src/components/ui/*` (including `rich-text-editor.tsx`), `components/website-cms/foyertech/`, `foyertechCmsApi.ts`, or `AGENTS.md`.
- **Theme parity:** Never hardcode light-only hex colors (`#ffffff`, `#0f172a`, etc.) — use semantic Tailwind v4 tokens (`bg-card`, `bg-muted`, `bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-destructive`).
- **Single lead source:** Zero duplicate `LeadsTab` or `PegattoCmsLeads` tag; all website leads live in Superadmin's main CRM Leads module.
- **Demo video thumbnails:** Manual optional `custom_thumbnail` R2 picker (Option B — no client-side `<video>`+`<canvas>` frame extraction).
- **Test runner:** `npx vitest run src/service/api/__tests__/pegattoCmsApi.test.ts src/components/website-cms/pegatto/` and `npx tsc --noEmit`.

## Review Focus
- **TipTap SSR hydration & R2 image insertion (`PegattoRichTextEditor.tsx`):** `useEditor` must pass `immediatelyRender: false` to prevent Next.js SSR hydration errors; inserting an image via `PegattoMediaPickerModal` must insert an `<img>` with the R2 `url` and `alt` into editor HTML, and table controls must cleanly insert/modify tables without breaking controlled `value`/`onChange` sync.
- **Draft vs. Publish Save Bar State Machine (`PostEditorScreen.tsx` & `LandingPageEditorScreen.tsx`):** Draft/new records must show `Save Draft` + `Publish`, whereas already-published records must show `Unpublish` (with confirmation dialog) + `Update` so editing a live article never silently unpublishes it. Existing `cta` fields on migrated posts must never be wiped on edit.
- **Client-side media upload guard & `409 Conflict` force-delete (`PegattoMediaLibraryScreen.tsx` & `PegattoMediaPickerModal.tsx`):** Must reject images `> 2 MB` and videos `> 80 MB` client-side before sending `FormData`; on `409 Conflict`, must display `referenced_by` entries (handling both slugged posts/landing pages and non-slugged authors) with an explicit `Force Delete (?force=true)` confirmation.
- **Comments Master-Detail moderation (`CommentsModerationTab.tsx`):** Must display real `commenter_email` (admin-only), handle nested replies cleanly, send `POST comments/reply/` for inline author replies (`is_author: true`), and warn that deleting a parent comment cascade-deletes child replies.
- **Sidebar deep-link active state (`Navigation.tsx`):** Email alert deep links (`/website-cms/pegatto/comments`, `/newsletter`, `/assessments`) and editor routes (`/website-cms/pegatto/blog/posts/12`, `/website-cms/pegatto/landing-pages/5`) must highlight the right parent sub-item and auto-expand `Pegatto Website`.

---

### Task 1: TipTap Dependencies, `baseApi` Tag Types, RTK Query API (`pegattoCmsApi.ts`), and Sidebar Navigation

**Files:**
- Modify: `package.json`, `package-lock.json` (install TipTap packages)
- Modify: `src/service/baseApi.ts` (add 13 `PegattoCms*` tag types)
- Modify: `src/components/layout/Navigation.tsx` (add `Pegatto Website` under `Website CMS` + `isRouteActive` matchers)
- Create: `src/service/api/pegattoCmsApi.ts`
- Create: `src/service/api/__tests__/pegattoCmsApi.test.ts`
- Create: `src/components/website-cms/pegatto/__tests__/PegattoNavigation.test.ts`

**Interfaces:**
- Produces:
  - All TypeScript DTOs matching Phase 1 `pegatto_cms/serializers.py` (`PegattoMediaItem`, `PegattoMediaRef`, `PegattoMediaReference`, `PegattoAuthor`, `PegattoCategory`, `PegattoTag`, `PegattoPost`, `PegattoPostCta`, `PegattoLandingPage`, `PegattoProductDemo`, `PegattoCommentOverviewItem`, `PegattoAdminComment`, `PegattoNewsletterSubscriber`, `PegattoAssessmentTemplate`, `PegattoAssessmentSubmission`, `PegattoEmailConfig`, `PegattoEmailSettings`, `PegattoRevalidationResult`).
  - Helpers: `PEGATTO_MAX_IMAGE_BYTES` (2 MB), `PEGATTO_MAX_VIDEO_BYTES` (80 MB), `validatePegattoMediaFile(file: File): string | null`, `buildPegattoMediaUploadFormData`, `buildPegattoDeleteMediaUrl`, `buildPegattoQueryString`.
  - All RTK Query hooks exported from `pegattoCmsApi`.

- [ ] **Step 1: Install TipTap packages (`--legacy-peer-deps` if needed for React 19 peer alignment)**
  - Packages: `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-underline`, `@tiptap/extension-link`, `@tiptap/extension-image`, `@tiptap/extension-table`, `@tiptap/extension-table-row`, `@tiptap/extension-table-cell`, `@tiptap/extension-table-header`, `@tiptap/extension-placeholder`.

- [ ] **Step 2: Write failing tests in `pegattoCmsApi.test.ts` and `PegattoNavigation.test.ts`**
  - Test `validatePegattoMediaFile` (accepts ≤2MB image & ≤80MB video, rejects >2MB image, >80MB video, and disallowed MIME like `application/pdf`).
  - Test query string / FormData / `?force=true` URL builders and all 13 `PegattoCms*` tags registered on `baseApi`.
  - Test `isRouteActive` for all 5 Pegatto sidebar links plus `/comments`, `/newsletter`, `/assessments`, `/blog/posts/12`, `/landing-pages/new`.

- [ ] **Step 3: Run tests to verify RED**
  - Run: `npx vitest run src/service/api/__tests__/pegattoCmsApi.test.ts src/components/website-cms/pegatto/__tests__/PegattoNavigation.test.ts`
  - Expected: FAIL (`Cannot find module`).

- [ ] **Step 4: Implement `baseApi.ts` tags, `pegattoCmsApi.ts`, and `Navigation.tsx` Pegatto group + `isRouteActive` rules**

- [ ] **Step 5: Run tests to verify GREEN & Commit Task 1**
  - Run: `npx vitest run src/service/api/__tests__/pegattoCmsApi.test.ts src/components/website-cms/pegatto/__tests__/PegattoNavigation.test.ts`
  - Expected: PASS (0 failures).
  - Commit: `feat(pegatto-cms): add TipTap deps, pegattoCmsApi RTK Query slice, and sidebar navigation`

---

### Task 2: Shared Pegatto Primitives & R2 Media Library (`PegattoMediaLibraryScreen`, `MediaPicker`, `TagsCombobox`)

**Files:**
- Create: `src/components/website-cms/pegatto/PegattoPageHeader.tsx`
- Create: `src/components/website-cms/pegatto/PegattoCharCounter.tsx`
- Create: `src/components/website-cms/pegatto/PegattoTagsCombobox.tsx`
- Create: `src/components/website-cms/pegatto/media/PegattoMediaPickerModal.tsx`
- Create: `src/components/website-cms/pegatto/media/PegattoMediaPickerField.tsx`
- Create: `src/components/website-cms/pegatto/media/PegattoMediaLibraryScreen.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/media/page.tsx`
- Create: `src/components/website-cms/pegatto/__tests__/PegattoMediaLibraryScreen.test.tsx`

**Interfaces:**
- Produces:
  - `PegattoPageHeader`, `PegattoCharCounter` (amber ≥ 85%, destructive > 100%)
  - `PegattoTagsCombobox({ selectedIds, selectedSummaries, onChange })` (debounced `GET tags/?search=` + inline `POST tags/` quick-create)
  - `PegattoMediaPickerField({ label, value, media, acceptTypes?, required?, error?, onChange })`
  - `PegattoMediaPickerModal({ open, onOpenChange, selectedId, acceptTypes?, onSelect })`
  - `PegattoMediaLibraryScreen` (full `/website-cms/pegatto/media` page)

- [ ] **Step 1: Write failing tests in `PegattoMediaLibraryScreen.test.tsx`**
  - Test client-side rejection of >2MB image and >80MB video before mutation fires.
  - Test search + `resource_type` (`image`/`video`) filter + edit metadata (`alt`/`caption`/`notes`).
  - Test `409 Conflict` delete response displaying `referenced_by` items (both slugged post and non-slugged author) and confirming `Force Delete` calls `deletePegattoMedia({ id, force: true })`.

- [ ] **Step 2: Run test to verify RED**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/PegattoMediaLibraryScreen.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement shared Pegatto primitives, Media Picker, Tags Combobox, Media Library screen, and `/media/page.tsx`**

- [ ] **Step 4: Run test to verify GREEN & Commit Task 2**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/PegattoMediaLibraryScreen.test.tsx`
  - Expected: PASS (0 failures).
  - Commit: `feat(pegatto-cms): add shared primitives, Tags combobox, Media Picker, and R2 Media Library`

---

### Task 3: Payload-Style TipTap Rich-Text Editor (`PegattoRichTextEditor.tsx`)

**Files:**
- Create: `src/components/website-cms/pegatto/editor/PegattoRichTextEditor.tsx`
- Create: `src/components/website-cms/pegatto/editor/pegatto-editor.css` (scoped `.pegatto-prose` semantic Light/Dark styling for headings, tables, blockquotes, lists, code, images)
- Create: `src/components/website-cms/pegatto/__tests__/PegattoRichTextEditor.test.tsx`

**Interfaces:**
- Consumes: `PegattoMediaPickerModal` (Task 2).
- Produces: `PegattoRichTextEditor({ value: string; onChange: (html: string) => void; placeholder?: string; error?: string })` using `immediatelyRender: false`, Heading (`P/H1/H2/H3/H4`), Bold/Italic/Underline/Strike/Code, Bullet/Ordered List, Blockquote, Link popover, Table controls (`insertTable`, `addRowAfter`, `deleteRow`, `addColumnAfter`, `deleteColumn`, `toggleHeaderRow`, `deleteTable`), Insert Image via `PegattoMediaPickerModal` (`acceptTypes="image"`), Horizontal Rule, Undo/Redo.

- [ ] **Step 1: Write failing tests in `PegattoRichTextEditor.test.tsx`**
  - Test editor renders initial HTML (`<h2>Heading</h2><table>...</table>`) and full toolbar controls (headings, bold, lists, table menu, insert image).
  - Test clicking **Insert Image** opens `PegattoMediaPickerModal` (`acceptTypes="image"`), and selecting an R2 media item inserts `<img src="..." alt="...">` and invokes `onChange` with updated HTML.
  - Test external `value` reset (e.g., Discard) updates editor content cleanly without infinite update loops.

- [ ] **Step 2: Run test to verify RED**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/PegattoRichTextEditor.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement `PegattoRichTextEditor.tsx` and scoped `pegatto-editor.css`**

- [ ] **Step 4: Run test to verify GREEN & Commit Task 3**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/PegattoRichTextEditor.test.tsx`
  - Expected: PASS (0 failures).
  - Commit: `feat(pegatto-cms): add Payload-style TipTap rich-text editor with tables and R2 image picker`

---

### Task 4: Blog & Content Hub (`Posts`, `PostEditorScreen`, `Categories`, `Tags`, `Authors`)

**Files:**
- Create: `src/components/website-cms/pegatto/blog/BlogContentHub.tsx`
- Create: `src/components/website-cms/pegatto/blog/PostsListTab.tsx`
- Create: `src/components/website-cms/pegatto/blog/PostEditorScreen.tsx`
- Create: `src/components/website-cms/pegatto/blog/CategoriesTab.tsx`
- Create: `src/components/website-cms/pegatto/blog/TagsTab.tsx`
- Create: `src/components/website-cms/pegatto/blog/AuthorsTab.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/blog/page.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/blog/posts/new/page.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/blog/posts/[id]/page.tsx`
- Create: `src/components/website-cms/pegatto/__tests__/BlogModule.test.tsx`

**Interfaces:**
- Consumes: `pegattoCmsApi` (Task 1), `PegattoMediaPickerField` & `PegattoTagsCombobox` & `PegattoCharCounter` (Task 2), `PegattoRichTextEditor` (Task 3).
- Produces: Full Blog & Content hub + 2-column `PostEditorScreen` (`Content` [with 6-field collapsible CTA card] | `Publishing` | `SEO` tabs + right sidebar `[Status pill, Category, Author, Tags, Read Time]`, and `Save Draft`/`Publish` vs `Unpublish`+confirm/`Update` sticky save bar).

- [ ] **Step 1: Write failing tests in `BlogModule.test.tsx`**
  - Test `PostEditorScreen` in draft/new mode renders `Save Draft` + `Publish`, auto-generates slug from title, and preserves 6-field `cta` defaults on save.
  - Test `PostEditorScreen` in published mode renders `Unpublish` (with confirmation dialog) + `Update` (never silently reverting status to `draft`).
  - Test backend `400` validation errors display inline beneath fields and show revalidation toast on success (`revalidation.triggered` vs `revalidation.error`).
  - Test Categories, Tags, and Authors CRUD drawers (including Author R2 avatar picker).

- [ ] **Step 2: Run test to verify RED**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/BlogModule.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement Blog hub, `PostEditorScreen`, taxonomy/author tabs, and all 3 App Router pages**

- [ ] **Step 4: Run test to verify GREEN & Commit Task 4**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/BlogModule.test.tsx`
  - Expected: PASS (0 failures).
  - Commit: `feat(pegatto-cms): add Blog hub, Payload-style Post editor, and Categories/Tags/Authors screens`

---

### Task 5: Landing Pages 7-Tab Editor & Product Demos (`LandingDemosHub`)

**Files:**
- Create: `src/components/website-cms/pegatto/landing-pages/LandingDemosHub.tsx`
- Create: `src/components/website-cms/pegatto/landing-pages/LandingPagesListTab.tsx`
- Create: `src/components/website-cms/pegatto/landing-pages/LandingPageEditorScreen.tsx`
- Create: `src/components/website-cms/pegatto/landing-pages/ProductDemosTab.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/landing-pages/page.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/landing-pages/new/page.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/landing-pages/[id]/page.tsx`
- Create: `src/components/website-cms/pegatto/__tests__/LandingAndDemos.test.tsx`

**Interfaces:**
- Consumes: `pegattoCmsApi` (Task 1), `PegattoMediaPickerField`, `PegattoTagsCombobox`, `PegattoCharCounter` (Task 2).
- Produces: 7-tab `LandingPageEditorScreen` (`Hero`, `The Problem`, `What Is Inside`, `Built for Every User`, `FAQ`, `Final CTA`, `SEO` with repeatable cards for `problem_paragraphs` 1–3, `modules` 4–8, `roles` 3–6, `faq_items` 3–8, exact char counters, and `Save Draft`/`Publish` vs `Unpublish`/`Update` bar) + `ProductDemosTab` (required video picker + optional manual `custom_thumbnail` picker).

- [ ] **Step 1: Write failing tests in `LandingAndDemos.test.tsx`**
  - Test switching across all 7 tabs, adding/reordering/removing repeatable array items (`modules`, `roles`, `faq_items`), and draft vs published sticky save bar actions.
  - Test `LandingPagesListTab` industry filter pills (`pegatto-education`, `pegatto-it`, `pegatto-people`, `pegatto-retail`, `pegatto-real-estate`).
  - Test `ProductDemosTab` create/edit drawer submitting `video` ID + optional `custom_thumbnail` ID (manual Option B).

- [ ] **Step 2: Run test to verify RED**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/LandingAndDemos.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement Landing Pages & Product Demos screens and all 3 App Router pages**

- [ ] **Step 4: Run test to verify GREEN & Commit Task 5**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/LandingAndDemos.test.tsx`
  - Expected: PASS (0 failures).
  - Commit: `feat(pegatto-cms): add 7-tab Landing Page editor and Product Demos management`

---

### Task 6: Engagement Hub (`CommentsModerationTab`, `NewsletterTab`, `AssessmentsTab`)

**Files:**
- Create: `src/components/website-cms/pegatto/engagement/EngagementHub.tsx`
- Create: `src/components/website-cms/pegatto/engagement/CommentsModerationTab.tsx`
- Create: `src/components/website-cms/pegatto/engagement/NewsletterTab.tsx`
- Create: `src/components/website-cms/pegatto/engagement/AssessmentsTab.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/engagement/page.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/comments/page.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/newsletter/page.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/assessments/page.tsx`
- Create: `src/components/website-cms/pegatto/__tests__/EngagementScreens.test.tsx`

**Interfaces:**
- Consumes: `pegattoCmsApi` (Task 1), `PegattoPageHeader`, `PegattoCharCounter` (Task 2).
- Produces:
  - `EngagementHub({ initialTab?: 'comments' | 'newsletter' | 'assessments' })`
  - `CommentsModerationTab` (Master-Detail: left posts sorted by pending count, right nested thread with real `commenter_email`, status change, inline Reply as Author, cascade delete confirmation)
  - `NewsletterTab` (filters, quick Add, status toggle, delete)
  - `AssessmentsTab` (Submissions table with flat `submitter_*` fields, dynamic `${score} / ${max_score}`, band & CRM badges, detail `Sheet` rendering `answers`/`gap_findings`/`strengths`; Templates 5-product editor preserving `question.id` and generating `${product}-q${Date.now()}` on new questions)

- [ ] **Step 1: Write failing tests in `EngagementScreens.test.tsx`**
  - Test `CommentsModerationTab` renders post list with pending counts, opens thread showing real `commenter_email`, submits inline author reply (`replyPegattoComment`), changes status (`published` → `spam`), and confirms cascade delete.
  - Test `NewsletterTab` status/source filters and add/unsubscribe actions.
  - Test `AssessmentsTab` Submissions table renders `${score} / ${max_score}`, `submitter_name`/`submitter_company`/`crm_lead_id`, and opens detail `Sheet` with answers/gaps/strengths; Templates editor adds a question with generated ID and preserves existing question IDs on save.

- [ ] **Step 2: Run test to verify RED**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/EngagementScreens.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement Engagement hub, 3 tabs, and all 4 App Router pages (`/engagement`, `/comments`, `/newsletter`, `/assessments`)**

- [ ] **Step 4: Run test to verify GREEN & Commit Task 6**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/EngagementScreens.test.tsx`
  - Expected: PASS (0 failures).
  - Commit: `feat(pegatto-cms): add Engagement hub with Comments moderation, Newsletter, and Assessments`

---

### Task 7: Email & SMTP Hub (`NotificationSettingsTab`, `PegattoEmailConfigsTab`) + Full Verification

**Files:**
- Create: `src/components/website-cms/pegatto/email/PegattoEmailHub.tsx`
- Create: `src/components/website-cms/pegatto/email/NotificationSettingsTab.tsx`
- Create: `src/components/website-cms/pegatto/email/PegattoEmailConfigsTab.tsx`
- Create: `src/components/website-cms/pegatto/email/PegattoEmailConfigDrawer.tsx`
- Create: `src/components/website-cms/pegatto/email/PegattoTestEmailDialog.tsx`
- Create: `src/app/(authenticated)/website-cms/pegatto/email/page.tsx`
- Create: `src/components/website-cms/pegatto/__tests__/EmailHub.test.tsx`

**Interfaces:**
- Consumes: `pegattoCmsApi` (Task 1), `PegattoPageHeader` (Task 2).
- Produces: Full `/website-cms/pegatto/email` hub (`Notification Settings` with master toggle, recipient email chips [min 1], 6 channel toggles; `SMTP Configs` table + create/edit `Sheet` preserving password when blank + `ConfirmDeleteDialog` + `Send Test Email` dialog).

- [ ] **Step 1: Write failing tests in `EmailHub.test.tsx`**
  - Test `NotificationSettingsTab` prevents removing the last recipient email, toggles channel switches, and PATCHes `email-settings/`.
  - Test `PegattoEmailConfigsTab` creates/edits SMTP config (omitting password on edit preserves existing encrypted password) and submits `PegattoTestEmailDialog` with success/error toast.

- [ ] **Step 2: Run test to verify RED**
  - Run: `npx vitest run src/components/website-cms/pegatto/__tests__/EmailHub.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement Email & SMTP hub components and `/email/page.tsx`**

- [ ] **Step 4: Run Full Fresh Verification (`verification-before-completion`)**
  - Run Pegatto + Foyertech Vitest suites: `npx vitest run src/service/api/__tests__/pegattoCmsApi.test.ts src/components/website-cms/pegatto/ src/service/api/__tests__/foyertechCmsApi.test.ts src/components/website-cms/foyertech/` → 0 failures!
  - Run TypeScript check: `npx tsc --noEmit` → exit 0!

- [ ] **Step 5: Commit Task 7**
  - Commit: `feat(pegatto-cms): add Notification Settings and encrypted SMTP Configs hub`
