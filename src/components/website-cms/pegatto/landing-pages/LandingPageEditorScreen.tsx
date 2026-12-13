'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  PEGATTO_LANDING_INDUSTRIES,
  type PegattoLandingFaqItem,
  type PegattoLandingIndustry,
  type PegattoLandingModule,
  type PegattoLandingPage,
  type PegattoLandingPagePayload,
  type PegattoLandingRole,
  type PegattoMediaRef,
  type PegattoProblemParagraph,
  type PegattoPublishStatus,
  useCreatePegattoLandingPageMutation,
  useDeletePegattoLandingPageMutation,
  useGetPegattoLandingPageQuery,
  useUpdatePegattoLandingPageMutation,
} from '@/service/api/pegattoCmsApi';
import { PegattoCharCounter } from '../PegattoCharCounter';
import { PegattoPageHeader } from '../PegattoPageHeader';
import {
  type PegattoTagOption,
  PegattoTagsCombobox,
} from '../PegattoTagsCombobox';
import {
  extractPegattoFieldErrors,
  formatPegattoSlug,
  showPegattoRevalidationToast,
} from '../blog/blogHelpers';
import { PegattoMediaPickerField } from '../media/PegattoMediaPickerField';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

export interface LandingPageEditorScreenProps {
  landingPageId?: number;
  backHref?: string;
}

type LandingTabValue =
  | 'hero'
  | 'problem'
  | 'inside'
  | 'roles'
  | 'faq'
  | 'cta'
  | 'seo';

interface KeyedItem<T> {
  _key: string;
  data: T;
}

const LANDING_TABS: ReadonlyArray<{ value: LandingTabValue; label: string }> = [
  { value: 'hero', label: 'Hero' },
  { value: 'problem', label: 'The Problem' },
  { value: 'inside', label: 'What Is Inside' },
  { value: 'roles', label: 'Built for Every User' },
  { value: 'faq', label: 'FAQ' },
  { value: 'cta', label: 'Final CTA' },
  { value: 'seo', label: 'SEO' },
];

const TAB_FIELD_GROUPS: Readonly<Record<LandingTabValue, ReadonlySet<string>>> = {
  hero: new Set([
    'hero_h1',
    'hero_tagline',
    'hero_description',
    'hero_image',
    'primary_cta_text',
    'primary_cta_href',
    'secondary_cta_text',
    'secondary_cta_href',
  ]),
  problem: new Set(['problem_h2', 'problem_paragraphs', 'problem_pull_out']),
  inside: new Set(['inside_h2', 'inside_intro', 'inside_image', 'modules']),
  roles: new Set(['roles_h2', 'roles_image', 'roles']),
  faq: new Set(['faq_h2', 'faq_items']),
  cta: new Set([
    'cta_h2',
    'cta_description',
    'cta_button_text',
    'cta_button_href',
    'cta_reassurance',
  ]),
  seo: new Set([
    'primary_keyword',
    'secondary_keywords',
    'canonical_url',
    'meta_title',
    'meta_description',
    'meta_image',
  ]),
};

const INDUSTRY_ITEMS = PEGATTO_LANDING_INDUSTRIES.map((item) => ({
  value: item.value,
  label: item.label,
}));

function getErrorTab(fieldKey: string): LandingTabValue | null {
  const rootKey = fieldKey.split('.')[0];
  for (const tab of LANDING_TABS) {
    if (TAB_FIELD_GROUPS[tab.value].has(rootKey)) {
      return tab.value;
    }
  }
  return null;
}

function resolveFirstErrorTab(
  errors: Record<string, string>,
): LandingTabValue | null {
  const errorTabs = new Set<LandingTabValue>();
  for (const [key, msg] of Object.entries(errors)) {
    if (!msg) continue;
    const tab = getErrorTab(key);
    if (tab) errorTabs.add(tab);
  }
  for (const tab of LANDING_TABS) {
    if (errorTabs.has(tab.value)) {
      return tab.value;
    }
  }
  return null;
}

function extract400FieldErrors(err: unknown): Record<string, string> {
  if (!err || typeof err !== 'object') return {};
  if ((err as { status?: unknown }).status !== 400) return {};
  return extractPegattoFieldErrors(err);
}

function buildLandingHydrationKey(page?: PegattoLandingPage): string | null {
  if (!page) return null;
  return `${page.id}:${page.updated_at}:${page.status}`;
}

interface RepeatableSectionProps<T> {
  title: string;
  description: string;
  itemLabel: string;
  addButtonLabel: string;
  items: KeyedItem<T>[];
  minRows: number;
  maxRows: number;
  error?: string;
  createEmptyItem: () => T;
  getSummary: (item: T, index: number) => string;
  onChange: (nextItems: KeyedItem<T>[]) => void;
  renderFields: (
    item: T,
    index: number,
    updateItem: (patch: Partial<T>) => void,
    itemKey: string,
  ) => React.ReactNode;
}

