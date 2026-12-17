'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  Film,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  PEGATTO_PRODUCT_DEMO_OPTIONS,
  type PegattoMediaRef,
  type PegattoProductDemo,
  type PegattoProductDemoOption,
  type PegattoProductDemoPayload,
  useCreatePegattoProductDemoMutation,
  useDeletePegattoProductDemoMutation,
  useGetPegattoProductDemosQuery,
  useUpdatePegattoProductDemoMutation,
} from '@/service/api/pegattoCmsApi';
import {
  extractPegattoFieldErrors,
  formatPegattoDateTime,
  formatPegattoSlug,
  showPegattoRevalidationToast,
} from '../blog/blogHelpers';
import { PegattoMediaPickerField } from '../media/PegattoMediaPickerField';
import { getPegattoApiErrorMessage } from '../media/PegattoMediaPickerModal';

const PRODUCT_LABELS = new Map<PegattoProductDemoOption, string>(
  PEGATTO_PRODUCT_DEMO_OPTIONS.map((item) => [item.value, item.label]),
);

const PRODUCT_SELECT_ITEMS = PEGATTO_PRODUCT_DEMO_OPTIONS.map((item) => ({
  value: item.value,
  label: item.label,
}));

const PRODUCT_FILTER_OPTIONS: ReadonlyArray<{
  label: string;
  value: PegattoProductDemoOption | '';
}> = [{ label: 'All', value: '' }, ...PEGATTO_PRODUCT_DEMO_OPTIONS];

function extractDemo400Errors(err: unknown): Record<string, string> {
  if (!err || typeof err !== 'object') return {};
  if ((err as { status?: unknown }).status !== 400) return {};
  return extractPegattoFieldErrors(err);
}

