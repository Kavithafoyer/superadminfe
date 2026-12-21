'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { PegattoCharCounter } from '@/components/website-cms/pegatto/PegattoCharCounter';
import { SharedRichTextEditor } from '@/components/website-cms/shared/editor/SharedRichTextEditor';
import {
  type CmsMediaRef,
  type FoyertechBlogPost,
  type FoyertechBlogPostPayload,
  type FoyertechBlogPostStatus,
  type FoyertechBlogSummaryRef,
  type FoyertechFaqItem,
  type FoyertechPostCta,
  useCreateFoyertechBlogPostMutation,
  useDeleteFoyertechBlogPostMutation,
  useGetFoyertechBlogAuthorsQuery,
  useGetFoyertechBlogCategoriesQuery,
  useGetFoyertechBlogPostQuery,
  useUpdateFoyertechBlogPostMutation,
} from '@/service/api/foyertechCmsApi';
import { CmsPageHeader } from '../CmsPageHeader';
import { MediaPickerField } from '../media/MediaPickerField';
import { MediaPickerModal } from '../media/MediaPickerModal';
import { FoyertechBlogTagsCombobox } from './FoyertechBlogTagsCombobox';
import {
  FOYERTECH_PRODUCT_OPTIONS,
  FOYERTECH_SERVICE_OPTIONS,
  countPlainWordsFromHtml,
  datetimeLocalToIso,
  extractBlogFieldErrors,
  formatBlogSlug,
  getFoyertechBlogApiErrorMessage,
  isoToDatetimeLocal,
  showBlogRevalidationToast,
} from './blogHelpers';

export interface FoyertechBlogPostEditorScreenProps {
  mode: 'create' | 'edit';
  postId?: number;
  backHref?: string;
}

type EditorTabValue = 'content' | 'seo' | 'settings';

const DEFAULT_BACK_HREF = '/website-cms/foyertech/blog';
const NONE_OPTION_VALUE = '__none__';
const MAX_FAQ_ITEMS = 10;

const FOYERTECH_SITE_URL = (
  process.env.NEXT_PUBLIC_FOYERTECH_SITE_URL || 'https://foyertech.com'
).replace(/\/+$/, '');

const STATUS_ITEMS: ReadonlyArray<{ value: FoyertechBlogPostStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
];

const EMPTY_CTA: Required<FoyertechPostCta> = {
  eyebrow: '',
  heading: '',
  description: '',
  buttonText: '',
  buttonHref: '',
};

const CTA_FIELD_CONFIGS: ReadonlyArray<{
  key: keyof Required<FoyertechPostCta>;
  label: string;
  placeholder: string;
  multiline?: boolean;
}> = [
  { key: 'eyebrow', label: 'CTA Eyebrow', placeholder: 'e.g. Talk to Our Architects' },
  { key: 'heading', label: 'CTA Heading', placeholder: 'e.g. Ready to Automate Your Workflow?' },
  {
    key: 'description',
    label: 'CTA Description',
    placeholder: 'Short value proposition shown inside the article callout card',
    multiline: true,
  },
  { key: 'buttonText', label: 'CTA Button Text', placeholder: 'e.g. Book a Discovery Call' },
  { key: 'buttonHref', label: 'CTA Button URL', placeholder: 'https://... or /contact' },
];

const CONTENT_ERROR_FIELDS = new Set([
  'title',
  'subtitle',
  'slug',
  'excerpt',
  'content_html',
  'faq_items',
]);

const SEO_ERROR_FIELDS = new Set([
  'primary_keyword',
  'secondary_keywords',
  'canonical_url',
  'meta_title',
  'meta_description',
  'meta_image',
  'read_time',
]);

const SETTINGS_ERROR_FIELDS = new Set([
  'status',
  'published_at',
  'featured',
  'featured_image',
  'category',
  'author',
  'tags',
  'related_services',
  'related_products',
  'cta',
]);

const FAQ_ITEM_ERROR_PATTERN = /^faq_items\.(\d+)\.(.+)$/;

function remapFaqErrorsAfterMove(
  prev: Record<string, string>,
  fromIndex: number,
  toIndex: number,
): Record<string, string> {
  let changed = false;
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries(prev)) {
    const match = FAQ_ITEM_ERROR_PATTERN.exec(key);
    if (!match) {
      next[key] = value;
      continue;
    }
    const idx = Number(match[1]);
    const field = match[2];
    if (idx === fromIndex) {
      next[`faq_items.${toIndex}.${field}`] = value;
      changed = true;
    } else if (idx === toIndex) {
      next[`faq_items.${fromIndex}.${field}`] = value;
      changed = true;
    } else {
      next[key] = value;
    }
  }
  return changed ? next : prev;
}

function remapFaqErrorsAfterRemove(
  prev: Record<string, string>,
  removedIndex: number,
): Record<string, string> {
  let changed = false;
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries(prev)) {
    if (key === 'faq_items') {
      changed = true;
      continue;
    }
    const match = FAQ_ITEM_ERROR_PATTERN.exec(key);
    if (!match) {
      next[key] = value;
      continue;
    }
    const idx = Number(match[1]);
    const field = match[2];
    if (idx === removedIndex) {
      changed = true;
      continue;
    }
    if (idx > removedIndex) {
      next[`faq_items.${idx - 1}.${field}`] = value;
      changed = true;
    } else {
      next[key] = value;
    }
  }
  return changed ? next : prev;
}

