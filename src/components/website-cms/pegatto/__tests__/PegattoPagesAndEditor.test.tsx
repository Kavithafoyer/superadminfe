import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type PegattoAllSchemasResponse,
  type PegattoMediaRef,
  type PegattoPageDetail,
  type PegattoPageSummary,
  type PegattoProductPageDetail,
  type PegattoProductPageSummary,
  useGetPegattoCategoriesQuery,
  useGetPegattoMediaListQuery,
  useGetPegattoPageQuery,
  useGetPegattoPagesQuery,
  useGetPegattoProductPageQuery,
  useGetPegattoProductPagesQuery,
  useGetPegattoSchemasQuery,
  usePatchPegattoPageMutation,
  usePatchPegattoProductPageMutation,
  useUploadPegattoMediaMutation,
} from '@/service/api/pegattoCmsApi';
import { PegattoMediaPickerField } from '../media/PegattoMediaPickerField';
import { PegattoPagesHub } from '../pages/PegattoPagesHub';
import {
  mapFieldAcceptToPegattoAcceptTypes,
  PegattoSchemaDocumentEditor,
} from '../pages/PegattoSchemaDocumentEditor';

vi.mock('@/service/api/pegattoCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/pegattoCmsApi')>();
  return {
    ...actual,
    useGetPegattoSchemasQuery: vi.fn(),
    useGetPegattoPagesQuery: vi.fn(),
    useGetPegattoPageQuery: vi.fn(),
    usePatchPegattoPageMutation: vi.fn(),
    useGetPegattoProductPagesQuery: vi.fn(),
    useGetPegattoProductPageQuery: vi.fn(),
    usePatchPegattoProductPageMutation: vi.fn(),
    useGetPegattoMediaListQuery: vi.fn(),
    useGetPegattoCategoriesQuery: vi.fn(),
    useUploadPegattoMediaMutation: vi.fn(),
  };
});

vi.mock('../media/PegattoMediaPickerField', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../media/PegattoMediaPickerField')>();
  return {
    ...actual,
    PegattoMediaPickerField: vi.fn((props: Parameters<typeof actual.PegattoMediaPickerField>[0]) =>
      actual.PegattoMediaPickerField(props),
    ),
  };
});

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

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

const MAIN_PAGES_FIXTURE: PegattoPageSummary[] = [
  {
    id: 1,
    slug: 'home-page',
    title: 'Home Page',
    updated_at: '2026-12-01T10:00:00Z',
    updated_by: 1,
  },
  {
    id: 2,
    slug: 'site-settings',
    title: 'Site Settings',
    updated_at: '2026-12-01T10:30:00Z',
    updated_by: 1,
  },
  {
    id: 3,
    slug: 'about-page',
    title: 'About Page',
    updated_at: '2026-12-02T09:15:00Z',
    updated_by: 1,
  },
  {
    id: 4,
    slug: 'products-page',
    title: 'Products Page',
    updated_at: '2026-12-02T11:00:00Z',
    updated_by: 1,
  },
  {
    id: 5,
    slug: 'partners-page',
    title: 'Partners Page',
    updated_at: '2026-12-03T08:00:00Z',
    updated_by: 1,
  },
  {
    id: 6,
    slug: 'contact-page',
    title: 'Contact Page',
    updated_at: '2026-12-03T09:00:00Z',
    updated_by: 1,
  },
];

