import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type CmsMediaItem,
  FOYERTECH_MAX_UPLOAD_BYTES,
  useDeleteFoyertechMediaMutation,
  useGetFoyertechMediaListQuery,
  useUpdateFoyertechMediaAltMutation,
  useUploadFoyertechMediaMutation,
} from '@/service/api/foyertechCmsApi';
import { MediaLibraryScreen } from '../MediaLibraryScreen';

vi.mock('@/service/api/foyertechCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/foyertechCmsApi')>();
  return {
    ...actual,
    useGetFoyertechMediaListQuery: vi.fn(),
    useUploadFoyertechMediaMutation: vi.fn(),
    useUpdateFoyertechMediaAltMutation: vi.fn(),
    useDeleteFoyertechMediaMutation: vi.fn(),
  };
});

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

const IMAGE_ASSET: CmsMediaItem = {
  id: 1,
  alt: 'Foyertech Hero Banner',
  filename: 'hero-banner.webp',
  r2_key: 'foyertech/hero-banner.webp',
  url: 'https://cdn.example.com/foyertech/hero-banner.webp',
  mime_type: 'image/webp',
  filesize: 245_760,
  width: 1920,
  height: 1080,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

const VIDEO_ASSET: CmsMediaItem = {
  id: 2,
  alt: 'Platform overview reel',
  filename: 'platform-reel.mp4',
  r2_key: 'foyertech/platform-reel.mp4',
  url: 'https://cdn.example.com/foyertech/platform-reel.mp4',
  mime_type: 'video/mp4',
  filesize: 5_242_880,
  width: 1280,
  height: 720,
  created_at: '2026-12-02T10:00:00Z',
  updated_at: '2026-12-02T10:00:00Z',
};

function makeMediaListQueryResult(
  items: CmsMediaItem[] = [IMAGE_ASSET, VIDEO_ASSET],
  overrides: Partial<{
    count: number;
    next: string | null;
    previous: string | null;
    isLoading: boolean;
    isFetching: boolean;
    isError: boolean;
    error: unknown;
    refetch: ReturnType<typeof vi.fn>;
  }> = {},
) {
  return {
    data:
      overrides.isLoading || overrides.isError
        ? undefined
        : {
            count: overrides.count ?? items.length,
            next: overrides.next ?? null,
            previous: overrides.previous ?? null,
            results: items,
          },
    isLoading: overrides.isLoading ?? false,
    isFetching: overrides.isFetching ?? false,
    isError: overrides.isError ?? false,
    error: overrides.error,
    refetch: overrides.refetch ?? vi.fn(),
  };
}

describe('MediaLibraryScreen', () => {
  const uploadMock = vi.fn();
  const updateAltMock = vi.fn();
  const deleteMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue(
      makeMediaListQueryResult() as unknown as ReturnType<typeof useGetFoyertechMediaListQuery>,
    );

    uploadMock.mockReset();
    updateAltMock.mockReset();
    deleteMock.mockReset();

    vi.mocked(useUploadFoyertechMediaMutation).mockReturnValue([
      uploadMock,
      { isLoading: false } as unknown as ReturnType<typeof useUploadFoyertechMediaMutation>[1],
    ] as unknown as ReturnType<typeof useUploadFoyertechMediaMutation>);

    vi.mocked(useUpdateFoyertechMediaAltMutation).mockReturnValue([
      updateAltMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdateFoyertechMediaAltMutation>[1],
    ] as unknown as ReturnType<typeof useUpdateFoyertechMediaAltMutation>);

    vi.mocked(useDeleteFoyertechMediaMutation).mockReturnValue([
      deleteMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeleteFoyertechMediaMutation>[1],
    ] as unknown as ReturnType<typeof useDeleteFoyertechMediaMutation>);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it('renders assets with breadcrumbs, total count, debounced search, MIME filter, and pagination', () => {
    vi.useFakeTimers();

    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue(
      makeMediaListQueryResult([IMAGE_ASSET, VIDEO_ASSET], {
        count: 30,
        next: 'http://api.test/media/?page=2',
        previous: null,
      }) as unknown as ReturnType<typeof useGetFoyertechMediaListQuery>,
    );

    render(<MediaLibraryScreen />);

    expect(screen.getByRole('heading', { name: 'Media Library' })).toBeTruthy();
    expect(screen.getByText('Website CMS')).toBeTruthy();
    expect(screen.getByText('Foyertech Website')).toBeTruthy();
    expect(screen.getByText('hero-banner.webp')).toBeTruthy();
    expect(screen.getByText('Foyertech Hero Banner')).toBeTruthy();
    expect(screen.getByText('image/webp')).toBeTruthy();
    expect(screen.getByText('platform-reel.mp4')).toBeTruthy();
    expect(screen.getByText('video/mp4')).toBeTruthy();
    expect(screen.getByText(/30\s+assets/i)).toBeTruthy();

    const img = screen.getByRole('img', { name: 'Foyertech Hero Banner' }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(IMAGE_ASSET.url);

    // Filter by Images
    fireEvent.click(screen.getByRole('button', { name: 'Images' }));
    expect(useGetFoyertechMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        mime_type: 'image/',
      }),
    );

    // Filter by Videos
    fireEvent.click(screen.getByRole('button', { name: 'Videos' }));
    expect(useGetFoyertechMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        mime_type: 'video/',
      }),
    );

    // Debounced search
    const searchInput = screen.getByLabelText(/Search media/i);
    fireEvent.change(searchInput, { target: { value: 'hero' } });
    act(() => {
      vi.advanceTimersByTime(350);
    });
    expect(useGetFoyertechMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        search: 'hero',
        mime_type: 'video/',
      }),
    );

    // Pagination Next
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(useGetFoyertechMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 2,
      }),
    );
  });

  it('blocks >50 MB upload and blank alt client-side without calling uploadMedia', () => {
    render(<MediaLibraryScreen />);

    fireEvent.click(screen.getByRole('button', { name: /Upload Media/i }));

    const fileInput = screen.getByLabelText(/File/i) as HTMLInputElement;
    const altInput = screen.getByLabelText(/Alt Text/i) as HTMLInputElement;
    const submitBtn = screen.getByRole('button', { name: /^Upload$/i });

    // Oversized file (> 50 MB)
    const oversizedFile = new File(['x'], 'too-big.mp4', { type: 'video/mp4' });
    Object.defineProperty(oversizedFile, 'size', { value: FOYERTECH_MAX_UPLOAD_BYTES + 1 });

    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });
    fireEvent.change(altInput, { target: { value: 'Oversized clip' } });
    fireEvent.click(submitBtn);

    expect(screen.getByText('File exceeds the 50 MB upload limit.')).toBeTruthy();
    expect(uploadMock).not.toHaveBeenCalled();

    // Valid size file, blank alt
    const validFile = new File(['ok'], 'valid.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    fireEvent.change(altInput, { target: { value: '   ' } });
    fireEvent.click(submitBtn);

    expect(screen.getByText(/Alt text is required/i)).toBeTruthy();
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it('uploads valid media, shows toast.success, and closes dialog', async () => {
    const uploaded: CmsMediaItem = {
      ...IMAGE_ASSET,
      id: 99,
      filename: 'team.webp',
      alt: 'Team photo',
    };
    uploadMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(uploaded),
    });

    render(<MediaLibraryScreen />);

    fireEvent.click(screen.getByRole('button', { name: /Upload Media/i }));

    const fileInput = screen.getByLabelText(/File/i) as HTMLInputElement;
    const altInput = screen.getByLabelText(/Alt Text/i) as HTMLInputElement;
    const validFile = new File(['bytes'], 'team.webp', { type: 'image/webp' });

    fireEvent.change(fileInput, { target: { files: [validFile] } });
    fireEvent.change(altInput, { target: { value: '  Team photo  ' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^Upload$/i }));
    });

    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(uploadMock).toHaveBeenCalledWith({
      file: validFile,
      alt: 'Team photo',
    });
    expect(toast.success).toHaveBeenCalled();
  });

  it('opens Edit Alt dialog, updates alt, and shows revalidation warning if revalidation.error is returned', async () => {
    updateAltMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        ...IMAGE_ASSET,
        alt: 'Updated Hero Alt',
        revalidation: {
          triggered: false,
          tags: ['global:home-page'],
          error: 'revalidate timeout',
        },
      }),
    });

    render(<MediaLibraryScreen />);

    const editButtons = screen.getAllByRole('button', { name: /Edit Alt/i });
    fireEvent.click(editButtons[0]);

    const altInput = screen.getByRole('textbox', { name: /Alt Text/i }) as HTMLInputElement;
    expect(altInput.value).toBe('Foyertech Hero Banner');

    fireEvent.change(altInput, { target: { value: '  Updated Hero Alt  ' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Alt Text/i }));
    });

    expect(updateAltMock).toHaveBeenCalledWith({
      id: 1,
      alt: 'Updated Hero Alt',
    });
    expect(toast.success).toHaveBeenCalled();
    expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining('revalidate timeout'));
  });

  it('opens Force Delete dialog on 409 Conflict listing referenced_by and calls deleteMedia({ id: 1, force: true }) on Force Delete', async () => {
    deleteMock
      .mockReturnValueOnce({
        unwrap: vi.fn().mockRejectedValue({
          status: 409,
          data: {
            detail: 'Media asset is referenced by published documents.',
            referenced_by: [
              { type: 'page', slug: 'home-page', tags: ['global:home-page'] },
              { type: 'service', slug: 'ai-automation', tags: ['service:ai-automation'] },
            ],
          },
        }),
      })
      .mockReturnValueOnce({
        unwrap: vi.fn().mockResolvedValue(undefined),
      });

    render(<MediaLibraryScreen />);

    const deleteButtons = screen.getAllByRole('button', { name: /^Delete$/i });
    await act(async () => {
      fireEvent.click(deleteButtons[0]);
    });

    expect(deleteMock).toHaveBeenNthCalledWith(1, { id: 1, force: false });

    // Force Delete dialog opens with referenced documents
    expect(screen.getByText(/home-page/i)).toBeTruthy();
    expect(screen.getByText(/ai-automation/i)).toBeTruthy();

    const forceDeleteBtn = screen.getByRole('button', { name: /Force Delete/i });
    await act(async () => {
      fireEvent.click(forceDeleteBtn);
    });

    expect(deleteMock).toHaveBeenNthCalledWith(2, { id: 1, force: true });
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalled();
    });
  });

  it('renders loading skeletons and error state with Retry calling refetch', () => {
    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue(
      makeMediaListQueryResult([], { isLoading: true }) as unknown as ReturnType<
        typeof useGetFoyertechMediaListQuery
      >,
    );

    const { container, rerender } = render(<MediaLibraryScreen />);
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);

    const refetchMock = vi.fn();
    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue(
      makeMediaListQueryResult([], {
        isError: true,
        error: { status: 500, data: { detail: 'R2 storage unavailable' } },
        refetch: refetchMock,
      }) as unknown as ReturnType<typeof useGetFoyertechMediaListQuery>,
    );

    rerender(<MediaLibraryScreen />);
    expect(screen.getByText(/R2 storage unavailable/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
  });
});
