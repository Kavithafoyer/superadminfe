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
  type RichTextMediaSelection,
  SharedRichTextEditor,
} from '../SharedRichTextEditor';

describe('SharedRichTextEditor', () => {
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
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    warnSpy.mockRestore();
  });

  it('renders toolbar controls, label aria-label, custom slots, and error alert with aria-invalid', async () => {
    render(
      <SharedRichTextEditor
        label="Post Content"
        value="<p>Initial copy</p>"
        onChange={vi.fn()}
        error="Post content is required."
      />,
    );

    expect(screen.getByText('Post Content')).toBeTruthy();

    await waitFor(() => {
      const proseMirror = document.querySelector('.shared-prose .ProseMirror');
      expect(proseMirror).toBeTruthy();
      expect(proseMirror?.getAttribute('aria-label')).toBe('Post Content');
      expect(proseMirror?.getAttribute('aria-invalid')).toBe('true');
      expect(proseMirror?.getAttribute('aria-describedby')).toBeTruthy();
    });

    const container = document.querySelector('[data-slot="shared-editor-container"]');
    expect(container).toBeTruthy();
    expect(container?.className).toContain('border-destructive');

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Post content is required.');

    expect(screen.getByRole('toolbar', { name: 'Formatting toolbar' })).toBeTruthy();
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

  it('hydrates async value changes and syncs disabled without spuriously calling onChange', async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <SharedRichTextEditor value="" onChange={onChange} disabled={false} />,
    );

    await waitFor(() => {
      expect(document.querySelector('.shared-prose .ProseMirror')).toBeTruthy();
    });

    expect(onChange).not.toHaveBeenCalled();

    rerender(
      <SharedRichTextEditor
        value="<h2>Hello</h2><p>Body</p>"
        onChange={onChange}
        disabled={false}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'Hello' })).toBeTruthy();
      expect(screen.getByText('Body')).toBeTruthy();
    });

    expect(onChange).not.toHaveBeenCalled();

    rerender(
      <SharedRichTextEditor
        value="<h2>Hello</h2><p>Body</p>"
        onChange={onChange}
        disabled
      />,
    );

    await waitFor(() => {
      expect((screen.getByRole('button', { name: 'Bold' }) as HTMLButtonElement).disabled).toBe(true);
    });

    rerender(
      <SharedRichTextEditor
        value="<h2>Hello</h2><p>Body</p>"
        onChange={onChange}
        disabled={false}
      />,
    );

    await waitFor(() => {
      expect((screen.getByRole('button', { name: 'Bold' }) as HTMLButtonElement).disabled).toBe(
        false,
      );
    });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('invokes renderMediaPicker on Insert Image click and inserts selected image into TipTap', async () => {
    const onChange = vi.fn();
    let latestPickerProps:
      | {
          open: boolean;
          onOpenChange: (open: boolean) => void;
          onSelect: (media: RichTextMediaSelection) => void;
        }
      | undefined;

    const renderMediaPicker = vi.fn(
      (props: {
        open: boolean;
        onOpenChange: (open: boolean) => void;
        onSelect: (media: RichTextMediaSelection) => void;
      }) => {
        latestPickerProps = props;
        return props.open ? (
          <div data-testid="mock-media-picker">
            <button
              type="button"
              onClick={() => {
                props.onSelect({
                  url: 'https://cdn.example.com/a.webp',
                  alt: 'Banner',
                  filename: 'a.webp',
                });
                props.onOpenChange(false);
              }}
            >
              Confirm Mock Image
            </button>
          </div>
        ) : null;
      },
    );

    render(
      <SharedRichTextEditor
        value="<p>Story</p>"
        onChange={onChange}
        renderMediaPicker={renderMediaPicker}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Story')).toBeTruthy();
    });

    expect(latestPickerProps?.open).toBe(false);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Insert Image' }));
    });

    expect(renderMediaPicker).toHaveBeenLastCalledWith(
      expect.objectContaining({
        open: true,
        onOpenChange: expect.any(Function),
        onSelect: expect.any(Function),
      }),
    );
    expect(screen.getByTestId('mock-media-picker')).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Confirm Mock Image' }));
    });

    await waitFor(() => {
      const img = document.querySelector('.shared-prose img') as HTMLImageElement | null;
      expect(img).toBeTruthy();
      expect(img?.getAttribute('src')).toBe('https://cdn.example.com/a.webp');
      expect(img?.getAttribute('alt')).toBe('Banner');
    });

    expect(onChange).toHaveBeenLastCalledWith(
      expect.stringContaining('<img src="https://cdn.example.com/a.webp" alt="Banner">'),
    );
  });

  it('syncs aria-invalid and aria-describedby dynamically when error prop toggles and closes media modal onSelect', async () => {
    const onChange = vi.fn();
    const renderMediaPicker = ({
      open,
      onSelect,
    }: {
      open: boolean;
      onOpenChange: (open: boolean) => void;
      onSelect: (media: RichTextMediaSelection) => void;
    }) =>
      open ? (
        <div data-testid="auto-close-picker">
          <button
            type="button"
            onClick={() =>
              onSelect({
                url: 'https://cdn.example.com/auto-close.webp',
                alt: 'Auto close',
                filename: 'auto-close.webp',
              })
            }
          >
            Pick Image Without Calling onOpenChange
          </button>
        </div>
      ) : null;

    const { rerender } = render(
      <SharedRichTextEditor
        label="Article Body"
        value="<p>Content</p>"
        onChange={onChange}
        renderMediaPicker={renderMediaPicker}
      />,
    );

    await waitFor(() => {
      const proseMirror = document.querySelector('.shared-prose .ProseMirror');
      expect(proseMirror).toBeTruthy();
      expect(proseMirror?.getAttribute('aria-invalid')).toBeNull();
    });

    rerender(
      <SharedRichTextEditor
        label="Article Body"
        value="<p>Content</p>"
        onChange={onChange}
        error="Content is required."
        renderMediaPicker={renderMediaPicker}
      />,
    );

    await waitFor(() => {
      const proseMirror = document.querySelector('.shared-prose .ProseMirror');
      expect(proseMirror?.getAttribute('aria-invalid')).toBe('true');
      expect(proseMirror?.getAttribute('aria-describedby')).toBeTruthy();
    });

    rerender(
      <SharedRichTextEditor
        label="Article Body"
        value="<p>Content</p>"
        onChange={onChange}
        renderMediaPicker={renderMediaPicker}
      />,
    );

    await waitFor(() => {
      const proseMirror = document.querySelector('.shared-prose .ProseMirror');
      expect(proseMirror?.getAttribute('aria-invalid')).toBeNull();
      expect(proseMirror?.getAttribute('aria-describedby')).toBeNull();
    });

    // Open media picker and confirm onSelect closes modal automatically
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Insert Image' }));
    });
    expect(screen.getByTestId('auto-close-picker')).toBeTruthy();

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'Pick Image Without Calling onOpenChange' }),
      );
    });

    await waitFor(() => {
      expect(screen.queryByTestId('auto-close-picker')).toBeNull();
    });
  });

  it('disables Insert Image button safely without throwing when renderMediaPicker is omitted', async () => {
    render(<SharedRichTextEditor value="<p>No media picker</p>" onChange={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('No media picker')).toBeTruthy();
    });

    const insertImageBtn = screen.getByRole('button', {
      name: 'Insert Image',
    }) as HTMLButtonElement;
    expect(insertImageBtn.disabled).toBe(true);

    expect(() => fireEvent.click(insertImageBtn)).not.toThrow();
  });
});
