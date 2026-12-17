'use client';

import React from 'react';
import type { CmsFieldDef, CmsMediaRef } from '@/service/api/foyertechCmsApi';
import { SharedFieldRenderer } from '../../shared/editor/SharedFieldRenderer';
import { MediaPickerField } from '../media/MediaPickerField';

export interface FieldRendererProps {
  field: CmsFieldDef;
  path: string;
  value: unknown;
  mediaMap: Record<string, CmsMediaRef>;
  errors: Record<string, string[]>;
  onChange: (nextValue: unknown) => void;
  onMediaResolved: (media: CmsMediaRef) => void;
}

/** Foyertech CMS wrapper around SharedFieldRenderer wired to Foyertech MediaPickerField. */
export function FieldRenderer(props: FieldRendererProps) {
  return (
    <SharedFieldRenderer<CmsMediaRef>
      {...props}
      renderMediaField={({ field, mediaId, media, error, onChange }) => (
        <MediaPickerField
          label={field.label}
          description={field.description ?? field.hint}
          value={mediaId}
          media={media}
          required={field.required}
          error={error}
          onChange={onChange}
        />
      )}
    />
  );
}