/** Product Demos management tab with video + manual custom_thumbnail R2 pickers (Option B) and delete confirmation. */
export function ProductDemosTab() {
  const titleInputId = useId();
  const slugInputId = useId();
  const productSelectId = useId();

  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState<
    PegattoProductDemoOption | ''
  >('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingDemo, setEditingDemo] = useState<PegattoProductDemo | null>(
    null,
  );

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [product, setProduct] =
    useState<PegattoProductDemoOption>('education');
  const [video, setVideo] = useState<number | null>(null);
  const [videoMedia, setVideoMedia] = useState<PegattoMediaRef | null>(null);
  const [customThumbnail, setCustomThumbnail] = useState<number | null>(null);
  const [customThumbnailMedia, setCustomThumbnailMedia] =
    useState<PegattoMediaRef | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [demoToDelete, setDemoToDelete] = useState<PegattoProductDemo | null>(
    null,
  );

  const {
    data: demos = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useGetPegattoProductDemosQuery();

  const [createDemo, { isLoading: isCreating }] =
    useCreatePegattoProductDemoMutation();
  const [updateDemo, { isLoading: isUpdating }] =
    useUpdatePegattoProductDemoMutation();
  const [deleteDemo, { isLoading: isDeleting }] =
    useDeletePegattoProductDemoMutation();

  const isSaving = isCreating || isUpdating;

  const filteredDemos = useMemo(() => {
    const query = search.trim().toLowerCase();
    return demos.filter((demo) => {
      if (productFilter && demo.product !== productFilter) {
        return false;
      }
      if (!query) return true;
      const videoName =
        demo.video !== null
          ? (demo.resolved_media?.[String(demo.video)]?.filename ?? '')
          : '';
      return (
        demo.title.toLowerCase().includes(query) ||
        demo.slug.toLowerCase().includes(query) ||
        videoName.toLowerCase().includes(query)
      );
    });
  }, [demos, productFilter, search]);

  function openCreateDrawer() {
    setEditingDemo(null);
    setTitle('');
    setSlug('');
    setSlugManuallyEdited(false);
    setProduct('education');
    setVideo(null);
    setVideoMedia(null);
    setCustomThumbnail(null);
    setCustomThumbnailMedia(null);
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(demo: PegattoProductDemo) {
    setEditingDemo(demo);
    setTitle(demo.title);
    setSlug(demo.slug);
    setSlugManuallyEdited(true);
    setProduct(demo.product);
    setVideo(demo.video ?? null);
    setVideoMedia(
      demo.video !== null
        ? (demo.resolved_media?.[String(demo.video)] ?? null)
        : null,
    );
    setCustomThumbnail(demo.custom_thumbnail ?? null);
    setCustomThumbnailMedia(
      demo.custom_thumbnail !== null
        ? (demo.resolved_media?.[String(demo.custom_thumbnail)] ?? null)
        : null,
    );
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!editingDemo && !slugManuallyEdited) {
      setSlug(formatPegattoSlug(nextTitle));
    }
    if (fieldErrors.title) {
      setFieldErrors((prev) => ({ ...prev, title: '' }));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    if (video === null) {
      setFieldErrors({ video: 'Demo video is required.' });
      return;
    }

    const payload: PegattoProductDemoPayload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      product,
      video,
      custom_thumbnail: customThumbnail,
    };

    try {
      if (editingDemo) {
        const res = await updateDemo({
          id: editingDemo.id,
          body: payload,
        }).unwrap();
        showPegattoRevalidationToast(res, `Updated "${res.title}".`);
      } else {
        const res = await createDemo(payload).unwrap();
        showPegattoRevalidationToast(res, `Created "${res.title}".`);
      }
      setDrawerOpen(false);
    } catch (err) {
      const extracted = extractDemo400Errors(err);
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted);
        if (extracted.non_field_errors || extracted.detail) {
          setFormError(extracted.non_field_errors ?? extracted.detail);
        }
      } else {
        const message = getPegattoApiErrorMessage(
          err,
          'Failed to save product demo.',
        );
        setFormError(message);
        toast.error(message);
      }
    }
  }

  async function handleConfirmDelete() {
    if (!demoToDelete) return;
    const target = demoToDelete;
    try {
      const res = await deleteDemo(target.id).unwrap();
      showPegattoRevalidationToast(res, `Deleted "${target.title}".`);
      setDemoToDelete(null);
    } catch (err) {
      toast.error(
        getPegattoApiErrorMessage(err, 'Failed to delete product demo.'),
      );
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search demos by title, slug, or video filename..."
              aria-label="Search product demos"
              className="mb-0 border-border bg-background pl-8 text-foreground"
            />
          </div>

          <Button
            type="button"
            onClick={openCreateDrawer}
            className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Product Demo
          </Button>
        </div>

        <div
          role="group"
          aria-label="Filter by product"
          className="flex flex-wrap items-center gap-1.5"
        >
          {PRODUCT_FILTER_OPTIONS.map((option) => {
            const isActive = productFilter === option.value;
            return (
              <Button
                key={option.label}
                type="button"
                size="xs"
                variant={isActive ? 'default' : 'outline'}
                aria-pressed={isActive}
                onClick={() => setProductFilter(option.value)}
                className={
                  isActive
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }
              >
                {option.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <Card
          aria-busy="true"
          aria-label="Loading product demos"
          className="border-border bg-card"
        >
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="h-12 w-20 rounded-md" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
                <Skeleton className="h-8 w-24" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load product demos
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(
                error,
                'Failed to load product demos.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              className="border-border text-foreground"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : filteredDemos.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Film
              className="h-9 w-9 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                No product demos found
              </p>
              <p className="text-xs text-muted-foreground">
                Upload a demo video to R2 and optionally assign a custom
                thumbnail image.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openCreateDrawer}
              className="border-border text-foreground"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Product Demo
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card py-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/40 hover:bg-muted/40">
                <TableHead>Preview</TableHead>
                <TableHead>Title &amp; Slug</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Video File</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDemos.map((demo) => {
                const videoRef =
                  demo.video !== null
                    ? demo.resolved_media?.[String(demo.video)]
                    : undefined;
                const thumbRef =
                  demo.custom_thumbnail !== null
                    ? demo.resolved_media?.[String(demo.custom_thumbnail)]
                    : undefined;
                const previewUrl = thumbRef?.url || demo.thumbnail_url || '';

                return (
                  <TableRow key={demo.id} className="border-border">
                    <TableCell>
                      <div className="flex h-12 w-20 items-center justify-center overflow-hidden rounded-md border border-border bg-muted">
                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt={thumbRef?.alt || demo.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Film
                            className="h-5 w-5 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[260px] whitespace-normal">
                      <span className="block font-medium text-foreground">
                        {demo.title}
                      </span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">
                        /{demo.slug}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {PRODUCT_LABELS.get(demo.product) ?? demo.product}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate font-mono text-xs text-muted-foreground">
                      {videoRef?.filename ??
                        (demo.video !== null ? `Media #${demo.video}` : '—')}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatPegattoDateTime(demo.updated_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => openEditDrawer(demo)}
                          aria-label={`Edit ${demo.title}`}
                          className="border-border text-foreground"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => setDemoToDelete(demo)}
                          aria-label={`Delete ${demo.title}`}
                          className="border-border text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Create / Edit Sheet Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="border-l border-border bg-card text-foreground sm:max-w-lg">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="text-foreground">
              {editingDemo ? 'Edit Product Demo' : 'New Product Demo'}
            </SheetTitle>
            <SheetDescription className="text-muted-foreground">
              Select an R2 demo video and an optional custom thumbnail image.
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
              <div className="space-y-1.5">
                <Label htmlFor={titleInputId} className="text-foreground">
                  Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={titleInputId}
                  value={title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="e.g. Education Suite Walkthrough"
                  aria-invalid={Boolean(fieldErrors.title)}
                  className="mb-0 border-border bg-background text-foreground"
                />
                {fieldErrors.title ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.title}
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
                    if (fieldErrors.slug) {
                      setFieldErrors((prev) => ({ ...prev, slug: '' }));
                    }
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

              <div className="space-y-1.5">
                <Label htmlFor={productSelectId} className="text-foreground">
                  Product <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={product}
                  items={PRODUCT_SELECT_ITEMS}
                  onValueChange={(value) => {
                    if (value) {
                      setProduct(value as PegattoProductDemoOption);
                      if (fieldErrors.product) {
                        setFieldErrors((prev) => ({ ...prev, product: '' }));
                      }
                    }
                  }}
                >
                  <SelectTrigger
                    id={productSelectId}
                    className="border-border bg-background text-foreground"
                  >
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_SELECT_ITEMS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.product ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {fieldErrors.product}
                  </p>
                ) : null}
              </div>

              <PegattoMediaPickerField
                label="Demo Video"
                description="Select or upload an MP4/WebM demo video (max 80 MB)."
                value={video}
                media={videoMedia}
                acceptTypes="video"
                required
                error={fieldErrors.video}
                onChange={(mediaId, mediaRef) => {
                  setVideo(mediaId);
                  setVideoMedia(mediaRef ?? null);
                  if (fieldErrors.video) {
                    setFieldErrors((prev) => ({ ...prev, video: '' }));
                  }
                }}
              />

              <PegattoMediaPickerField
                label="Custom Thumbnail (Optional)"
                description="Optional poster image overriding the default video thumbnail."
                value={customThumbnail}
                media={customThumbnailMedia}
                acceptTypes="image"
                error={fieldErrors.custom_thumbnail}
                onChange={(mediaId, mediaRef) => {
                  setCustomThumbnail(mediaId);
                  setCustomThumbnailMedia(mediaRef ?? null);
                  if (fieldErrors.custom_thumbnail) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      custom_thumbnail: '',
                    }));
                  }
                }}
              />

              {formError ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {formError}
                </p>
              ) : null}
            </div>

            <SheetFooter className="border-t border-border sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDrawerOpen(false)}
                disabled={isSaving}
                className="border-border text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isSaving ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Saving...
                  </>
                ) : (
                  'Save Demo'
                )}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={demoToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setDemoToDelete(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Product Demo"
        description={
          demoToDelete
            ? `Are you sure you want to permanently delete "${demoToDelete.title}"? This action cannot be undone.`
            : undefined
        }
        itemType="product demo"
        isDeleting={isDeleting}
      />
    </div>
  );
}
