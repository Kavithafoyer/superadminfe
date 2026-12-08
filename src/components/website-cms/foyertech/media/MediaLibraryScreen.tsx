'use client';

import React, { useId, useState } from 'react';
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
import { Skeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import {
  type CmsMediaItem,
  type CmsMediaReference,
  FOYERTECH_MAX_UPLOAD_BYTES,
  useDeleteFoyertechMediaMutation,
  useGetFoyertechMediaListQuery,
  useUpdateFoyertechMediaAltMutation,
  useUploadFoyertechMediaMutation,
} from '@/service/api/foyertechCmsApi';
import { CmsPageHeader } from '../CmsPageHeader';
import { formatFileSize } from './MediaPickerModal';

const MEDIA_PAGE_SIZE = 24;
const SKELETON_COUNT = 8;

const MIME_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Images', value: 'image/' },
  { label: 'Videos', value: 'video/' },
] as const;

interface ForceDeleteState {
  item: CmsMediaItem;
  references: CmsMediaReference[];
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  if ('data' in error && error.data && typeof error.data === 'object') {
    const data = error.data as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error']) {
      if (typeof data[key] === 'string' && data[key].trim()) {
        return data[key].trim();
      }
    }
  }
  if ('message' in error && typeof (error as { message?: unknown }).message === 'string') {
    const msg = (error as { message: string }).message.trim();
    if (msg) return msg;
  }
  return fallback;
}

function extractMediaConflictReferences(error: unknown): CmsMediaReference[] | null {
  if (!error || typeof error !== 'object') return null;
  const err = error as { status?: unknown; data?: unknown };
  if (err.status !== 409) return null;
  if (!err.data || typeof err.data !== 'object') return null;
  const refs = (err.data as { referenced_by?: unknown }).referenced_by;
  return Array.isArray(refs) ? (refs as CmsMediaReference[]) : null;
}

function validateUploadInput(file: File | null, alt: string): string | null {
  if (!file) {
    return 'Please select a file to upload.';
  }
  if (file.size > FOYERTECH_MAX_UPLOAD_BYTES) {
    return 'File exceeds the 50 MB upload limit.';
  }
  if (!alt.trim()) {
    return 'Alt text is required.';
  }
  return null;
}

