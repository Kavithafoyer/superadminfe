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
import { toast } from 'sonner';
import {
  PEGATTO_MAX_IMAGE_BYTES,
  PEGATTO_MAX_VIDEO_BYTES,
  type PegattoCategory,
  type PegattoMediaItem,
  type PegattoMediaRef,
  type PegattoTag,
  useCreatePegattoTagMutation,
  useDeletePegattoMediaMutation,
  useGetPegattoCategoriesQuery,
  useGetPegattoMediaListQuery,
  useGetPegattoTagsQuery,
  useUpdatePegattoMediaMutation,
  useUploadPegattoMediaMutation,
} from '@/service/api/pegattoCmsApi';
import { PegattoCharCounter } from '../PegattoCharCounter';
import { PegattoTagsCombobox } from '../PegattoTagsCombobox';
import { PegattoMediaPickerField } from '../media/PegattoMediaPickerField';
import {
  formatPegattoFileSize,
  pegattoMediaItemToRef,
  PegattoMediaPickerModal,
} from '../media/PegattoMediaPickerModal';
import { PegattoMediaLibraryScreen } from '../media/PegattoMediaLibraryScreen';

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
    useUploadPegattoMediaMutation: vi.fn(),
    useUpdatePegattoMediaMutation: vi.fn(),
    useDeletePegattoMediaMutation: vi.fn(),
    useGetPegattoCategoriesQuery: vi.fn(),
    useGetPegattoTagsQuery: vi.fn(),
    useCreatePegattoTagMutation: vi.fn(),
  };
});

const SAMPLE_CATEGORIES: PegattoCategory[] = [
  {
    id: 3,
    name: 'Product UI',
    slug: 'product-ui',
    description: 'Product screenshots',
    legacy_payload_id: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
];

const SAMPLE_TAGS: PegattoTag[] = [
  {
    id: 10,
    name: '#automation',
    slug: 'automation',
    legacy_payload_id: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 11,
    name: '#erp',
    slug: 'erp',
    legacy_payload_id: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
];

const SAMPLE_MEDIA_ITEMS: PegattoMediaItem[] = [
  {
    id: 101,
    alt: 'Pegatto hero dashboard',
    caption: 'Dashboard overview',
    notes: 'Used on homepage hero',
    category: 3,
    filename: 'hero-dashboard.webp',
    r2_key: 'pegatto/hero-dashboard.webp',
    url: 'https://cdn.pegatto.test/hero-dashboard.webp',
    mime_type: 'image/webp',
    resource_type: 'image',
    filesize: 245760,
    width: 1600,
    height: 900,
    legacy_cloudinary_url: '',
    legacy_payload_id: null,
    created_by: 1,
    updated_by: 1,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 102,
    alt: 'Campus walkthrough video',
    caption: '',
    notes: '',
    category: null,
    filename: 'campus-tour.mp4',
    r2_key: 'pegatto/campus-tour.mp4',
    url: 'https://cdn.pegatto.test/campus-tour.mp4',
    mime_type: 'video/mp4',
    resource_type: 'video',
    filesize: 12582912,
    width: 1920,
    height: 1080,
    legacy_cloudinary_url: '',
    legacy_payload_id: null,
    created_by: 1,
    updated_by: 1,
    created_at: '2026-12-02T10:00:00Z',
    updated_at: '2026-12-02T10:00:00Z',
  },
];

function createSizedFile(name: string, type: string, sizeBytes: number): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}

describe('PegattoCharCounter', () => {
  afterEach(() => {
    cleanup();
  });

  it('shows muted, amber warning (>= 85%), and destructive (> max) states', () => {
    const { rerender } = render(<PegattoCharCounter current={50} max={100} />);
    const normal = screen.getByText('50 / 100');
    expect(normal.className).toContain('text-muted-foreground');

    rerender(<PegattoCharCounter current={85} max={100} />);
    const warning = screen.getByText('85 / 100');
    expect(warning.className).toContain('text-amber-600');

    rerender(<PegattoCharCounter current={101} max={100} />);
    const over = screen.getByText('101 / 100');
    expect(over.className).toContain('text-destructive');
  });
});

describe('PegattoTagsCombobox', () => {
  const createTagMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetPegattoTagsQuery).mockReturnValue({
      data: SAMPLE_TAGS,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoTagsQuery>);

    createTagMock.mockReset();
    vi.mocked(useCreatePegattoTagMutation).mockReturnValue([
      createTagMock,
      { isLoading: false } as unknown as ReturnType<typeof useCreatePegattoTagMutation>[1],
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders selected badges, removes a tag, and creates a normalized tag inline', async () => {
    const onChange = vi.fn();
    createTagMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          id: 99,
          name: '#aiautomation',
          slug: 'aiautomation',
          legacy_payload_id: null,
          created_at: '2026-12-03T10:00:00Z',
          updated_at: '2026-12-03T10:00:00Z',
        }),
    });

    render(
      <PegattoTagsCombobox
        selectedIds={[10]}
        selectedSummaries={[{ id: 10, name: '#automation', slug: 'automation' }]}
        onChange={onChange}
      />,
    );

    expect(screen.getByText('#automation')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove #automation' }));
    expect(onChange).toHaveBeenCalledWith([], []);

    fireEvent.click(screen.getByRole('button', { name: /add tags/i }));

    const searchInput = await screen.findByPlaceholderText(/search or create tag/i);
    fireEvent.change(searchInput, { target: { value: 'AI Automation' } });

    expect(useGetPegattoTagsQuery).toHaveBeenCalledWith(
      { search: 'AI Automation' },
      expect.anything(),
    );

    const createBtn = await screen.findByRole('button', {
      name: /create #aiautomation/i,
    });
    await act(async () => {
      fireEvent.click(createBtn);
    });

    expect(createTagMock).toHaveBeenCalledWith({ name: '#aiautomation' });
    expect(onChange).toHaveBeenCalledWith(
      [10, 99],
      [
        { id: 10, name: '#automation', slug: 'automation' },
        { id: 99, name: '#aiautomation', slug: 'aiautomation' },
      ],
    );
  });
});

