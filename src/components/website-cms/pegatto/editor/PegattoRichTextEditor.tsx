'use client';

import React from 'react';
import { SharedRichTextEditor } from '../../shared/editor/SharedRichTextEditor';
import { PegattoMediaPickerModal } from '../media/PegattoMediaPickerModal';
import './pegatto-editor.css';

export interface PegattoRichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  error?: string;
  label?: string;
  disabled?: boolean;
}

/** Payload-style TipTap rich-text editor with tables, links, and Pegatto R2 media picker image insertion. */
export function PegattoRichTextEditor({
  value,
  onChange,
  placeholder,
  error,
  label,
  disabled,
}: PegattoRichTextEditorProps) {
  return (
    <SharedRichTextEditor
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      error={error}
      label={label}
      disabled={disabled}
      containerSlot="pegatto-editor-container"
      proseClassName="pegatto-prose"
      renderMediaPicker={({ open, onOpenChange, onSelect }) => (
        <PegattoMediaPickerModal
          open={open}
          onOpenChange={onOpenChange}
          selectedId={null}
          acceptTypes="image"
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
  );
}