const PRODUCT_PAGES_FIXTURE: PegattoProductPageSummary[] = [
  {
    id: 14,
    slug: 'real-estate',
    title: 'Pegatto Real Estate',
    display_order: 4,
    updated_at: '2026-12-04T10:00:00Z',
    updated_by: 1,
  },
  {
    id: 11,
    slug: 'education',
    title: 'Pegatto Education',
    display_order: 1,
    updated_at: '2026-12-04T07:00:00Z',
    updated_by: 1,
  },
  {
    id: 15,
    slug: 'people',
    title: 'Pegatto People',
    display_order: 5,
    updated_at: '2026-12-04T11:00:00Z',
    updated_by: 1,
  },
  {
    id: 13,
    slug: 'retail',
    title: 'Pegatto Retail',
    display_order: 3,
    updated_at: '2026-12-04T09:00:00Z',
    updated_by: 1,
  },
  {
    id: 12,
    slug: 'it',
    title: 'Pegatto IT',
    display_order: 2,
    updated_at: '2026-12-04T08:00:00Z',
    updated_by: 1,
  },
];

const HERO_VIDEO_REF: PegattoMediaRef = {
  id: 51,
  url: 'https://cdn.pegatto.com/hero-reel.mp4',
  alt: 'Pegatto hero reel',
  filename: 'hero-reel.mp4',
  mime_type: 'video/mp4',
  resource_type: 'video',
  filesize: 4_500_000,
  width: 1920,
  height: 1080,
};

const HERO_IMAGE_REF: PegattoMediaRef = {
  id: 52,
  url: 'https://cdn.pegatto.com/hero-poster.webp',
  alt: 'Pegatto hero poster',
  filename: 'hero-poster.webp',
  mime_type: 'image/webp',
  resource_type: 'image',
  filesize: 180_000,
  width: 1600,
  height: 900,
};

const MOCK_PEGATTO_SCHEMAS: PegattoAllSchemasResponse = {
  pages: {
    'home-page': {
      slug: 'home-page',
      title: 'Home Page',
      tabs: [
        {
          name: 'hero',
          label: 'Hero',
          nested: true,
          fields: [
            { name: 'headline', label: 'Headline', type: 'text', maxLength: 100, required: true },
            {
              name: 'heroVideo',
              label: 'Hero Video',
              type: 'media',
              accept: 'video',
              hint: 'MP4 or WebM loop',
            },
            {
              name: 'heroImage',
              label: 'Hero Poster',
              type: 'media',
              accept: 'image',
            },
            {
              name: 'showcaseAny',
              label: 'Showcase Asset',
              type: 'media',
              accept: 'any',
            },
            {
              name: 'fallbackMedia',
              label: 'Fallback Media',
              type: 'media',
            },
          ],
        },
        {
          name: 'cta',
          label: 'Call to Action',
          nested: true,
          fields: [
            { name: 'heading', label: 'CTA Heading', type: 'text', maxLength: 80 },
          ],
        },
      ],
    },
    'site-settings': {
      slug: 'site-settings',
      title: 'Site Settings',
      tabs: [
        {
          name: 'brand',
          label: 'Brand & Logo',
          nested: true,
          fields: [
            { name: 'siteName', label: 'Site Name', type: 'text', required: true },
          ],
        },
        {
          name: 'seo',
          label: 'SEO & Metadata',
          nested: true,
          fields: [
            { name: 'defaultTitle', label: 'Default Meta Title', type: 'text', maxLength: 70 },
            { name: 'defaultDescription', label: 'Default Meta Description', type: 'textarea', maxLength: 160 },
            { name: 'ogImage', label: 'Default OG Image', type: 'media', accept: 'image' },
          ],
        },
      ],
    },
  },
  product: {
    slug: 'product-page',
    title: 'Product Overview',
    tabs: [
      {
        name: 'hero',
        label: 'Hero',
        nested: true,
        fields: [
          { name: 'headline', label: 'Headline', type: 'text', maxLength: 100 },
          { name: 'heroMedia', label: 'Hero Media', type: 'media', accept: 'image' },
        ],
      },
      {
        name: 'seo',
        label: 'SEO',
        nested: true,
        fields: [
          { name: 'metaTitle', label: 'Meta Title', type: 'text', maxLength: 70 },
        ],
      },
    ],
  },
};