function resolveErrorTab(key: string): EditorTabValue | null {
  if (CONTENT_ERROR_FIELDS.has(key) || key.startsWith('faq_items.')) {
    return 'content';
  }
  if (SEO_ERROR_FIELDS.has(key)) {
    return 'seo';
  }
  if (SETTINGS_ERROR_FIELDS.has(key) || key.startsWith('cta.')) {
    return 'settings';
  }
  return null;
}

function resolveFirstErrorTab(errors: Record<string, string>): EditorTabValue | null {
  for (const key of Object.keys(errors)) {
    const tab = resolveErrorTab(key);
    if (tab) return tab;
  }
  return null;
}

function buildPostHydrationKey(post?: FoyertechBlogPost): string | null {
  if (!post) return null;
  return `${post.id}:${post.updated_at}:${post.status}`;
}

function hydrateCta(cta?: FoyertechPostCta | null): Required<FoyertechPostCta> {
  if (!cta || typeof cta !== 'object') return { ...EMPTY_CTA };
  return {
    eyebrow: cta.eyebrow ?? '',
    heading: cta.heading ?? '',
    description: cta.description ?? '',
    buttonText: cta.buttonText ?? '',
    buttonHref: cta.buttonHref ?? '',
  };
}

function buildCtaPayload(cta: Required<FoyertechPostCta>): FoyertechPostCta {
  const cleaned: Required<FoyertechPostCta> = {
    eyebrow: cta.eyebrow.trim(),
    heading: cta.heading.trim(),
    description: cta.description.trim(),
    buttonText: cta.buttonText.trim(),
    buttonHref: cta.buttonHref.trim(),
  };
  const hasAnyValue = Object.values(cleaned).some((val) => val.length > 0);
  return hasAnyValue ? cleaned : {};
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

interface CheckboxGroupSectionProps {
  title: string;
  description: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  selectedValues: string[];
  error?: string;
  onToggle: (slug: string, checked: boolean) => void;
}

function CheckboxGroupSection({
  title,
  description,
  options,
  selectedValues,
  error,
  onToggle,
}: CheckboxGroupSectionProps) {
  const groupId = useId();
  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
      <div className="space-y-0.5">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {options.map((option) => {
          const checkboxId = `${groupId}-${option.value}`;
          const isChecked = selectedValues.includes(option.value);
          return (
            <div key={option.value} className="flex items-center gap-2.5">
              <Checkbox
                id={checkboxId}
                checked={isChecked}
                onCheckedChange={(checked) => onToggle(option.value, Boolean(checked))}
              />
              <Label htmlFor={checkboxId} className="cursor-pointer text-sm text-foreground">
                {option.label}
              </Label>
            </div>
          );
        })}
      </div>
      <FieldError message={error} />
    </div>
  );
}

