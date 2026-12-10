'use client';

import React, { useId, useMemo, useState } from 'react';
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
import { useDebounce } from '@/hooks/use-debounce';
import {
  type PegattoMediaItem,
  type PegattoMediaRef,
  type PegattoMediaResourceType,
  useGetPegattoCategoriesQuery,
  useGetPegattoMediaListQuery,
  useUploadPegattoMediaMutation,
  validatePegattoMediaFile,
} from '@/service/api/pegattoCmsApi';
import { PegattoCharCounter } from '../PegattoCharCounter';

const PICKER_PAGE_SIZE = 12;
const NO_CATEGORY_VALUE = '__none__';

export const PEGATTO_ALT_MAX_LENGTH = 255;
export const PEGATTO_CAPTION_MAX_LENGTH = 500;

export const PEGATTO_RESOURCE_TYPE_FILTERS: ReadonlyArray<{
  label: string;
  value: PegattoMediaResourceType | '';
}> = [
  { label: 'All', value: '' },
  { label: 'Images', value: 'image' },
  { label: 'Videos', value: 'video' },
];

const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v']);

export type PegattoAcceptMediaTypes = 'image' | 'video' | 'all';

export interface PegattoMediaPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedId: number | null;
  acceptTypes?: PegattoAcceptMediaTypes;
  onSelect: (media: PegattoMediaRef) => void;
}

/** Convert a full PegattoMediaItem record into an embedded PegattoMediaRef preview object. */
export function pegattoMediaItemToRef(item: PegattoMediaItem): PegattoMediaRef {
  return {
    id: item.id,
    url: item.url,
    alt: item.alt,
    filename: item.filename,
    mime_type: item.mime_type,
    resource_type: item.resource_type,
    filesize: item.filesize,
    width: item.width,
    height: item.height,
  };
}

/** Format a byte count into a readable B / KB / MB / GB string. */
export function formatPegattoFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

/** Extract a human-readable error message from an RTK Query / DRF error response. */
export function getPegattoApiErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  if ('data' in error && error.data && typeof error.data === 'object') {
    const data = error.data as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error', 'non_field_errors']) {
      const value = data[key];
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
      if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
        return value[0].trim();
      }
    }
    for (const value of Object.values(data)) {
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
        return value[0].trim();
      }
    }
  }
  if ('message' in error && typeof (error as { message?: unknown }).message === 'string') {
    const msg = (error as { message: string }).message.trim();
    if (msg) return msg;
  }
  return fallback;
}

function isVideoFile(file: File): boolean {
  const mime = (file.type || '').split(';', 1)[0].trim().toLowerCase();
  const dotIdx = file.name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';
  return mime.startsWith('video/') || VIDEO_EXTS.has(ext);
}

/** Validate selected media file against Pegatto size/type limits and field acceptTypes/metadata rules. */
export function validatePegattoMediaUploadInput(params: {
  file: File | null;
  alt: string;
  caption?: string;
  acceptTypes?: PegattoAcceptMediaTypes;
}): string | null {
  const { file, alt, caption, acceptTypes = 'all' } = params;
  if (!file) {
    return 'Please select a file to upload.';
  }

  const fileError = validatePegattoMediaFile(file);
  if (fileError) {
    return fileError;
  }

  const video = isVideoFile(file);
  if (acceptTypes === 'image' && video) {
    return 'Only image files (max 2 MB) are allowed for this field.';
  }
  if (acceptTypes === 'video' && !video) {
    return 'Only video files (max 80 MB) are allowed for this field.';
  }

  const trimmedAlt = alt.trim();
  if (!trimmedAlt) {
    return 'Alt text is required.';
  }
  if (trimmedAlt.length > PEGATTO_ALT_MAX_LENGTH) {
    return `Alt text must be ${PEGATTO_ALT_MAX_LENGTH} characters or fewer.`;
  }

  if (caption !== undefined && caption.trim().length > PEGATTO_CAPTION_MAX_LENGTH) {
    return `Caption must be ${PEGATTO_CAPTION_MAX_LENGTH} characters or fewer.`;
  }

  return null;
}

