import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type PegattoMediaItem,
  useGetPegattoCategoriesQuery,
  useGetPegattoMediaListQuery,
  useUploadPegattoMediaMutation,
} from '@/service/api/pegattoCmsApi';
import { PegattoRichTextEditor } from '../editor/PegattoRichTextEditor';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock('@/hooks/use-debounce', () => ({
  useDebounce: <T,>(value: T) => value,
}));

vi.mock('@/service/api/pegattoCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/pegattoCmsApi')>();
  return {
    ...actual,
    useGetPegattoMediaListQuery: vi.fn(),
    useGetPegattoCategoriesQuery: vi.fn(),
    useUploadPegattoMediaMutation: vi.fn(),
  };
});

const SAMPLE_IMAGE_ITEM: PegattoMediaItem = {
  id: 201,
  alt: 'Pegatto ERP architecture diagram',
  caption: 'Architecture overview',
  notes: '',
  category: null,
  filename: 'erp-architecture.webp',
  r2_key: 'pegatto/erp-architecture.webp',
  url: 'https://cdn.pegatto.test/erp-architecture.webp',
  mime_type: 'image/webp',
  resource_type: 'image',
  filesize: 184320,
  width: 1200,
  height: 675,
  legacy_cloudinary_url: '',
  legacy_payload_id: null,
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

describe('PegattoRichTextEditor', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    if (typeof Range !== 'undefined') {
      if (!Range.prototype.getClientRects) {
        Range.prototype.getClientRects = () =>
          ({
            length: 0,
            item: () => null,
            [Symbol.iterator]: function* () {},
          }) as unknown as DOMRectList;
      }
      if (!Range.prototype.getBoundingClientRect) {
        Range.prototype.getBoundingClientRect = () =>
          ({
            x: 0,
            y: 0,
            top: 0,
            left: 0,
            bottom: 0,
            right: 0,
            width: 0,
            height: 0,
            toJSON: () => ({}),
          }) as DOMRect;
      }
    }
    if (typeof Element !== 'undefined' && !Element.prototype.getClientRects) {
      Element.prototype.getClientRects = () =>
        ({
          length: 0,
          item: () => null,
          [Symbol.iterator]: function* () {},
        }) as unknown as DOMRectList;
    }

    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    vi.mocked(useGetPegattoMediaListQuery).mockReturnValue({
      data: {
        count: 1,
        next: null,
        previous: null,
        results: [SAMPLE_IMAGE_ITEM],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoMediaListQuery>);

    vi.mocked(useGetPegattoCategoriesQuery).mockReturnValue({
      data: [],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoCategoriesQuery>);

    vi.mocked(useUploadPegattoMediaMutation).mockReturnValue([
      vi.fn(),
      { isLoading: false } as unknown as ReturnType<typeof useUploadPegattoMediaMutation>[1],
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    warnSpy.mockRestore();
  });

  it('renders label, initial heading and table HTML, and toolbar controls without TipTap duplicate warnings', async () => {
    const initialHtml =
      '<h2>Product Roadmap</h2><table><tbody><tr><th>Quarter</th><th>Milestone</th></tr><tr><td>Q1</td><td>Launch</td></tr></tbody></table>';

    render(
      <PegattoRichTextEditor
        label="Article Body"
        value={initialHtml}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText('Article Body')).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'Product Roadmap' })).toBeTruthy();
    });

    expect(document.querySelector('.pegatto-prose table')).toBeTruthy();
    expect(screen.getByText('Quarter')).toBeTruthy();
    expect(screen.getByText('Launch')).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Text block' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bold' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Italic' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Underline' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Strikethrough' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Inline Code' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bullet List' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ordered List' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Blockquote' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Horizontal Rule' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Insert or edit link' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Table' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Insert Image' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeTruthy();

    const duplicateWarnings = warnSpy.mock.calls.filter((args) =>
      args.some((arg) => String(arg).toLowerCase().includes('duplicate')),
    );
    expect(duplicateWarnings).toHaveLength(0);
  });

  it('toggles inline marks and headings and emits updated HTML via onChange', async () => {
    const onChange = vi.fn();
    render(<PegattoRichTextEditor value="<p>Hello world</p>" onChange={onChange} />);

    await waitFor(() => {
      expect(screen.getByText('Hello world')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Text block' }));
    });
    const h2Item = await screen.findByRole('menuitem', { name: 'Heading 2' });
    await act(async () => {
      fireEvent.click(h2Item);
    });

    await waitFor(() => {
      expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining('<h2>Hello world</h2>'));
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    });
    expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Underline' }));
    });
    expect(screen.getByRole('button', { name: 'Underline' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('inserts a link with target="_blank" and rel="noopener noreferrer" and allows removing it', async () => {
    const onChange = vi.fn();
    render(<PegattoRichTextEditor value="<p>Read docs</p>" onChange={onChange} />);

    await waitFor(() => {
      expect(screen.getByText('Read docs')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Insert or edit link' }));
    });

    const urlInput = await screen.findByLabelText('Link URL');
    fireEvent.change(urlInput, { target: { value: 'https://pegatto.com/docs' } });

    const newTabCheckbox = screen.getByRole('checkbox', { name: /open in new tab/i });
    fireEvent.click(newTabCheckbox);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    });

    await waitFor(() => {
      const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
      expect(lastCall).toContain('href="https://pegatto.com/docs"');
      expect(lastCall).toContain('target="_blank"');
      expect(lastCall).toContain('rel="noopener noreferrer"');
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Insert or edit link' }));
    });
    const removeButton = await screen.findByRole('button', { name: 'Remove Link' });
    await act(async () => {
      fireEvent.click(removeButton);
    });

    await waitFor(() => {
      const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
      expect(lastCall).not.toContain('href="https://pegatto.com/docs"');
    });
  });

  it('inserts a 3x3 table, enables row/col controls inside table, and deletes table', async () => {
    const onChange = vi.fn();
    render(<PegattoRichTextEditor value="<p>Intro</p>" onChange={onChange} />);

    await waitFor(() => {
      expect(screen.getByText('Intro')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Table' }));
    });

    const addRowBeforeInsert = await screen.findByRole('menuitem', { name: 'Add Row' });
    expect(addRowBeforeInsert.getAttribute('aria-disabled')).toBe('true');

    const insertTableItem = screen.getByRole('menuitem', { name: /insert 3×3 table/i });
    await act(async () => {
      fireEvent.click(insertTableItem);
    });

    await waitFor(() => {
      const table = document.querySelector('.pegatto-prose table');
      expect(table).toBeTruthy();
      expect(table?.querySelectorAll('tr').length).toBe(3);
      expect(table?.querySelectorAll('th').length).toBe(3);
    });

    const lastCall = onChange.mock.calls.at(-1)?.[0] as string;
    expect(lastCall).toContain('<table');
    expect(lastCall).toContain('<th');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Table' }));
    });

    const addRowInside = await screen.findByRole('menuitem', { name: 'Add Row' });
    expect(addRowInside.getAttribute('aria-disabled')).not.toBe('true');

    await act(async () => {
      fireEvent.click(addRowInside);
    });

    await waitFor(() => {
      const table = document.querySelector('.pegatto-prose table');
      expect(table?.querySelectorAll('tr').length).toBe(4);
      expect(screen.queryByRole('menuitem', { name: 'Add Row' })).toBeNull();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Table' }));
    });
    const deleteTableItem = await screen.findByRole('menuitem', { name: 'Delete Table' });
    await act(async () => {
      fireEvent.click(deleteTableItem);
    });

    await waitFor(() => {
      expect(document.querySelector('.pegatto-prose table')).toBeNull();
    });
  });

  it('opens PegattoMediaPickerModal with acceptTypes="image" and inserts selected R2 image', async () => {
    const onChange = vi.fn();
    render(<PegattoRichTextEditor value="<p>Story</p>" onChange={onChange} />);

    await waitFor(() => {
      expect(screen.getByText('Story')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Insert Image' }));
    });

    expect(await screen.findByText('Pegatto Media Library')).toBeTruthy();
    expect(useGetPegattoMediaListQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        resource_type: 'image',
      }),
      { skip: false },
    );

    const selectImageButton = await screen.findByRole('button', {
      name: 'Select erp-architecture.webp',
    });
    await act(async () => {
      fireEvent.click(selectImageButton);
    });

    await waitFor(() => {
      const img = document.querySelector('.pegatto-prose img') as HTMLImageElement | null;
      expect(img).toBeTruthy();
      expect(img?.getAttribute('src')).toBe('https://cdn.pegatto.test/erp-architecture.webp');
      expect(img?.getAttribute('alt')).toBe('Pegatto ERP architecture diagram');
    });

    expect(onChange).toHaveBeenLastCalledWith(
      expect.stringContaining('src="https://cdn.pegatto.test/erp-architecture.webp"'),
    );
  });

  it('syncs external value changes (e.g., Discard reset) without triggering an onChange loop', async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <PegattoRichTextEditor value="<h2>Initial Draft</h2>" onChange={onChange} />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'Initial Draft' })).toBeTruthy();
    });

    onChange.mockClear();

    rerender(<PegattoRichTextEditor value="<p>Discarded Content</p>" onChange={onChange} />);

    await waitFor(() => {
      expect(screen.getByText('Discarded Content')).toBeTruthy();
      expect(screen.queryByRole('heading', { level: 2, name: 'Initial Draft' })).toBeNull();
    });

    expect(onChange).not.toHaveBeenCalled();

    rerender(<PegattoRichTextEditor value="" onChange={onChange} />);
    await waitFor(() => {
      expect(screen.queryByText('Discarded Content')).toBeNull();
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('displays error border and alert message and disables controls when disabled', async () => {
    render(
      <PegattoRichTextEditor
        value="<p>Locked</p>"
        onChange={vi.fn()}
        error="Content is required before publishing."
        disabled
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Content is required before publishing.');

    const surface = document.querySelector('[data-slot="pegatto-editor-container"]');
    expect(surface?.className).toContain('border-destructive');

    expect((screen.getByRole('button', { name: 'Bold' }) as HTMLButtonElement).disabled).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Insert Image' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('does not emit empty onChange on mount, disabled toggle, or async first-commit hydration', async () => {
    const onChange = vi.fn();

    function AsyncHydrationWrapper() {
      const [html, setHtml] = React.useState('');
      const [isDisabled, setIsDisabled] = React.useState(false);

      React.useEffect(() => {
        setHtml('<p>Existing article body paragraph.</p>');
      }, []);

      return (
        <div>
          <button type="button" onClick={() => setIsDisabled((prev) => !prev)}>
            Toggle Disabled
          </button>
          <PegattoRichTextEditor value={html} onChange={onChange} disabled={isDisabled} />
        </div>
      );
    }

    render(<AsyncHydrationWrapper />);

    await waitFor(() => {
      const prose = document.querySelector('.pegatto-prose .ProseMirror');
      expect(prose?.textContent).toContain('Existing article body paragraph.');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Disabled' }));
    fireEvent.click(screen.getByRole('button', { name: 'Toggle Disabled' }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
