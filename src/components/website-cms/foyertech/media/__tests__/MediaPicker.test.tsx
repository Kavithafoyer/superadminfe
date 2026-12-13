import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type CmsMediaItem,
  type CmsMediaRef,
  FOYERTECH_MAX_UPLOAD_BYTES,
  useGetFoyertechMediaListQuery,
  useUploadFoyertechMediaMutation,
} from '@/service/api/foyertechCmsApi';
import { MediaPickerField } from '../MediaPickerField';
import { formatFileSize, MediaPickerModal, toMediaRef } from '../MediaPickerModal';

vi.mock('@/service/api/foyertechCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/foyertechCmsApi')>();
  return {
    ...actual,
    useGetFoyertechMediaListQuery: vi.fn(),
    useUploadFoyertechMediaMutation: vi.fn(),
  };
});

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const SAMPLE_MEDIA_ITEM: CmsMediaItem = {
  id: 42,
  alt: 'Hero office banner',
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

const SAMPLE_VIDEO_ITEM: CmsMediaItem = {
  id: 43,
  alt: 'Product walkthrough',
  filename: 'walkthrough.mp4',
  r2_key: 'foyertech/walkthrough.mp4',
  url: 'https://cdn.example.com/foyertech/walkthrough.mp4',
  mime_type: 'video/mp4',
  filesize: 4_194_304,
  width: 1280,
  height: 720,
  created_at: '2026-12-02T10:00:00Z',
  updated_at: '2026-12-02T10:00:00Z',
};

const SAMPLE_MEDIA_REF: CmsMediaRef = {
  id: 42,
  url: 'https://cdn.example.com/foyertech/hero-banner.webp',
  alt: 'Hero office banner',
  filename: 'hero-banner.webp',
  mimeType: 'image/webp',
  filesize: 245_760,
  width: 1920,
  height: 1080,
};

function makeMediaListQueryResult(items: CmsMediaItem[] = [SAMPLE_MEDIA_ITEM, SAMPLE_VIDEO_ITEM]) {
  return {
    data: {
      count: items.length,
      next: null,
      previous: null,
      results: items,
    },
    isLoading: false,
    isFetching: false,
    isError: false,
    error: undefined,
    refetch: vi.fn(),
  };
}

describe('MediaPicker utilities', () => {
  it('toMediaRef normalizes snake_case mime_type to camelCase mimeType', () => {
    expect(toMediaRef(SAMPLE_MEDIA_ITEM)).toEqual(SAMPLE_MEDIA_REF);
  });

  it('formatFileSize formats bytes, kilobytes, and megabytes cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});

describe('MediaPickerField', () => {
  const uploadMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue(
      makeMediaListQueryResult() as unknown as ReturnType<typeof useGetFoyertechMediaListQuery>,
    );
    uploadMock.mockReset();
    vi.mocked(useUploadFoyertechMediaMutation).mockReturnValue([
      uploadMock,
      { isLoading: false } as unknown as ReturnType<typeof useUploadFoyertechMediaMutation>[1],
    ] as unknown as ReturnType<typeof useUploadFoyertechMediaMutation>);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows thumbnail and filename when media is provided, and Remove calls onChange(null)', () => {
    const onChange = vi.fn();

    render(
      <MediaPickerField
        label="Hero Image"
        required
        value={42}
        media={SAMPLE_MEDIA_REF}
        onChange={onChange}
      />,
    );

    expect(screen.getByText('Hero Image')).toBeTruthy();
    expect(screen.getByText('*')).toBeTruthy();
    const img = screen.getByRole('img', { name: 'Hero office banner' }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(SAMPLE_MEDIA_REF.url);
    expect(screen.getByText('hero-banner.webp')).toBeTruthy();
    expect(screen.getByText('Hero office banner')).toBeTruthy();

    const removeButton = screen.getByRole('button', { name: /Remove/i });
    fireEvent.click(removeButton);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('renders inline error and hides Remove when value is null', () => {
    render(
      <MediaPickerField
        label="Thumbnail"
        value={null}
        media={null}
        error="Media selection is required."
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText('Media selection is required.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Remove/i })).toBeNull();
    expect(screen.getByRole('button', { name: /Choose \/ Upload/i })).toBeTruthy();
  });

  it('opens MediaPickerModal on Choose / Upload and forwards selected media to onChange', () => {
    const onChange = vi.fn();

    render(
      <MediaPickerField
        label="Hero Image"
        value={null}
        media={null}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Choose \/ Upload/i }));
    expect(screen.getByRole('heading', { name: /Media Library/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /hero-banner\.webp/i }));
    expect(onChange).toHaveBeenCalledWith(42, SAMPLE_MEDIA_REF);
  });
});

describe('MediaPickerModal', () => {
  const uploadTriggerMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue(
      makeMediaListQueryResult() as unknown as ReturnType<typeof useGetFoyertechMediaListQuery>,
    );
    uploadTriggerMock.mockReset();
    vi.mocked(useUploadFoyertechMediaMutation).mockReturnValue([
      uploadTriggerMock,
      { isLoading: false } as unknown as ReturnType<typeof useUploadFoyertechMediaMutation>[1],
    ] as unknown as ReturnType<typeof useUploadFoyertechMediaMutation>);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('selecting an asset calls onSelect with normalized CmsMediaRef and closes modal', () => {
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <MediaPickerModal
        open={true}
        onOpenChange={onOpenChange}
        selectedId={43}
        onSelect={onSelect}
      />,
    );

    const imageCard = screen.getByRole('button', { name: /hero-banner\.webp/i });
    fireEvent.click(imageCard);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(SAMPLE_MEDIA_REF);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('supports MIME filters and pagination in Browse Library', () => {
    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue({
      data: {
        count: 24,
        next: 'http://api.test/media/?page=2',
        previous: null,
        results: [SAMPLE_MEDIA_ITEM],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetFoyertechMediaListQuery>);

    render(
      <MediaPickerModal
        open={true}
        onOpenChange={vi.fn()}
        selectedId={null}
        onSelect={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Images' }));
    expect(useGetFoyertechMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 12,
        mime_type: 'image/',
      }),
      expect.any(Object),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Videos' }));
    expect(useGetFoyertechMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 12,
        mime_type: 'video/',
      }),
      expect.any(Object),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(useGetFoyertechMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 2,
        page_size: 12,
      }),
      expect.any(Object),
    );
  });

  it('blocks files > 50 MB and blank alt client-side without calling uploadMedia', () => {
    render(
      <MediaPickerModal
        open={true}
        onOpenChange={vi.fn()}
        selectedId={null}
        onSelect={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Upload New' }));

    const fileInput = screen.getByLabelText(/File/i) as HTMLInputElement;
    const altInput = screen.getByLabelText(/Alt Text/i) as HTMLInputElement;
    const submitButton = screen.getByRole('button', { name: /Upload & Select/i });

    // Oversized file (> 50 MB)
    const oversizedFile = new File(['x'], 'huge-video.mp4', { type: 'video/mp4' });
    Object.defineProperty(oversizedFile, 'size', { value: FOYERTECH_MAX_UPLOAD_BYTES + 1 });

    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });
    fireEvent.change(altInput, { target: { value: 'Large demo video' } });
    fireEvent.click(submitButton);

    expect(screen.getByText('File exceeds the 50 MB upload limit.')).toBeTruthy();
    expect(uploadTriggerMock).not.toHaveBeenCalled();

    // Valid size file, blank alt
    const validFile = new File(['hello'], 'valid.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    fireEvent.change(altInput, { target: { value: '   ' } });
    fireEvent.click(submitButton);

    expect(screen.getByText(/Alt text is required/i)).toBeTruthy();
    expect(uploadTriggerMock).not.toHaveBeenCalled();
  });

  it('valid upload invokes uploadMedia({ file, alt }) and passes normalized CmsMediaRef to onSelect', async () => {
    const uploadedItem: CmsMediaItem = {
      ...SAMPLE_MEDIA_ITEM,
      id: 99,
      alt: 'Team collaboration photo',
      filename: 'team.webp',
      url: 'https://cdn.example.com/foyertech/team.webp',
    };
    uploadTriggerMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(uploadedItem),
    });

    const onSelect = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <MediaPickerModal
        open={true}
        onOpenChange={onOpenChange}
        selectedId={null}
        onSelect={onSelect}
      />,
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Upload New' }));

    const fileInput = screen.getByLabelText(/File/i) as HTMLInputElement;
    const altInput = screen.getByLabelText(/Alt Text/i) as HTMLInputElement;
    const validFile = new File(['image-bytes'], 'team.webp', { type: 'image/webp' });

    fireEvent.change(fileInput, { target: { files: [validFile] } });
    fireEvent.change(altInput, { target: { value: '  Team collaboration photo  ' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Upload & Select/i }));
    });

    expect(uploadTriggerMock).toHaveBeenCalledTimes(1);
    expect(uploadTriggerMock).toHaveBeenCalledWith({
      file: validFile,
      alt: 'Team collaboration photo',
    });

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith(toMediaRef(uploadedItem));
    });
    expect(toast.success).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
