'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { Textarea } from '@/components/ui/textarea';
import { useDebounce } from '@/hooks/use-debounce';
import {
  type PegattoMediaItem,
  type PegattoMediaReference,
  type PegattoMediaResourceType,
  useDeletePegattoMediaMutation,
  useGetPegattoCategoriesQuery,
  useGetPegattoMediaListQuery,
  useUpdatePegattoMediaMutation,
  useUploadPegattoMediaMutation,
  validatePegattoMediaFile,
} from '@/service/api/pegattoCmsApi';
import { PegattoCharCounter } from '../PegattoCharCounter';
import { PegattoPageHeader } from '../PegattoPageHeader';
import {
  formatPegattoFileSize,
  getPegattoApiErrorMessage,
  PEGATTO_ALT_MAX_LENGTH,
  PEGATTO_CAPTION_MAX_LENGTH,
  PEGATTO_RESOURCE_TYPE_FILTERS,
  validatePegattoMediaUploadInput,
} from './PegattoMediaPickerModal';

const MEDIA_PAGE_SIZE = 24;
const SKELETON_COUNT = 8;
const ALL_CATEGORIES_VALUE = '__all__';
const NO_CATEGORY_VALUE = '__none__';

interface ForceDeleteState {
  item: PegattoMediaItem;
  references: PegattoMediaReference[];
}

function extractMediaConflictReferences(error: unknown): PegattoMediaReference[] | null {
  if (!error || typeof error !== 'object') return null;
  const err = error as { status?: unknown; data?: unknown };
  if (err.status !== 409) return null;
  if (!err.data || typeof err.data !== 'object') return null;
  const refs = (err.data as { referenced_by?: unknown }).referenced_by;
  return Array.isArray(refs) ? (refs as PegattoMediaReference[]) : null;
}

