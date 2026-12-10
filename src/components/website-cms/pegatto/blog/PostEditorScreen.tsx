'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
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
import {
  PEGATTO_CTA_VARIANTS,
  type PegattoCtaVariant,
  type PegattoMediaRef,
  type PegattoPost,
  type PegattoPostCta,
  type PegattoPostPayload,
  type PegattoPublishStatus,
  useCreatePegattoPostMutation,
  useDeletePegattoPostMutation,
  useGetPegattoAuthorsQuery,
  useGetPegattoCategoriesQuery,
  useGetPegattoPostQuery,
  useUpdatePegattoPostMutation,
} from '@/service/api/pegattoCmsApi';
import { PegattoCharCounter } from '../PegattoCharCounter';
import { PegattoPageHeader } from '../PegattoPageHeader';
import { type PegattoTagOption, PegattoTagsCombobox } from '../PegattoTagsCombobox';
import { PegattoRichTextEditor } from '../editor/PegattoRichTextEditor';
import { PegattoMediaPickerField } from '../media/PegattoMediaPickerField';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';
import {
  datetimeLocalToIso,
  extractPegattoFieldErrors,
  formatPegattoSlug,
  isoToDatetimeLocal,
  showPegattoRevalidationToast,
} from './blogHelpers';

export interface PostEditorScreenProps {
  postId?: number;
  backHref?: string;
}

type EditorTabValue = 'content' | 'publishing' | 'seo';

const NONE_OPTION_VALUE = '__none__';

const DEFAULT_NEW_POST_CTA: Required<PegattoPostCta> = {
  badge: 'Interactive Product Demo',
  title: 'Scale Your Business with Pegatto',
  description: '',
  label: 'Request a Demo',
  href: '/contact',
  variant: 'primary',
};

const CTA_VARIANT_ITEMS = PEGATTO_CTA_VARIANTS.map((item) => ({
  value: item.value,
  label: item.label,
}));

const CONTENT_ERROR_FIELDS = new Set([
  'title',
  'subtitle',
  'slug',
  'featured_image',
  'excerpt',
  'content_html',
  'cta',
]);

const PUBLISHING_ERROR_FIELDS = new Set([
  'published_at',
  'scheduled_at',
  'featured',
  'must_read',
  'trending',
]);

const SEO_ERROR_FIELDS = new Set([
  'primary_keyword',
  'secondary_keywords',
  'canonical_url',
  'meta_title',
  'meta_description',
  'meta_image',
]);

function resolveErrorTab(errors: Record<string, string>): EditorTabValue | null {
  for (const key of Object.keys(errors)) {
    if (CONTENT_ERROR_FIELDS.has(key) || key.startsWith('cta.')) {
      return 'content';
    }
    if (PUBLISHING_ERROR_FIELDS.has(key)) {
      return 'publishing';
    }
    if (SEO_ERROR_FIELDS.has(key)) {
      return 'seo';
    }
  }
  return null;
}

function hydrateCtaFromPost(cta: PegattoPostCta | null | undefined): PegattoPostCta {
  if (!cta || typeof cta !== 'object') {
    return {};
  }
  return {
    ...cta,
    badge: cta.badge ?? '',
    title: cta.title ?? '',
    description: cta.description ?? '',
    label: cta.label ?? '',
    href: cta.href ?? '',
    variant: cta.variant ?? 'primary',
  };
}

function buildPostHydrationKey(post?: PegattoPost): string | null {
  if (!post) return null;
  return `${post.id}:${post.updated_at}:${post.status}`;
}