/** Shared repeatable-card list handling Add, Move Up/Down, Collapse/Expand, and Remove with stable keys. */
function RepeatableSection<T extends object>({
  title,
  description,
  itemLabel,
  addButtonLabel,
  items,
  minRows,
  maxRows,
  error,
  createEmptyItem,
  getSummary,
  onChange,
  renderFields,
}: RepeatableSectionProps<T>) {
  const keySeqRef = useRef(0);
  const [collapsedKeys, setCollapsedKeys] = useState<Record<string, boolean>>(
    {},
  );

  function nextKey(): string {
    keySeqRef.current += 1;
    return `${itemLabel.toLowerCase()}-${Date.now()}-${keySeqRef.current}`;
  }

  function handleAdd() {
    if (items.length >= maxRows) return;
    onChange([...items, { _key: nextKey(), data: createEmptyItem() }]);
  }

  function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onChange(next);
  }

  function handleRemove(index: number) {
    const removed = items[index];
    onChange(items.filter((_, idx) => idx !== index));
    if (removed) {
      setCollapsedKeys((prev) => {
        if (!(removed._key in prev)) return prev;
        const copy = { ...prev };
        delete copy[removed._key];
        return copy;
      });
    }
  }

  function handleToggleCollapse(itemKey: string) {
    setCollapsedKeys((prev) => ({ ...prev, [itemKey]: !prev[itemKey] }));
  }

  function handleUpdateItem(index: number, patch: Partial<T>) {
    onChange(
      items.map((entry, idx) =>
        idx === index ? { ...entry, data: { ...entry.data, ...patch } } : entry,
      ),
    );
  }

  const belowPublishMin = items.length < minRows;

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            <Badge
              variant={belowPublishMin ? 'outline' : 'secondary'}
              className={cn(
                'font-mono text-xs',
                belowPublishMin
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-foreground',
              )}
            >
              {items.length} / {maxRows} (min {minRows} to publish)
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={items.length >= maxRows}
          onClick={handleAdd}
          className="border-border text-foreground"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {addButtonLabel}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-background/60 px-4 py-6 text-center text-xs text-muted-foreground">
          No {itemLabel.toLowerCase()} items yet. Click &ldquo;{addButtonLabel}
          &rdquo; to add one.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((entry, index) => {
            const isCollapsed = Boolean(collapsedKeys[entry._key]);
            const summary = getSummary(entry.data, index);

            return (
              <Card key={entry._key} className="border-border bg-card py-0">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-2">
                  <span className="truncate text-xs font-medium text-foreground">
                    {summary}
                  </span>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === 0}
                      onClick={() => handleMove(index, -1)}
                      aria-label={`Move ${itemLabel} ${index + 1} up`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === items.length - 1}
                      onClick={() => handleMove(index, 1)}
                      aria-label={`Move ${itemLabel} ${index + 1} down`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-expanded={!isCollapsed}
                      onClick={() => handleToggleCollapse(entry._key)}
                      aria-label={
                        isCollapsed
                          ? `Expand ${itemLabel} ${index + 1}`
                          : `Collapse ${itemLabel} ${index + 1}`
                      }
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {isCollapsed ? (
                        <ChevronDown
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => handleRemove(index)}
                      aria-label={`Remove ${itemLabel} ${index + 1}`}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {!isCollapsed ? (
                  <CardContent className="space-y-3 p-4">
                    {renderFields(
                      entry.data,
                      index,
                      (patch) => handleUpdateItem(index, patch),
                      entry._key,
                    )}
                  </CardContent>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function toKeyedList<T>(prefix: string, list?: T[]): KeyedItem<T>[] {
  return (list ?? []).map((data, idx) => ({
    _key: `${prefix}-hydrated-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    data,
  }));
}

/** 7-tab Pegatto Landing Page editor supporting create, edit, draft/publish state machine, and repeatable sections. */
export function LandingPageEditorScreen({
  landingPageId,
  backHref = '/website-cms/pegatto/landing-pages',
}: LandingPageEditorScreenProps) {
  const router = useRouter();
  const isEditMode = landingPageId !== undefined;

  const titleInputId = useId();
  const slugInputId = useId();
  const industrySelectId = useId();
  const heroH1Id = useId();
  const heroTaglineId = useId();
  const heroDescId = useId();
  const primaryCtaTextId = useId();
  const primaryCtaHrefId = useId();
  const secondaryCtaTextId = useId();
  const secondaryCtaHrefId = useId();
  const problemH2Id = useId();
  const problemPullOutId = useId();
  const insideH2Id = useId();
  const insideIntroId = useId();
  const rolesH2Id = useId();
  const faqH2Id = useId();
  const ctaH2Id = useId();
  const ctaDescId = useId();
  const ctaButtonTextId = useId();
  const ctaButtonHrefId = useId();
  const ctaReassuranceId = useId();
  const primaryKeywordId = useId();
  const secondaryKeywordsId = useId();
  const canonicalUrlId = useId();
  const metaTitleId = useId();
  const metaDescId = useId();

  const pageQuery = useGetPegattoLandingPageQuery(landingPageId ?? 0, {
    skip: !isEditMode,
  });

  const [createLandingPage, { isLoading: isCreating }] =
    useCreatePegattoLandingPageMutation();
  const [updateLandingPage, { isLoading: isUpdating }] =
    useUpdatePegattoLandingPageMutation();
  const [deleteLandingPage, { isLoading: isDeleting }] =
    useDeletePegattoLandingPageMutation();

  const isSaving = isCreating || isUpdating;
  const loadedPage = isEditMode ? pageQuery.data : undefined;
  const hydratedKeyRef = useRef<string | null>(
    buildLandingHydrationKey(loadedPage),
  );

  const [activeTab, setActiveTab] = useState<LandingTabValue>('hero');
  const [isDirty, setIsDirty] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(isEditMode);
  const [unpublishDialogOpen, setUnpublishDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Top identity strip
  const [title, setTitle] = useState(() => loadedPage?.title ?? '');
  const [slug, setSlug] = useState(() => loadedPage?.slug ?? '');
  const [industry, setIndustry] = useState<PegattoLandingIndustry>(
    () => loadedPage?.industry ?? 'pegatto-education',
  );
  const [tags, setTags] = useState<number[]>(() => loadedPage?.tags ?? []);
  const [tagSummaries, setTagSummaries] = useState<PegattoTagOption[]>(
    () => loadedPage?.tag_summaries ?? [],
  );
  const [status, setStatus] = useState<PegattoPublishStatus>(
    () => loadedPage?.status ?? 'draft',
  );

  // 1. Hero
  const [heroH1, setHeroH1] = useState(() => loadedPage?.hero_h1 ?? '');
  const [heroTagline, setHeroTagline] = useState(
    () => loadedPage?.hero_tagline ?? '',
  );
  const [heroDescription, setHeroDescription] = useState(
    () => loadedPage?.hero_description ?? '',
  );
  const [heroImage, setHeroImage] = useState<number | null>(
    () => loadedPage?.hero_image ?? null,
  );
  const [primaryCtaText, setPrimaryCtaText] = useState(
    () => loadedPage?.primary_cta_text ?? '',
  );
  const [primaryCtaHref, setPrimaryCtaHref] = useState(
    () => loadedPage?.primary_cta_href ?? '',
  );
  const [secondaryCtaText, setSecondaryCtaText] = useState(
    () => loadedPage?.secondary_cta_text ?? '',
  );
  const [secondaryCtaHref, setSecondaryCtaHref] = useState(
    () => loadedPage?.secondary_cta_href ?? '',
  );

  // 2. The Problem
  const [problemH2, setProblemH2] = useState(
    () => loadedPage?.problem_h2 ?? '',
  );
  const [problemParagraphs, setProblemParagraphs] = useState<
    KeyedItem<PegattoProblemParagraph>[]
  >(() => toKeyedList('para', loadedPage?.problem_paragraphs));
  const [problemPullOut, setProblemPullOut] = useState(
    () => loadedPage?.problem_pull_out ?? '',
  );

  // 3. What Is Inside
  const [insideH2, setInsideH2] = useState(() => loadedPage?.inside_h2 ?? '');
  const [insideIntro, setInsideIntro] = useState(
    () => loadedPage?.inside_intro ?? '',
  );
  const [insideImage, setInsideImage] = useState<number | null>(
    () => loadedPage?.inside_image ?? null,
  );
  const [modules, setModules] = useState<KeyedItem<PegattoLandingModule>[]>(
    () => toKeyedList('mod', loadedPage?.modules),
  );

  // 4. Built for Every User
  const [rolesH2, setRolesH2] = useState(() => loadedPage?.roles_h2 ?? '');
  const [rolesImage, setRolesImage] = useState<number | null>(
    () => loadedPage?.roles_image ?? null,
  );
  const [roles, setRoles] = useState<KeyedItem<PegattoLandingRole>[]>(() =>
    toKeyedList('role', loadedPage?.roles),
  );

  // 5. FAQ
  const [faqH2, setFaqH2] = useState(() => loadedPage?.faq_h2 ?? '');
  const [faqItems, setFaqItems] = useState<KeyedItem<PegattoLandingFaqItem>[]>(
    () => toKeyedList('faq', loadedPage?.faq_items),
  );

  // 6. Final CTA
  const [ctaH2, setCtaH2] = useState(() => loadedPage?.cta_h2 ?? '');
  const [ctaDescription, setCtaDescription] = useState(
    () => loadedPage?.cta_description ?? '',
  );
  const [ctaButtonText, setCtaButtonText] = useState(
    () => loadedPage?.cta_button_text ?? '',
  );
  const [ctaButtonHref, setCtaButtonHref] = useState(
    () => loadedPage?.cta_button_href ?? '',
  );
  const [ctaReassurance, setCtaReassurance] = useState(
    () => loadedPage?.cta_reassurance ?? '',
  );

  // 7. SEO
  const [primaryKeyword, setPrimaryKeyword] = useState(
    () => loadedPage?.primary_keyword ?? '',
  );
  const [secondaryKeywords, setSecondaryKeywords] = useState(
    () => loadedPage?.secondary_keywords ?? '',
  );
  const [canonicalUrl, setCanonicalUrl] = useState(
    () => loadedPage?.canonical_url ?? '',
  );
  const [metaTitle, setMetaTitle] = useState(
    () => loadedPage?.meta_title ?? '',
  );
  const [metaDescription, setMetaDescription] = useState(
    () => loadedPage?.meta_description ?? '',
  );
  const [metaImage, setMetaImage] = useState<number | null>(
    () => loadedPage?.meta_image ?? null,
  );

  const [mediaMap, setMediaMap] = useState<Record<string, PegattoMediaRef>>(
    () => ({
      ...(loadedPage?.resolved_media ?? {}),
    }),
  );

  function applySnapshot(page: PegattoLandingPage) {
    setTitle(page.title ?? '');
    setSlug(page.slug ?? '');
    setIndustry(page.industry);
    setTags(page.tags ?? []);
    setTagSummaries(page.tag_summaries ?? []);
    setStatus(page.status);

    setHeroH1(page.hero_h1 ?? '');
    setHeroTagline(page.hero_tagline ?? '');
    setHeroDescription(page.hero_description ?? '');
    setHeroImage(page.hero_image ?? null);
    setPrimaryCtaText(page.primary_cta_text ?? '');
    setPrimaryCtaHref(page.primary_cta_href ?? '');
    setSecondaryCtaText(page.secondary_cta_text ?? '');
    setSecondaryCtaHref(page.secondary_cta_href ?? '');

    setProblemH2(page.problem_h2 ?? '');
    setProblemParagraphs(toKeyedList('para', page.problem_paragraphs));
    setProblemPullOut(page.problem_pull_out ?? '');

    setInsideH2(page.inside_h2 ?? '');
    setInsideIntro(page.inside_intro ?? '');
    setInsideImage(page.inside_image ?? null);
    setModules(toKeyedList('mod', page.modules));

    setRolesH2(page.roles_h2 ?? '');
    setRolesImage(page.roles_image ?? null);
    setRoles(toKeyedList('role', page.roles));

    setFaqH2(page.faq_h2 ?? '');
    setFaqItems(toKeyedList('faq', page.faq_items));

    setCtaH2(page.cta_h2 ?? '');
    setCtaDescription(page.cta_description ?? '');
    setCtaButtonText(page.cta_button_text ?? '');
    setCtaButtonHref(page.cta_button_href ?? '');
    setCtaReassurance(page.cta_reassurance ?? '');

    setPrimaryKeyword(page.primary_keyword ?? '');
    setSecondaryKeywords(page.secondary_keywords ?? '');
    setCanonicalUrl(page.canonical_url ?? '');
    setMetaTitle(page.meta_title ?? '');
    setMetaDescription(page.meta_description ?? '');
    setMetaImage(page.meta_image ?? null);

    setMediaMap((prev) => ({ ...prev, ...(page.resolved_media ?? {}) }));
    setSlugManuallyEdited(true);
    setIsDirty(false);
    setFieldErrors({});
    setFormError(null);
  }

  useEffect(() => {
    if (!loadedPage) return;
    const nextKey = buildLandingHydrationKey(loadedPage);
    if (nextKey === hydratedKeyRef.current) return;
    hydratedKeyRef.current = nextKey;
    applySnapshot(loadedPage);
  }, [loadedPage]);

  const tabErrorCounts = useMemo(() => {
    const counts: Record<LandingTabValue, number> = {
      hero: 0,
      problem: 0,
      inside: 0,
      roles: 0,
      faq: 0,
      cta: 0,
      seo: 0,
    };
    for (const [key, msg] of Object.entries(fieldErrors)) {
      if (!msg) continue;
      const tab = getErrorTab(key);
      if (tab) {
        counts[tab] += 1;
      }
    }
    return counts;
  }, [fieldErrors]);

  function clearFieldError(key: string) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!isEditMode && !slugManuallyEdited) {
      setSlug(formatPegattoSlug(nextTitle));
    }
    setIsDirty(true);
    clearFieldError('title');
  }

  function handleMediaChange(
    setter: React.Dispatch<React.SetStateAction<number | null>>,
    errorKey: string,
    mediaId: number | null,
    mediaRef?: PegattoMediaRef,
  ) {
    setter(mediaId);
    if (mediaRef) {
      setMediaMap((prev) => ({ ...prev, [String(mediaRef.id)]: mediaRef }));
    }
    setIsDirty(true);
    clearFieldError(errorKey);
  }

  function buildPayload(
    targetStatus: PegattoPublishStatus,
  ): PegattoLandingPagePayload {
    return {
      title: title.trim(),
      slug: slug.trim() || undefined,
      industry,
      tags,
      status: targetStatus,
      hero_h1: heroH1.trim(),
      hero_tagline: heroTagline.trim(),
      hero_description: heroDescription.trim(),
      hero_image: heroImage,
      primary_cta_text: primaryCtaText.trim(),
      primary_cta_href: primaryCtaHref.trim(),
      secondary_cta_text: secondaryCtaText.trim(),
      secondary_cta_href: secondaryCtaHref.trim(),
      problem_h2: problemH2.trim(),
      problem_paragraphs: problemParagraphs.map((item) => ({
        text: item.data.text,
      })),
      problem_pull_out: problemPullOut.trim(),
      inside_h2: insideH2.trim(),
      inside_intro: insideIntro.trim(),
      inside_image: insideImage,
      modules: modules.map((item) => ({
        name: item.data.name,
        description: item.data.description,
      })),
      roles_h2: rolesH2.trim(),
      roles_image: rolesImage,
      roles: roles.map((item) => ({
        role: item.data.role,
        description: item.data.description,
      })),
      faq_h2: faqH2.trim(),
      faq_items: faqItems.map((item) => ({
        question: item.data.question,
        answer: item.data.answer,
      })),
      cta_h2: ctaH2.trim(),
      cta_description: ctaDescription.trim(),
      cta_button_text: ctaButtonText.trim(),
      cta_button_href: ctaButtonHref.trim(),
      cta_reassurance: ctaReassurance.trim(),
      primary_keyword: primaryKeyword.trim(),
      secondary_keywords: secondaryKeywords.trim(),
      canonical_url: canonicalUrl.trim(),
      meta_title: metaTitle.trim(),
      meta_description: metaDescription.trim(),
      meta_image: metaImage,
    };
  }

  async function handleSave(targetStatus: PegattoPublishStatus) {
    if (isSaving || isDeleting) return;
    setFieldErrors({});
    setFormError(null);

    const payload = buildPayload(targetStatus);

    try {
      if (isEditMode && landingPageId !== undefined) {
        const res = await updateLandingPage({
          id: landingPageId,
          body: payload,
        }).unwrap();
        const previousStatus = status;
        hydratedKeyRef.current = buildLandingHydrationKey(res);
        applySnapshot(res);
        const actionLabel =
          targetStatus === 'published'
            ? previousStatus === 'published'
              ? 'Landing page updated.'
              : 'Landing page published.'
            : previousStatus === 'published'
              ? 'Landing page unpublished and saved as draft.'
              : 'Draft saved.';
        showPegattoRevalidationToast(res, actionLabel);
      } else {
        const res = await createLandingPage(payload).unwrap();
        setIsDirty(false);
        const actionLabel =
          targetStatus === 'published'
            ? 'Landing page published.'
            : 'Draft saved.';
        showPegattoRevalidationToast(res, actionLabel);
        router.replace(`/website-cms/pegatto/landing-pages/${res.id}`);
      }
    } catch (err) {
      const extracted = extract400FieldErrors(err);
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted);
        if (extracted.non_field_errors || extracted.detail) {
          setFormError(extracted.non_field_errors ?? extracted.detail);
        }
        const errorTab = resolveFirstErrorTab(extracted);
        if (errorTab) {
          setActiveTab(errorTab);
        }
        toast.error('Please fix the highlighted validation errors.');
      } else {
        const message = getPegattoApiErrorMessage(
          err,
          'Failed to save landing page.',
        );
        setFormError(message);
        toast.error(message);
      }
    }
  }

  async function handleConfirmUnpublish() {
    setUnpublishDialogOpen(false);
    await handleSave('draft');
  }

  async function handleConfirmDelete() {
    if (!isEditMode || landingPageId === undefined) return;
    try {
      const res = await deleteLandingPage(landingPageId).unwrap();
      showPegattoRevalidationToast(
        res,
        `Deleted "${title || 'landing page'}".`,
      );
      setDeleteDialogOpen(false);
      router.push(backHref);
    } catch (err) {
      toast.error(
        getPegattoApiErrorMessage(err, 'Failed to delete landing page.'),
      );
    }
  }

  if (isEditMode && pageQuery.isLoading) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading landing page editor"
        className="space-y-6"
      >
        <div className="space-y-2 border-b border-border pb-5">
          <Skeleton className="h-3.5 w-48" />
          <Skeleton className="h-7 w-72" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Card className="border-border bg-card">
          <CardContent className="space-y-4 p-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      </section>
    );
  }

  if (isEditMode && (pageQuery.isError || !loadedPage)) {
    return (
      <section className="space-y-6">
        <PegattoPageHeader
          title="Landing Page"
          breadcrumbs={[
            { label: 'Website CMS' },
            { label: 'Pegatto Website', href: backHref },
            { label: 'Landing Pages & Demos', href: backHref },
            { label: 'Edit Landing Page' },
          ]}
        />
        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load landing page
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(
                pageQuery.error,
                `Landing page #${landingPageId} could not be found.`,
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void pageQuery.refetch()}
              className="border-border text-foreground"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
            <Link
              href={backHref}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'default' }),
                'border-border text-foreground',
              )}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Landing Pages
            </Link>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PegattoPageHeader
        title={isEditMode ? title || 'Edit Landing Page' : 'New Landing Page'}
        badge={slug ? `/${slug}` : undefined}
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Pegatto Website', href: backHref },
          { label: 'Landing Pages & Demos', href: backHref },
          {
            label: isEditMode
              ? title || `Landing Page #${landingPageId}`
              : 'New Landing Page',
          },
        ]}
      />

      {/* Sticky Top Save Bar */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 p-4 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={backHref}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'border-border text-foreground',
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </Link>

          <Badge variant={status === 'published' ? 'default' : 'secondary'}>
            {status === 'published' ? 'Published' : 'Draft'}
          </Badge>

          {isDirty ? (
            <Badge
              variant="outline"
              className="text-amber-600 dark:text-amber-400"
            >
              Unsaved changes
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === 'published' ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving || isDeleting}
                onClick={() => setUnpublishDialogOpen(true)}
                className="border-border text-foreground"
              >
                Unpublish
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSaving || isDeleting}
                onClick={() => void handleSave('published')}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isSaving ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Update
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving || isDeleting}
                onClick={() => void handleSave('draft')}
                className="border-border text-foreground"
              >
                {isSaving ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Save Draft
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSaving || isDeleting}
                onClick={() => void handleSave('published')}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isSaving ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Publish
              </Button>
            </>
          )}

          {isEditMode ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving || isDeleting}
              onClick={() => setDeleteDialogOpen(true)}
              className="border-border text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
        >
          {formError}
        </div>
      ) : null}

      {/* Top Identity Strip */}
      <Card className="border-border bg-card">
        <CardContent className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="space-y-1.5 md:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={titleInputId} className="text-foreground">
                  Title <span className="text-destructive">*</span>
                </Label>
                <PegattoCharCounter current={title.length} max={60} />
              </div>
              <Input
                id={titleInputId}
                value={title}
                onChange={(event) => handleTitleChange(event.target.value)}
                placeholder="e.g. Pegatto Education ERP"
                aria-invalid={Boolean(fieldErrors.title)}
                className="mb-0 border-border bg-background text-foreground"
              />
              {fieldErrors.title ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.title}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <Label htmlFor={slugInputId} className="text-foreground">
                Slug
              </Label>
              <Input
                id={slugInputId}
                value={slug}
                onChange={(event) => {
                  setSlug(event.target.value);
                  setSlugManuallyEdited(true);
                  setIsDirty(true);
                  clearFieldError('slug');
                }}
                placeholder="auto-generated-from-title"
                aria-invalid={Boolean(fieldErrors.slug)}
                className="mb-0 border-border bg-background font-mono text-sm text-foreground"
              />
              {fieldErrors.slug ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.slug}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <Label htmlFor={industrySelectId} className="text-foreground">
                Industry <span className="text-destructive">*</span>
              </Label>
              <Select
                value={industry}
                items={INDUSTRY_ITEMS}
                onValueChange={(value) => {
                  if (value) {
                    setIndustry(value as PegattoLandingIndustry);
                    setIsDirty(true);
                    clearFieldError('industry');
                  }
                }}
              >
                <SelectTrigger
                  id={industrySelectId}
                  className="border-border bg-background text-foreground"
                >
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  {INDUSTRY_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.industry ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {fieldErrors.industry}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col justify-between space-y-1.5 md:col-span-1">
              <span className="text-xs font-medium text-foreground">
                Status
              </span>
              <div className="flex h-9 items-center">
                <Badge
                  variant={status === 'published' ? 'default' : 'secondary'}
                >
                  {status === 'published' ? 'Published' : 'Draft'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-foreground">Tags</Label>
            <PegattoTagsCombobox
              selectedIds={tags}
              selectedSummaries={tagSummaries}
              error={fieldErrors.tags}
              onChange={(nextIds, nextSummaries) => {
                setTags(nextIds);
                if (nextSummaries) {
                  setTagSummaries(nextSummaries);
                }
                setIsDirty(true);
                clearFieldError('tags');
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* 7-Tab Section Editor */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as LandingTabValue)}
        className="space-y-4"
      >
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          {LANDING_TABS.map((tab) => {
            const errCount = tabErrorCounts[tab.value];
            return (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="gap-1.5"
              >
                {tab.label}
                {errCount > 0 ? (
                  <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                    {errCount}
                  </Badge>
                ) : null}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* 1. Hero Tab */}
        <TabsContent value="hero">
          <Card className="border-border bg-card">
            <CardContent className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={heroH1Id} className="text-foreground">
                      Hero H1
                    </Label>
                    <PegattoCharCounter current={heroH1.length} max={140} />
                  </div>
                  <Input
                    id={heroH1Id}
                    value={heroH1}
                    onChange={(event) => {
                      setHeroH1(event.target.value);
                      setIsDirty(true);
                      clearFieldError('hero_h1');
                    }}
                    placeholder="Primary headline above the fold"
                    aria-invalid={Boolean(fieldErrors.hero_h1)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.hero_h1 ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.hero_h1}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={heroTaglineId} className="text-foreground">
                    Hero Tagline
                  </Label>
                  <Input
                    id={heroTaglineId}
                    value={heroTagline}
                    onChange={(event) => {
                      setHeroTagline(event.target.value);
                      setIsDirty(true);
                      clearFieldError('hero_tagline');
                    }}
                    placeholder="Optional eyebrow or tagline"
                    aria-invalid={Boolean(fieldErrors.hero_tagline)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.hero_tagline ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.hero_tagline}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={heroDescId} className="text-foreground">
                    Hero Description
                  </Label>
                  <PegattoCharCounter
                    current={heroDescription.length}
                    max={600}
                  />
                </div>
                <Textarea
                  id={heroDescId}
                  rows={3}
                  value={heroDescription}
                  onChange={(event) => {
                    setHeroDescription(event.target.value);
                    setIsDirty(true);
                    clearFieldError('hero_description');
                  }}
                  placeholder="Supporting copy beneath the Hero H1"
                  aria-invalid={Boolean(fieldErrors.hero_description)}
                  className="border-border bg-background text-foreground"
                />
                {fieldErrors.hero_description ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.hero_description}
                  </p>
                ) : null}
              </div>

              <PegattoMediaPickerField
                label="Hero Image"
                description="Optional hero visual displayed beside or below the hero headline."
                value={heroImage}
                media={
                  heroImage !== null
                    ? (mediaMap[String(heroImage)] ?? null)
                    : null
                }
                acceptTypes="image"
                error={fieldErrors.hero_image}
                onChange={(mediaId, mediaRef) =>
                  handleMediaChange(
                    setHeroImage,
                    'hero_image',
                    mediaId,
                    mediaRef,
                  )
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={primaryCtaTextId} className="text-foreground">
                    Primary CTA Text
                  </Label>
                  <Input
                    id={primaryCtaTextId}
                    value={primaryCtaText}
                    onChange={(event) => {
                      setPrimaryCtaText(event.target.value);
                      setIsDirty(true);
                      clearFieldError('primary_cta_text');
                    }}
                    placeholder="e.g. Book a Demo"
                    aria-invalid={Boolean(fieldErrors.primary_cta_text)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.primary_cta_text ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.primary_cta_text}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={primaryCtaHrefId} className="text-foreground">
                    Primary CTA Href
                  </Label>
                  <Input
                    id={primaryCtaHrefId}
                    value={primaryCtaHref}
                    onChange={(event) => {
                      setPrimaryCtaHref(event.target.value);
                      setIsDirty(true);
                      clearFieldError('primary_cta_href');
                    }}
                    placeholder="/contact"
                    aria-invalid={Boolean(fieldErrors.primary_cta_href)}
                    className="mb-0 border-border bg-background font-mono text-sm text-foreground"
                  />
                  {fieldErrors.primary_cta_href ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.primary_cta_href}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor={secondaryCtaTextId}
                    className="text-foreground"
                  >
                    Secondary CTA Text
                  </Label>
                  <Input
                    id={secondaryCtaTextId}
                    value={secondaryCtaText}
                    onChange={(event) => {
                      setSecondaryCtaText(event.target.value);
                      setIsDirty(true);
                      clearFieldError('secondary_cta_text');
                    }}
                    placeholder="e.g. Watch Product Demo"
                    aria-invalid={Boolean(fieldErrors.secondary_cta_text)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.secondary_cta_text ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.secondary_cta_text}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor={secondaryCtaHrefId}
                    className="text-foreground"
                  >
                    Secondary CTA Href
                  </Label>
                  <Input
                    id={secondaryCtaHrefId}
                    value={secondaryCtaHref}
                    onChange={(event) => {
                      setSecondaryCtaHref(event.target.value);
                      setIsDirty(true);
                      clearFieldError('secondary_cta_href');
                    }}
                    placeholder="#demo"
                    aria-invalid={Boolean(fieldErrors.secondary_cta_href)}
                    className="mb-0 border-border bg-background font-mono text-sm text-foreground"
                  />
                  {fieldErrors.secondary_cta_href ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.secondary_cta_href}
                    </p>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. The Problem Tab */}
        <TabsContent value="problem">
          <Card className="border-border bg-card">
            <CardContent className="space-y-5 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={problemH2Id} className="text-foreground">
                    Problem Heading
                  </Label>
                  <PegattoCharCounter current={problemH2.length} max={140} />
                </div>
                <Input
                  id={problemH2Id}
                  value={problemH2}
                  onChange={(event) => {
                    setProblemH2(event.target.value);
                    setIsDirty(true);
                    clearFieldError('problem_h2');
                  }}
                  placeholder="Section heading explaining customer pain points"
                  aria-invalid={Boolean(fieldErrors.problem_h2)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.problem_h2 ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.problem_h2}
                  </p>
                ) : null}
              </div>

              <RepeatableSection<PegattoProblemParagraph>
                title="Problem Paragraphs"
                description="Add 1 to 3 concise paragraphs describing the problem your buyers face."
                itemLabel="Paragraph"
                addButtonLabel="Add Paragraph"
                items={problemParagraphs}
                minRows={1}
                maxRows={3}
                error={fieldErrors.problem_paragraphs}
                createEmptyItem={() => ({ text: '' })}
                getSummary={(item, index) =>
                  item.text.trim()
                    ? `Paragraph ${index + 1}: ${item.text.trim().slice(0, 60)}`
                    : `Paragraph ${index + 1}`
                }
                onChange={(nextItems) => {
                  setProblemParagraphs(nextItems);
                  setIsDirty(true);
                  clearFieldError('problem_paragraphs');
                }}
                renderFields={(item, index, updateItem, itemKey) => {
                  const textId = `problem-para-${itemKey}`;
                  return (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={textId} className="text-foreground">
                          Paragraph Text #{index + 1}
                        </Label>
                        <PegattoCharCounter
                          current={item.text.length}
                          max={800}
                        />
                      </div>
                      <Textarea
                        id={textId}
                        rows={3}
                        value={item.text}
                        onChange={(event) =>
                          updateItem({ text: event.target.value })
                        }
                        placeholder="Describe a key operational bottleneck..."
                        className="border-border bg-background text-foreground"
                      />
                    </div>
                  );
                }}
              />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={problemPullOutId} className="text-foreground">
                    Pull-Out Quote (Optional)
                  </Label>
                  <PegattoCharCounter
                    current={problemPullOut.length}
                    max={350}
                  />
                </div>
                <Textarea
                  id={problemPullOutId}
                  rows={2}
                  value={problemPullOut}
                  onChange={(event) => {
                    setProblemPullOut(event.target.value);
                    setIsDirty(true);
                    clearFieldError('problem_pull_out');
                  }}
                  placeholder="Optional highlighted callout statistic or quote"
                  aria-invalid={Boolean(fieldErrors.problem_pull_out)}
                  className="border-border bg-background text-foreground"
                />
                {fieldErrors.problem_pull_out ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.problem_pull_out}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. What Is Inside Tab */}
        <TabsContent value="inside">
          <Card className="border-border bg-card">
            <CardContent className="space-y-5 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={insideH2Id} className="text-foreground">
                    Inside Heading
                  </Label>
                  <PegattoCharCounter current={insideH2.length} max={140} />
                </div>
                <Input
                  id={insideH2Id}
                  value={insideH2}
                  onChange={(event) => {
                    setInsideH2(event.target.value);
                    setIsDirty(true);
                    clearFieldError('inside_h2');
                  }}
                  placeholder="e.g. Everything Inside Pegatto"
                  aria-invalid={Boolean(fieldErrors.inside_h2)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.inside_h2 ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.inside_h2}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={insideIntroId} className="text-foreground">
                    Inside Intro (Optional)
                  </Label>
                  <PegattoCharCounter current={insideIntro.length} max={600} />
                </div>
                <Textarea
                  id={insideIntroId}
                  rows={3}
                  value={insideIntro}
                  onChange={(event) => {
                    setInsideIntro(event.target.value);
                    setIsDirty(true);
                    clearFieldError('inside_intro');
                  }}
                  placeholder="Introductory overview before module breakdown"
                  aria-invalid={Boolean(fieldErrors.inside_intro)}
                  className="border-border bg-background text-foreground"
                />
                {fieldErrors.inside_intro ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.inside_intro}
                  </p>
                ) : null}
              </div>

              <PegattoMediaPickerField
                label="Inside Image"
                description="Optional product overview screenshot for this section."
                value={insideImage}
                media={
                  insideImage !== null
                    ? (mediaMap[String(insideImage)] ?? null)
                    : null
                }
                acceptTypes="image"
                error={fieldErrors.inside_image}
                onChange={(mediaId, mediaRef) =>
                  handleMediaChange(
                    setInsideImage,
                    'inside_image',
                    mediaId,
                    mediaRef,
                  )
                }
              />

              <RepeatableSection<PegattoLandingModule>
                title="Product Modules"
                description="Define 4 to 8 product modules highlighted in this section."
                itemLabel="Module"
                addButtonLabel="Add Module"
                items={modules}
                minRows={4}
                maxRows={8}
                error={fieldErrors.modules}
                createEmptyItem={() => ({ name: '', description: '' })}
                getSummary={(item, index) =>
                  item.name.trim()
                    ? `Module ${index + 1}: ${item.name.trim()}`
                    : `Module ${index + 1}`
                }
                onChange={(nextItems) => {
                  setModules(nextItems);
                  setIsDirty(true);
                  clearFieldError('modules');
                }}
                renderFields={(item, index, updateItem, itemKey) => {
                  const nameId = `module-name-${itemKey}`;
                  const descId = `module-desc-${itemKey}`;
                  return (
                    <>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor={nameId} className="text-foreground">
                            Module Name #{index + 1}
                          </Label>
                          <PegattoCharCounter
                            current={item.name.length}
                            max={80}
                          />
                        </div>
                        <Input
                          id={nameId}
                          value={item.name}
                          onChange={(event) =>
                            updateItem({ name: event.target.value })
                          }
                          placeholder="e.g. Admissions & Enrollment"
                          className="mb-0 border-border bg-background text-foreground"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor={descId} className="text-foreground">
                            Module Description #{index + 1}
                          </Label>
                          <PegattoCharCounter
                            current={item.description.length}
                            max={500}
                          />
                        </div>
                        <Textarea
                          id={descId}
                          rows={2}
                          value={item.description}
                          onChange={(event) =>
                            updateItem({ description: event.target.value })
                          }
                          placeholder="What this module automates..."
                          className="border-border bg-background text-foreground"
                        />
                      </div>
                    </>
                  );
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. Built for Every User Tab */}
        <TabsContent value="roles">
          <Card className="border-border bg-card">
            <CardContent className="space-y-5 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={rolesH2Id} className="text-foreground">
                    Roles Heading
                  </Label>
                  <PegattoCharCounter current={rolesH2.length} max={120} />
                </div>
                <Input
                  id={rolesH2Id}
                  value={rolesH2}
                  onChange={(event) => {
                    setRolesH2(event.target.value);
                    setIsDirty(true);
                    clearFieldError('roles_h2');
                  }}
                  placeholder="e.g. Built for Every User"
                  aria-invalid={Boolean(fieldErrors.roles_h2)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.roles_h2 ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.roles_h2}
                  </p>
                ) : null}
              </div>

              <PegattoMediaPickerField
                label="Roles Image"
                description="Optional team or persona illustration."
                value={rolesImage}
                media={
                  rolesImage !== null
                    ? (mediaMap[String(rolesImage)] ?? null)
                    : null
                }
                acceptTypes="image"
                error={fieldErrors.roles_image}
                onChange={(mediaId, mediaRef) =>
                  handleMediaChange(
                    setRolesImage,
                    'roles_image',
                    mediaId,
                    mediaRef,
                  )
                }
              />

              <RepeatableSection<PegattoLandingRole>
                title="User Roles"
                description="Add 3 to 6 stakeholder roles and how Pegatto supports them."
                itemLabel="Role"
                addButtonLabel="Add Role"
                items={roles}
                minRows={3}
                maxRows={6}
                error={fieldErrors.roles}
                createEmptyItem={() => ({ role: '', description: '' })}
                getSummary={(item, index) =>
                  item.role.trim()
                    ? `Role ${index + 1}: ${item.role.trim()}`
                    : `Role ${index + 1}`
                }
                onChange={(nextItems) => {
                  setRoles(nextItems);
                  setIsDirty(true);
                  clearFieldError('roles');
                }}
                renderFields={(item, index, updateItem, itemKey) => {
                  const roleId = `role-title-${itemKey}`;
                  const descId = `role-desc-${itemKey}`;
                  return (
                    <>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor={roleId} className="text-foreground">
                            Role Title #{index + 1}
                          </Label>
                          <PegattoCharCounter
                            current={item.role.length}
                            max={60}
                          />
                        </div>
                        <Input
                          id={roleId}
                          value={item.role}
                          onChange={(event) =>
                            updateItem({ role: event.target.value })
                          }
                          placeholder="e.g. Operations Director"
                          className="mb-0 border-border bg-background text-foreground"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor={descId} className="text-foreground">
                            Role Description #{index + 1}
                          </Label>
                          <PegattoCharCounter
                            current={item.description.length}
                            max={400}
                          />
                        </div>
                        <Textarea
                          id={descId}
                          rows={2}
                          value={item.description}
                          onChange={(event) =>
                            updateItem({ description: event.target.value })
                          }
                          placeholder="How this persona uses Pegatto daily..."
                          className="border-border bg-background text-foreground"
                        />
                      </div>
                    </>
                  );
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. FAQ Tab */}
        <TabsContent value="faq">
          <Card className="border-border bg-card">
            <CardContent className="space-y-5 p-5">
              <div className="space-y-1.5">
                <Label htmlFor={faqH2Id} className="text-foreground">
                  FAQ Heading
                </Label>
                <Input
                  id={faqH2Id}
                  value={faqH2}
                  onChange={(event) => {
                    setFaqH2(event.target.value);
                    setIsDirty(true);
                    clearFieldError('faq_h2');
                  }}
                  placeholder="e.g. Frequently Asked Questions"
                  aria-invalid={Boolean(fieldErrors.faq_h2)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.faq_h2 ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.faq_h2}
                  </p>
                ) : null}
              </div>

              <RepeatableSection<PegattoLandingFaqItem>
                title="FAQ Items"
                description="Add 3 to 8 frequently asked questions and answers."
                itemLabel="FAQ"
                addButtonLabel="Add FAQ"
                items={faqItems}
                minRows={3}
                maxRows={8}
                error={fieldErrors.faq_items}
                createEmptyItem={() => ({ question: '', answer: '' })}
                getSummary={(item, index) =>
                  item.question.trim()
                    ? `FAQ ${index + 1}: ${item.question.trim().slice(0, 60)}`
                    : `FAQ ${index + 1}`
                }
                onChange={(nextItems) => {
                  setFaqItems(nextItems);
                  setIsDirty(true);
                  clearFieldError('faq_items');
                }}
                renderFields={(item, index, updateItem, itemKey) => {
                  const questionId = `faq-question-${itemKey}`;
                  const answerId = `faq-answer-${itemKey}`;
                  return (
                    <>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label
                            htmlFor={questionId}
                            className="text-foreground"
                          >
                            Question #{index + 1}
                          </Label>
                          <PegattoCharCounter
                            current={item.question.length}
                            max={150}
                          />
                        </div>
                        <Input
                          id={questionId}
                          value={item.question}
                          onChange={(event) =>
                            updateItem({ question: event.target.value })
                          }
                          placeholder="e.g. How long does implementation take?"
                          className="mb-0 border-border bg-background text-foreground"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor={answerId} className="text-foreground">
                            Answer #{index + 1}
                          </Label>
                          <PegattoCharCounter
                            current={item.answer.length}
                            max={800}
                          />
                        </div>
                        <Textarea
                          id={answerId}
                          rows={3}
                          value={item.answer}
                          onChange={(event) =>
                            updateItem({ answer: event.target.value })
                          }
                          placeholder="Clear answer for prospective buyers..."
                          className="border-border bg-background text-foreground"
                        />
                      </div>
                    </>
                  );
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. Final CTA Tab */}
        <TabsContent value="cta">
          <Card className="border-border bg-card">
            <CardContent className="space-y-5 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={ctaH2Id} className="text-foreground">
                    CTA Heading
                  </Label>
                  <PegattoCharCounter current={ctaH2.length} max={140} />
                </div>
                <Input
                  id={ctaH2Id}
                  value={ctaH2}
                  onChange={(event) => {
                    setCtaH2(event.target.value);
                    setIsDirty(true);
                    clearFieldError('cta_h2');
                  }}
                  placeholder="e.g. Ready to Get Started?"
                  aria-invalid={Boolean(fieldErrors.cta_h2)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.cta_h2 ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.cta_h2}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={ctaDescId} className="text-foreground">
                    CTA Description
                  </Label>
                  <PegattoCharCounter
                    current={ctaDescription.length}
                    max={400}
                  />
                </div>
                <Textarea
                  id={ctaDescId}
                  rows={3}
                  value={ctaDescription}
                  onChange={(event) => {
                    setCtaDescription(event.target.value);
                    setIsDirty(true);
                    clearFieldError('cta_description');
                  }}
                  placeholder="Supporting conversion copy for the bottom banner"
                  aria-invalid={Boolean(fieldErrors.cta_description)}
                  className="border-border bg-background text-foreground"
                />
                {fieldErrors.cta_description ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.cta_description}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={ctaButtonTextId} className="text-foreground">
                    CTA Button Text
                  </Label>
                  <Input
                    id={ctaButtonTextId}
                    value={ctaButtonText}
                    onChange={(event) => {
                      setCtaButtonText(event.target.value);
                      setIsDirty(true);
                      clearFieldError('cta_button_text');
                    }}
                    placeholder="e.g. Schedule a Demo"
                    aria-invalid={Boolean(fieldErrors.cta_button_text)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.cta_button_text ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.cta_button_text}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={ctaButtonHrefId} className="text-foreground">
                    CTA Button Href
                  </Label>
                  <Input
                    id={ctaButtonHrefId}
                    value={ctaButtonHref}
                    onChange={(event) => {
                      setCtaButtonHref(event.target.value);
                      setIsDirty(true);
                      clearFieldError('cta_button_href');
                    }}
                    placeholder="/contact"
                    aria-invalid={Boolean(fieldErrors.cta_button_href)}
                    className="mb-0 border-border bg-background font-mono text-sm text-foreground"
                  />
                  {fieldErrors.cta_button_href ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.cta_button_href}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={ctaReassuranceId} className="text-foreground">
                  CTA Reassurance
                </Label>
                <Input
                  id={ctaReassuranceId}
                  value={ctaReassurance}
                  onChange={(event) => {
                    setCtaReassurance(event.target.value);
                    setIsDirty(true);
                    clearFieldError('cta_reassurance');
                  }}
                  placeholder="e.g. No credit card required · Setup in days"
                  aria-invalid={Boolean(fieldErrors.cta_reassurance)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.cta_reassurance ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.cta_reassurance}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 7. SEO Tab */}
        <TabsContent value="seo">
          <Card className="border-border bg-card">
            <CardContent className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor={primaryKeywordId}
                      className="text-foreground"
                    >
                      Primary Keyword
                    </Label>
                    <PegattoCharCounter
                      current={primaryKeyword.length}
                      max={100}
                    />
                  </div>
                  <Input
                    id={primaryKeywordId}
                    value={primaryKeyword}
                    onChange={(event) => {
                      setPrimaryKeyword(event.target.value);
                      setIsDirty(true);
                      clearFieldError('primary_keyword');
                    }}
                    placeholder="e.g. school erp software"
                    aria-invalid={Boolean(fieldErrors.primary_keyword)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.primary_keyword ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.primary_keyword}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor={secondaryKeywordsId}
                      className="text-foreground"
                    >
                      Secondary Keywords
                    </Label>
                    <PegattoCharCounter
                      current={secondaryKeywords.length}
                      max={300}
                    />
                  </div>
                  <Input
                    id={secondaryKeywordsId}
                    value={secondaryKeywords}
                    onChange={(event) => {
                      setSecondaryKeywords(event.target.value);
                      setIsDirty(true);
                      clearFieldError('secondary_keywords');
                    }}
                    placeholder="Comma-separated supporting keywords"
                    aria-invalid={Boolean(fieldErrors.secondary_keywords)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  {fieldErrors.secondary_keywords ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {fieldErrors.secondary_keywords}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={canonicalUrlId} className="text-foreground">
                  Canonical URL
                </Label>
                <Input
                  id={canonicalUrlId}
                  value={canonicalUrl}
                  onChange={(event) => {
                    setCanonicalUrl(event.target.value);
                    setIsDirty(true);
                    clearFieldError('canonical_url');
                  }}
                  placeholder="https://pegatto.com/education"
                  aria-invalid={Boolean(fieldErrors.canonical_url)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.canonical_url ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.canonical_url}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={metaTitleId} className="text-foreground">
                    Meta Title
                  </Label>
                  <PegattoCharCounter current={metaTitle.length} max={255} />
                </div>
                <Input
                  id={metaTitleId}
                  value={metaTitle}
                  onChange={(event) => {
                    setMetaTitle(event.target.value);
                    setIsDirty(true);
                    clearFieldError('meta_title');
                  }}
                  placeholder="Custom search engine title"
                  aria-invalid={Boolean(fieldErrors.meta_title)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.meta_title ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.meta_title}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={metaDescId} className="text-foreground">
                    Meta Description
                  </Label>
                  <PegattoCharCounter
                    current={metaDescription.length}
                    max={320}
                  />
                </div>
                <Textarea
                  id={metaDescId}
                  rows={3}
                  value={metaDescription}
                  onChange={(event) => {
                    setMetaDescription(event.target.value);
                    setIsDirty(true);
                    clearFieldError('meta_description');
                  }}
                  placeholder="Search snippet description"
                  aria-invalid={Boolean(fieldErrors.meta_description)}
                  className="border-border bg-background text-foreground"
                />
                {fieldErrors.meta_description ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.meta_description}
                  </p>
                ) : null}
              </div>

              <PegattoMediaPickerField
                label="Meta Image"
                description="Open Graph / social sharing preview image."
                value={metaImage}
                media={
                  metaImage !== null
                    ? (mediaMap[String(metaImage)] ?? null)
                    : null
                }
                acceptTypes="image"
                error={fieldErrors.meta_image}
                onChange={(mediaId, mediaRef) =>
                  handleMediaChange(
                    setMetaImage,
                    'meta_image',
                    mediaId,
                    mediaRef,
                  )
                }
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Unpublish Confirmation Dialog */}
      <AlertDialog
        open={unpublishDialogOpen}
        onOpenChange={setUnpublishDialogOpen}
      >
        <AlertDialogContent className="border border-border bg-card text-foreground">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">
              Unpublish Landing Page?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              This will revert &ldquo;{title || 'this landing page'}&rdquo; back
              to Draft status and remove it from the public Pegatto website.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isSaving}
              className="border-border text-foreground"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isSaving}
              onClick={() => void handleConfirmUnpublish()}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Confirm Unpublish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Landing Page"
        description={`Are you sure you want to permanently delete "${title || 'this landing page'}"? This action cannot be undone.`}
        itemType="landing page"
        isDeleting={isDeleting}
      />
    </section>
  );
}
