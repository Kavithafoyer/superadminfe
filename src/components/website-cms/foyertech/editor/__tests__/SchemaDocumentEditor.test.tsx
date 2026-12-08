import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type CmsAllSchemasResponse,
  type CmsDocumentDetail,
  type CmsMediaItem,
  type CmsMediaRef,
  useGetFoyertechIndustryQuery,
  useGetFoyertechMediaListQuery,
  useGetFoyertechPageQuery,
  useGetFoyertechSchemasQuery,
  useGetFoyertechServiceQuery,
  usePatchFoyertechIndustryMutation,
  usePatchFoyertechPageMutation,
  usePatchFoyertechServiceMutation,
  useUploadFoyertechMediaMutation,
} from '@/service/api/foyertechCmsApi';
import { SchemaDocumentEditor } from '../SchemaDocumentEditor';

vi.mock('@/service/api/foyertechCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/foyertechCmsApi')>();
  return {
    ...actual,
    useGetFoyertechSchemasQuery: vi.fn(),
    useGetFoyertechPageQuery: vi.fn(),
    usePatchFoyertechPageMutation: vi.fn(),
    useGetFoyertechServiceQuery: vi.fn(),
    usePatchFoyertechServiceMutation: vi.fn(),
    useGetFoyertechIndustryQuery: vi.fn(),
    usePatchFoyertechIndustryMutation: vi.fn(),
    useGetFoyertechMediaListQuery: vi.fn(),
    useUploadFoyertechMediaMutation: vi.fn(),
  };
});

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

const OLD_MEDIA_REF: CmsMediaRef = {
  id: 10,
  url: 'https://cdn.example.com/old-hero.webp',
  alt: 'Old hero visual',
  filename: 'old-hero.webp',
  mimeType: 'image/webp',
  filesize: 120_000,
  width: 1600,
  height: 900,
};

const NEW_MEDIA_ITEM: CmsMediaItem = {
  id: 42,
  alt: 'New hero visual',
  filename: 'new-hero.webp',
  r2_key: 'foyertech/new-hero.webp',
  url: 'https://cdn.example.com/new-hero.webp',
  mime_type: 'image/webp',
  filesize: 204_800,
  width: 1920,
  height: 1080,
  created_at: '2026-12-02T10:00:00Z',
  updated_at: '2026-12-02T10:00:00Z',
};

const MOCK_SCHEMAS: CmsAllSchemasResponse = {
  pages: {
    home: {
      slug: 'home',
      title: 'Home Page',
      tabs: [
        {
          name: 'hero',
          label: 'Hero',
          nested: true,
          fields: [
            { name: 'headline', label: 'Headline', type: 'text', maxLength: 80, required: true },
          ],
        },
        {
          name: 'about',
          label: 'About',
          fields: [
            { name: 'summary', label: 'Summary', type: 'textarea', maxLength: 200 },
          ],
        },
      ],
    },
  },
  service: {
    slug: 'service',
    title: 'Service',
    tabs: [
      {
        name: 'hero_theme',
        label: 'Hero & Theme',
        nested: false,
        fields: [
          {
            name: 'hero',
            label: 'Hero',
            type: 'group',
            fields: [
              { name: 'headline', label: 'Headline', type: 'text', maxLength: 100 },
              { name: 'banner', label: 'Hero Banner', type: 'media' },
            ],
          },
          {
            name: 'theme',
            label: 'Theme',
            type: 'group',
            fields: [
              { name: 'accent', label: 'Accent Color', type: 'hex_color' },
            ],
          },
        ],
      },
      {
        name: 'faq',
        label: 'FAQ',
        nested: true,
        fields: [
          { name: 'heading', label: 'FAQ Heading', type: 'text', maxLength: 80 },
        ],
      },
    ],
  },
  industry: {
    slug: 'industry',
    title: 'Industry',
    tabs: [
      {
        name: 'overview',
        label: 'Overview',
        nested: true,
        fields: [{ name: 'tagline', label: 'Tagline', type: 'text' }],
      },
    ],
  },
};