/** Standalone Pegatto R2 Media Library screen with upload, filtering, metadata editing, and 409-safe deletion. */
export function PegattoMediaLibraryScreen() {
  const uploadFileId = useId();
  const uploadAltId = useId();
  const uploadCaptionId = useId();
  const uploadNotesId = useId();
  const uploadCategoryId = useId();
  const editAltId = useId();
  const editCaptionId = useId();
  const editNotesId = useId();
  const editCategoryId = useId();

  const [search, setSearch] = useState('');
  const [resourceFilter, setResourceFilter] = useState<PegattoMediaResourceType | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadCategory, setUploadCategory] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<PegattoMediaItem | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editCategory, setEditCategory] = useState<number | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [forceDeleteState, setForceDeleteState] = useState<ForceDeleteState | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetPegattoMediaListQuery({
      page,
      page_size: MEDIA_PAGE_SIZE,
      search: debouncedSearch.trim() || undefined,
      resource_type: resourceFilter || undefined,
      category: categoryFilter ? Number(categoryFilter) : undefined,
    });

  const { data: categories = [] } = useGetPegattoCategoriesQuery();

  const [uploadMedia, { isLoading: isUploading }] = useUploadPegattoMediaMutation();
  const [updateMedia, { isLoading: isUpdating }] = useUpdatePegattoMediaMutation();
  const [deleteMedia, { isLoading: isDeleting }] = useDeletePegattoMediaMutation();

  const categoryNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  const filterCategoryItems = useMemo(
    () => [
      { value: ALL_CATEGORIES_VALUE, label: 'All Categories' },
      ...categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
    ],
    [categories],
  );

  const formCategoryItems = useMemo(
    () => [
      { value: NO_CATEGORY_VALUE, label: 'No category' },
      ...categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
    ],
    [categories],
  );

  const items = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / MEDIA_PAGE_SIZE));
  const hasPrevious = Boolean(data?.previous) || page > 1;
  const hasNext = Boolean(data?.next) || page < totalPages;

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleResourceFilterChange(value: PegattoMediaResourceType | '') {
    setResourceFilter(value);
    setPage(1);
  }

  function handleCategoryFilterChange(value: string | null) {
    if (!value || value === ALL_CATEGORIES_VALUE) {
      setCategoryFilter('');
    } else {
      setCategoryFilter(value);
    }
    setPage(1);
  }

  function resetUploadDialog() {
    setSelectedFile(null);
    setUploadAlt('');
    setUploadCaption('');
    setUploadNotes('');
    setUploadCategory(null);
    setUploadError(null);
  }

  function handleUploadDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      resetUploadDialog();
    }
    setUploadDialogOpen(nextOpen);
  }

  function handleUploadFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (!file) {
      setUploadError(null);
      return;
    }
    const fileError = validatePegattoMediaFile(file);
    setUploadError(fileError);
  }

  async function handleUploadSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validatePegattoMediaUploadInput({
      file: selectedFile,
      alt: uploadAlt,
      caption: uploadCaption,
      acceptTypes: 'all',
    });
    if (validationError || !selectedFile) {
      setUploadError(validationError ?? 'Please select a file to upload.');
      return;
    }

    setUploadError(null);
    try {
      const uploaded = await uploadMedia({
        file: selectedFile,
        alt: uploadAlt.trim(),
        caption: uploadCaption.trim() || undefined,
        notes: uploadNotes.trim() || undefined,
        category: uploadCategory,
      }).unwrap();
      toast.success(`Uploaded "${uploaded.filename}".`);
      handleUploadDialogOpenChange(false);
    } catch (err) {
      const message = getPegattoApiErrorMessage(err, 'Failed to upload media.');
      setUploadError(message);
      toast.error(message);
    }
  }

  function handleOpenEdit(item: PegattoMediaItem) {
    setEditingItem(item);
    setEditAlt(item.alt ?? '');
    setEditCaption(item.caption ?? '');
    setEditNotes(item.notes ?? '');
    setEditCategory(item.category ?? null);
    setEditError(null);
  }

  function handleEditDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setEditingItem(null);
      setEditAlt('');
      setEditCaption('');
      setEditNotes('');
      setEditCategory(null);
      setEditError(null);
    }
  }

  async function handleEditSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingItem) return;

    const trimmedAlt = editAlt.trim();
    const trimmedCaption = editCaption.trim();
    if (!trimmedAlt) {
      setEditError('Alt text is required.');
      return;
    }
    if (trimmedAlt.length > PEGATTO_ALT_MAX_LENGTH) {
      setEditError(`Alt text must be ${PEGATTO_ALT_MAX_LENGTH} characters or fewer.`);
      return;
    }
    if (trimmedCaption.length > PEGATTO_CAPTION_MAX_LENGTH) {
      setEditError(`Caption must be ${PEGATTO_CAPTION_MAX_LENGTH} characters or fewer.`);
      return;
    }

    setEditError(null);
    try {
      const updated = await updateMedia({
        id: editingItem.id,
        body: {
          alt: trimmedAlt,
          caption: trimmedCaption,
          notes: editNotes.trim(),
          category: editCategory,
        },
      }).unwrap();

      if (updated?.revalidation?.error) {
        toast.warning(
          `Metadata saved, but cache revalidation failed: ${updated.revalidation.error}`,
        );
      } else if (updated?.revalidation?.triggered) {
        toast.success('Metadata saved and website cache revalidated.');
      } else {
        toast.success('Media metadata updated.');
      }
      handleEditDialogOpenChange(false);
    } catch (err) {
      const message = getPegattoApiErrorMessage(err, 'Failed to update media metadata.');
      setEditError(message);
      toast.error(message);
    }
  }

  async function handleDelete(item: PegattoMediaItem) {
    setDeletingId(item.id);
    try {
      await deleteMedia({ id: item.id }).unwrap();
      toast.success(`Deleted "${item.filename}".`);
      if (items.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
    } catch (err) {
      const conflictRefs = extractMediaConflictReferences(err);
      if (conflictRefs) {
        setForceDeleteState({ item, references: conflictRefs });
      } else {
        toast.error(getPegattoApiErrorMessage(err, 'Failed to delete media asset.'));
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleForceDeleteConfirm() {
    if (!forceDeleteState) return;
    const { item } = forceDeleteState;
    setDeletingId(item.id);
    try {
      await deleteMedia({ id: item.id, force: true }).unwrap();
      toast.success(`Deleted "${item.filename}".`);
      setForceDeleteState(null);
      if (items.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
    } catch (err) {
      toast.error(getPegattoApiErrorMessage(err, 'Failed to force delete media asset.'));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="space-y-6">
      <PegattoPageHeader
        title="Media Library"
        description="Upload, search, categorize, and manage Cloudflare R2 images and videos used across the Pegatto website."
        badge={`${totalCount} ${totalCount === 1 ? 'asset' : 'assets'}`}
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Pegatto Website', href: '/website-cms/pegatto/blog' },
          { label: 'Media Library' },
        ]}
        actions={
          <Button
            type="button"
            onClick={() => setUploadDialogOpen(true)}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Upload Media
          </Button>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search media by alt text or filename..."
            aria-label="Search media"
            className="mb-0 pl-8 border-border bg-background text-foreground"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1.5"
            role="group"
            aria-label="Filter by media type"
          >
            {PEGATTO_RESOURCE_TYPE_FILTERS.map((filter) => {
              const isActive = resourceFilter === filter.value;
              return (
                <Button
                  key={filter.label}
                  type="button"
                  size="sm"
                  variant={isActive ? 'default' : 'outline'}
                  aria-pressed={isActive}
                  className={
                    isActive
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                      : 'border-border text-foreground'
                  }
                  onClick={() => handleResourceFilterChange(filter.value)}
                >
                  {filter.label}
                </Button>
              );
            })}
          </div>

          <div className="w-44">
            <Select
              value={categoryFilter || ALL_CATEGORIES_VALUE}
              items={filterCategoryItems}
              onValueChange={handleCategoryFilterChange}
            >
              <SelectTrigger
                aria-label="Filter by category"
                className="border-border bg-background text-foreground"
              >
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                {filterCategoryItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label="Loading media library"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
            <Card key={index} className="overflow-hidden border-border bg-card">
              <Skeleton className="aspect-video w-full rounded-none" />
              <CardContent className="space-y-2 pt-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
              <CardFooter className="justify-end gap-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-8 w-16" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : isError ? (
        <Card className="border-destructive/40 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Unable to load media library
            </CardTitle>
            <CardDescription>
              {getPegattoApiErrorMessage(error, 'Failed to load media library.')}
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
      ) : items.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <ImageIcon className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">No media assets found</p>
              <p className="text-xs text-muted-foreground">
                Try clearing your filters or upload a new image (max 2 MB) or video (max 80 MB).
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUploadDialogOpen(true)}
              className="border-border text-foreground"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload Media
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const isImage =
              item.resource_type === 'image' || item.mime_type.startsWith('image/');
            const isVideo =
              item.resource_type === 'video' || item.mime_type.startsWith('video/');
            const isRowDeleting = deletingId === item.id;
            const categoryLabel =
              item.category !== null ? categoryNameMap.get(item.category) : undefined;

            return (
              <Card
                key={item.id}
                className="flex flex-col justify-between overflow-hidden border-border bg-card p-0"
              >
                <div>
                  <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-muted">
                    {isImage && item.url ? (
                      <img
                        src={item.url}
                        alt={item.alt || item.filename}
                        className="h-full w-full object-cover"
                      />
                    ) : isVideo ? (
                      <Film className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <ImageIcon className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
                    )}

                    <Badge
                      variant="secondary"
                      className="absolute top-2 right-2 font-mono text-[11px]"
                    >
                      {item.mime_type}
                    </Badge>
                  </div>

                  <CardContent className="space-y-1.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className="truncate text-sm font-medium text-foreground"
                        title={item.filename}
                      >
                        {item.filename}
                      </p>
                      {categoryLabel ? (
                        <Badge variant="outline" className="shrink-0 text-[10px]">
                          {categoryLabel}
                        </Badge>
                      ) : null}
                    </div>
                    <p
                      className="line-clamp-2 text-xs text-muted-foreground"
                      title={item.alt || undefined}
                    >
                      {item.alt || 'No alt text'}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {formatPegattoFileSize(item.filesize)}
                      {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                    </p>
                  </CardContent>
                </div>

                <CardFooter className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEdit(item)}
                    className="border-border text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isRowDeleting}
                    onClick={() => void handleDelete(item)}
                    className="border-border text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    {isRowDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Delete
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && !isError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasPrevious || isFetching}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="border-border text-foreground"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasNext || isFetching}
              onClick={() => setPage((current) => current + 1)}
              className="border-border text-foreground"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}

      {/* Upload Media Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={handleUploadDialogOpenChange}>
        <DialogContent className="sm:max-w-lg border border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground">Upload Media</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Upload an image (max 2 MB) or video (max 80 MB) asset to Cloudflare R2.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={uploadFileId} className="text-foreground">
                File <span className="text-destructive">*</span>
              </Label>
              <Input
                id={uploadFileId}
                type="file"
                accept="image/*,video/*"
                onChange={handleUploadFileChange}
                className="mb-0 h-auto cursor-pointer border-border bg-background py-1.5 text-foreground"
              />
              {selectedFile ? (
                <p className="text-xs text-muted-foreground">
                  {selectedFile.name} ({formatPegattoFileSize(selectedFile.size)})
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Images up to 2 MB · Videos up to 80 MB.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={uploadAltId} className="text-foreground">
                  Alt Text <span className="text-destructive">*</span>
                </Label>
                <PegattoCharCounter
                  current={uploadAlt.length}
                  max={PEGATTO_ALT_MAX_LENGTH}
                />
              </div>
              <Input
                id={uploadAltId}
                value={uploadAlt}
                onChange={(event) => {
                  setUploadAlt(event.target.value);
                  if (uploadError) setUploadError(null);
                }}
                placeholder="Describe this asset for accessibility and SEO"
                className="mb-0 border-border bg-background text-foreground"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={uploadCaptionId} className="text-foreground">
                    Caption
                  </Label>
                  <PegattoCharCounter
                    current={uploadCaption.length}
                    max={PEGATTO_CAPTION_MAX_LENGTH}
                  />
                </div>
                <Input
                  id={uploadCaptionId}
                  value={uploadCaption}
                  onChange={(event) => {
                    setUploadCaption(event.target.value);
                    if (uploadError) setUploadError(null);
                  }}
                  placeholder="Optional caption"
                  className="mb-0 border-border bg-background text-foreground"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={uploadCategoryId} className="text-foreground">
                  Category
                </Label>
                <Select
                  value={
                    uploadCategory !== null ? String(uploadCategory) : NO_CATEGORY_VALUE
                  }
                  items={formCategoryItems}
                  onValueChange={(value) => {
                    if (!value || value === NO_CATEGORY_VALUE) {
                      setUploadCategory(null);
                    } else {
                      setUploadCategory(Number(value));
                    }
                  }}
                >
                  <SelectTrigger
                    id={uploadCategoryId}
                    className="border-border bg-background text-foreground"
                  >
                    <SelectValue placeholder="No category" />
                  </SelectTrigger>
                  <SelectContent>
                    {formCategoryItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={uploadNotesId} className="text-foreground">
                Notes
              </Label>
              <Textarea
                id={uploadNotesId}
                rows={2}
                value={uploadNotes}
                onChange={(event) => setUploadNotes(event.target.value)}
                placeholder="Internal editorial notes (optional)"
                className="border-border bg-background text-foreground"
              />
            </div>

            {uploadError ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {uploadError}
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleUploadDialogOpenChange(false)}
                disabled={isUploading}
                className="border-border text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUploading}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Upload
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Metadata Dialog */}
      <Dialog open={editingItem !== null} onOpenChange={handleEditDialogOpenChange}>
        <DialogContent className="sm:max-w-lg border border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground">Edit Media Metadata</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {editingItem
                ? `Update metadata for "${editingItem.filename}".`
                : 'Update metadata for this media asset.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={editAltId} className="text-foreground">
                  Alt Text <span className="text-destructive">*</span>
                </Label>
                <PegattoCharCounter
                  current={editAlt.length}
                  max={PEGATTO_ALT_MAX_LENGTH}
                />
              </div>
              <Input
                id={editAltId}
                value={editAlt}
                onChange={(event) => {
                  setEditAlt(event.target.value);
                  if (editError) setEditError(null);
                }}
                placeholder="Describe this asset for accessibility and SEO"
                className="mb-0 border-border bg-background text-foreground"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={editCaptionId} className="text-foreground">
                    Caption
                  </Label>
                  <PegattoCharCounter
                    current={editCaption.length}
                    max={PEGATTO_CAPTION_MAX_LENGTH}
                  />
                </div>
                <Input
                  id={editCaptionId}
                  value={editCaption}
                  onChange={(event) => {
                    setEditCaption(event.target.value);
                    if (editError) setEditError(null);
                  }}
                  placeholder="Optional caption"
                  className="mb-0 border-border bg-background text-foreground"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={editCategoryId} className="text-foreground">
                  Category
                </Label>
                <Select
                  value={editCategory !== null ? String(editCategory) : NO_CATEGORY_VALUE}
                  items={formCategoryItems}
                  onValueChange={(value) => {
                    if (!value || value === NO_CATEGORY_VALUE) {
                      setEditCategory(null);
                    } else {
                      setEditCategory(Number(value));
                    }
                  }}
                >
                  <SelectTrigger
                    id={editCategoryId}
                    className="border-border bg-background text-foreground"
                  >
                    <SelectValue placeholder="No category" />
                  </SelectTrigger>
                  <SelectContent>
                    {formCategoryItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={editNotesId} className="text-foreground">
                Notes
              </Label>
              <Textarea
                id={editNotesId}
                rows={3}
                value={editNotes}
                onChange={(event) => setEditNotes(event.target.value)}
                placeholder="Internal editorial notes"
                className="border-border bg-background text-foreground"
              />
            </div>

            {editError ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {editError}
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleEditDialogOpenChange(false)}
                disabled={isUpdating}
                className="border-border text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdating}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Force Delete Conflict Dialog */}
      <Dialog
        open={forceDeleteState !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setForceDeleteState(null);
        }}
      >
        <DialogContent className="sm:max-w-md border border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              Media Asset In Use
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {forceDeleteState
                ? `"${forceDeleteState.item.filename}" is currently referenced by the following Pegatto CMS records. Force deleting will remove the asset and clear or break those references.`
                : 'This media asset is currently referenced by Pegatto CMS records.'}
            </DialogDescription>
          </DialogHeader>

          {forceDeleteState && forceDeleteState.references.length > 0 ? (
            <div className="space-y-2 rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-xs font-medium text-foreground">Referenced by:</p>
              <ul className="space-y-2 text-xs text-muted-foreground">
                {forceDeleteState.references.map((ref, index) => (
                  <li
                    key={`${ref.type}-${ref.id}-${index}`}
                    className="flex flex-wrap items-center gap-2 text-foreground"
                  >
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {ref.type}
                    </Badge>
                    <span className="font-medium">{ref.title}</span>
                    {ref.slug ? (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        /{ref.slug}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setForceDeleteState(null)}
              disabled={isDeleting}
              className="border-border text-foreground"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={() => void handleForceDeleteConfirm()}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Deleting...
                </>
              ) : (
                'Force Delete'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
