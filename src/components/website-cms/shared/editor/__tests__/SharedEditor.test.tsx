import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import type { CmsDocumentSchema, CmsFieldDef } from '@/service/api/foyertechCmsApi';
import {
  SharedFieldRenderer,
  type SharedMediaFieldRenderProps,
} from '../SharedFieldRenderer';
import {
  SharedSchemaDocumentEditor,
  type SharedSchemaDocument,
} from '../SharedSchemaDocumentEditor';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

interface CustomMediaRef {
  id: number;
  url: string;
  filename: string;
  resource_type: 'image' | 'video';
}

const SAMPLE_VIDEO_REF: CustomMediaRef = {
  id: 99,
  url: 'https://cdn.pegatto.test/demo.mp4',
  filename: 'demo.mp4',
  resource_type: 'video',
};

function renderCustomMediaField({
  field,
  mediaId,
  media,
  error,
  onChange,
}: SharedMediaFieldRenderProps<CustomMediaRef>) {
  return (
    <div data-testid={`custom-media-${field.name}`}>
      <span data-testid={`accept-${field.name}`}>{field.accept ?? 'unspecified'}</span>
      <span data-testid={`hint-${field.name}`}>{field.description ?? field.hint ?? ''}</span>
      <span data-testid={`value-${field.name}`}>{mediaId ?? 'none'}</span>
      <span data-testid={`file-${field.name}`}>{media?.filename ?? 'empty'}</span>
      {error ? <p role="alert">{error}</p> : null}
      <button type="button" onClick={() => onChange(SAMPLE_VIDEO_REF.id, SAMPLE_VIDEO_REF)}>
        Pick {field.name}
      </button>
      <button type="button" onClick={() => onChange(null)}>
        Clear {field.name}
      </button>
    </div>
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SharedFieldRenderer', () => {
  it('renders field.hint when description is absent and prefers description when both exist', () => {
    const hintTextField: CmsFieldDef = {
      name: 'tagline',
      label: 'Tagline',
      type: 'text',
      hint: 'Keep it under 8 words.',
    };
    const bothField: CmsFieldDef = {
      name: 'headline',
      label: 'Headline',
      type: 'text',
      description: 'Primary hero heading',
      hint: 'Secondary fallback hint',
    };
    const hintCheckboxField: CmsFieldDef = {
      name: 'autoplay',
      label: 'Autoplay',
      type: 'checkbox',
      hint: 'Muted playback only.',
    };

    render(
      <div>
        <SharedFieldRenderer<CustomMediaRef>
          field={hintTextField}
          path="hero.tagline"
          value=""
          mediaMap={{}}
          errors={{}}
          onChange={vi.fn()}
          onMediaResolved={vi.fn()}
          renderMediaField={renderCustomMediaField}
        />
        <SharedFieldRenderer<CustomMediaRef>
          field={bothField}
          path="hero.headline"
          value=""
          mediaMap={{}}
          errors={{}}
          onChange={vi.fn()}
          onMediaResolved={vi.fn()}
          renderMediaField={renderCustomMediaField}
        />
        <SharedFieldRenderer<CustomMediaRef>
          field={hintCheckboxField}
          path="hero.autoplay"
          value={false}
          mediaMap={{}}
          errors={{}}
          onChange={vi.fn()}
          onMediaResolved={vi.fn()}
          renderMediaField={renderCustomMediaField}
        />
      </div>,
    );

    expect(screen.getByText('Keep it under 8 words.')).toBeTruthy();
    expect(screen.getByText('Primary hero heading')).toBeTruthy();
    expect(screen.queryByText('Secondary fallback hint')).toBeNull();
    expect(screen.getByText('Muted playback only.')).toBeTruthy();
  });

  it('applies field.rows to textarea and leaves rows undefined when omitted', () => {
    const withRows: CmsFieldDef = {
      name: 'summary',
      label: 'Summary',
      type: 'textarea',
      rows: 6,
      hint: 'Detailed product summary.',
    };
    const withoutRows: CmsFieldDef = {
      name: 'notes',
      label: 'Notes',
      type: 'textarea',
    };

    render(
      <div>
        <SharedFieldRenderer<CustomMediaRef>
          field={withRows}
          path="overview.summary"
          value="Hello"
          mediaMap={{}}
          errors={{}}
          onChange={vi.fn()}
          onMediaResolved={vi.fn()}
          renderMediaField={renderCustomMediaField}
        />
        <SharedFieldRenderer<CustomMediaRef>
          field={withoutRows}
          path="overview.notes"
          value=""
          mediaMap={{}}
          errors={{}}
          onChange={vi.fn()}
          onMediaResolved={vi.fn()}
          renderMediaField={renderCustomMediaField}
        />
      </div>,
    );

    const summaryTextarea = screen.getByLabelText('Summary') as HTMLTextAreaElement;
    const notesTextarea = screen.getByLabelText('Notes') as HTMLTextAreaElement;

    expect(summaryTextarea.getAttribute('rows')).toBe('6');
    expect(notesTextarea.getAttribute('rows')).toBeNull();
    expect(screen.getByText('Detailed product summary.')).toBeTruthy();
  });

  it('delegates media fields recursively inside group and array fields and respects itemLabel', () => {
    const onChange = vi.fn();
    const onMediaResolved = vi.fn();

    const groupWithArray: CmsFieldDef = {
      name: 'showcase',
      label: 'Showcase',
      hint: 'Showcase hint text',
      type: 'group',
      fields: [
        {
          name: 'cover_video',
          label: 'Cover Video',
          type: 'media',
          accept: 'video',
          hint: 'MP4 under 80 MB',
        },
        {
          name: 'slides',
          label: 'Slides',
          itemLabel: 'Slide',
          hint: 'Carousel items',
          type: 'array',
          fields: [
            { name: 'caption', label: 'Caption', type: 'text' },
            { name: 'asset', label: 'Slide Asset', type: 'media', accept: 'image' },
          ],
        },
      ],
    };

    render(
      <SharedFieldRenderer<CustomMediaRef>
        field={groupWithArray}
        path="product.showcase"
        value={{
          cover_video: 99,
          slides: [{ caption: '', asset: null }],
        }}
        mediaMap={{ '99': SAMPLE_VIDEO_REF }}
        errors={{ 'product.showcase.slides[0].asset': ['Asset required'] }}
        onChange={onChange}
        onMediaResolved={onMediaResolved}
        renderMediaField={renderCustomMediaField}
      />,
    );

    expect(screen.getByText('Showcase hint text')).toBeTruthy();
    expect(screen.getByText('Carousel items')).toBeTruthy();
    expect(screen.getByRole('button', { name: '+ Add Slide' })).toBeTruthy();
    expect(screen.getByText('Slide #1')).toBeTruthy();

    // Group-level media field received resolved CustomMediaRef and accept/hint
    expect(screen.getByTestId('accept-cover_video').textContent).toBe('video');
    expect(screen.getByTestId('hint-cover_video').textContent).toBe('MP4 under 80 MB');
    expect(screen.getByTestId('file-cover_video').textContent).toBe('demo.mp4');

    // Array-level nested media field received error and delegates selection upward
    expect(screen.getByTestId('accept-asset').textContent).toBe('image');
    expect(screen.getByText('Asset required')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pick asset' }));
    expect(onMediaResolved).toHaveBeenCalledWith(SAMPLE_VIDEO_REF);
    expect(onChange).toHaveBeenCalledWith({
      cover_video: 99,
      slides: [{ caption: '', asset: 99 }],
    });
  });
});

describe('SharedSchemaDocumentEditor', () => {
  const schema: CmsDocumentSchema = {
    slug: 'pegatto-it',
    title: 'Pegatto IT',
    tabs: [
      {
        name: 'hero',
        label: 'Hero',
        nested: true,
        fields: [
          { name: 'headline', label: 'Headline', type: 'text', hint: 'Hero headline' },
          { name: 'video', label: 'Hero Video', type: 'media', accept: 'video' },
        ],
      },
      {
        name: 'seo',
        label: 'SEO',
        nested: true,
        fields: [{ name: 'meta_description', label: 'Meta Description', type: 'textarea', rows: 4 }],
      },
    ],
  };

  const baseDoc: SharedSchemaDocument<CustomMediaRef> = {
    id: 12,
    slug: 'pegatto-it',
    title: 'Pegatto IT',
    content: {
      hero: { headline: 'IT Service Desk', video: null },
      seo: { meta_description: 'Initial meta description' },
    },
    resolved_media: {},
    updated_at: '2026-12-10T10:00:00Z',
  };

  it('renders custom header, custom backLabel, resolves custom media, and saves dirty-only content', async () => {
    const onSave = vi.fn().mockResolvedValue({
      ...baseDoc,
      content: {
        ...baseDoc.content,
        hero: { headline: 'IT Service Desk', video: 99 },
      },
      resolved_media: { '99': SAMPLE_VIDEO_REF },
      updated_at: '2026-12-10T11:00:00Z',
      revalidation: { triggered: true, tags: ['product:pegatto-it'], error: null },
    });

    const { rerender } = render(
      <SharedSchemaDocumentEditor<CustomMediaRef>
        doc={baseDoc}
        schema={schema}
        hydrationKey="product:pegatto-it:12:2026-12-10T10:00:00Z"
        slug="pegatto-it"
        isTitleEditable={false}
        isLoading={false}
        isError={false}
        error={undefined}
        isSaving={false}
        backHref="/website-cms/pegatto/products"
        backLabel="Back to Products"
        renderHeader={({ title, badge }) => (
          <header data-testid="custom-header">
            <h1>{title}</h1>
            <span>{badge}</span>
          </header>
        )}
        renderMediaField={renderCustomMediaField}
        onRetry={vi.fn()}
        onSave={onSave}
      />,
    );

    expect(screen.getByTestId('custom-header')).toBeTruthy();
    const backLink = screen.getByRole('link', { name: /Back to Products/i });
    expect(backLink.getAttribute('href')).toBe('/website-cms/pegatto/products');

    fireEvent.click(screen.getByRole('button', { name: 'Pick video' }));
    expect(screen.getByTestId('file-video').textContent).toBe('demo.mp4');
    expect(screen.getByText('Unsaved changes')).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    expect(onSave).toHaveBeenCalledWith({
      content: {
        hero: { headline: 'IT Service Desk', video: 99 },
      },
    });
    expect(toast.success).toHaveBeenCalledWith('Changes saved and website cache revalidated.');

    // Simulate user editing immediately after save before RTK Query refetch arrives
    fireEvent.change(screen.getByLabelText('Headline'), {
      target: { value: 'Post-save draft edit' },
    });
    expect(screen.getByText('Unsaved changes')).toBeTruthy();

    // Refetched doc arrives with the same (id, updated_at) that onSave returned -> must not wipe draft
    rerender(
      <SharedSchemaDocumentEditor<CustomMediaRef>
        doc={{
          ...baseDoc,
          content: {
            ...baseDoc.content,
            hero: { headline: 'IT Service Desk', video: 99 },
          },
          resolved_media: { '99': SAMPLE_VIDEO_REF },
          updated_at: '2026-12-10T11:00:00Z',
        }}
        schema={schema}
        hydrationKey="product:pegatto-it:12:2026-12-10T11:00:00Z"
        slug="pegatto-it"
        isTitleEditable={false}
        isLoading={false}
        isError={false}
        error={undefined}
        isSaving={false}
        backHref="/website-cms/pegatto/products"
        backLabel="Back to Products"
        renderHeader={({ title, badge }) => (
          <header data-testid="custom-header">
            <h1>{title}</h1>
            <span>{badge}</span>
          </header>
        )}
        renderMediaField={renderCustomMediaField}
        onRetry={vi.fn()}
        onSave={onSave}
      />,
    );

    expect((screen.getByLabelText('Headline') as HTMLInputElement).value).toBe(
      'Post-save draft edit',
    );
    expect(screen.getByText('Unsaved changes')).toBeTruthy();
  });
});