/** 3-tab Foyertech blog article editor supporting Content + FAQs, SEO + SERP preview, and Settings & Linking. */
export function FoyertechBlogPostEditorScreen({
  mode,
  postId,
  backHref = DEFAULT_BACK_HREF,
}: FoyertechBlogPostEditorScreenProps) {
  const router = useRouter();
  const isEditMode = mode === 'edit';
  const hasValidEditId = isEditMode && postId !== undefined;

  const titleInputId = useId();
  const subtitleInputId = useId();
  const slugInputId = useId();
  const excerptInputId = useId();
  const primaryKeywordId = useId();
  const secondaryKeywordsId = useId();
  const metaTitleId = useId();
  const metaDescriptionId = useId();
  const canonicalUrlId = useId();
  const readTimeInputId = useId();
  const statusSelectId = useId();
  const publishedAtId = useId();
  const featuredId = useId();
  const categorySelectId = useId();
  const authorSelectId = useId();
  const ctaFieldIdPrefix = useId();
  const faqFieldIdPrefix = useId();

  const postQuery = useGetFoyertechBlogPostQuery(postId ?? 0, {
    skip: !hasValidEditId,
  });
  const { data: categories = [] } = useGetFoyertechBlogCategoriesQuery();
  const { data: authors = [] } = useGetFoyertechBlogAuthorsQuery();

  const [createPost, { isLoading: isCreating }] = useCreateFoyertechBlogPostMutation();
  const [updatePost, { isLoading: isUpdating }] = useUpdateFoyertechBlogPostMutation();
  const [deletePost, { isLoading: isDeleting }] = useDeleteFoyertechBlogPostMutation();

  const isSaving = isCreating || isUpdating;
  const loadedPost = hasValidEditId ? postQuery.data : undefined;
  const hydratedPostIdRef = useRef<number | null>(loadedPost?.id ?? null);
  const hydratedKeyRef = useRef<string | null>(buildPostHydrationKey(loadedPost));

  const [activeTab, setActiveTab] = useState<EditorTabValue>('content');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(() =>
    Boolean(loadedPost?.slug),
  );
  const [isDirty, setIsDirty] = useState(false);
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Content tab state
  const [title, setTitle] = useState(() => loadedPost?.title ?? '');
  const [subtitle, setSubtitle] = useState(() => loadedPost?.subtitle ?? '');
  const [slug, setSlug] = useState(() => loadedPost?.slug ?? '');
  const [excerpt, setExcerpt] = useState(() => loadedPost?.excerpt ?? '');
  const [contentHtml, setContentHtml] = useState(() => loadedPost?.content_html ?? '');
  const [faqItems, setFaqItems] = useState<FoyertechFaqItem[]>(() =>
    Array.isArray(loadedPost?.faq_items)
      ? loadedPost.faq_items.map((item) => ({
          question: item.question ?? '',
          answer: item.answer ?? '',
        }))
      : [],
  );

  // SEO tab state
  const [primaryKeyword, setPrimaryKeyword] = useState(
    () => loadedPost?.primary_keyword ?? '',
  );
  const [secondaryKeywords, setSecondaryKeywords] = useState(
    () => loadedPost?.secondary_keywords ?? '',
  );
  const [metaTitle, setMetaTitle] = useState(() => loadedPost?.meta_title ?? '');
  const [metaDescription, setMetaDescription] = useState(
    () => loadedPost?.meta_description ?? '',
  );
  const [canonicalUrl, setCanonicalUrl] = useState(() => loadedPost?.canonical_url ?? '');
  const [metaImage, setMetaImage] = useState<number | null>(
    () => loadedPost?.meta_image ?? null,
  );
  const [readTime, setReadTime] = useState(() => loadedPost?.read_time ?? '');

  // Settings & Linking tab state
  const [status, setStatus] = useState<FoyertechBlogPostStatus>(
    () => loadedPost?.status ?? 'draft',
  );
  const [publishedAt, setPublishedAt] = useState(() =>
    isoToDatetimeLocal(loadedPost?.published_at),
  );
  const [featured, setFeatured] = useState(() => Boolean(loadedPost?.featured));
  const [featuredImage, setFeaturedImage] = useState<number | null>(
    () => loadedPost?.featured_image ?? null,
  );
  const [category, setCategory] = useState<number | null>(
    () => loadedPost?.category ?? null,
  );
  const [author, setAuthor] = useState<number | null>(() => loadedPost?.author ?? null);
  const [tags, setTags] = useState<number[]>(() => loadedPost?.tags ?? []);
  const [tagSummaries, setTagSummaries] = useState<FoyertechBlogSummaryRef[]>(
    () => loadedPost?.tag_summaries ?? [],
  );
  const [relatedServices, setRelatedServices] = useState<string[]>(
    () => loadedPost?.related_services ?? [],
  );
  const [relatedProducts, setRelatedProducts] = useState<string[]>(
    () => loadedPost?.related_products ?? [],
  );
  const [cta, setCta] = useState<Required<FoyertechPostCta>>(() =>
    hydrateCta(loadedPost?.cta),
  );

  const [mediaMap, setMediaMap] = useState<Record<number, CmsMediaRef>>(() => {
    const initial: Record<number, CmsMediaRef> = {};
    if (loadedPost?.resolved_media?.featured_image) {
      initial[loadedPost.resolved_media.featured_image.id] =
        loadedPost.resolved_media.featured_image;
    }
    if (loadedPost?.resolved_media?.meta_image) {
      initial[loadedPost.resolved_media.meta_image.id] =
        loadedPost.resolved_media.meta_image;
    }
    return initial;
  });

  function applyPostSnapshot(post: FoyertechBlogPost) {
    setTitle(post.title ?? '');
    setSubtitle(post.subtitle ?? '');
    setSlug(post.slug ?? '');
    setExcerpt(post.excerpt ?? '');
    setContentHtml(post.content_html ?? '');
    setFaqItems(
      Array.isArray(post.faq_items)
        ? post.faq_items.map((item) => ({
            question: item.question ?? '',
            answer: item.answer ?? '',
          }))
        : [],
    );
    setPrimaryKeyword(post.primary_keyword ?? '');
    setSecondaryKeywords(post.secondary_keywords ?? '');
    setMetaTitle(post.meta_title ?? '');
    setMetaDescription(post.meta_description ?? '');
    setCanonicalUrl(post.canonical_url ?? '');
    setMetaImage(post.meta_image ?? null);
    setReadTime(post.read_time ?? '');
    setStatus(post.status ?? 'draft');
    setPublishedAt(isoToDatetimeLocal(post.published_at));
    setFeatured(Boolean(post.featured));
    setFeaturedImage(post.featured_image ?? null);
    setCategory(post.category ?? null);
    setAuthor(post.author ?? null);
    setTags(post.tags ?? []);
    setTagSummaries(post.tag_summaries ?? []);
    setRelatedServices(post.related_services ?? []);
    setRelatedProducts(post.related_products ?? []);
    setCta(hydrateCta(post.cta));
    setMediaMap((prev) => {
      const next = { ...prev };
      if (post.resolved_media?.featured_image) {
        next[post.resolved_media.featured_image.id] = post.resolved_media.featured_image;
      }
      if (post.resolved_media?.meta_image) {
        next[post.resolved_media.meta_image.id] = post.resolved_media.meta_image;
      }
      return next;
    });
    setSlugManuallyEdited(Boolean(post.slug));
    setIsDirty(false);
    setFieldErrors({});
    setFormError(null);
  }

  useEffect(() => {
    if (!loadedPost) return;
    const nextKey = buildPostHydrationKey(loadedPost);
    const isInitialForPost = hydratedPostIdRef.current !== loadedPost.id;
    if (!isInitialForPost) {
      if (nextKey === hydratedKeyRef.current || isDirtyRef.current) {
        return;
      }
    }
    hydratedPostIdRef.current = loadedPost.id;
    hydratedKeyRef.current = nextKey;
    applyPostSnapshot(loadedPost);
  }, [loadedPost]);

  const categoryItems = useMemo(
    () => [
      { value: NONE_OPTION_VALUE, label: 'Uncategorized' },
      ...categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
    ],
    [categories],
  );

  const authorItems = useMemo(
    () => [
      { value: NONE_OPTION_VALUE, label: 'Unassigned' },
      ...authors.map((item) => ({ value: String(item.id), label: item.name })),
    ],
    [authors],
  );

  const tabErrorCounts = useMemo(() => {
    const counts: Record<EditorTabValue, number> = {
      content: 0,
      seo: 0,
      settings: 0,
    };
    for (const [key, message] of Object.entries(fieldErrors)) {
      if (!message) continue;
      const tab = resolveErrorTab(key);
      if (tab) counts[tab] += 1;
    }
    return counts;
  }, [fieldErrors]);

  const liveWordCount = useMemo(() => countPlainWordsFromHtml(contentHtml), [contentHtml]);
  const estimatedReadMinutes = Math.max(1, Math.round(liveWordCount / 200));

  function clearFieldError(key: string) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!isEditMode && !slugManuallyEdited) {
      setSlug(formatBlogSlug(nextTitle));
    }
    setIsDirty(true);
    clearFieldError('title');
  }

  function handleMediaSelect(
    setter: React.Dispatch<React.SetStateAction<number | null>>,
    errorKey: string,
    mediaId: number | null,
    mediaRef?: CmsMediaRef,
  ) {
    setter(mediaId);
    if (mediaRef) {
      setMediaMap((prev) => ({ ...prev, [mediaRef.id]: mediaRef }));
    }
    setIsDirty(true);
    clearFieldError(errorKey);
  }

  function handleToggleSelection(
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    errorKey: string,
    value: string,
    checked: boolean,
  ) {
    setter((prev) => {
      if (checked) {
        return prev.includes(value) ? prev : [...prev, value];
      }
      return prev.filter((item) => item !== value);
    });
    setIsDirty(true);
    clearFieldError(errorKey);
  }

  function handleAddFaq() {
    if (faqItems.length >= MAX_FAQ_ITEMS) return;
    setFaqItems((prev) => [...prev, { question: '', answer: '' }]);
    setIsDirty(true);
    clearFieldError('faq_items');
  }

  function handleUpdateFaq(index: number, field: keyof FoyertechFaqItem, value: string) {
    setFaqItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
    setIsDirty(true);
    clearFieldError(`faq_items.${index}.${field}`);
    clearFieldError('faq_items');
  }

  function handleMoveFaq(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= faqItems.length) return;
    setFaqItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setFieldErrors((prev) => remapFaqErrorsAfterMove(prev, index, target));
    setIsDirty(true);
  }

  function handleRemoveFaq(index: number) {
    setFaqItems((prev) => prev.filter((_, idx) => idx !== index));
    setFieldErrors((prev) => remapFaqErrorsAfterRemove(prev, index));
    setIsDirty(true);
  }

  function buildPayload(targetStatus: FoyertechBlogPostStatus): FoyertechBlogPostPayload {
    return {
      title: title.trim(),
      subtitle: subtitle.trim(),
      slug: slug.trim() || undefined,
      featured_image: featuredImage,
      excerpt: excerpt.trim(),
      content_html: contentHtml,
      read_time: readTime.trim(),
      category,
      tags,
      author,
      related_services: relatedServices,
      related_products: relatedProducts,
      faq_items: faqItems.map((item) => ({
        question: item.question.trim(),
        answer: item.answer.trim(),
      })),
      cta: buildCtaPayload(cta),
      status: targetStatus,
      published_at: datetimeLocalToIso(publishedAt),
      featured,
      primary_keyword: primaryKeyword.trim(),
      secondary_keywords: secondaryKeywords.trim(),
      canonical_url: canonicalUrl.trim(),
      meta_title: metaTitle.trim(),
      meta_description: metaDescription.trim(),
      meta_image: metaImage,
    };
  }

  async function handleSave(targetStatus: FoyertechBlogPostStatus) {
    if (isSaving || isDeleting) return;
    setFieldErrors({});
    setFormError(null);

    const payload = buildPayload(targetStatus);

    try {
      if (hasValidEditId && postId !== undefined) {
        const wasPublished = loadedPost?.status === 'published';
        const res = await updatePost({ id: postId, body: payload }).unwrap();
        hydratedPostIdRef.current = res.id;
        hydratedKeyRef.current = buildPostHydrationKey(res);
        applyPostSnapshot(res);
        setStatus(res.status ?? targetStatus);
        const message =
          targetStatus === 'published'
            ? wasPublished
              ? 'Article updated.'
              : 'Article published.'
            : wasPublished
              ? 'Article unpublished and saved as draft.'
              : 'Draft saved.';
        showBlogRevalidationToast(res, message);
      } else {
        const res = await createPost(payload).unwrap();
        setStatus(res.status ?? targetStatus);
        setIsDirty(false);
        const message =
          targetStatus === 'published' ? 'Article published.' : 'Draft saved.';
        showBlogRevalidationToast(res, message);
        router.replace(`/website-cms/foyertech/blog/posts/${res.id}`);
      }
    } catch (err) {
      const extracted = extractBlogFieldErrors(err);
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted);
        setFormError(
          extracted.non_field_errors ??
            extracted.detail ??
            'Please fix the highlighted validation errors.',
        );
        const firstTab = resolveFirstErrorTab(extracted);
        if (firstTab) {
          setActiveTab(firstTab);
        }
        toast.error('Please fix the highlighted validation errors.');
        return;
      }

      const message = getFoyertechBlogApiErrorMessage(err, 'Failed to save article.');
      setFormError(message);
      toast.error(message);
    }
  }

  async function handleConfirmDelete() {
    if (!hasValidEditId || postId === undefined) return;
    try {
      const res = await deletePost(postId).unwrap();
      showBlogRevalidationToast(res, `Deleted "${title || 'article'}".`);
      setDeleteDialogOpen(false);
      router.push(backHref);
    } catch (err) {
      setDeleteDialogOpen(false);
      toast.error(getFoyertechBlogApiErrorMessage(err, 'Failed to delete article.'));
    }
  }

  if (isEditMode && postQuery.isLoading) {
    return (
      <section aria-busy="true" aria-label="Loading article editor" className="space-y-6">
        <div className="space-y-2 border-b border-border pb-5">
          <Skeleton className="h-3.5 w-56" />
          <Skeleton className="h-7 w-72" />
        </div>
        <Card className="border-border bg-card">
          <CardContent className="space-y-4 p-6">
            <Skeleton className="h-9 w-72" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
      </section>
    );
  }

  if (isEditMode && (!hasValidEditId || postQuery.isError || !loadedPost)) {
    return (
      <section className="space-y-6">
        <CmsPageHeader
          title="Edit Article"
          breadcrumbs={[
            { label: 'Website CMS' },
            { label: 'Foyertech Website', href: backHref },
            { label: 'Blog & Articles', href: backHref },
            { label: postId !== undefined ? `Article #${postId}` : 'Edit Article' },
          ]}
        />
        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load article
            </CardTitle>
            <CardDescription>
              {hasValidEditId
                ? getFoyertechBlogApiErrorMessage(
                    postQuery.error,
                    `Blog article #${postId} could not be found.`,
                  )
                : 'A valid article ID is required to edit this post.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            {hasValidEditId ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => void postQuery.refetch()}
                className="border-border text-foreground"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </Button>
            ) : null}
            <Link
              href={backHref}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'default' }),
                'border-border text-foreground',
              )}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Articles
            </Link>
          </CardContent>
        </Card>
      </section>
    );
  }

  const persistedStatus: FoyertechBlogPostStatus = loadedPost?.status ?? 'draft';
  const isCurrentlyPublished = persistedStatus === 'published';
  const persistedSlug = loadedPost?.slug.trim() ?? '';
  const canViewOnSite = Boolean(loadedPost && isCurrentlyPublished && persistedSlug.length > 0);
  const liveSiteUrl = `${FOYERTECH_SITE_URL}/blog/${persistedSlug}`;

  const trimmedSlug = slug.trim();
  const previewSiteUrl = `${FOYERTECH_SITE_URL}/blog/${trimmedSlug || 'post-slug'}`;
  const serpTitle = metaTitle.trim() || title.trim() || 'Untitled Article';
  const serpUrl = canonicalUrl.trim() || previewSiteUrl;
  const serpDescription =
    metaDescription.trim() ||
    excerpt.trim() ||
    'Add a meta description or excerpt to preview how this article appears in search results.';
  const showSaveChanges = isEditMode && isCurrentlyPublished;
  const hasPendingStatusChange = status !== persistedStatus;

  return (
    <section className="space-y-6">
      <CmsPageHeader
        title={isEditMode ? title || 'Edit Article' : 'New Article'}
        badge={isCurrentlyPublished ? 'Published' : 'Draft'}
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Foyertech Website', href: backHref },
          { label: 'Blog & Articles', href: backHref },
          { label: isEditMode ? title || `Article #${postId}` : 'New Article' },
        ]}
        actions={
          <>
            <Link
              href={backHref}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'border-border text-foreground',
              )}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Articles
            </Link>

            {canViewOnSite ? (
              <a
                href={liveSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'border-border text-foreground',
                )}
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                View on Site
              </a>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving || isDeleting}
              onClick={() => void handleSave('draft')}
              className="border-border text-foreground"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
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
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : showSaveChanges ? (
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {showSaveChanges ? 'Save Changes' : 'Publish'}
            </Button>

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
          </>
        }
      />

      {isDirty || hasPendingStatusChange ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
          {isDirty ? (
            <Badge
              variant="outline"
              className="border-amber-500/40 text-amber-600 dark:text-amber-400"
            >
              Unsaved changes
            </Badge>
          ) : null}
          {hasPendingStatusChange ? (
            <span className="text-muted-foreground">
              Pending status:{' '}
              <strong className="font-medium text-foreground">
                {status === 'published' ? 'Published' : 'Draft'}
              </strong>{' '}
              (not saved yet)
            </span>
          ) : null}
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={(nextValue) => setActiveTab(nextValue as EditorTabValue)}
        className="space-y-4"
      >
        <TabsList className="w-fit">
          <TabsTrigger value="content" className="gap-1.5">
            <span>Content</span>
            {tabErrorCounts.content > 0 ? (
              <Badge variant="destructive" className="h-4 px-1 text-[10px]">
                {tabErrorCounts.content}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="seo" className="gap-1.5">
            <span>SEO</span>
            {tabErrorCounts.seo > 0 ? (
              <Badge variant="destructive" className="h-4 px-1 text-[10px]">
                {tabErrorCounts.seo}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-1.5">
            <span>Settings &amp; Linking</span>
            {tabErrorCounts.settings > 0 ? (
              <Badge variant="destructive" className="h-4 px-1 text-[10px]">
                {tabErrorCounts.settings}
              </Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Content + FAQs */}
        <TabsContent value="content" className="space-y-6">
          <Card className="border-border bg-card">
            <CardContent className="space-y-5 p-5">
              <div className="space-y-1.5">
                <Label htmlFor={titleInputId} className="text-foreground">
                  Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={titleInputId}
                  value={title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="Enter article headline"
                  aria-invalid={Boolean(fieldErrors.title)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                <FieldError message={fieldErrors.title} />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={subtitleInputId} className="text-foreground">
                      Subtitle
                    </Label>
                    <PegattoCharCounter current={subtitle.length} max={300} />
                  </div>
                  <Input
                    id={subtitleInputId}
                    value={subtitle}
                    maxLength={300}
                    onChange={(event) => {
                      setSubtitle(event.target.value);
                      setIsDirty(true);
                      clearFieldError('subtitle');
                    }}
                    placeholder="Optional supporting deck"
                    aria-invalid={Boolean(fieldErrors.subtitle)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  <FieldError message={fieldErrors.subtitle} />
                </div>

                <div className="space-y-1.5">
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
                  <FieldError message={fieldErrors.slug} />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={excerptInputId} className="text-foreground">
                    Excerpt
                  </Label>
                  <PegattoCharCounter current={excerpt.length} max={500} />
                </div>
                <Textarea
                  id={excerptInputId}
                  rows={3}
                  value={excerpt}
                  onChange={(event) => {
                    setExcerpt(event.target.value);
                    setIsDirty(true);
                    clearFieldError('excerpt');
                  }}
                  placeholder="Concise summary shown on blog cards and search fallback snippets"
                  aria-invalid={Boolean(fieldErrors.excerpt)}
                  className="border-border bg-background text-foreground"
                />
                <FieldError message={fieldErrors.excerpt} />
              </div>

              <SharedRichTextEditor
                label="Article Body"
                value={contentHtml}
                onChange={(nextHtml) => {
                  setContentHtml(nextHtml);
                  setIsDirty(true);
                  clearFieldError('content_html');
                }}
                error={fieldErrors.content_html}
                renderMediaPicker={({ open, onOpenChange, onSelect }) => (
                  <MediaPickerModal
                    open={open}
                    onOpenChange={onOpenChange}
                    selectedId={null}
                    onSelect={(media) =>
                      onSelect({
                        url: media.url,
                        alt: media.alt,
                        filename: media.filename,
                      })
                    }
                  />
                )}
              />
            </CardContent>
          </Card>

          {/* Article FAQs */}
          <Card className="border-border bg-card">
            <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold text-foreground">
                  Article FAQs (Optional)
                </CardTitle>
                <CardDescription>
                  These render as an accessible article Q&amp;A section without automated{' '}
                  <code className="font-mono text-xs">FAQPage</code> JSON-LD markup.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={faqItems.length >= MAX_FAQ_ITEMS}
                onClick={handleAddFaq}
                className="shrink-0 border-border text-foreground"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add FAQ
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              <FieldError message={fieldErrors.faq_items} />

              {faqItems.length >= MAX_FAQ_ITEMS ? (
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  Maximum of {MAX_FAQ_ITEMS} FAQ items reached.
                </p>
              ) : null}

              {faqItems.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No FAQ items added yet. Click &ldquo;Add FAQ&rdquo; to include common reader questions.
                </p>
              ) : (
                <div className="space-y-3">
                  {faqItems.map((item, index) => {
                    const questionId = `${faqFieldIdPrefix}-question-${index}`;
                    const answerId = `${faqFieldIdPrefix}-answer-${index}`;
                    return (
                      <div
                        key={index}
                        className="space-y-3 rounded-lg border border-border bg-muted/20 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-muted-foreground">
                            FAQ #{index + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              disabled={index === 0}
                              aria-label={`Move FAQ ${index + 1} up`}
                              onClick={() => handleMoveFaq(index, -1)}
                            >
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              disabled={index === faqItems.length - 1}
                              aria-label={`Move FAQ ${index + 1} down`}
                              onClick={() => handleMoveFaq(index, 1)}
                            >
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Remove FAQ ${index + 1}`}
                              onClick={() => handleRemoveFaq(index)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={questionId} className="text-xs text-foreground">
                            Question
                          </Label>
                          <Input
                            id={questionId}
                            value={item.question}
                            onChange={(event) =>
                              handleUpdateFaq(index, 'question', event.target.value)
                            }
                            placeholder="Enter question"
                            aria-invalid={Boolean(fieldErrors[`faq_items.${index}.question`])}
                            className="mb-0 border-border bg-background text-foreground"
                          />
                          <FieldError message={fieldErrors[`faq_items.${index}.question`]} />
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor={answerId} className="text-xs text-foreground">
                            Answer
                          </Label>
                          <Textarea
                            id={answerId}
                            rows={2}
                            value={item.answer}
                            onChange={(event) =>
                              handleUpdateFaq(index, 'answer', event.target.value)
                            }
                            placeholder="Enter answer"
                            aria-invalid={Boolean(fieldErrors[`faq_items.${index}.answer`])}
                            className="border-border bg-background text-foreground"
                          />
                          <FieldError message={fieldErrors[`faq_items.${index}.answer`]} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: SEO + Live SERP Preview + Reading Metrics */}
        <TabsContent value="seo" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="border-border bg-card lg:col-span-7">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-base font-semibold text-foreground">
                  Search &amp; Social Metadata
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={primaryKeywordId} className="text-foreground">
                        Primary Keyword
                      </Label>
                      <PegattoCharCounter current={primaryKeyword.length} max={120} />
                    </div>
                    <Input
                      id={primaryKeywordId}
                      value={primaryKeyword}
                      maxLength={120}
                      onChange={(event) => {
                        setPrimaryKeyword(event.target.value);
                        setIsDirty(true);
                        clearFieldError('primary_keyword');
                      }}
                      placeholder="e.g. enterprise ai automation"
                      aria-invalid={Boolean(fieldErrors.primary_keyword)}
                      className="mb-0 border-border bg-background text-foreground"
                    />
                    <FieldError message={fieldErrors.primary_keyword} />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={secondaryKeywordsId} className="text-foreground">
                        Secondary Keywords
                      </Label>
                      <PegattoCharCounter current={secondaryKeywords.length} max={300} />
                    </div>
                    <Input
                      id={secondaryKeywordsId}
                      value={secondaryKeywords}
                      maxLength={300}
                      onChange={(event) => {
                        setSecondaryKeywords(event.target.value);
                        setIsDirty(true);
                        clearFieldError('secondary_keywords');
                      }}
                      placeholder="Comma-separated supporting keywords"
                      aria-invalid={Boolean(fieldErrors.secondary_keywords)}
                      className="mb-0 border-border bg-background text-foreground"
                    />
                    <p className="text-xs text-muted-foreground">
                      Separate multiple keywords with commas.
                    </p>
                    <FieldError message={fieldErrors.secondary_keywords} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={metaTitleId} className="text-foreground">
                      Meta Title
                    </Label>
                    <PegattoCharCounter current={metaTitle.length} max={60} />
                  </div>
                  <Input
                    id={metaTitleId}
                    value={metaTitle}
                    maxLength={255}
                    onChange={(event) => {
                      setMetaTitle(event.target.value);
                      setIsDirty(true);
                      clearFieldError('meta_title');
                    }}
                    placeholder="Custom search engine title"
                    aria-invalid={Boolean(fieldErrors.meta_title)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  <p className="text-xs text-muted-foreground">
                    Recommended up to 60 characters (up to 255 allowed).
                  </p>
                  <FieldError message={fieldErrors.meta_title} />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={metaDescriptionId} className="text-foreground">
                      Meta Description
                    </Label>
                    <PegattoCharCounter current={metaDescription.length} max={160} />
                  </div>
                  <Textarea
                    id={metaDescriptionId}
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
                  <p className="text-xs text-muted-foreground">
                    Recommended up to 160 characters for optimal search display.
                  </p>
                  <FieldError message={fieldErrors.meta_description} />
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
                    placeholder="https://foyertech.com/blog/... or /blog/..."
                    aria-invalid={Boolean(fieldErrors.canonical_url)}
                    className="mb-0 border-border bg-background text-foreground"
                  />
                  <FieldError message={fieldErrors.canonical_url} />
                </div>

                <MediaPickerField
                  label="Meta Image"
                  description="Open Graph and social sharing preview image."
                  value={metaImage}
                  media={metaImage !== null ? (mediaMap[metaImage] ?? null) : null}
                  error={fieldErrors.meta_image}
                  onChange={(mediaId, mediaRef) =>
                    handleMediaSelect(setMetaImage, 'meta_image', mediaId, mediaRef)
                  }
                />
              </CardContent>
            </Card>

            <div className="space-y-6 lg:col-span-5">
              {/* Live SERP Preview Card */}
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border pb-3">
                  <CardTitle className="text-sm font-semibold text-foreground">
                    Live SERP Preview
                  </CardTitle>
                  <CardDescription>
                    Approximate Google search result snippet based on current fields.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-5">
                  <div
                    role="region"
                    aria-label="Live SERP preview"
                    className="space-y-1 rounded-lg border border-border bg-background p-4"
                  >
                    <p className="truncate text-xs text-emerald-700 dark:text-emerald-400">
                      {serpUrl}
                    </p>
                    <p className="line-clamp-2 text-base font-medium text-blue-700 dark:text-blue-400">
                      {serpTitle}
                    </p>
                    <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {serpDescription}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Word Count & Read Time Summary Card */}
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border pb-3">
                  <CardTitle className="text-sm font-semibold text-foreground">
                    Word Count &amp; Read Time
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Live Word Count</p>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {liveWordCount} words
                      </p>
                      {loadedPost && loadedPost.word_count !== liveWordCount ? (
                        <p className="text-[11px] text-muted-foreground">
                          Saved: {loadedPost.word_count} words
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Auto Read Time</p>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {estimatedReadMinutes} min read
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={readTimeInputId} className="text-foreground">
                      Custom Read Time (Optional)
                    </Label>
                    <Input
                      id={readTimeInputId}
                      value={readTime}
                      onChange={(event) => {
                        setReadTime(event.target.value);
                        setIsDirty(true);
                        clearFieldError('read_time');
                      }}
                      placeholder={`${estimatedReadMinutes} min read`}
                      aria-invalid={Boolean(fieldErrors.read_time)}
                      className="mb-0 border-border bg-background text-foreground"
                    />
                    <p className="text-xs text-muted-foreground">
                      Leave blank to auto-compute from word count on save.
                    </p>
                    <FieldError message={fieldErrors.read_time} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Settings & Linking + CTA */}
        <TabsContent value="settings" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="border-border bg-card lg:col-span-6">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-base font-semibold text-foreground">
                  Publishing &amp; Classification
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={statusSelectId} className="text-foreground">
                      Status
                    </Label>
                    <Select
                      value={status}
                      items={STATUS_ITEMS}
                      onValueChange={(value) => {
                        if (value === 'draft' || value === 'published') {
                          setStatus(value);
                          setIsDirty(true);
                          clearFieldError('status');
                        }
                      }}
                    >
                      <SelectTrigger
                        id={statusSelectId}
                        className="border-border bg-background text-foreground"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_ITEMS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={fieldErrors.status} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={publishedAtId} className="text-foreground">
                      Published At
                    </Label>
                    <Input
                      id={publishedAtId}
                      type="datetime-local"
                      value={publishedAt}
                      onChange={(event) => {
                        setPublishedAt(event.target.value);
                        setIsDirty(true);
                        clearFieldError('published_at');
                      }}
                      aria-invalid={Boolean(fieldErrors.published_at)}
                      className="mb-0 border-border bg-background text-foreground"
                    />
                    <FieldError message={fieldErrors.published_at} />
                  </div>
                </div>

                <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Checkbox
                      id={featuredId}
                      checked={featured}
                      onCheckedChange={(checked) => {
                        setFeatured(Boolean(checked));
                        setIsDirty(true);
                        clearFieldError('featured');
                      }}
                    />
                    <Label htmlFor={featuredId} className="cursor-pointer text-sm text-foreground">
                      Featured Article Spotlight
                    </Label>
                  </div>
                  <FieldError message={fieldErrors.featured} />
                </div>

                <MediaPickerField
                  label="Featured Image"
                  description="Cover image displayed on blog cards and article headers."
                  value={featuredImage}
                  media={featuredImage !== null ? (mediaMap[featuredImage] ?? null) : null}
                  error={fieldErrors.featured_image}
                  onChange={(mediaId, mediaRef) =>
                    handleMediaSelect(setFeaturedImage, 'featured_image', mediaId, mediaRef)
                  }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={categorySelectId} className="text-foreground">
                      Category
                    </Label>
                    <Select
                      value={category !== null ? String(category) : NONE_OPTION_VALUE}
                      items={categoryItems}
                      onValueChange={(value) => {
                        setCategory(
                          !value || value === NONE_OPTION_VALUE ? null : Number(value),
                        );
                        setIsDirty(true);
                        clearFieldError('category');
                      }}
                    >
                      <SelectTrigger
                        id={categorySelectId}
                        className="border-border bg-background text-foreground"
                      >
                        <SelectValue placeholder="Uncategorized" />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={fieldErrors.category} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={authorSelectId} className="text-foreground">
                      Author
                    </Label>
                    <Select
                      value={author !== null ? String(author) : NONE_OPTION_VALUE}
                      items={authorItems}
                      onValueChange={(value) => {
                        setAuthor(
                          !value || value === NONE_OPTION_VALUE ? null : Number(value),
                        );
                        setIsDirty(true);
                        clearFieldError('author');
                      }}
                    >
                      <SelectTrigger
                        id={authorSelectId}
                        className="border-border bg-background text-foreground"
                      >
                        <SelectValue placeholder="Unassigned" />
                      </SelectTrigger>
                      <SelectContent>
                        {authorItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={fieldErrors.author} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-foreground">Tags</Label>
                  <FoyertechBlogTagsCombobox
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

            <div className="space-y-6 lg:col-span-6">
              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border pb-4">
                  <CardTitle className="text-base font-semibold text-foreground">
                    Service &amp; Product Linking
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  <CheckboxGroupSection
                    title="Related Services"
                    description="Link canonical Foyertech services relevant to this article."
                    options={FOYERTECH_SERVICE_OPTIONS}
                    selectedValues={relatedServices}
                    error={fieldErrors.related_services}
                    onToggle={(val, checked) =>
                      handleToggleSelection(
                        setRelatedServices,
                        'related_services',
                        val,
                        checked,
                      )
                    }
                  />

                  <CheckboxGroupSection
                    title="Related Products"
                    description="Associate Foyertech software products highlighted in this post."
                    options={FOYERTECH_PRODUCT_OPTIONS}
                    selectedValues={relatedProducts}
                    error={fieldErrors.related_products}
                    onToggle={(val, checked) =>
                      handleToggleSelection(
                        setRelatedProducts,
                        'related_products',
                        val,
                        checked,
                      )
                    }
                  />
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader className="border-b border-border pb-4">
                  <CardTitle className="text-base font-semibold text-foreground">
                    Per-Article CTA (Optional)
                  </CardTitle>
                  <CardDescription>
                    Override the default footer call-to-action displayed beneath this article.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  <FieldError message={fieldErrors.cta} />

                  {CTA_FIELD_CONFIGS.map((field) => {
                    const inputId = `${ctaFieldIdPrefix}-${field.key}`;
                    const errorKey = `cta.${field.key}`;
                    const value = cta[field.key];
                    const onFieldChange = (nextVal: string) => {
                      setCta((prev) => ({ ...prev, [field.key]: nextVal }));
                      setIsDirty(true);
                      clearFieldError(errorKey);
                      clearFieldError('cta');
                    };

                    return (
                      <div key={field.key} className="space-y-1.5">
                        <Label htmlFor={inputId} className="text-foreground">
                          {field.label}
                        </Label>
                        {field.multiline ? (
                          <Textarea
                            id={inputId}
                            rows={2}
                            value={value}
                            onChange={(event) => onFieldChange(event.target.value)}
                            placeholder={field.placeholder}
                            aria-invalid={Boolean(fieldErrors[errorKey])}
                            className="border-border bg-background text-foreground"
                          />
                        ) : (
                          <Input
                            id={inputId}
                            value={value}
                            onChange={(event) => onFieldChange(event.target.value)}
                            placeholder={field.placeholder}
                            aria-invalid={Boolean(fieldErrors[errorKey])}
                            className="mb-0 border-border bg-background text-foreground"
                          />
                        )}
                        <FieldError message={fieldErrors[errorKey]} />
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {isEditMode ? (
        <ConfirmDeleteDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          onConfirm={() => void handleConfirmDelete()}
          title="Delete Blog Article"
          description={`Are you sure you want to permanently delete "${title || 'this article'}"? This action cannot be undone.`}
          itemType="blog article"
          isDeleting={isDeleting}
        />
      ) : null}
    </section>
  );
}