const HOME_PAGE_DOC: PegattoPageDetail = {
  id: 1,
  slug: 'home-page',
  title: 'Home Page',
  content: {
    hero: {
      headline: 'Run Your Business on One Platform',
      heroVideo: 51,
      heroImage: 52,
      showcaseAny: null,
      fallbackMedia: null,
    },
    cta: {
      heading: 'Book a Live Walkthrough',
    },
  },
  resolved_media: {
    '51': HERO_VIDEO_REF,
    '52': HERO_IMAGE_REF,
  },
  updated_at: '2026-12-01T10:00:00Z',
  updated_by: 1,
};

const SITE_SETTINGS_DOC: PegattoPageDetail = {
  id: 2,
  slug: 'site-settings',
  title: 'Site Settings',
  content: {
    brand: {
      siteName: 'Pegatto',
    },
    seo: {
      defaultTitle: 'Pegatto | Connected Operations',
      defaultDescription: 'Industry-specific software platforms by Pegatto.',
      ogImage: 52,
    },
  },
  resolved_media: {
    '52': HERO_IMAGE_REF,
  },
  updated_at: '2026-12-01T10:30:00Z',
  updated_by: 1,
};

const EDUCATION_PRODUCT_DOC: PegattoProductPageDetail = {
  id: 11,
  slug: 'education',
  title: 'Pegatto Education',
  display_order: 1,
  content: {
    hero: {
      headline: 'Unified Campus & Admissions Suite',
      heroMedia: 52,
    },
    seo: {
      metaTitle: 'Pegatto Education Overview',
    },
  },
  resolved_media: {
    '52': HERO_IMAGE_REF,
  },
  updated_at: '2026-12-04T07:00:00Z',
  updated_by: 1,
};

