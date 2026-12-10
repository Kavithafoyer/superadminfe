'use client';

import React, { useState } from 'react';
import { Film, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { type CmsMediaRef } from '@/service/api/foyertechCmsApi';
import { formatFileSize, MediaPickerModal } from './MediaPickerModal';

export interface MediaPickerFieldProps {
  label: string;
  description?: string;
  value: number | null;
  media?: CmsMediaRef | null;
  required?: boolean;
  error?: string;
  onChange: (mediaId: number | null, mediaRef?: CmsMediaRef) => void;
}

/** Form field for selecting, previewing, uploading, or clearing a Foyertech CMS media asset. */
export function MediaPickerField({
  label,
  description,
  value,
  media,
  required = false,
  error,
  onChange,
}: MediaPickerFieldProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const isImage = Boolean(media?.mimeType?.startsWith('image/') && media.url);
  const isVideo = Boolean(media?.mimeType?.startsWith('video/'));

  function handleSelect(selected: CmsMediaRef) {
    onChange(selected.id, selected);
    setModalOpen(false);
  }

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <Label className="text-foreground">
          <span>{label}</span>
          {required ? <span className="text-destructive">*</span> : null}
        </Label>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>

      <div
        className={`flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between ${
          error ? 'border-destructive' : 'border-border'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted">
            {isImage && media ? (
              <img
                src={media.url}
                alt={media.alt || media.filename}
                className="h-full w-full object-cover"
              />
            ) : isVideo ? (
              <Film className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            ) : (
              <ImageIcon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0 space-y-0.5">
            {media ? (
              <>
                <p className="truncate text-sm font-medium text-foreground">
                  {media.filename}
                </p>
                {media.alt ? (
                  <p className="truncate text-xs text-muted-foreground">{media.alt}</p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {media.width && media.height ? `${media.width}×${media.height} · ` : ''}
                  {formatFileSize(media.filesize)}
                </p>
              </>
            ) : value !== null ? (
              <p className="text-sm font-medium text-foreground">
                Media #{value}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">No media selected</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setModalOpen(true)}
            className="border-border text-foreground"
          >
            <Upload className="h-3.5 w-3.5" />
            Choose / Upload
          </Button>
          {value !== null ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(null)}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}

      <MediaPickerModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        selectedId={value}
        onSelect={handleSelect}
      />
    </div>
  );
}