describe('PegattoMediaPickerModal & PegattoMediaPickerField', () => {
  const uploadMediaMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetPegattoMediaListQuery).mockReturnValue({
      data: {
        count: 1,
        next: null,
        previous: null,
        results: [SAMPLE_MEDIA_ITEMS[0]],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoMediaListQuery>);

    vi.mocked(useGetPegattoCategoriesQuery).mockReturnValue({
      data: SAMPLE_CATEGORIES,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoCategoriesQuery>);

    uploadMediaMock.mockReset();
    vi.mocked(useUploadPegattoMediaMutation).mockReturnValue([
      uploadMediaMock,
      { isLoading: false } as unknown as ReturnType<typeof useUploadPegattoMediaMutation>[1],
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('converts media items to PegattoMediaRef and formats file sizes', () => {
    const ref = pegattoMediaItemToRef(SAMPLE_MEDIA_ITEMS[0]);
    expect(ref).toEqual({
      id: 101,
      url: 'https://cdn.pegatto.test/hero-dashboard.webp',
      alt: 'Pegatto hero dashboard',
      filename: 'hero-dashboard.webp',
      mime_type: 'image/webp',
      resource_type: 'image',
      filesize: 245760,
      width: 1600,
      height: 900,
    });
    expect(formatPegattoFileSize(0)).toBe('0 B');
    expect(formatPegattoFileSize(245760)).toBe('240.0 KB');
  });

  it('locks resource_type when acceptTypes="image" and rejects video upload client-side', async () => {
    const onSelect = vi.fn();
    render(
      <PegattoMediaPickerModal
        open={true}
        onOpenChange={vi.fn()}
        selectedId={null}
        acceptTypes="image"
        onSelect={onSelect}
      />,
    );

    expect(useGetPegattoMediaListQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        resource_type: 'image',
        page: 1,
        page_size: 12,
      }),
      { skip: false },
    );
    expect(screen.queryByRole('button', { name: 'Videos' })).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'Upload New' }));
    const fileInput = screen.getByLabelText(/file/i) as HTMLInputElement;
    const videoFile = createSizedFile('demo.mp4', 'video/mp4', 1024);
    fireEvent.change(fileInput, { target: { files: [videoFile] } });

    const altInput = screen.getByLabelText(/alt text/i);
    fireEvent.change(altInput, { target: { value: 'Demo video' } });
    fireEvent.click(screen.getByRole('button', { name: /upload & select/i }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(uploadMediaMock).not.toHaveBeenCalled();
  });

  it('renders PegattoMediaPickerField with preview, Remove, and validation error', () => {
    const onChange = vi.fn();
    const mediaRef: PegattoMediaRef = pegattoMediaItemToRef(SAMPLE_MEDIA_ITEMS[0]);

    render(
      <PegattoMediaPickerField
        label="Featured Image"
        value={101}
        media={mediaRef}
        acceptTypes="image"
        required
        error="Featured image is required."
        onChange={onChange}
      />,
    );

    expect(screen.getByText('hero-dashboard.webp')).toBeTruthy();
    expect(screen.getByText('1600×900 · 240.0 KB')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Featured image is required.');

    fireEvent.click(screen.getByRole('button', { name: /remove/i }));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});

describe('PegattoMediaLibraryScreen', () => {
  const uploadMediaMock = vi.fn();
  const updateMediaMock = vi.fn();
  const deleteMediaMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetPegattoMediaListQuery).mockReturnValue({
      data: {
        count: 2,
        next: null,
        previous: null,
        results: SAMPLE_MEDIA_ITEMS,
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoMediaListQuery>);

    vi.mocked(useGetPegattoCategoriesQuery).mockReturnValue({
      data: SAMPLE_CATEGORIES,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoCategoriesQuery>);

    uploadMediaMock.mockReset();
    updateMediaMock.mockReset();
    deleteMediaMock.mockReset();

    vi.mocked(useUploadPegattoMediaMutation).mockReturnValue([
      uploadMediaMock,
      { isLoading: false } as unknown as ReturnType<typeof useUploadPegattoMediaMutation>[1],
    ]);
    vi.mocked(useUpdatePegattoMediaMutation).mockReturnValue([
      updateMediaMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdatePegattoMediaMutation>[1],
    ]);
    vi.mocked(useDeletePegattoMediaMutation).mockReturnValue([
      deleteMediaMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeletePegattoMediaMutation>[1],
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders breadcrumbs, items, search, and resource_type filter', () => {
    render(<PegattoMediaLibraryScreen />);

    expect(screen.getByRole('heading', { level: 1, name: 'Media Library' })).toBeTruthy();
    expect(screen.getByText('Website CMS')).toBeTruthy();
    expect(screen.getByText('Pegatto Website')).toBeTruthy();
    expect(screen.getByText('hero-dashboard.webp')).toBeTruthy();
    expect(screen.getByText('campus-tour.mp4')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search media'), {
      target: { value: 'hero' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Images' }));

    expect(useGetPegattoMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        search: 'hero',
        resource_type: 'image',
        page: 1,
      }),
    );
  });

  it('rejects > 2 MB image and > 80 MB video client-side BEFORE firing uploadPegattoMedia', async () => {
    render(<PegattoMediaLibraryScreen />);

    fireEvent.click(screen.getByRole('button', { name: /upload media/i }));

    const fileInput = screen.getByLabelText(/file/i) as HTMLInputElement;
    const altInput = screen.getByLabelText(/alt text/i);
    fireEvent.change(altInput, { target: { value: 'Oversized asset' } });

    const oversizedImage = createSizedFile(
      'huge.png',
      'image/png',
      PEGATTO_MAX_IMAGE_BYTES + 1,
    );
    fireEvent.change(fileInput, { target: { files: [oversizedImage] } });
    fireEvent.click(screen.getByRole('button', { name: /^upload$/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('2 MB');
    expect(uploadMediaMock).not.toHaveBeenCalled();

    const oversizedVideo = createSizedFile(
      'huge.mp4',
      'video/mp4',
      PEGATTO_MAX_VIDEO_BYTES + 1,
    );
    fireEvent.change(fileInput, { target: { files: [oversizedVideo] } });
    fireEvent.click(screen.getByRole('button', { name: /^upload$/i }));

    expect((await screen.findByRole('alert')).textContent).toContain('80 MB');
    expect(uploadMediaMock).not.toHaveBeenCalled();
  });

  it('edits metadata (alt, caption, notes) and surfaces revalidation warning toast', async () => {
    updateMediaMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_MEDIA_ITEMS[0],
          alt: 'Updated dashboard alt',
          caption: 'Updated caption',
          notes: 'Updated notes',
          revalidation: {
            triggered: false,
            tags: ['media'],
            error: 'Revalidate endpoint timed out',
          },
        }),
    });

    render(<PegattoMediaLibraryScreen />);

    const editButtons = screen.getAllByRole('button', { name: /edit/i });
    fireEvent.click(editButtons[0]);

    const altInput = screen.getByLabelText(/alt text/i);
    const captionInput = screen.getByLabelText(/caption/i);
    const notesInput = screen.getByLabelText(/notes/i);

    fireEvent.change(altInput, { target: { value: 'Updated dashboard alt' } });
    fireEvent.change(captionInput, { target: { value: 'Updated caption' } });
    fireEvent.change(notesInput, { target: { value: 'Updated notes' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    });

    expect(updateMediaMock).toHaveBeenCalledWith({
      id: 101,
      body: {
        alt: 'Updated dashboard alt',
        caption: 'Updated caption',
        notes: 'Updated notes',
        category: 3,
      },
    });
    expect(toast.warning).toHaveBeenCalledWith(
      expect.stringContaining('Revalidate endpoint timed out'),
    );
  });

  it('handles 409 Conflict showing slugged post and non-slugged author references and force deletes', async () => {
    deleteMediaMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 409,
            data: {
              detail: 'Media asset is referenced by existing records.',
              referenced_by: [
                {
                  type: 'post',
                  id: 12,
                  slug: 'school-erp-guide',
                  title: 'School ERP Guide',
                  tags: ['posts'],
                },
                {
                  type: 'author',
                  id: 4,
                  slug: null,
                  title: 'Jane Doe',
                  tags: ['authors'],
                },
              ],
            },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () => Promise.resolve(undefined),
      });

    render(<PegattoMediaLibraryScreen />);

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await act(async () => {
      fireEvent.click(deleteButtons[0]);
    });

    expect(deleteMediaMock).toHaveBeenNthCalledWith(1, { id: 101 });

    expect(await screen.findByText('Media Asset In Use')).toBeTruthy();
    expect(screen.getByText('School ERP Guide')).toBeTruthy();
    expect(screen.getByText(/school-erp-guide/)).toBeTruthy();
    expect(screen.getByText('Jane Doe')).toBeTruthy();
    expect(screen.getByText('post')).toBeTruthy();
    expect(screen.getByText('author')).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /force delete/i }));
    });

    await waitFor(() => {
      expect(deleteMediaMock).toHaveBeenNthCalledWith(2, {
        id: 101,
        force: true,
      });
    });
    expect(toast.success).toHaveBeenCalled();
  });

  it('steps back to page 1 after deleting the sole media item on page 2', async () => {
    vi.mocked(useGetPegattoMediaListQuery).mockImplementation((params) => {
      const currentPage = params && typeof params === 'object' ? params.page ?? 1 : 1;
      return {
        data: {
          count: 25,
          next: currentPage === 1 ? '?page=2' : null,
          previous: currentPage === 2 ? '?page=1' : null,
          results:
            currentPage === 2 ? [SAMPLE_MEDIA_ITEMS[1]] : [SAMPLE_MEDIA_ITEMS[0]],
        },
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useGetPegattoMediaListQuery>;
    });
    deleteMediaMock.mockReturnValue({
      unwrap: () => Promise.resolve(undefined),
    });

    render(<PegattoMediaLibraryScreen />);

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(useGetPegattoMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await act(async () => {
      fireEvent.click(deleteButtons[0]);
    });

    expect(useGetPegattoMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });
});