/** Modal dialog to browse the Pegatto R2 media library or upload a new asset. */
export function PegattoMediaPickerModal({
  open,
  onOpenChange,
  selectedId,
  acceptTypes = 'all',
  onSelect,
}: PegattoMediaPickerModalProps) {
  const fileInputId = useId();
  const altInputId = useId();
  const captionInputId = useId();
  const notesInputId = useId();
  const categorySelectId = useId();

  const [activeTab, setActiveTab] = useState<'browse' | 'upload'>('browse');
  const [search, setSearch] = useState('');
  const [resourceFilter, setResourceFilter] = useState<PegattoMediaResourceType | ''>('');
  const [page, setPage] = useState(1);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [altText, setAltText] = useState('');
  const [caption, setCaption] = useState('');
  const [notes, setNotes] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const isLockedFilter = acceptTypes === 'image' || acceptTypes === 'video';
  const effectiveResourceType: PegattoMediaResourceType | '' = isLockedFilter
    ? acceptTypes
    : resourceFilter;

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetPegattoMediaListQuery(
      {
        page,
        page_size: PICKER_PAGE_SIZE,
        search: debouncedSearch.trim() || undefined,
        resource_type: effectiveResourceType || undefined,
      },
      { skip: !open },
    );

  const { data: categories = [] } = useGetPegattoCategoriesQuery(undefined, {
    skip: !open,
  });

  const [uploadMedia, { isLoading: isUploading }] = useUploadPegattoMediaMutation();

  const categoryItems = useMemo(
    () => [
      { value: NO_CATEGORY_VALUE, label: 'No category' },
      ...categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
    ],
    [categories],
  );

  const items = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PICKER_PAGE_SIZE));
  const hasPrevious = Boolean(data?.previous) || page > 1;
  const hasNext = Boolean(data?.next) || page < totalPages;

  const fileAccept =
    acceptTypes === 'image'
      ? 'image/*'
      : acceptTypes === 'video'
        ? 'video/*'
        : 'image/*,video/*';

  function resetUploadState() {
    setSelectedFile(null);
    setAltText('');
    setCaption('');
    setNotes('');
    setCategoryId(null);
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

  function handleResourceFilterChange(value: PegattoMediaResourceType | '') {
    setResourceFilter(value);
    setPage(1);
  }

  function handleSelectAsset(item: PegattoMediaItem) {
    onSelect(pegattoMediaItemToRef(item));
    handleOpenChange(false);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (!file) {
      setUploadError(null);
      return;
    }

    const fileError = validatePegattoMediaFile(file);
    if (fileError) {
      setUploadError(fileError);
      return;
    }

    const video = isVideoFile(file);
    if (acceptTypes === 'image' && video) {
      setUploadError('Only image files (max 2 MB) are allowed for this field.');
      return;
    }
    if (acceptTypes === 'video' && !video) {
      setUploadError('Only video files (max 80 MB) are allowed for this field.');
      return;
    }

    setUploadError(null);
  }

  async function handleUploadSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validatePegattoMediaUploadInput({
      file: selectedFile,
      alt: altText,
      caption,
      acceptTypes,
    });
    if (validationError || !selectedFile) {
      setUploadError(validationError ?? 'Please select a file to upload.');
      return;
    }

    setUploadError(null);
    try {
      const uploaded = await uploadMedia({
        file: selectedFile,
        alt: altText.trim(),
        caption: caption.trim() || undefined,
        notes: notes.trim() || undefined,
        category: categoryId,
      }).unwrap();
      toast.success(`Uploaded "${uploaded.filename}".`);
      onSelect(pegattoMediaItemToRef(uploaded));
      handleOpenChange(false);
    } catch (err) {
      const message = getPegattoApiErrorMessage(err, 'Failed to upload media.');
      setUploadError(message);
      toast.error(message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl border border-border bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="text-foreground">Pegatto Media Library</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Choose an existing R2 asset or upload a new file (images up to 2 MB, videos up to 80 MB).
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

              {!isLockedFilter ? (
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
              ) : null}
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
                <AlertCircle className="h-7 w-7 text-destructive" aria-hidden="true" />
                <p className="text-sm text-destructive">
                  {getPegattoApiErrorMessage(error, 'Failed to load media library.')}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refetch()}
                  className="border-border text-foreground"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-muted/30 p-10 text-center">
                <ImageIcon className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground">No media assets found</p>
                <p className="text-xs text-muted-foreground">
                  Try clearing filters or upload a new asset in the Upload New tab.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {items.map((item) => {
                  const isSelected = selectedId !== null && item.id === selectedId;
                  const isImage =
                    item.resource_type === 'image' || item.mime_type.startsWith('image/');
                  const isVideo =
                    item.resource_type === 'video' || item.mime_type.startsWith('video/');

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
                        {isImage && item.url ? (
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
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Selected
                          </Badge>
                        ) : null}
                      </div>

                      <div className="space-y-0.5 p-2">
                        <p className="truncate text-xs font-medium text-foreground">
                          {item.filename}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {formatPegattoFileSize(item.filesize)}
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
                  accept={fileAccept}
                  onChange={handleFileChange}
                  className="mb-0 h-auto cursor-pointer border-border bg-background py-1.5 text-foreground"
                />
                {selectedFile ? (
                  <p className="text-xs text-muted-foreground">
                    {selectedFile.name} ({formatPegattoFileSize(selectedFile.size)})
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {acceptTypes === 'image'
                      ? 'Images only (JPG, PNG, WebP, GIF, SVG, AVIF) up to 2 MB.'
                      : acceptTypes === 'video'
                        ? 'Videos only (MP4, WebM, MOV, MKV, AVI, M4V) up to 80 MB.'
                        : 'Images up to 2 MB · Videos up to 80 MB.'}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={altInputId} className="text-foreground">
                    Alt Text <span className="text-destructive">*</span>
                  </Label>
                  <PegattoCharCounter
                    current={altText.length}
                    max={PEGATTO_ALT_MAX_LENGTH}
                  />
                </div>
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={captionInputId} className="text-foreground">
                      Caption
                    </Label>
                    <PegattoCharCounter
                      current={caption.length}
                      max={PEGATTO_CAPTION_MAX_LENGTH}
                    />
                  </div>
                  <Input
                    id={captionInputId}
                    value={caption}
                    onChange={(event) => {
                      setCaption(event.target.value);
                      if (uploadError) setUploadError(null);
                    }}
                    placeholder="Optional caption"
                    className="mb-0 border-border bg-background text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={categorySelectId} className="text-foreground">
                    Category
                  </Label>
                  <Select
                    value={categoryId !== null ? String(categoryId) : NO_CATEGORY_VALUE}
                    items={categoryItems}
                    onValueChange={(value) => {
                      if (!value || value === NO_CATEGORY_VALUE) {
                        setCategoryId(null);
                      } else {
                        setCategoryId(Number(value));
                      }
                    }}
                  >
                    <SelectTrigger
                      id={categorySelectId}
                      className="border-border bg-background text-foreground"
                    >
                      <SelectValue placeholder="No category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={notesInputId} className="text-foreground">
                  Notes
                </Label>
                <Textarea
                  id={notesInputId}
                  rows={2}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Internal editorial notes (optional)"
                  className="border-border bg-background text-foreground"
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