const SERVICE_DOC: CmsDocumentDetail = {
  id: 101,
  slug: 'product-engineering',
  title: 'Product Engineering',
  display_order: 1,
  content: {
    hero: {
      headline: 'Build Resilient Software',
      banner: 10,
    },
    theme: {
      accent: '#38BDF8',
    },
    faq: {
      heading: 'Frequently Asked Questions',
    },
  },
  resolved_media: {
    '10': OLD_MEDIA_REF,
  },
  updated_at: '2026-12-01T10:00:00Z',
  updated_by: 1,
};

const HOME_PAGE_DOC: CmsDocumentDetail = {
  id: 1,
  slug: 'home',
  title: 'Home Page',
  content: {
    hero: {
      headline: 'Welcome to Foyertech',
    },
    about: {
      summary: 'Engineering partner for modern enterprises.',
    },
  },
  resolved_media: {},
  updated_at: '2026-12-01T08:00:00Z',
  updated_by: 1,
};

function makeQueryResult<T>(
  data: T | undefined,
  overrides: Partial<{
    isLoading: boolean;
    isFetching: boolean;
    isError: boolean;
    error: unknown;
    refetch: ReturnType<typeof vi.fn>;
  }> = {},
) {
  return {
    data,
    isLoading: false,
    isFetching: false,
    isError: false,
    error: undefined,
    refetch: vi.fn(),
    ...overrides,
  };
}