/** Full-page Payload-style 2-column blog post editor supporting create, edit, publish, and unpublish flows. */
export function PostEditorScreen({
  postId,
  backHref = '/website-cms/pegatto/blog',
}: PostEditorScreenProps) {
  const router = useRouter();
  const isEditMode = postId !== undefined;

  const titleInputId = useId();
  const subtitleInputId = useId();
  const slugInputId = useId();
  const excerptInputId = useId();
  const ctaBadgeId = useId();
  const ctaTitleId = useId();
  const ctaDescriptionId = useId();
  const ctaLabelId = useId();
  const ctaHrefId = useId();
  const ctaVariantId = useId();
  const publishedAtId = useId();
  const scheduledAtId = useId();
  const featuredId = useId();
  const mustReadId = useId();
  const trendingId = useId();
  const primaryKeywordId = useId();
  const secondaryKeywordsId = useId();
  const canonicalUrlId = useId();
  const metaTitleId = useId();
  const metaDescriptionId = useId();
  const categorySelectId = useId();
  const authorSelectId = useId();
  const readTimeInputId = useId();

  const postQuery = useGetPegattoPostQuery(postId ?? 0, { skip: !isEditMode });
  const { data: categories = [] } = useGetPegattoCategoriesQuery();
  const { data: authors = [] } = useGetPegattoAuthorsQuery();

  const [createPost, { isLoading: isCreating }] = useCreatePegattoPostMutation();
  const [updatePost, { isLoading: isUpdating }] = useUpdatePegattoPostMutation();
  const [deletePost, { isLoading: isDeleting }] = useDeletePegattoPostMutation();

  const isSaving = isCreating || isUpdating;
  const loadedPost = isEditMode ? postQuery.data : undefined;
  const hydratedKeyRef = useRef<string | null>(buildPostHydrationKey(loadedPost));

  const [activeTab, setActiveTab] = useState<EditorTabValue>('content');
  const [ctaOpen, setCtaOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(isEditMode);
  const [unpublishDialogOpen, setUnpublishDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Content tab fields
  const [title, setTitle] = useState(() => loadedPost?.title ?? '');
  const [subtitle, setSubtitle] = useState(() => loadedPost?.subtitle ?? '');
  const [slug, setSlug] = useState(() => loadedPost?.slug ?? '');
  const [featuredImage, setFeaturedImage] = useState<number | null>(
    () => loadedPost?.featured_image ?? null,
  );
  const [excerpt, setExcerpt] = useState(() => loadedPost?.excerpt ?? '');
  const [contentHtml, setContentHtml] = useState(() => loadedPost?.content_html ?? '');
  const [cta, setCta] = useState<PegattoPostCta>(() =>
    loadedPost ? hydrateCtaFromPost(loadedPost.cta) : { ...DEFAULT_NEW_POST_CTA },
  );

  // Publishing tab fields
  const [status, setStatus] = useState<PegattoPublishStatus>(
    () => loadedPost?.status ?? 'draft',
  );
  const [publishedAt, setPublishedAt] = useState(() =>
    isoToDatetimeLocal(loadedPost?.published_at),
  );
  const [scheduledAt, setScheduledAt] = useState(() =>
    isoToDatetimeLocal(loadedPost?.scheduled_at),
  );
  const [featured, setFeatured] = useState(() => loadedPost?.featured ?? false);
  const [mustRead, setMustRead] = useState(() => loadedPost?.must_read ?? false);
  const [trending, setTrending] = useState(() => loadedPost?.trending ?? false);
  const [views, setViews] = useState(() => loadedPost?.views ?? 0);

  // SEO tab fields
  const [primaryKeyword, setPrimaryKeyword] = useState(
    () => loadedPost?.primary_keyword ?? '',
  );
  const [secondaryKeywords, setSecondaryKeywords] = useState(
    () => loadedPost?.secondary_keywords ?? '',
  );
  const [canonicalUrl, setCanonicalUrl] = useState(
    () => loadedPost?.canonical_url ?? '',
  );
  const [metaTitle, setMetaTitle] = useState(() => loadedPost?.meta_title ?? '');
  const [metaDescription, setMetaDescription] = useState(
    () => loadedPost?.meta_description ?? '',
  );
  const [metaImage, setMetaImage] = useState<number | null>(
    () => loadedPost?.meta_image ?? null,
  );

  // Right sidebar metadata fields
  const [category, setCategory] = useState<number | null>(
    () => loadedPost?.category ?? null,
  );
  const [author, setAuthor] = useState<number | null>(() => loadedPost?.author ?? null);
  const [tags, setTags] = useState<number[]>(() => loadedPost?.tags ?? []);
  const [tagSummaries, setTagSummaries] = useState<PegattoTagOption[]>(
    () => loadedPost?.tag_summaries ?? [],
  );
  const [readTime, setReadTime] = useState(
    () => loadedPost?.read_time || '5 min read',
  );

  const [mediaMap, setMediaMap] = useState<Record<string, PegattoMediaRef>>(() => ({
    ...(loadedPost?.resolved_media ?? {}),
  }));

  function applyPostSnapshot(post: PegattoPost) {
    setTitle(post.title ?? '');
    setSubtitle(post.subtitle ?? '');
    setSlug(post.slug ?? '');
    setFeaturedImage(post.featured_image ?? null);
    setExcerpt(post.excerpt ?? '');
    setContentHtml(post.content_html ?? '');
    setCta(hydrateCtaFromPost(post.cta));
    setStatus(post.status);
    setPublishedAt(isoToDatetimeLocal(post.published_at));
    setScheduledAt(isoToDatetimeLocal(post.scheduled_at));
    setFeatured(Boolean(post.featured));
    setMustRead(Boolean(post.must_read));
    setTrending(Boolean(post.trending));
    setViews(post.views ?? 0);
    setPrimaryKeyword(post.primary_keyword ?? '');
    setSecondaryKeywords(post.secondary_keywords ?? '');
    setCanonicalUrl(post.canonical_url ?? '');
    setMetaTitle(post.meta_title ?? '');
    setMetaDescription(post.meta_description ?? '');
    setMetaImage(post.meta_image ?? null);
    setCategory(post.category ?? null);
    setAuthor(post.author ?? null);
    setTags(post.tags ?? []);
    setTagSummaries(post.tag_summaries ?? []);
    setReadTime(post.read_time ?? '5 min read');
    setMediaMap((prev) => ({ ...prev, ...(post.resolved_media ?? {}) }));
    setSlugManuallyEdited(true);
    setIsDirty(false);
    setFieldErrors({});
    setFormError(null);
  }

  useEffect(() => {
    if (!loadedPost) return;
    const nextKey = buildPostHydrationKey(loadedPost);
    if (nextKey === hydratedKeyRef.current) return;
    hydratedKeyRef.current = nextKey;
    applyPostSnapshot(loadedPost);
  }, [loadedPost]);

  const categoryItems = useMemo(
    () => [
      { value: NONE_OPTION_VALUE, label: 'Uncategorized' },
      ...categories.map((item) => ({ value: String(item.id), label: item.name })),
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
      publishing: 0,
      seo: 0,
    };
    for (const key of Object.keys(fieldErrors)) {
      if (!fieldErrors[key]) continue;
      if (CONTENT_ERROR_FIELDS.has(key) || key.startsWith('cta.')) {
        counts.content += 1;
      } else if (PUBLISHING_ERROR_FIELDS.has(key)) {
        counts.publishing += 1;
      } else if (SEO_ERROR_FIELDS.has(key)) {
        counts.seo += 1;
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

  function buildPayload(targetStatus: PegattoPublishStatus): PegattoPostPayload {
    return {
      title: title.trim(),
      subtitle: subtitle.trim(),
      slug: slug.trim() || undefined,
      featured_image: featuredImage,
      excerpt: excerpt.trim(),
      category,
      tags,
      author,
      read_time: readTime.trim() || '5 min read',
      content_html: contentHtml,
      cta,
      status: targetStatus,
      published_at: datetimeLocalToIso(publishedAt),
      scheduled_at: datetimeLocalToIso(scheduledAt),
      featured,
      must_read: mustRead,
      trending,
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
      if (isEditMode && postId !== undefined) {
        const res = await updatePost({ id: postId, body: payload }).unwrap();
        hydratedKeyRef.current = buildPostHydrationKey(res);
        applyPostSnapshot(res);
        const actionLabel =
          targetStatus === 'published'
            ? status === 'published'
              ? 'Post updated.'
              : 'Post published.'
            : status === 'published'
              ? 'Post unpublished and saved as draft.'
              : 'Draft saved.';
        showPegattoRevalidationToast(res, actionLabel);
      } else {
        const res = await createPost(payload).unwrap();
        setIsDirty(false);
        const actionLabel =
          targetStatus === 'published' ? 'Post published.' : 'Draft saved.';
        showPegattoRevalidationToast(res, actionLabel);
        router.replace(`/website-cms/pegatto/blog/posts/${res.id}`);
      }
    } catch (err) {
      const extracted = extractPegattoFieldErrors(err);
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted);
        if (extracted.non_field_errors || extracted.detail) {
          setFormError(extracted.non_field_errors ?? extracted.detail);
        }
        if (
          extracted.cta ||
          Object.keys(extracted).some((key) => key.startsWith('cta.'))
        ) {
          setCtaOpen(true);
        }
        const errorTab = resolveErrorTab(extracted);
        if (errorTab) {
          setActiveTab(errorTab);
        }
        toast.error('Please fix the highlighted validation errors.');
      } else {
        const message = getPegattoApiErrorMessage(err, 'Failed to save blog post.');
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
    if (!isEditMode || postId === undefined) return;
    try {
      await deletePost(postId).unwrap();
      toast.success(`Deleted "${title || 'blog post'}".`);
      setDeleteDialogOpen(false);
      router.push(backHref);
    } catch (err) {
      toast.error(getPegattoApiErrorMessage(err, 'Failed to delete blog post.'));
    }
  }

  if (isEditMode && postQuery.isLoading) {
    return (
      <section aria-busy="true" aria-label="Loading blog post editor" className="space-y-6">
        <div className="space-y-2 border-b border-border pb-5">
          <Skeleton className="h-3.5 w-48" />
          <Skeleton className="h-7 w-72" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="border-border bg-card lg:col-span-8">
            <CardContent className="space-y-4 p-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-40 w-full" />
            </CardContent>
          </Card>
          <Card className="border-border bg-card lg:col-span-4">
            <CardContent className="space-y-4 p-6">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        </div>
      </section>
    );
  }

  if (isEditMode && (postQuery.isError || !loadedPost)) {
    return (
      <section className="space-y-6">
        <PegattoPageHeader
          title="Blog Post"
          breadcrumbs={[
            { label: 'Website CMS' },
            { label: 'Pegatto Website', href: backHref },
            { label: 'Blog & Content', href: backHref },
            { label: 'Edit Post' },
          ]}
        />
        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load blog post
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(
                postQuery.error,
                `Blog post #${postId} could not be found.`,
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void postQuery.refetch()}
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
              Back to Posts
            </Link>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PegattoPageHeader
        title={isEditMode ? title || 'Edit Blog Post' : 'New Blog Post'}
        badge={slug ? `/${slug}` : undefined}
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Pegatto Website', href: backHref },
          { label: 'Blog & Content', href: backHref },
          { label: isEditMode ? title || `Post #${postId}` : 'New Post' },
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
            <Badge variant="outline" className="text-amber-600 dark:text-amber-400">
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
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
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

      {/* 2-Column Payload-style Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="lg:col-span-8">
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as EditorTabValue)}
            className="space-y-4"
          >
            <TabsList className="w-fit">
              <TabsTrigger value="content" className="gap-1.5">
                Content
                {tabErrorCounts.content > 0 ? (
                  <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                    {tabErrorCounts.content}
                  </Badge>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="publishing" className="gap-1.5">
                Publishing
                {tabErrorCounts.publishing > 0 ? (
                  <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                    {tabErrorCounts.publishing}
                  </Badge>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="seo" className="gap-1.5">
                SEO
                {tabErrorCounts.seo > 0 ? (
                  <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                    {tabErrorCounts.seo}
                  </Badge>
                ) : null}
              </TabsTrigger>
            </TabsList>

            {/* Content Tab */}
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
                      placeholder="Enter blog post headline"
                      aria-invalid={Boolean(fieldErrors.title)}
                      className="mb-0 border-border bg-background text-foreground"
                    />
                    {fieldErrors.title ? (
                      <p role="alert" className="text-xs font-medium text-destructive">
                        {fieldErrors.title}
                      </p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={subtitleInputId} className="text-foreground">
                        Subtitle
                      </Label>
                      <Input
                        id={subtitleInputId}
                        value={subtitle}
                        onChange={(event) => {
                          setSubtitle(event.target.value);
                          setIsDirty(true);
                          clearFieldError('subtitle');
                        }}
                        placeholder="Optional subheading"
                        aria-invalid={Boolean(fieldErrors.subtitle)}
                        className="mb-0 border-border bg-background text-foreground"
                      />
                      {fieldErrors.subtitle ? (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {fieldErrors.subtitle}
                        </p>
                      ) : null}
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
                      {fieldErrors.slug ? (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {fieldErrors.slug}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <PegattoMediaPickerField
                    label="Featured Image"
                    description="Primary cover image displayed on blog cards and article header."
                    value={featuredImage}
                    media={
                      featuredImage !== null
                        ? (mediaMap[String(featuredImage)] ?? null)
                        : null
                    }
                    acceptTypes="image"
                    error={fieldErrors.featured_image}
                    onChange={(mediaId, mediaRef) =>
                      handleMediaChange(
                        setFeaturedImage,
                        'featured_image',
                        mediaId,
                        mediaRef,
                      )
                    }
                  />

                  <div className="space-y-1.5">
                    <Label htmlFor={excerptInputId} className="text-foreground">
                      Excerpt
                    </Label>
                    <Textarea
                      id={excerptInputId}
                      rows={3}
                      value={excerpt}
                      onChange={(event) => {
                        setExcerpt(event.target.value);
                        setIsDirty(true);
                        clearFieldError('excerpt');
                      }}
                      placeholder="Concise article summary shown on blog listings"
                      aria-invalid={Boolean(fieldErrors.excerpt)}
                      className="border-border bg-background text-foreground"
                    />
                    {fieldErrors.excerpt ? (
                      <p role="alert" className="text-xs font-medium text-destructive">
                        {fieldErrors.excerpt}
                      </p>
                    ) : null}
                  </div>

                  <PegattoRichTextEditor
                    label="Content"
                    value={contentHtml}
                    onChange={(html) => {
                      setContentHtml(html);
                      setIsDirty(true);
                      clearFieldError('content_html');
                    }}
                    error={fieldErrors.content_html}
                  />
                </CardContent>
              </Card>

              {/* Collapsible In-Article CTA Card */}
              <Card className="border-border bg-card">
                <CardHeader className="py-3">
                  <button
                    type="button"
                    aria-expanded={ctaOpen}
                    onClick={() => setCtaOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between text-left"
                  >
                    <div>
                      <CardTitle className="text-sm font-semibold text-foreground">
                        In-Article CTA Card
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground">
                        Embedded conversion callout rendered inside the blog article body.
                      </CardDescription>
                    </div>
                    {ctaOpen ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    )}
                  </button>
                </CardHeader>

                {fieldErrors.cta ? (
                  <p role="alert" className="px-6 pb-2 text-xs font-medium text-destructive">
                    {fieldErrors.cta}
                  </p>
                ) : null}

                {ctaOpen ? (
                  <CardContent className="space-y-4 border-t border-border pt-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor={ctaBadgeId} className="text-foreground">
                          CTA Badge
                        </Label>
                        <Input
                          id={ctaBadgeId}
                          value={cta.badge ?? ''}
                          onChange={(event) => {
                            setCta((prev) => ({ ...prev, badge: event.target.value }));
                            setIsDirty(true);
                            clearFieldError('cta.badge');
                          }}
                          className="mb-0 border-border bg-background text-foreground"
                        />
                        {fieldErrors['cta.badge'] ? (
                          <p role="alert" className="text-xs font-medium text-destructive">
                            {fieldErrors['cta.badge']}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={ctaVariantId} className="text-foreground">
                          CTA Variant
                        </Label>
                        <Select
                          value={cta.variant ?? 'primary'}
                          items={CTA_VARIANT_ITEMS}
                          onValueChange={(value) => {
                            if (value) {
                              setCta((prev) => ({
                                ...prev,
                                variant: value as PegattoCtaVariant,
                              }));
                              setIsDirty(true);
                              clearFieldError('cta.variant');
                            }
                          }}
                        >
                          <SelectTrigger
                            id={ctaVariantId}
                            className="border-border bg-background text-foreground"
                          >
                            <SelectValue placeholder="Primary" />
                          </SelectTrigger>
                          <SelectContent>
                            {CTA_VARIANT_ITEMS.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {fieldErrors['cta.variant'] ? (
                          <p role="alert" className="text-xs font-medium text-destructive">
                            {fieldErrors['cta.variant']}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={ctaTitleId} className="text-foreground">
                        CTA Title
                      </Label>
                      <Input
                        id={ctaTitleId}
                        value={cta.title ?? ''}
                        onChange={(event) => {
                          setCta((prev) => ({ ...prev, title: event.target.value }));
                          setIsDirty(true);
                          clearFieldError('cta.title');
                        }}
                        className="mb-0 border-border bg-background text-foreground"
                      />
                      {fieldErrors['cta.title'] ? (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {fieldErrors['cta.title']}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={ctaDescriptionId} className="text-foreground">
                        CTA Description
                      </Label>
                      <Textarea
                        id={ctaDescriptionId}
                        rows={2}
                        value={cta.description ?? ''}
                        onChange={(event) => {
                          setCta((prev) => ({ ...prev, description: event.target.value }));
                          setIsDirty(true);
                          clearFieldError('cta.description');
                        }}
                        className="border-border bg-background text-foreground"
                      />
                      {fieldErrors['cta.description'] ? (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {fieldErrors['cta.description']}
                        </p>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor={ctaLabelId} className="text-foreground">
                          Button Label
                        </Label>
                        <Input
                          id={ctaLabelId}
                          value={cta.label ?? ''}
                          onChange={(event) => {
                            setCta((prev) => ({ ...prev, label: event.target.value }));
                            setIsDirty(true);
                            clearFieldError('cta.label');
                          }}
                          className="mb-0 border-border bg-background text-foreground"
                        />
                        {fieldErrors['cta.label'] ? (
                          <p role="alert" className="text-xs font-medium text-destructive">
                            {fieldErrors['cta.label']}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={ctaHrefId} className="text-foreground">
                          Button Href
                        </Label>
                        <Input
                          id={ctaHrefId}
                          value={cta.href ?? ''}
                          onChange={(event) => {
                            setCta((prev) => ({ ...prev, href: event.target.value }));
                            setIsDirty(true);
                            clearFieldError('cta.href');
                          }}
                          className="mb-0 border-border bg-background font-mono text-sm text-foreground"
                        />
                        {fieldErrors['cta.href'] ? (
                          <p role="alert" className="text-xs font-medium text-destructive">
                            {fieldErrors['cta.href']}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                ) : null}
              </Card>
            </TabsContent>

            {/* Publishing Tab */}
            <TabsContent value="publishing">
              <Card className="border-border bg-card">
                <CardContent className="space-y-5 p-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                      {fieldErrors.published_at ? (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {fieldErrors.published_at}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Auto-filled on first publish if left blank.
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={scheduledAtId} className="text-foreground">
                        Scheduled At
                      </Label>
                      <Input
                        id={scheduledAtId}
                        type="datetime-local"
                        value={scheduledAt}
                        onChange={(event) => {
                          setScheduledAt(event.target.value);
                          setIsDirty(true);
                          clearFieldError('scheduled_at');
                        }}
                        aria-invalid={Boolean(fieldErrors.scheduled_at)}
                        className="mb-0 border-border bg-background text-foreground"
                      />
                      {fieldErrors.scheduled_at ? (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {fieldErrors.scheduled_at}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Editorial Spotlights
                    </p>

                    <div className="flex items-center gap-2.5">
                      <Checkbox
                        id={featuredId}
                        checked={featured}
                        onCheckedChange={(checked) => {
                          setFeatured(Boolean(checked));
                          setIsDirty(true);
                        }}
                      />
                      <Label htmlFor={featuredId} className="cursor-pointer text-foreground">
                        Featured Hero Spotlight
                      </Label>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Checkbox
                        id={mustReadId}
                        checked={mustRead}
                        onCheckedChange={(checked) => {
                          setMustRead(Boolean(checked));
                          setIsDirty(true);
                        }}
                      />
                      <Label htmlFor={mustReadId} className="cursor-pointer text-foreground">
                        Editorial Pick (Must Read)
                      </Label>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Checkbox
                        id={trendingId}
                        checked={trending}
                        onCheckedChange={(checked) => {
                          setTrending(Boolean(checked));
                          setIsDirty(true);
                        }}
                      />
                      <Label htmlFor={trendingId} className="cursor-pointer text-foreground">
                        Popular / Trending
                      </Label>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
                    <span className="text-sm font-medium text-foreground">Views</span>
                    <Badge variant="secondary" className="gap-1 font-mono text-xs">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {views} views
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* SEO Tab */}
            <TabsContent value="seo">
              <Card className="border-border bg-card">
                <CardContent className="space-y-5 p-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={primaryKeywordId} className="text-foreground">
                          Primary Keyword
                        </Label>
                        <PegattoCharCounter current={primaryKeyword.length} max={60} />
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
                        <Label htmlFor={secondaryKeywordsId} className="text-foreground">
                          Secondary Keywords
                        </Label>
                        <PegattoCharCounter current={secondaryKeywords.length} max={120} />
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
                      placeholder="https://pegatto.com/blog/..."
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
                      <PegattoCharCounter current={metaTitle.length} max={120} />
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
                      <Label htmlFor={metaDescriptionId} className="text-foreground">
                        Meta Description
                      </Label>
                      <PegattoCharCounter current={metaDescription.length} max={320} />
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
                      metaImage !== null ? (mediaMap[String(metaImage)] ?? null) : null
                    }
                    acceptTypes="image"
                    error={fieldErrors.meta_image}
                    onChange={(mediaId, mediaRef) =>
                      handleMediaChange(setMetaImage, 'meta_image', mediaId, mediaRef)
                    }
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Metadata Sidebar */}
        <aside className="space-y-4 lg:col-span-4">
          <Card className="border-border bg-card">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-sm font-semibold text-foreground">
                Post Metadata
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">Status</span>
                <Badge variant={status === 'published' ? 'default' : 'secondary'}>
                  {status === 'published' ? 'Published' : 'Draft'}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={categorySelectId} className="text-foreground">
                  Category
                </Label>
                <Select
                  value={category !== null ? String(category) : NONE_OPTION_VALUE}
                  items={categoryItems}
                  onValueChange={(value) => {
                    if (!value || value === NONE_OPTION_VALUE) {
                      setCategory(null);
                    } else {
                      setCategory(Number(value));
                    }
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
                {fieldErrors.category ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.category}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={authorSelectId} className="text-foreground">
                  Author
                </Label>
                <Select
                  value={author !== null ? String(author) : NONE_OPTION_VALUE}
                  items={authorItems}
                  onValueChange={(value) => {
                    if (!value || value === NONE_OPTION_VALUE) {
                      setAuthor(null);
                    } else {
                      setAuthor(Number(value));
                    }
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
                {fieldErrors.author ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.author}
                  </p>
                ) : null}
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

              <div className="space-y-1.5">
                <Label htmlFor={readTimeInputId} className="text-foreground">
                  Read Time
                </Label>
                <Input
                  id={readTimeInputId}
                  value={readTime}
                  onChange={(event) => {
                    setReadTime(event.target.value);
                    setIsDirty(true);
                    clearFieldError('read_time');
                  }}
                  placeholder="5 min read"
                  aria-invalid={Boolean(fieldErrors.read_time)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.read_time ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.read_time}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Unpublish Confirmation Dialog */}
      <AlertDialog open={unpublishDialogOpen} onOpenChange={setUnpublishDialogOpen}>
        <AlertDialogContent className="border border-border bg-card text-foreground">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">
              Unpublish Blog Post?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              This will revert &ldquo;{title || 'this post'}&rdquo; back to Draft status and remove it from the public Pegatto blog.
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
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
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
        title="Delete Blog Post"
        description={`Are you sure you want to permanently delete "${title || 'this post'}"? This action cannot be undone.`}
        itemType="blog post"
        isDeleting={isDeleting}
      />
    </section>
  );
}
