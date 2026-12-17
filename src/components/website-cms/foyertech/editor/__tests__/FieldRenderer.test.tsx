import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { CmsFieldDef, CmsMediaRef, CmsTabDef } from '@/service/api/foyertechCmsApi';

beforeAll(() => {
  if (typeof window !== 'undefined' && typeof window.PointerEvent === 'undefined') {
    window.PointerEvent = window.MouseEvent as unknown as typeof PointerEvent;
  }
});
import {
  buildDirtyPatchContent,
  createDefaultArrayItem,
  createDefaultValueForField,
  extractFieldErrors,
  getCharCountState,
  getTabSectionErrorCount,
  getTabTopLevelKeys,
} from '../schemaHelpers';
import { FieldRenderer } from '../FieldRenderer';

const SAMPLE_MEDIA_REF: CmsMediaRef = {
  id: 7,
  url: 'https://cdn.example.com/hero.webp',
  alt: 'Hero banner',
  filename: 'hero.webp',
  mimeType: 'image/webp',
  filesize: 120_000,
  width: 1600,
  height: 900,
};

vi.mock('../../media/MediaPickerField', () => ({
  MediaPickerField: ({
    label,
    value,
    media,
    error,
    onChange,
  }: {
    label: string;
    value: number | null;
    media?: CmsMediaRef | null;
    error?: string;
    onChange: (id: number | null, ref?: CmsMediaRef) => void;
  }) => (
    <div data-testid="mock-media-picker">
      <span>{label}</span>
      <span data-testid="media-value">{value ?? 'none'}</span>
      <span data-testid="media-filename">{media?.filename ?? 'unresolved'}</span>
      {error ? (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      ) : null}
      <button type="button" onClick={() => onChange(SAMPLE_MEDIA_REF.id, SAMPLE_MEDIA_REF)}>
        Select Mock Media
      </button>
      <button type="button" onClick={() => onChange(null)}>
        Clear Mock Media
      </button>
    </div>
  ),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('schemaHelpers', () => {
  it('getTabTopLevelKeys returns [tab.name] when nested is true/undefined and field names when nested is false', () => {
    const nestedTab: CmsTabDef = {
      name: 'hero',
      label: 'Hero',
      nested: true,
      fields: [
        { name: 'headline', label: 'Headline', type: 'text' },
        { name: 'subheadline', label: 'Subheadline', type: 'textarea' },
      ],
    };
    const defaultNestedTab: CmsTabDef = {
      name: 'cta',
      label: 'CTA',
      fields: [{ name: 'label', label: 'Label', type: 'text' }],
    };
    const flatTab: CmsTabDef = {
      name: 'general',
      label: 'General',
      nested: false,
      fields: [
        { name: 'theme', label: 'Theme', type: 'group', fields: [] },
        { name: 'hero', label: 'Hero', type: 'group', fields: [] },
      ],
    };

    expect(getTabTopLevelKeys(nestedTab)).toEqual(['hero']);
    expect(getTabTopLevelKeys(defaultNestedTab)).toEqual(['cta']);
    expect(getTabTopLevelKeys(flatTab)).toEqual(['theme', 'hero']);
  });

  it('getTabSectionErrorCount counts matching exact, dot-prefixed, and bracket-prefixed error entries', () => {
    const tab: CmsTabDef = {
      name: 'hero',
      label: 'Hero',
      nested: true,
      fields: [],
    };
    const errors: Record<string, string[]> = {
      hero: ['Section invalid'],
      'hero.headline': ['Too long'],
      'hero[0].label': ['Required'],
      'hero_extra.headline': ['Should not match'],
      'about.title': ['Unrelated'],
      'hero.empty': [],
    };

    expect(getTabSectionErrorCount(tab, errors)).toBe(3);
  });

  it('createDefaultValueForField respects defaultValue/default and type fallbacks', () => {
    expect(createDefaultValueForField({ name: 'a', label: 'A', type: 'text' })).toBe('');
    expect(createDefaultValueForField({ name: 'b', label: 'B', type: 'textarea' })).toBe('');
    expect(createDefaultValueForField({ name: 'c', label: 'C', type: 'hex_color' })).toBe('');
    expect(createDefaultValueForField({ name: 'd', label: 'D', type: 'select' })).toBe('');
    expect(createDefaultValueForField({ name: 'e', label: 'E', type: 'number' })).toBeNull();
    expect(createDefaultValueForField({ name: 'f', label: 'F', type: 'checkbox' })).toBe(false);
    expect(createDefaultValueForField({ name: 'g', label: 'G', type: 'media' })).toBeNull();
    expect(createDefaultValueForField({ name: 'h', label: 'H', type: 'array' })).toEqual([]);
    expect(
      createDefaultValueForField({
        name: 'i',
        label: 'I',
        type: 'text',
        defaultValue: 'Preferred',
        default: 'Fallback',
      }),
    ).toBe('Preferred');
    expect(
      createDefaultValueForField({
        name: 'j',
        label: 'J',
        type: 'number',
        default: 0,
      }),
    ).toBe(0);
    expect(
      createDefaultValueForField({
        name: 'k',
        label: 'K',
        type: 'group',
        fields: [
          { name: 'title', label: 'Title', type: 'text', default: 'Hello' },
          { name: 'enabled', label: 'Enabled', type: 'checkbox' },
        ],
      }),
    ).toEqual({ title: 'Hello', enabled: false });
  });

  it('createDefaultArrayItem builds a new object from child field definitions', () => {
    const item = createDefaultArrayItem([
      { name: 'label', label: 'Label', type: 'text' },
      { name: 'count', label: 'Count', type: 'number', defaultValue: 10 },
      { name: 'featured', label: 'Featured', type: 'checkbox' },
    ]);

    expect(item).toEqual({ label: '', count: 10, featured: false });
  });

  it('getCharCountState returns normal, warn (>=85%), and over (>maxLength)', () => {
    expect(getCharCountState(50, 100)).toBe('normal');
    expect(getCharCountState(84, 100)).toBe('normal');
    expect(getCharCountState(85, 100)).toBe('warn');
    expect(getCharCountState(100, 100)).toBe('warn');
    expect(getCharCountState(101, 100)).toBe('over');
  });

  it('buildDirtyPatchContent sends only dirty top-level keys from draft', () => {
    const draft = {
      hero: { headline: 'Updated' },
      about: { summary: 'Unchanged' },
      faq: [{ q: 'Q1' }],
    };

    const patch = buildDirtyPatchContent(draft, new Set(['hero', 'faq']));
    expect(patch).toEqual({
      hero: { headline: 'Updated' },
      faq: [{ q: 'Q1' }],
    });
    expect('about' in patch).toBe(false);
  });

  it('extractFieldErrors extracts nested content errors and title errors from Django 400 response', () => {
    const apiError = {
      status: 400,
      data: {
        content: {
          'hero.headline': ['Too long'],
          'hero.subtitle': 'Required',
        },
        title: ['Title cannot be blank'],
      },
    };

    expect(extractFieldErrors(apiError)).toEqual({
      'hero.headline': ['Too long'],
      'hero.subtitle': ['Required'],
      title: ['Title cannot be blank'],
    });
    expect(extractFieldErrors(null)).toEqual({});
    expect(extractFieldErrors({ status: 500 })).toEqual({});
  });
});

describe('FieldRenderer', () => {
  it('renders live character counter in normal, warn, and over states for text fields', () => {
    const field: CmsFieldDef = {
      name: 'headline',
      label: 'Headline',
      type: 'text',
      maxLength: 20,
      required: true,
    };

    const { rerender } = render(
      <FieldRenderer
        field={field}
        path="hero.headline"
        value="Short"
        mediaMap={{}}
        errors={{}}
        onChange={vi.fn()}
        onMediaResolved={vi.fn()}
      />,
    );

    const normalCounter = screen.getByText('5 / 20');
    expect(normalCounter.className).toContain('font-mono');
    expect(normalCounter.className).toContain('text-muted-foreground');

    // 17 / 20 = 85% -> warn
    rerender(
      <FieldRenderer
        field={field}
        path="hero.headline"
        value={'a'.repeat(17)}
        mediaMap={{}}
        errors={{}}
        onChange={vi.fn()}
        onMediaResolved={vi.fn()}
      />,
    );
    const warnCounter = screen.getByText('17 / 20');
    expect(warnCounter.className).toContain('text-amber-600');

    // 22 / 20 -> over
    rerender(
      <FieldRenderer
        field={field}
        path="hero.headline"
        value={'a'.repeat(22)}
        mediaMap={{}}
        errors={{}}
        onChange={vi.fn()}
        onMediaResolved={vi.fn()}
      />,
    );
    const overCounter = screen.getByText('22 / 20');
    expect(overCounter.className).toContain('text-destructive');
    expect(overCounter.className).toContain('font-semibold');
  });

  it('displays inline field error for path in text-destructive text-xs', () => {
    const field: CmsFieldDef = {
      name: 'headline',
      label: 'Headline',
      type: 'text',
    };

    render(
      <FieldRenderer
        field={field}
        path="hero.headline"
        value="Bad headline"
        mediaMap={{}}
        errors={{ 'hero.headline': ['Too long', 'Must not include emojis'] }}
        onChange={vi.fn()}
        onMediaResolved={vi.fn()}
      />,
    );

    const err1 = screen.getByText('Too long');
    const err2 = screen.getByText('Must not include emojis');
    expect(err1.className).toContain('text-destructive');
    expect(err1.className).toContain('text-xs');
    expect(err2).toBeTruthy();
  });

  it('renders textarea with live character counter and forwards changes', () => {
    const onChange = vi.fn();
    const field: CmsFieldDef = {
      name: 'bio',
      label: 'Bio',
      type: 'textarea',
      maxLength: 50,
    };

    render(
      <FieldRenderer
        field={field}
        path="about.bio"
        value="Hello"
        mediaMap={{}}
        errors={{}}
        onChange={onChange}
        onMediaResolved={vi.fn()}
      />,
    );

    expect(screen.getByText('5 / 50')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Bio'), { target: { value: 'Updated bio' } });
    expect(onChange).toHaveBeenCalledWith('Updated bio');
  });

  it('parses number field empty string to null and numeric string to Number', () => {
    const onChange = vi.fn();
    const field: CmsFieldDef = {
      name: 'order',
      label: 'Display Order',
      type: 'number',
    };

    render(
      <FieldRenderer
        field={field}
        path="meta.order"
        value={5}
        mediaMap={{}}
        errors={{}}
        onChange={onChange}
        onMediaResolved={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('Display Order') as HTMLInputElement;
    expect(input.value).toBe('5');

    fireEvent.change(input, { target: { value: '42' } });
    expect(onChange).toHaveBeenCalledWith(42);

    fireEvent.change(input, { target: { value: '' } });
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('toggles checkbox boolean via onChange', () => {
    const onChange = vi.fn();
    const field: CmsFieldDef = {
      name: 'featured',
      label: 'Featured',
      type: 'checkbox',
    };

    render(
      <FieldRenderer
        field={field}
        path="hero.featured"
        value={false}
        mediaMap={{}}
        errors={{}}
        onChange={onChange}
        onMediaResolved={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('checkbox'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('renders select field with current option label and updates value on selection', () => {
    const onChange = vi.fn();
    const field: CmsFieldDef = {
      name: 'variant',
      label: 'Hero Variant',
      type: 'select',
      options: [
        { label: 'Dark Gradient', value: 'dark' },
        { label: 'Light Minimal', value: 'light' },
      ],
    };

    render(
      <FieldRenderer
        field={field}
        path="hero.variant"
        value="dark"
        mediaMap={{}}
        errors={{}}
        onChange={onChange}
        onMediaResolved={vi.fn()}
      />,
    );

    expect(screen.getByText('Dark Gradient')).toBeTruthy();

    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    const lightOption = screen.getByRole('option', { name: 'Light Minimal' });
    fireEvent.pointerDown(lightOption);
    fireEvent.click(lightOption);
    expect(onChange).toHaveBeenCalledWith('light');
  });

  it('syncs hex_color swatch and font-mono text input with #6222cc fallback', () => {
    const onChange = vi.fn();
    const field: CmsFieldDef = {
      name: 'accent',
      label: 'Accent Color',
      type: 'hex_color',
    };

    const { rerender } = render(
      <FieldRenderer
        field={field}
        path="theme.accent"
        value="not-a-hex"
        mediaMap={{}}
        errors={{}}
        onChange={onChange}
        onMediaResolved={vi.fn()}
      />,
    );

    const colorInput = screen.getByLabelText('Accent Color color picker') as HTMLInputElement;
    const textInput = screen.getByPlaceholderText('#38BDF8') as HTMLInputElement;

    expect(colorInput.value).toBe('#6222cc');
    expect(textInput.className).toContain('font-mono');
    expect(textInput.maxLength).toBe(7);

    fireEvent.change(textInput, { target: { value: '#38BDF8' } });
    expect(onChange).toHaveBeenCalledWith('#38BDF8');

    rerender(
      <FieldRenderer
        field={field}
        path="theme.accent"
        value="#38bdf8"
        mediaMap={{}}
        errors={{}}
        onChange={onChange}
        onMediaResolved={vi.fn()}
      />,
    );

    expect(colorInput.value).toBe('#38bdf8');
    fireEvent.change(colorInput, { target: { value: '#10b981' } });
    expect(onChange).toHaveBeenCalledWith('#10b981');
  });

  it('resolves media from mediaMap and invokes onMediaResolved and onChange on select', () => {
    const onChange = vi.fn();
    const onMediaResolved = vi.fn();
    const field: CmsFieldDef = {
      name: 'image',
      label: 'Hero Image',
      type: 'media',
    };

    render(
      <FieldRenderer
        field={field}
        path="hero.image"
        value={7}
        mediaMap={{ '7': SAMPLE_MEDIA_REF }}
        errors={{}}
        onChange={onChange}
        onMediaResolved={onMediaResolved}
      />,
    );

    expect(screen.getByTestId('media-filename').textContent).toBe('hero.webp');

    fireEvent.click(screen.getByRole('button', { name: 'Select Mock Media' }));
    expect(onMediaResolved).toHaveBeenCalledWith(SAMPLE_MEDIA_REF);
    expect(onChange).toHaveBeenCalledWith(7);

    fireEvent.click(screen.getByRole('button', { name: 'Clear Mock Media' }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('renders group container with callout_triplet helper note and propagates nested field updates', () => {
    const onChange = vi.fn();
    const field: CmsFieldDef = {
      name: 'callout',
      label: 'Hero Callout',
      description: 'Optional highlight block',
      type: 'group',
      callout_triplet: true,
      fields: [
        { name: 'title', label: 'Callout Title', type: 'text' },
        { name: 'body', label: 'Callout Body', type: 'textarea' },
      ],
    };

    render(
      <FieldRenderer
        field={field}
        path="hero.callout"
        value={{ title: 'Old', body: 'Details' }}
        mediaMap={{}}
        errors={{}}
        onChange={onChange}
        onMediaResolved={vi.fn()}
      />,
    );

    expect(screen.getByText('Hero Callout')).toBeTruthy();
    expect(screen.getByText('Optional highlight block')).toBeTruthy();
    expect(
      screen.getByText('Fill all 3 callout fields or leave all 3 blank to hide.'),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Callout Title'), { target: { value: 'New Title' } });
    expect(onChange).toHaveBeenCalledWith({ title: 'New Title', body: 'Details' });
  });

  it('supports adding, moving, collapsing, removing array items, minRows hint, and disables + Add at maxRows', () => {
    const field: CmsFieldDef = {
      name: 'items',
      label: 'Feature',
      type: 'array',
      minRows: 2,
      maxRows: 3,
      fields: [
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'summary', label: 'Summary', type: 'text' },
      ],
    };

    function ArrayHarness() {
      const [val, setVal] = React.useState<unknown>([
        { title: 'First Feature', summary: 'One' },
        { title: '', summary: '' },
      ]);

      return (
        <FieldRenderer
          field={field}
          path="features.items"
          value={val}
          mediaMap={{}}
          errors={{ 'features.items[0].title': ['Needs punchier title'] }}
          onChange={setVal}
          onMediaResolved={vi.fn()}
        />
      );
    }

    render(<ArrayHarness />);

    // Smart title preview + fallback Item #2
    expect(screen.getByText('First Feature')).toBeTruthy();
    expect(screen.getByText('Item #2')).toBeTruthy();
    expect(screen.getByText('Needs punchier title')).toBeTruthy();

    // Add item -> reaches maxRows (3) -> + Add button disabled
    const addButton = screen.getByRole('button', { name: /\+ Add Feature/i }) as HTMLButtonElement;
    expect(addButton.disabled).toBe(false);
    fireEvent.click(addButton);
    expect(screen.getByText('Item #3')).toBeTruthy();
    expect(addButton.disabled).toBe(true);

    // Move item 2 up -> item 2 swaps with item 1
    const moveUpButtons = screen.getAllByRole('button', { name: /Move item .* up/i });
    fireEvent.click(moveUpButtons[1]);
    // Now index 0 has empty title -> fallback "Item #1", and index 1 has "First Feature"
    expect(screen.getByText('Item #1')).toBeTruthy();
    expect(screen.getByText('First Feature')).toBeTruthy();

    // Move item 1 down -> restores "First Feature" to index 0
    const moveDownButtons = screen.getAllByRole('button', { name: /Move item .* down/i });
    fireEvent.click(moveDownButtons[0]);
    expect(screen.getByText('First Feature')).toBeTruthy();
    expect(screen.getByText('Item #2')).toBeTruthy();

    // Collapse item 1 -> hides its Title input
    const collapseBtn = screen.getByRole('button', { name: /Collapse item 1/i });
    fireEvent.click(collapseBtn);
    expect(screen.getByRole('button', { name: /Expand item 1/i })).toBeTruthy();

    // Remove two items -> count drops to 1 (< minRows 2) -> shows minRows hint and re-enables + Add
    fireEvent.click(screen.getAllByRole('button', { name: /Remove item/i })[2]);
    fireEvent.click(screen.getAllByRole('button', { name: /Remove item/i })[1]);
    expect(addButton.disabled).toBe(false);
    expect(screen.getByText(/Minimum 2/i)).toBeTruthy();
  });
});
