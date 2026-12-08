'use client';

import React, { useId, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebounce } from '@/hooks/use-debounce';
import {
  type CmsMediaItem,
  type CmsMediaRef,
  FOYERTECH_MAX_UPLOAD_BYTES,
  useGetFoyertechMediaListQuery,
  useUploadFoyertechMediaMutation,
} from '@/service/api/foyertechCmsApi';

const MEDIA_PAGE_SIZE = 12;

const MIME_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Images', value: 'image/' },
  { label: 'Videos', value: 'video/' },
] as const;

export interface MediaPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedId: number | null;
  onSelect: (media: CmsMediaRef) => void;
}

/** Normalize an API media item (snake_case) into a CMS document media reference (camelCase). */
export function toMediaRef(item: CmsMediaItem): CmsMediaRef {
  return {
    id: item.id,
    url: item.url,
    alt: item.alt,
    filename: item.filename,
    mimeType: item.mime_type,
    filesize: item.filesize,
    width: item.width,
    height: item.height,
  };
}

/** Format a byte count into a human-readable B / KB / MB / GB label. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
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

/** Modal dialog for browsing the Foyertech CMS media library or uploading a new asset. */
export function MediaPickerModal({
  open,
  onOpenChange,
  selectedId,
  onSelect,
}: MediaPickerModalProps) {
  const fileInputId = useId();
  const altInputId = useId();

  const [activeTab, setActiveTab] = useState<'browse' | 'upload'>('browse');
  const [search, setSearch] = useState('');
  const [mimeFilter, setMimeFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [altText, setAltText] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetFoyertechMediaListQuery(
      {
        page,
        page_size: MEDIA_PAGE_SIZE,
        search: debouncedSearch.trim() || undefined,
        mime_type: mimeFilter || undefined,
      },
      { skip: !open },
    );

  const [uploadMedia, { isLoading: isUploading }] = useUploadFoyertechMediaMutation();

  const items = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / MEDIA_PAGE_SIZE));
  const hasPrevious = page > 1 && Boolean(data?.previous ?? page > 1);
  const hasNext = Boolean(data?.next) || page < totalPages;

  function resetUploadState() {
    setSelectedFile(null);
    setAltText('');
    setUploadError(null);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      resetUploadState();
      setActiveTab('browse');
    }
    onOpenChange(nextOpen);
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleMimeFilterChange(value: string) {
    setMimeFilter(value);
    setPage(1);
  }

  function handleSelectAsset(item: CmsMediaItem) {
    onSelect(toMediaRef(item));
    handleOpenChange(false);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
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
    const validationError = validateUploadInput(selectedFile, altText);
    if (validationError || !selectedFile) {
      setUploadError(validationError ?? 'Please select a file to upload.');
      return;
    }

    setUploadError(null);
    try {
      const uploaded = await uploadMedia({
        file: selectedFile,
        alt: altText.trim(),
      }).unwrap();
      toast.success(`Uploaded "${uploaded.filename}"`);
      onSelect(toMediaRef(uploaded));
      handleOpenChange(false);
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to upload media.');
      setUploadError(message);
      toast.error(message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl bg-card text-foreground border border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Media Library</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Choose an existing asset from the Foyertech library or upload a new file.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as 'browse' | 'upload')}
        >
          <TabsList className="w-fit">
            <TabsTrigger value="browse">Browse Library</TabsTrigger>
            <TabsTrigger value="upload">Upload New</TabsTrigger>
          </TabsList>

          <TabsContent value="browse" className="space-y-4 pt-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder="Search media by filename or alt text..."
                  aria-label="Search media"
                  className="mb-0 pl-8 border-border bg-background text-foreground"
                />
              </div>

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
            </div>

            {isLoading ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={index}
                    className="space-y-2 rounded-lg border border-border bg-card p-2"
                  >
                    <Skeleton className="aspect-video w-full rounded-md" />
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-muted/40 p-8 text-center">
                <AlertCircle className="h-7 w-7 text-destructive" />
                <p className="text-sm text-destructive">
                  {getApiErrorMessage(error, 'Failed to load media library.')}
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-muted/30 p-10 text-center">
                <ImageIcon className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">No media assets found</p>
                <p className="text-xs text-muted-foreground">
                  Try clearing filters or upload a new asset in the Upload New tab.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {items.map((item) => {
                  const isSelected = selectedId !== null && item.id === selectedId;
                  const isImage = item.mime_type.startsWith('image/');
                  const isVideo = item.mime_type.startsWith('video/');

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectAsset(item)}
                      aria-label={`Select ${item.filename}`}
                      className={`group relative flex flex-col overflow-hidden rounded-lg border bg-card text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isSelected
                          ? 'border-primary ring-2 ring-primary/30'
                          : 'border-border hover:border-primary'
                      }`}
                    >
                      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-muted">
                        {isImage ? (
                          <img
                            src={item.url}
                            alt={item.alt || item.filename}
                            className="h-full w-full object-cover"
                          />
                        ) : isVideo ? (
                          <Film className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                        )}

                        {isSelected ? (
                          <Badge className="absolute top-1.5 right-1.5 gap-1 bg-primary text-primary-foreground">
                            <Check className="h-3 w-3" />
                            Selected
                          </Badge>
                        ) : null}
                      </div>

                      <div className="space-y-0.5 p-2">
                        <p className="truncate text-xs font-medium text-foreground">
                          {item.filename}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {formatFileSize(item.filesize)}
                          {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                Page {page} of {totalPages}
                {totalCount > 0 ? ` (${totalCount} items)` : ''}
              </span>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasPrevious || isFetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasNext || isFetching}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="upload" className="pt-2">
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor={fileInputId} className="text-foreground">
                  File <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={fileInputId}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="mb-0 h-auto cursor-pointer border-border bg-background py-1.5 text-foreground"
                />
                {selectedFile ? (
                  <p className="text-xs text-muted-foreground">
                    {selectedFile.name} ({formatFileSize(selectedFile.size)})
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Maximum upload size: 50 MB.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={altInputId} className="text-foreground">
                  Alt Text <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={altInputId}
                  value={altText}
                  onChange={(event) => {
                    setAltText(event.target.value);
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

              <div className="flex justify-end gap-2 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  disabled={isUploading}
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
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload & Select
                    </>
                  )}
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