describe('PegattoPagesHub', () => {
  beforeEach(() => {
    vi.mocked(useGetPegattoPagesQuery).mockReturnValue(
      makeQueryResult<PegattoPageSummary[]>(undefined) as unknown as ReturnType<
        typeof useGetPegattoPagesQuery
      >,
    );
    vi.mocked(useGetPegattoProductPagesQuery).mockReturnValue(
      makeQueryResult<PegattoProductPageSummary[]>(undefined) as unknown as ReturnType<
        typeof useGetPegattoProductPagesQuery
      >,
    );
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders Main Pages tab excluding site-settings with live public route chips and page edit links', () => {
    vi.mocked(useGetPegattoPagesQuery).mockReturnValue(
      makeQueryResult(MAIN_PAGES_FIXTURE) as unknown as ReturnType<typeof useGetPegattoPagesQuery>,
    );

    render(<PegattoPagesHub />);

    expect(useGetPegattoPagesQuery).toHaveBeenCalledWith(undefined, { skip: false });
    expect(useGetPegattoProductPagesQuery).toHaveBeenCalledWith(undefined, { skip: true });

    expect(screen.getByRole('heading', { level: 1, name: 'Pages & Overviews' })).toBeTruthy();
    const breadcrumbNav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(breadcrumbNav).getByText('Website CMS')).toBeTruthy();
    expect(within(breadcrumbNav).getByRole('link', { name: 'Pegatto Website' }).getAttribute('href')).toBe(
      '/website-cms/pegatto/pages',
    );
    expect(within(breadcrumbNav).getByText('Pages & Overviews')).toBeTruthy();

    expect(screen.getByRole('tab', { name: 'Main Pages' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: 'Product Overviews' })).toBeTruthy();

    expect(screen.queryByText('Site Settings')).toBeNull();
    expect(screen.queryByText('/site-settings')).toBeNull();

    expect(screen.getByText('/')).toBeTruthy();
    expect(screen.getByText('/about')).toBeTruthy();
    expect(screen.getByText('/products')).toBeTruthy();
    expect(screen.getByText('/partners')).toBeTruthy();
    expect(screen.getByText('/contact')).toBeTruthy();

    expect(screen.getByRole('link', { name: /Home Page/i }).getAttribute('href')).toBe(
      '/website-cms/pegatto/pages/home-page',
    );
    expect(screen.getByRole('link', { name: /About Page/i }).getAttribute('href')).toBe(
      '/website-cms/pegatto/pages/about-page',
    );
    expect(screen.getByRole('link', { name: /Contact Page/i }).getAttribute('href')).toBe(
      '/website-cms/pegatto/pages/contact-page',
    );
  });

  it('switches to Product Overviews tab and sorts product pages by display_order (#1..#5) with live route chips', () => {
    vi.mocked(useGetPegattoPagesQuery).mockReturnValue(
      makeQueryResult(MAIN_PAGES_FIXTURE) as unknown as ReturnType<typeof useGetPegattoPagesQuery>,
    );
    vi.mocked(useGetPegattoProductPagesQuery).mockReturnValue(
      makeQueryResult(PRODUCT_PAGES_FIXTURE) as unknown as ReturnType<
        typeof useGetPegattoProductPagesQuery
      >,
    );

    render(<PegattoPagesHub />);

    fireEvent.click(screen.getByRole('tab', { name: 'Product Overviews' }));

    expect(screen.getByRole('tab', { name: 'Product Overviews' }).getAttribute('aria-selected')).toBe(
      'true',
    );

    const productLinks = screen
      .getAllByRole('link')
      .filter((el) => el.getAttribute('href')?.startsWith('/website-cms/pegatto/product-pages/'));

    expect(productLinks.map((el) => el.getAttribute('href'))).toEqual([
      '/website-cms/pegatto/product-pages/education',
      '/website-cms/pegatto/product-pages/it',
      '/website-cms/pegatto/product-pages/retail',
      '/website-cms/pegatto/product-pages/real-estate',
      '/website-cms/pegatto/product-pages/people',
    ]);

    expect(screen.getByText('#1')).toBeTruthy();
    expect(screen.getByText('#2')).toBeTruthy();
    expect(screen.getByText('#3')).toBeTruthy();
    expect(screen.getByText('#4')).toBeTruthy();
    expect(screen.getByText('#5')).toBeTruthy();

    expect(screen.getByText('/industries/pegatto-education')).toBeTruthy();
    expect(screen.getByText('/industries/pegatto-it')).toBeTruthy();
    expect(screen.getByText('/industries/pegatto-retail')).toBeTruthy();
    expect(screen.getByText('/industries/pegatto-real-estate')).toBeTruthy();
    expect(screen.getByText('/products/pegatto-people')).toBeTruthy();
  });

  it('respects initialTab="product-pages" on initial mount', () => {
    vi.mocked(useGetPegattoProductPagesQuery).mockReturnValue(
      makeQueryResult(PRODUCT_PAGES_FIXTURE) as unknown as ReturnType<
        typeof useGetPegattoProductPagesQuery
      >,
    );

    render(<PegattoPagesHub initialTab="product-pages" />);

    expect(useGetPegattoPagesQuery).toHaveBeenCalledWith(undefined, { skip: true });
    expect(useGetPegattoProductPagesQuery).toHaveBeenCalledWith(undefined, { skip: false });
    expect(screen.getByRole('tab', { name: 'Product Overviews' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByText('Pegatto Education')).toBeTruthy();
  });

  it('renders 6 loading skeleton cards and error retry state calling refetch', () => {
    vi.mocked(useGetPegattoPagesQuery).mockReturnValue(
      makeQueryResult<PegattoPageSummary[]>(undefined, { isLoading: true }) as unknown as ReturnType<
        typeof useGetPegattoPagesQuery
      >,
    );

    const { container, rerender } = render(<PegattoPagesHub />);
    expect(container.querySelectorAll('[data-testid="pegatto-doc-skeleton-card"]')).toHaveLength(6);

    const refetch = vi.fn();
    vi.mocked(useGetPegattoPagesQuery).mockReturnValue(
      makeQueryResult<PegattoPageSummary[]>(undefined, {
        isLoading: false,
        isError: true,
        error: { status: 503, data: { detail: 'Pegatto CMS temporarily unavailable' } },
        refetch,
      }) as unknown as ReturnType<typeof useGetPegattoPagesQuery>,
    );

    rerender(<PegattoPagesHub />);

    expect(screen.getByText(/Pegatto CMS temporarily unavailable/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});

describe('mapFieldAcceptToPegattoAcceptTypes', () => {
  it('maps image -> image, video -> video, and any/undefined -> all', () => {
    expect(mapFieldAcceptToPegattoAcceptTypes('image')).toBe('image');
    expect(mapFieldAcceptToPegattoAcceptTypes('video')).toBe('video');
    expect(mapFieldAcceptToPegattoAcceptTypes('any')).toBe('all');
    expect(mapFieldAcceptToPegattoAcceptTypes(undefined)).toBe('all');
  });
});

describe('PegattoSchemaDocumentEditor', () => {
  const patchPageMock = vi.fn();
  const patchProductPageMock = vi.fn();
  const uploadMediaMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetPegattoSchemasQuery).mockReturnValue(
      makeQueryResult(MOCK_PEGATTO_SCHEMAS) as unknown as ReturnType<
        typeof useGetPegattoSchemasQuery
      >,
    );
    vi.mocked(useGetPegattoPageQuery).mockReturnValue(
      makeQueryResult<PegattoPageDetail>(undefined) as unknown as ReturnType<
        typeof useGetPegattoPageQuery
      >,
    );
    vi.mocked(useGetPegattoProductPageQuery).mockReturnValue(
      makeQueryResult<PegattoProductPageDetail>(undefined) as unknown as ReturnType<
        typeof useGetPegattoProductPageQuery
      >,
    );

    patchPageMock.mockReset();
    patchProductPageMock.mockReset();
    uploadMediaMock.mockReset();

    vi.mocked(usePatchPegattoPageMutation).mockReturnValue([
      patchPageMock,
      { isLoading: false } as unknown as ReturnType<typeof usePatchPegattoPageMutation>[1],
    ] as unknown as ReturnType<typeof usePatchPegattoPageMutation>);

    vi.mocked(usePatchPegattoProductPageMutation).mockReturnValue([
      patchProductPageMock,
      { isLoading: false } as unknown as ReturnType<typeof usePatchPegattoProductPageMutation>[1],
    ] as unknown as ReturnType<typeof usePatchPegattoProductPageMutation>);

    vi.mocked(useGetPegattoMediaListQuery).mockReturnValue(
      makeQueryResult({
        count: 0,
        next: null,
        previous: null,
        results: [],
      }) as unknown as ReturnType<typeof useGetPegattoMediaListQuery>,
    );
    vi.mocked(useGetPegattoCategoriesQuery).mockReturnValue(
      makeQueryResult([]) as unknown as ReturnType<typeof useGetPegattoCategoriesQuery>,
    );
    vi.mocked(useUploadPegattoMediaMutation).mockReturnValue([
      uploadMediaMock,
      { isLoading: false } as unknown as ReturnType<typeof useUploadPegattoMediaMutation>[1],
    ] as unknown as ReturnType<typeof useUploadPegattoMediaMutation>);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders site-settings tabs including SEO & Metadata without headerCta and uses Site Settings breadcrumb', () => {
    vi.mocked(useGetPegattoPageQuery).mockReturnValue(
      makeQueryResult(SITE_SETTINGS_DOC) as unknown as ReturnType<typeof useGetPegattoPageQuery>,
    );

    render(<PegattoSchemaDocumentEditor kind="page" slug="site-settings" />);

    expect(useGetPegattoPageQuery).toHaveBeenCalledWith('site-settings', { skip: false });
    expect(useGetPegattoProductPageQuery).toHaveBeenCalledWith('site-settings', { skip: true });

    const breadcrumbNav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(breadcrumbNav).getByText('Website CMS')).toBeTruthy();
    expect(within(breadcrumbNav).getByText('Pegatto Website')).toBeTruthy();
    expect(within(breadcrumbNav).getByText('Site Settings')).toBeTruthy();
    expect(within(breadcrumbNav).queryByText('Pages & Overviews')).toBeNull();

    // Global pages do not allow editing canonical title
    expect(screen.queryByLabelText(/Document title/i)).toBeNull();

    expect(screen.getByRole('tab', { name: 'Brand & Logo' })).toBeTruthy();
    const seoTab = screen.getByRole('tab', { name: 'SEO & Metadata' });
    expect(seoTab).toBeTruthy();
    expect(screen.queryByText(/headerCta/i)).toBeNull();
    expect(screen.queryByText(/Header CTA/i)).toBeNull();

    fireEvent.click(seoTab);
    expect((screen.getByLabelText(/Default Meta Title/i) as HTMLInputElement).value).toBe(
      'Pegatto | Connected Operations',
    );
  });

  it('passes acceptTypes="video", "image", and "all" to PegattoMediaPickerField based on schema field.accept', () => {
    vi.mocked(useGetPegattoPageQuery).mockReturnValue(
      makeQueryResult(HOME_PAGE_DOC) as unknown as ReturnType<typeof useGetPegattoPageQuery>,
    );

    render(
      <PegattoSchemaDocumentEditor
        kind="page"
        slug="home-page"
        backHref="/website-cms/pegatto/pages"
      />,
    );

    const pickerCalls = vi.mocked(PegattoMediaPickerField).mock.calls.map(([props]) => props);

    const videoField = pickerCalls.find((p) => p.label === 'Hero Video');
    const imageField = pickerCalls.find((p) => p.label === 'Hero Poster');
    const anyField = pickerCalls.find((p) => p.label === 'Showcase Asset');
    const omittedField = pickerCalls.find((p) => p.label === 'Fallback Media');

    expect(videoField).toMatchObject({
      label: 'Hero Video',
      description: 'MP4 or WebM loop',
      value: 51,
      media: HERO_VIDEO_REF,
      acceptTypes: 'video',
    });
    expect(imageField).toMatchObject({
      label: 'Hero Poster',
      value: 52,
      media: HERO_IMAGE_REF,
      acceptTypes: 'image',
    });
    expect(anyField).toMatchObject({
      label: 'Showcase Asset',
      value: null,
      media: null,
      acceptTypes: 'all',
    });
    expect(omittedField).toMatchObject({
      label: 'Fallback Media',
      value: null,
      media: null,
      acceptTypes: 'all',
    });
  });

  it('tracks dirty section edits, patches only dirty section via patchPegattoPage, and shows revalidation toast', async () => {
    vi.mocked(useGetPegattoPageQuery).mockReturnValue(
      makeQueryResult(HOME_PAGE_DOC) as unknown as ReturnType<typeof useGetPegattoPageQuery>,
    );

    const updatedDoc: PegattoPageDetail = {
      ...HOME_PAGE_DOC,
      content: {
        ...HOME_PAGE_DOC.content,
        hero: {
          ...(HOME_PAGE_DOC.content.hero as Record<string, unknown>),
          headline: 'One Platform for Every Operations Team',
        },
      },
      updated_at: '2026-12-01T12:00:00Z',
      revalidation: {
        triggered: true,
        tags: ['pegatto:page:home-page'],
        error: null,
      },
    };
    patchPageMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(updatedDoc),
    });

    render(
      <PegattoSchemaDocumentEditor
        kind="page"
        slug="home-page"
        backHref="/website-cms/pegatto/pages"
      />,
    );

    const saveBtn = screen.getByRole('button', { name: /Save Changes/i }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText(/Headline/i), {
      target: { value: 'One Platform for Every Operations Team' },
    });

    expect(screen.getByText('Unsaved changes')).toBeTruthy();
    expect(saveBtn.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(saveBtn);
    });

    expect(patchPageMock).toHaveBeenCalledTimes(1);
    expect(patchPageMock).toHaveBeenCalledWith({
      slug: 'home-page',
      body: {
        content: {
          hero: {
            headline: 'One Platform for Every Operations Team',
            heroVideo: 51,
            heroImage: 52,
            showcaseAny: null,
            fallbackMedia: null,
          },
        },
      },
    });

    // Untouched `cta` section must not be sent
    const sentBody = patchPageMock.mock.calls[0][0].body;
    expect('cta' in sentBody.content).toBe(false);

    await waitFor(() => {
      expect(saveBtn.disabled).toBe(true);
    });
    expect(toast.success).toHaveBeenCalledWith('Changes saved and website cache revalidated.');
  });

  it('surfaces 400 validation errors on matching fields, shows tab error badge, and switches to error tab', async () => {
    vi.mocked(useGetPegattoPageQuery).mockReturnValue(
      makeQueryResult(HOME_PAGE_DOC) as unknown as ReturnType<typeof useGetPegattoPageQuery>,
    );

    patchPageMock.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue({
        status: 400,
        data: {
          content: {
            'cta.heading': ['CTA heading must be at most 80 characters.'],
          },
        },
      }),
    });

    render(<PegattoSchemaDocumentEditor kind="page" slug="home-page" />);

    fireEvent.change(screen.getByLabelText(/Headline/i), {
      target: { value: 'Edited Headline' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    const ctaTab = screen.getByRole('tab', { name: /Call to Action/i });
    expect(ctaTab.getAttribute('aria-selected')).toBe('true');

    const errorBadge = within(ctaTab).getByText('1');
    expect(errorBadge.className).toContain('bg-destructive');
    expect(errorBadge.className).toContain('text-destructive-foreground');

    expect(screen.getByText('CTA heading must be at most 80 characters.')).toBeTruthy();
    expect(toast.error).toHaveBeenCalledWith('Please fix the highlighted validation errors.');
  });

  it('supports kind="product-page" (slug="education") with editable title, Product Overviews breadcrumb, and patchPegattoProductPage', async () => {
    vi.mocked(useGetPegattoProductPageQuery).mockReturnValue(
      makeQueryResult(EDUCATION_PRODUCT_DOC) as unknown as ReturnType<
        typeof useGetPegattoProductPageQuery
      >,
    );

    patchProductPageMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        ...EDUCATION_PRODUCT_DOC,
        title: 'Pegatto Education Suite',
        updated_at: '2026-12-04T09:00:00Z',
        revalidation: {
          triggered: true,
          tags: ['pegatto:product-page:education'],
          error: null,
        },
      }),
    });

    render(<PegattoSchemaDocumentEditor kind="product-page" slug="education" />);

    expect(useGetPegattoProductPageQuery).toHaveBeenCalledWith('education', { skip: false });
    expect(useGetPegattoPageQuery).toHaveBeenCalledWith('education', { skip: true });

    const breadcrumbNav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(
      within(breadcrumbNav)
        .getByRole('link', { name: 'Product Overviews' })
        .getAttribute('href'),
    ).toBe('/website-cms/pegatto/product-pages');

    const titleInput = screen.getByLabelText(/Document title/i) as HTMLInputElement;
    expect(titleInput.value).toBe('Pegatto Education');

    fireEvent.change(titleInput, { target: { value: 'Pegatto Education Suite' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    expect(patchProductPageMock).toHaveBeenCalledTimes(1);
    expect(patchProductPageMock).toHaveBeenCalledWith({
      slug: 'education',
      body: {
        title: 'Pegatto Education Suite',
      },
    });
    expect(patchPageMock).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith('Changes saved and website cache revalidated.');
  });
});