/** Standalone Media Library screen with upload, search/MIME filtering, alt editing, and 409-safe deletion. */
export function MediaLibraryScreen() {
  const uploadFileId = useId();
  const uploadAltId = useId();
  const editAltId = useId();

  const [search, setSearch] = useState('');
  const [mimeFilter, setMimeFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [editingItem, setEditingItem] = useState<CmsMediaItem | null>(null);
  const [editAltValue, setEditAltValue] = useState('');
  const [editAltError, setEditAltError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [forceDeleteState, setForceDeleteState] = useState<ForceDeleteState | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetFoyertechMediaListQuery({
      page,
      page_size: MEDIA_PAGE_SIZE,
      search: debouncedSearch.trim() || undefined,
      mime_type: mimeFilter || undefined,
    });

  const [uploadMedia, { isLoading: isUploading }] = useUploadFoyertechMediaMutation();
  const [updateMediaAlt, { isLoading: isUpdatingAlt }] = useUpdateFoyertechMediaAltMutation();
  const [deleteMedia, { isLoading: isDeleting }] = useDeleteFoyertechMediaMutation();

  const items = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / MEDIA_PAGE_SIZE));
  const hasPrevious = Boolean(data?.previous) || page > 1;
  const hasNext = Boolean(data?.next) || page < totalPages;

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleMimeFilterChange(value: string) {
    setMimeFilter(value);
    setPage(1);
  }

  function resetUploadDialog() {
    setSelectedFile(null);
    setUploadAlt('');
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
    if (file && file.size > FOYERTECH_MAX_UPLOAD_BYTES) {
      setUploadError('File exceeds the 50 MB upload limit.');
    } else {
      setUploadError(null);
    }
  }

  async function handleUploadSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateUploadInput(selectedFile, uploadAlt);
    if (validationError || !selectedFile) {
      setUploadError(validationError ?? 'Please select a file to upload.');
      return;
    }

    setUploadError(null);
    try {
      const uploaded = await uploadMedia({
        file: selectedFile,
        alt: uploadAlt.trim(),
      }).unwrap();
      toast.success(`Uploaded "${uploaded.filename}".`);
      handleUploadDialogOpenChange(false);
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to upload media.');
      setUploadError(message);
      toast.error(message);
    }
  }

  function handleOpenEditAlt(item: CmsMediaItem) {
    setEditingItem(item);
    setEditAltValue(item.alt);
    setEditAltError(null);
  }

  function handleEditAltDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setEditingItem(null);
      setEditAltValue('');
      setEditAltError(null);
    }
  }

  async function handleEditAltSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingItem) return;

    const trimmed = editAltValue.trim();
    if (!trimmed) {
      setEditAltError('Alt text is required.');
      return;
    }

    setEditAltError(null);
    try {
      const updated = await updateMediaAlt({
        id: editingItem.id,
        alt: trimmed,
      }).unwrap();
      toast.success('Alt text updated.');
      if (updated?.revalidation?.error) {
        toast.warning(
          `Alt text updated, but cache revalidation failed: ${updated.revalidation.error}`,
        );
      }
      handleEditAltDialogOpenChange(false);
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to update alt text.');
      setEditAltError(message);
      toast.error(message);
    }
  }

  async function handleDelete(item: CmsMediaItem) {
    setDeletingId(item.id);
    try {
      await deleteMedia({ id: item.id, force: false }).unwrap();
      toast.success(`Deleted "${item.filename}".`);
    } catch (err) {
      const conflictRefs = extractMediaConflictReferences(err);
      if (conflictRefs) {
        setForceDeleteState({ item, references: conflictRefs });
      } else {
        toast.error(getApiErrorMessage(err, 'Failed to delete media asset.'));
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
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to force delete media asset.'));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="space-y-6">
      <CmsPageHeader
        title="Media Library"
        description="Upload, search, update alt text, and manage images and videos used across the Foyertech website."
        badge="media"
        breadcrumbs={[
          { label: 'Website CMS' },
          { label: 'Foyertech Website', href: '/website-cms/foyertech/pages' },
          { label: 'Media Library' },
        ]}
        actions={
          <Button
            type="button"
            onClick={() => setUploadDialogOpen(true)}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            + Upload Media
          </Button>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search media by filename or alt text..."
            aria-label="Search media"
            className="mb-0 pl-8 border-border bg-background text-foreground"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="Filter by media type">
            {MIME_FILTERS.map((filter) => {
              const isActive = mimeFilter === filter.value;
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
                  onClick={() => handleMimeFilterChange(filter.value)}
                >
                  {filter.label}
                </Button>
              );
            })}
          </div>

          <Badge variant="secondary" className="font-mono text-xs">
            {totalCount} {totalCount === 1 ? 'asset' : 'assets'}
          </Badge>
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
              {getApiErrorMessage(error, 'Failed to load media library.')}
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
                Try clearing your filters or upload a new image or video asset.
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
              + Upload Media
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const isImage = item.mime_type.startsWith('image/');
            const isVideo = item.mime_type.startsWith('video/');
            const isRowDeleting = deletingId === item.id;

            return (
              <Card
                key={item.id}
                className="flex flex-col justify-between overflow-hidden border-border bg-card p-0"
              >
                <div>
                  <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-muted">
                    {isImage ? (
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
                    <p
                      className="truncate text-sm font-medium text-foreground"
                      title={item.filename}
                    >
                      {item.filename}
                    </p>
                    <p
                      className="line-clamp-2 text-xs text-muted-foreground"
                      title={item.alt || undefined}
                    >
                      {item.alt || 'No alt text'}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {formatFileSize(item.filesize)}
                      {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                    </p>
                  </CardContent>
                </div>

                <CardFooter className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEditAlt(item)}
                    className="border-border text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Alt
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
              Upload an image or video asset (maximum 50 MB) with descriptive alt text.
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
                  {selectedFile.name} ({formatFileSize(selectedFile.size)})
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">Maximum upload size: 50 MB.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={uploadAltId} className="text-foreground">
                Alt Text <span className="text-destructive">*</span>
              </Label>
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

      {/* Edit Alt Dialog */}
      <Dialog open={editingItem !== null} onOpenChange={handleEditAltDialogOpenChange}>
        <DialogContent className="sm:max-w-md border border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground">Edit Alt Text</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {editingItem
                ? `Update alt text for "${editingItem.filename}".`
                : 'Update alt text for this media asset.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditAltSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={editAltId} className="text-foreground">
                Alt Text <span className="text-destructive">*</span>
              </Label>
              <Input
                id={editAltId}
                value={editAltValue}
                onChange={(event) => {
                  setEditAltValue(event.target.value);
                  if (editAltError) setEditAltError(null);
                }}
                placeholder="Describe this asset for accessibility and SEO"
                className="mb-0 border-border bg-background text-foreground"
              />
            </div>

            {editAltError ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {editAltError}
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleEditAltDialogOpenChange(false)}
                disabled={isUpdatingAlt}
                className="border-border text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdatingAlt}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isUpdatingAlt ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  'Save Alt Text'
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
                ? `"${forceDeleteState.item.filename}" is currently referenced by the following CMS documents. Force deleting will remove the asset and break or clear those references.`
                : 'This media asset is currently referenced by CMS documents.'}
            </DialogDescription>
          </DialogHeader>

          {forceDeleteState && forceDeleteState.references.length > 0 ? (
            <div className="space-y-2 rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-xs font-medium text-foreground">Referenced by:</p>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {forceDeleteState.references.map((ref, index) => (
                  <li
                    key={`${ref.type}-${ref.slug}-${index}`}
                    className="flex items-center gap-2 font-mono text-foreground"
                  >
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {ref.type}
                    </Badge>
                    <span>
                      {ref.type}: {ref.slug}
                    </span>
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