describe('SchemaDocumentEditor', () => {
  const patchPageMock = vi.fn();
  const patchServiceMock = vi.fn();
  const patchIndustryMock = vi.fn();
  const uploadMediaMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetFoyertechSchemasQuery).mockReturnValue(
      makeQueryResult(MOCK_SCHEMAS) as unknown as ReturnType<typeof useGetFoyertechSchemasQuery>,
    );
    vi.mocked(useGetFoyertechPageQuery).mockReturnValue(
      makeQueryResult<CmsDocumentDetail>(undefined) as unknown as ReturnType<
        typeof useGetFoyertechPageQuery
      >,
    );
    vi.mocked(useGetFoyertechServiceQuery).mockReturnValue(
      makeQueryResult<CmsDocumentDetail>(undefined) as unknown as ReturnType<
        typeof useGetFoyertechServiceQuery
      >,
    );
    vi.mocked(useGetFoyertechIndustryQuery).mockReturnValue(
      makeQueryResult<CmsDocumentDetail>(undefined) as unknown as ReturnType<
        typeof useGetFoyertechIndustryQuery
      >,
    );

    patchPageMock.mockReset();
    patchServiceMock.mockReset();
    patchIndustryMock.mockReset();
    uploadMediaMock.mockReset();

    vi.mocked(usePatchFoyertechPageMutation).mockReturnValue([
      patchPageMock,
      { isLoading: false } as unknown as ReturnType<typeof usePatchFoyertechPageMutation>[1],
    ] as unknown as ReturnType<typeof usePatchFoyertechPageMutation>);
    vi.mocked(usePatchFoyertechServiceMutation).mockReturnValue([
      patchServiceMock,
      { isLoading: false } as unknown as ReturnType<typeof usePatchFoyertechServiceMutation>[1],
    ] as unknown as ReturnType<typeof usePatchFoyertechServiceMutation>);
    vi.mocked(usePatchFoyertechIndustryMutation).mockReturnValue([
      patchIndustryMock,
      { isLoading: false } as unknown as ReturnType<typeof usePatchFoyertechIndustryMutation>[1],
    ] as unknown as ReturnType<typeof usePatchFoyertechIndustryMutation>);

    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue(
      makeQueryResult({
        count: 1,
        next: null,
        previous: null,
        results: [NEW_MEDIA_ITEM],
      }) as unknown as ReturnType<typeof useGetFoyertechMediaListQuery>,
    );
    vi.mocked(useUploadFoyertechMediaMutation).mockReturnValue([
      uploadMediaMock,
      { isLoading: false } as unknown as ReturnType<typeof useUploadFoyertechMediaMutation>[1],
    ] as unknown as ReturnType<typeof useUploadFoyertechMediaMutation>);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('nested: false tab sends PATCH with only dirty top-level key (theme) and omits untouched hero and faq', async () => {
    vi.mocked(useGetFoyertechServiceQuery).mockReturnValue(
      makeQueryResult(SERVICE_DOC) as unknown as ReturnType<typeof useGetFoyertechServiceQuery>,
    );

    const savedResponse: CmsDocumentDetail = {
      ...SERVICE_DOC,
      content: {
        ...SERVICE_DOC.content,
        theme: { accent: '#112233' },
      },
      updated_at: '2026-12-01T12:00:00Z',
      revalidation: {
        triggered: true,
        tags: ['service:product-engineering'],
        error: null,
      },
    };
    patchServiceMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(savedResponse),
    });

    render(
      <SchemaDocumentEditor
        kind="service"
        slug="product-engineering"
        backHref="/website-cms/foyertech/services"
      />,
    );

    expect(useGetFoyertechServiceQuery).toHaveBeenCalledWith('product-engineering', { skip: false });
    expect(useGetFoyertechPageQuery).toHaveBeenCalledWith('product-engineering', { skip: true });
    expect(useGetFoyertechIndustryQuery).toHaveBeenCalledWith('product-engineering', { skip: true });

    const backLink = screen.getByRole('link', { name: /Back/i });
    expect(backLink.getAttribute('href')).toBe('/website-cms/foyertech/services');

    const saveBtn = screen.getByRole('button', { name: /Save Changes/i }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);
    expect(screen.queryByText('Unsaved changes')).toBeNull();

    const accentInput = screen.getByLabelText('Accent Color') as HTMLInputElement;
    fireEvent.change(accentInput, { target: { value: '#112233' } });

    expect(screen.getByText('Unsaved changes')).toBeTruthy();
    expect(saveBtn.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(saveBtn);
    });

    expect(patchServiceMock).toHaveBeenCalledTimes(1);
    expect(patchServiceMock).toHaveBeenCalledWith({
      slug: 'product-engineering',
      body: {
        content: {
          theme: { accent: '#112233' },
        },
      },
    });

    const sentBody = patchServiceMock.mock.calls[0][0].body;
    expect('hero' in sentBody.content).toBe(false);
    expect('faq' in sentBody.content).toBe(false);
    expect('title' in sentBody).toBe(false);

    await waitFor(() => {
      expect(saveBtn.disabled).toBe(true);
    });
    expect(screen.queryByText('Unsaved changes')).toBeNull();
    expect(toast.success).toHaveBeenCalledWith('Changes saved and website cache revalidated.');
  });

  it('Discard restores original server values and disables Save Changes', () => {
    vi.mocked(useGetFoyertechServiceQuery).mockReturnValue(
      makeQueryResult(SERVICE_DOC) as unknown as ReturnType<typeof useGetFoyertechServiceQuery>,
    );

    render(<SchemaDocumentEditor kind="service" slug="product-engineering" />);

    const titleInput = screen.getByLabelText(/Document title/i) as HTMLInputElement;
    expect(titleInput.maxLength).toBe(64);
    const accentInput = screen.getByLabelText('Accent Color') as HTMLInputElement;
    const discardBtn = screen.getByRole('button', { name: /Discard/i }) as HTMLButtonElement;
    const saveBtn = screen.getByRole('button', { name: /Save Changes/i }) as HTMLButtonElement;

    expect(discardBtn.disabled).toBe(true);
    expect(saveBtn.disabled).toBe(true);

    fireEvent.change(titleInput, { target: { value: 'Renamed Service' } });
    fireEvent.change(accentInput, { target: { value: '#abcdef' } });

    expect(titleInput.value).toBe('Renamed Service');
    expect(accentInput.value).toBe('#abcdef');
    expect(discardBtn.disabled).toBe(false);
    expect(saveBtn.disabled).toBe(false);
    expect(screen.getByText('Unsaved changes')).toBeTruthy();

    fireEvent.click(discardBtn);

    expect(titleInput.value).toBe('Product Engineering');
    expect(accentInput.value).toBe('#38BDF8');
    expect(discardBtn.disabled).toBe(true);
    expect(saveBtn.disabled).toBe(true);
    expect(screen.queryByText('Unsaved changes')).toBeNull();
  });

  it('picking a new media item updates mediaMap preview immediately and submits integer media.id in PATCH', async () => {
    vi.mocked(useGetFoyertechServiceQuery).mockReturnValue(
      makeQueryResult(SERVICE_DOC) as unknown as ReturnType<typeof useGetFoyertechServiceQuery>,
    );

    patchServiceMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        ...SERVICE_DOC,
        content: {
          ...SERVICE_DOC.content,
          hero: {
            headline: 'Build Resilient Software',
            banner: 42,
          },
        },
        resolved_media: {
          '42': {
            id: 42,
            url: NEW_MEDIA_ITEM.url,
            alt: NEW_MEDIA_ITEM.alt,
            filename: NEW_MEDIA_ITEM.filename,
            mimeType: NEW_MEDIA_ITEM.mime_type,
            filesize: NEW_MEDIA_ITEM.filesize,
            width: NEW_MEDIA_ITEM.width,
            height: NEW_MEDIA_ITEM.height,
          },
        },
        updated_at: '2026-12-01T12:30:00Z',
      }),
    });

    render(<SchemaDocumentEditor kind="service" slug="product-engineering" />);

    expect(screen.getByText('old-hero.webp')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Choose \/ Upload/i }));
    fireEvent.click(screen.getByRole('button', { name: /new-hero\.webp/i }));

    // Immediate inline preview before saving
    expect(screen.getByText('new-hero.webp')).toBeTruthy();
    const previewImg = screen.getByRole('img', { name: 'New hero visual' }) as HTMLImageElement;
    expect(previewImg.getAttribute('src')).toBe('https://cdn.example.com/new-hero.webp');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    expect(patchServiceMock).toHaveBeenCalledTimes(1);
    expect(patchServiceMock).toHaveBeenCalledWith({
      slug: 'product-engineering',
      body: {
        content: {
          hero: {
            headline: 'Build Resilient Software',
            banner: 42,
          },
        },
      },
    });
    expect(toast.success).toHaveBeenCalledWith('Changes saved.');
  });

  it('server 400 validation error renders inline error under field, shows error badge on its tab, and switches to error tab', async () => {
    vi.mocked(useGetFoyertechServiceQuery).mockReturnValue(
      makeQueryResult(SERVICE_DOC) as unknown as ReturnType<typeof useGetFoyertechServiceQuery>,
    );

    patchServiceMock.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue({
        status: 400,
        data: {
          content: {
            'faq.heading': ['FAQ heading is too long.'],
          },
        },
      }),
    });

    render(<SchemaDocumentEditor kind="service" slug="product-engineering" />);

    // Modify something on the first tab ("Hero & Theme") and save
    fireEvent.change(screen.getByLabelText('Accent Color'), { target: { value: '#112233' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    // Automatically switched to FAQ tab since current tab had no errors
    const faqTab = screen.getByRole('tab', { name: /FAQ/i });
    expect(faqTab.getAttribute('aria-selected')).toBe('true');

    // Red error badge with count on FAQ tab
    const errorBadge = within(faqTab).getByText('1');
    expect(errorBadge.className).toContain('bg-destructive');
    expect(errorBadge.className).toContain('text-destructive-foreground');

    // Inline error rendered under the field
    expect(screen.getByText('FAQ heading is too long.')).toBeTruthy();

    expect(toast.error).toHaveBeenCalledWith('Please fix the highlighted validation errors.');
    // Still dirty so user can fix and retry
    expect(screen.getByText('Unsaved changes')).toBeTruthy();
  });

  it('200 OK with revalidation error clears dirty state and calls toast.warning without toast.error', async () => {
    vi.mocked(useGetFoyertechPageQuery).mockReturnValue(
      makeQueryResult(HOME_PAGE_DOC) as unknown as ReturnType<typeof useGetFoyertechPageQuery>,
    );

    patchPageMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        ...HOME_PAGE_DOC,
        content: {
          ...HOME_PAGE_DOC.content,
          hero: { headline: 'Updated Headline' },
        },
        updated_at: '2026-12-01T13:00:00Z',
        revalidation: {
          triggered: false,
          tags: ['page:home'],
          error: 'timeout',
        },
      }),
    });

    render(
      <SchemaDocumentEditor
        kind="page"
        slug="home"
        backHref="/website-cms/foyertech/pages"
      />,
    );

    // Page title is read-only (no editable document title input)
    expect(screen.queryByLabelText(/Document title/i)).toBeNull();

    const headlineInput = screen.getByLabelText(/Headline/i) as HTMLInputElement;
    fireEvent.change(headlineInput, { target: { value: 'Updated Headline' } });

    const saveBtn = screen.getByRole('button', { name: /Save Changes/i }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(saveBtn);
    });

    expect(patchPageMock).toHaveBeenCalledWith({
      slug: 'home',
      body: {
        content: {
          hero: { headline: 'Updated Headline' },
        },
      },
    });

    await waitFor(() => {
      expect(saveBtn.disabled).toBe(true);
    });
    expect(screen.queryByText('Unsaved changes')).toBeNull();
    expect(toast.warning).toHaveBeenCalledWith(
      'Changes saved, but cache revalidation failed: timeout',
    );
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('renders loading skeletons while fetching and error state with Retry calling refetch', () => {
    vi.mocked(useGetFoyertechPageQuery).mockReturnValue(
      makeQueryResult<CmsDocumentDetail>(undefined, { isLoading: true }) as unknown as ReturnType<
        typeof useGetFoyertechPageQuery
      >,
    );

    const { container, rerender } = render(<SchemaDocumentEditor kind="page" slug="home" />);
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);

    const refetchDoc = vi.fn();
    vi.mocked(useGetFoyertechPageQuery).mockReturnValue(
      makeQueryResult<CmsDocumentDetail>(undefined, {
        isLoading: false,
        isError: true,
        error: { status: 500, data: { detail: 'Database unreachable' } },
        refetch: refetchDoc,
      }) as unknown as ReturnType<typeof useGetFoyertechPageQuery>,
    );

    rerender(<SchemaDocumentEditor kind="page" slug="home" />);
    expect(screen.getByText(/Database unreachable/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(refetchDoc).toHaveBeenCalledTimes(1);
  });

  it('supports industry title-only PATCH and falls back to generic toast.error on 500 failure', async () => {
    const industryDoc: CmsDocumentDetail = {
      id: 201,
      slug: 'fintech',
      title: 'Fintech',
      display_order: 1,
      content: {
        overview: { tagline: 'Modern financial rails' },
      },
      resolved_media: {},
      updated_at: '2026-12-01T09:00:00Z',
      updated_by: 1,
    };

    vi.mocked(useGetFoyertechIndustryQuery).mockReturnValue(
      makeQueryResult(industryDoc) as unknown as ReturnType<typeof useGetFoyertechIndustryQuery>,
    );

    patchIndustryMock.mockReturnValueOnce({
      unwrap: vi.fn().mockRejectedValue({ status: 500, data: { detail: 'Internal error' } }),
    });

    render(<SchemaDocumentEditor kind="industry" slug="fintech" />);

    const titleInput = screen.getByLabelText(/Document title/i) as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: '  FinTech & Banking  ' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    expect(patchIndustryMock).toHaveBeenCalledWith({
      slug: 'fintech',
      body: { title: 'FinTech & Banking' },
    });
    expect(toast.error).toHaveBeenCalledWith('Failed to save changes.');

    // Subsequent save succeeds
    patchIndustryMock.mockReturnValueOnce({
      unwrap: vi.fn().mockResolvedValue({
        ...industryDoc,
        title: 'FinTech & Banking',
        updated_at: '2026-12-01T10:00:00Z',
      }),
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    expect(toast.success).toHaveBeenCalledWith('Changes saved.');
  });
});
