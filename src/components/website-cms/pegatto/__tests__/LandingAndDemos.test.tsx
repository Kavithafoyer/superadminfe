import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type PegattoLandingPage,
  type PegattoMediaItem,
  type PegattoProductDemo,
  type PegattoTag,
  useCreatePegattoLandingPageMutation,
  useCreatePegattoProductDemoMutation,
  useCreatePegattoTagMutation,
  useDeletePegattoLandingPageMutation,
  useDeletePegattoProductDemoMutation,
  useGetPegattoCategoriesQuery,
  useGetPegattoLandingPageQuery,
  useGetPegattoLandingPagesQuery,
  useGetPegattoMediaListQuery,
  useGetPegattoProductDemosQuery,
  useGetPegattoTagsQuery,
  useUpdatePegattoLandingPageMutation,
  useUpdatePegattoProductDemoMutation,
  useUploadPegattoMediaMutation,
} from '@/service/api/pegattoCmsApi';
import { LandingDemosHub } from '../landing-pages/LandingDemosHub';
import { LandingPagesListTab } from '../landing-pages/LandingPagesListTab';
import { LandingPageEditorScreen } from '../landing-pages/LandingPageEditorScreen';
import { ProductDemosTab } from '../landing-pages/ProductDemosTab';

const routerPushMock = vi.fn();
const routerReplaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    replace: routerReplaceMock,
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/website-cms/pegatto/landing-pages',
  useSearchParams: () => new URLSearchParams(),
}));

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
    useGetPegattoLandingPagesQuery: vi.fn(),
    useGetPegattoLandingPageQuery: vi.fn(),
    useCreatePegattoLandingPageMutation: vi.fn(),
    useUpdatePegattoLandingPageMutation: vi.fn(),
    useDeletePegattoLandingPageMutation: vi.fn(),
    useGetPegattoProductDemosQuery: vi.fn(),
    useCreatePegattoProductDemoMutation: vi.fn(),
    useUpdatePegattoProductDemoMutation: vi.fn(),
    useDeletePegattoProductDemoMutation: vi.fn(),
    useGetPegattoTagsQuery: vi.fn(),
    useCreatePegattoTagMutation: vi.fn(),
    useGetPegattoCategoriesQuery: vi.fn(),
    useGetPegattoMediaListQuery: vi.fn(),
    useUploadPegattoMediaMutation: vi.fn(),
  };
});

const SAMPLE_TAGS: PegattoTag[] = [
  {
    id: 10,
    name: '#education',
    slug: 'education',
    legacy_payload_id: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
];

const SAMPLE_VIDEO_MEDIA: PegattoMediaItem = {
  id: 201,
  alt: 'Pegatto Education demo walkthrough',
  caption: '',
  notes: '',
  category: null,
  filename: 'education-walkthrough.mp4',
  r2_key: 'pegatto/education-walkthrough.mp4',
  url: 'https://cdn.pegatto.test/education-walkthrough.mp4',
  mime_type: 'video/mp4',
  resource_type: 'video',
  filesize: 12_500_000,
  width: 1920,
  height: 1080,
  legacy_cloudinary_url: '',
  legacy_payload_id: null,
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

const SAMPLE_THUMB_MEDIA: PegattoMediaItem = {
  id: 202,
  alt: 'Custom demo thumbnail',
  caption: '',
  notes: '',
  category: null,
  filename: 'demo-thumb.webp',
  r2_key: 'pegatto/demo-thumb.webp',
  url: 'https://cdn.pegatto.test/demo-thumb.webp',
  mime_type: 'image/webp',
  resource_type: 'image',
  filesize: 64_000,
  width: 1280,
  height: 720,
  legacy_cloudinary_url: '',
  legacy_payload_id: null,
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

const SAMPLE_PUBLISHED_LANDING_PAGE: PegattoLandingPage = {
  id: 12,
  title: 'Pegatto Education ERP',
  slug: 'pegatto-education-erp',
  industry: 'pegatto-education',
  tags: [10],
  status: 'published',
  hero_h1: 'Modernize Campus Operations',
  hero_tagline: 'Unified ERP for Schools',
  hero_description: 'Automate admissions, attendance, fee collection, and grading.',
  hero_image: 202,
  primary_cta_text: 'Book a Demo',
  primary_cta_href: '/contact',
  secondary_cta_text: 'Watch Video',
  secondary_cta_href: '#demo',
  problem_h2: 'Fragmented Spreadsheets Slow Teams Down',
  problem_paragraphs: [
    { text: 'Admissions data lives in disconnected sheets.' },
    { text: 'Fee reconciliation takes days every term.' },
  ],
  problem_pull_out: '60% of school admin time goes to duplicate data entry.',
  inside_h2: 'Everything Inside Pegatto Education',
  inside_intro: 'Built around daily academic and finance workflows.',
  inside_image: null,
  modules: [
    { name: 'Admissions', description: 'Online inquiries and enrollment' },
    { name: 'Fee Billing', description: 'Automated invoices and reminders' },
    { name: 'Attendance', description: 'Daily roll call and parent alerts' },
    { name: 'Gradebook', description: 'Report cards and assessments' },
  ],
  roles_h2: 'Built for Every User',
  roles_image: null,
  roles: [
    { role: 'Principal', description: 'Campus-wide KPI dashboards' },
    { role: 'Teacher', description: 'Fast attendance and grading' },
    { role: 'Parent', description: 'Real-time fee and progress portal' },
  ],
  faq_h2: 'Frequently Asked Questions',
  faq_items: [
    { question: 'How fast is onboarding?', answer: 'Under 2 weeks.' },
    { question: 'Can we import CSVs?', answer: 'Yes, guided importers are included.' },
    { question: 'Is support included?', answer: '24/7 onboarding and priority support.' },
  ],
  cta_h2: 'Ready to Transform Your Campus?',
  cta_description: 'Schedule a tailored walkthrough with our education specialists.',
  cta_button_text: 'Request Demo',
  cta_button_href: '/contact',
  cta_reassurance: 'No long-term lock-in',
  primary_keyword: 'school erp',
  secondary_keywords: 'campus software, fee billing',
  canonical_url: 'https://pegatto.com/education',
  meta_title: 'Pegatto Education ERP',
  meta_description: 'Modern campus management platform.',
  meta_image: null,
  resolved_media: {
    '202': {
      id: 202,
      url: 'https://cdn.pegatto.test/demo-thumb.webp',
      alt: 'Custom demo thumbnail',
      filename: 'demo-thumb.webp',
      mime_type: 'image/webp',
      resource_type: 'image',
      filesize: 64_000,
      width: 1280,
      height: 720,
    },
  },
  tag_summaries: [{ id: 10, name: '#education', slug: 'education' }],
  legacy_payload_id: null,
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-08T09:00:00Z',
};

const SAMPLE_DRAFT_LANDING_PAGE: PegattoLandingPage = {
  ...SAMPLE_PUBLISHED_LANDING_PAGE,
  id: 13,
  title: 'Pegatto People HR Draft',
  slug: 'pegatto-people-hr-draft',
  industry: 'pegatto-people',
  status: 'draft',
  hero_h1: 'People Operations Reimagined',
};

const SAMPLE_DEMOS: PegattoProductDemo[] = [
  {
    id: 31,
    title: 'Education Suite Overview',
    slug: 'education-suite-overview',
    product: 'education',
    video: 201,
    custom_thumbnail: 202,
    thumbnail_url: 'https://cdn.pegatto.test/demo-thumb.webp',
    resolved_media: {
      '201': {
        id: 201,
        url: 'https://cdn.pegatto.test/education-walkthrough.mp4',
        alt: 'Pegatto Education demo walkthrough',
        filename: 'education-walkthrough.mp4',
        mime_type: 'video/mp4',
        resource_type: 'video',
        filesize: 12_500_000,
        width: 1920,
        height: 1080,
      },
      '202': {
        id: 202,
        url: 'https://cdn.pegatto.test/demo-thumb.webp',
        alt: 'Custom demo thumbnail',
        filename: 'demo-thumb.webp',
        mime_type: 'image/webp',
        resource_type: 'image',
        filesize: 64_000,
        width: 1280,
        height: 720,
      },
    },
    legacy_payload_id: null,
    created_by: 1,
    updated_by: 1,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-07T14:00:00Z',
  },
];

describe('Pegatto Landing Pages & Product Demos Module', () => {
  const createLandingPageMock = vi.fn();
  const updateLandingPageMock = vi.fn();
  const deleteLandingPageMock = vi.fn();
  const createDemoMock = vi.fn();
  const updateDemoMock = vi.fn();
  const deleteDemoMock = vi.fn();
  const createTagMock = vi.fn();
  const uploadMediaMock = vi.fn();

  beforeEach(() => {
    routerPushMock.mockReset();
    routerReplaceMock.mockReset();

    vi.mocked(useGetPegattoLandingPagesQuery).mockReturnValue({
      data: {
        count: 2,
        next: null,
        previous: null,
        results: [SAMPLE_PUBLISHED_LANDING_PAGE, SAMPLE_DRAFT_LANDING_PAGE],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoLandingPagesQuery>);

    vi.mocked(useGetPegattoLandingPageQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoLandingPageQuery>);

    vi.mocked(useGetPegattoProductDemosQuery).mockReturnValue({
      data: SAMPLE_DEMOS,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoProductDemosQuery>);

    vi.mocked(useGetPegattoTagsQuery).mockReturnValue({
      data: SAMPLE_TAGS,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoTagsQuery>);

    vi.mocked(useGetPegattoCategoriesQuery).mockReturnValue({
      data: [],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoCategoriesQuery>);

    vi.mocked(useGetPegattoMediaListQuery).mockImplementation((params) => {
      const typeFilter = params && typeof params === 'object' ? params.resource_type : '';
      const results =
        typeFilter === 'video'
          ? [SAMPLE_VIDEO_MEDIA]
          : typeFilter === 'image'
            ? [SAMPLE_THUMB_MEDIA]
            : [SAMPLE_VIDEO_MEDIA, SAMPLE_THUMB_MEDIA];
      return {
        data: {
          count: results.length,
          next: null,
          previous: null,
          results,
        },
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useGetPegattoMediaListQuery>;
    });

    createLandingPageMock.mockReset();
    updateLandingPageMock.mockReset();
    deleteLandingPageMock.mockReset();
    createDemoMock.mockReset();
    updateDemoMock.mockReset();
    deleteDemoMock.mockReset();
    createTagMock.mockReset();
    uploadMediaMock.mockReset();

    vi.mocked(useCreatePegattoLandingPageMutation).mockReturnValue([
      createLandingPageMock,
      { isLoading: false } as unknown as ReturnType<typeof useCreatePegattoLandingPageMutation>[1],
    ]);
    vi.mocked(useUpdatePegattoLandingPageMutation).mockReturnValue([
      updateLandingPageMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdatePegattoLandingPageMutation>[1],
    ]);
    vi.mocked(useDeletePegattoLandingPageMutation).mockReturnValue([
      deleteLandingPageMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeletePegattoLandingPageMutation>[1],
    ]);
    vi.mocked(useCreatePegattoProductDemoMutation).mockReturnValue([
      createDemoMock,
      { isLoading: false } as unknown as ReturnType<typeof useCreatePegattoProductDemoMutation>[1],
    ]);
    vi.mocked(useUpdatePegattoProductDemoMutation).mockReturnValue([
      updateDemoMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdatePegattoProductDemoMutation>[1],
    ]);
    vi.mocked(useDeletePegattoProductDemoMutation).mockReturnValue([
      deleteDemoMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeletePegattoProductDemoMutation>[1],
    ]);
    vi.mocked(useCreatePegattoTagMutation).mockReturnValue([
      createTagMock,
      { isLoading: false } as unknown as ReturnType<typeof useCreatePegattoTagMutation>[1],
    ]);
    vi.mocked(useUploadPegattoMediaMutation).mockReturnValue([
      uploadMediaMock,
      { isLoading: false } as unknown as ReturnType<typeof useUploadPegattoMediaMutation>[1],
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('LandingDemosHub renders header, breadcrumbs, and switches between Landing Pages and Product Demos tabs', () => {
    render(<LandingDemosHub />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Landing Pages & Demos' }),
    ).toBeTruthy();
    expect(screen.getByText('Website CMS')).toBeTruthy();
    expect(screen.getByText('Pegatto Website')).toBeTruthy();
    expect(screen.getByText('Pegatto Education ERP')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Product Demos' }));
    expect(screen.getByText('Education Suite Overview')).toBeTruthy();
    expect(screen.getByRole('button', { name: /new product demo/i })).toBeTruthy();
  });

  it('LandingPagesListTab filters by industry pills, status pills, search, and confirms delete', async () => {
    deleteLandingPageMock.mockReturnValue({
      unwrap: () => Promise.resolve(),
    });

    render(<LandingPagesListTab />);

    expect(screen.getByText('Pegatto Education ERP')).toBeTruthy();
    expect(screen.getByText('Pegatto People HR Draft')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /new landing page/i }).getAttribute('href'),
    ).toBe('/website-cms/pegatto/landing-pages/new');

    fireEvent.click(screen.getByRole('button', { name: 'Pegatto People' }));
    fireEvent.click(screen.getByRole('button', { name: 'Published' }));
    fireEvent.change(screen.getByLabelText(/search landing pages/i), {
      target: { value: 'HR' },
    });

    expect(useGetPegattoLandingPagesQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 20,
        industry: 'pegatto-people',
        status: 'published',
        search: 'HR',
      }),
    );

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    fireEvent.click(deleteButtons[0]);

    const confirmDelete = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmDelete);
    });

    expect(deleteLandingPageMock).toHaveBeenCalledWith(12);
    expect(toast.success).toHaveBeenCalled();
  });

  it('LandingPagesListTab steps back to page 1 after deleting the sole item on page 2', async () => {
    vi.mocked(useGetPegattoLandingPagesQuery).mockImplementation((params) => {
      const currentPage = params && typeof params === 'object' ? params.page ?? 1 : 1;
      return {
        data: {
          count: 21,
          next: currentPage === 1 ? '?page=2' : null,
          previous: currentPage === 2 ? '?page=1' : null,
          results:
            currentPage === 2
              ? [SAMPLE_DRAFT_LANDING_PAGE]
              : [SAMPLE_PUBLISHED_LANDING_PAGE],
        },
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useGetPegattoLandingPagesQuery>;
    });
    deleteLandingPageMock.mockReturnValue({
      unwrap: () => Promise.resolve(),
    });

    render(<LandingPagesListTab />);

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(useGetPegattoLandingPagesQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    fireEvent.click(deleteButtons[0]);
    const confirmDelete = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmDelete);
    });

    expect(useGetPegattoLandingPagesQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it('LandingPageEditorScreen switches across all 7 tabs and renders PegattoCharCounter limits', () => {
    render(<LandingPageEditorScreen />);

    // Top identity strip Title counter (max 60)
    expect(screen.getByText('0 / 60')).toBeTruthy();

    // 1. Hero tab active by default
    expect(screen.getByRole('tab', { name: /hero/i }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByLabelText(/hero h1/i)).toBeTruthy();
    expect(screen.getByText('0 / 140')).toBeTruthy();
    expect(screen.getByText('0 / 600')).toBeTruthy();

    // 2. The Problem
    fireEvent.click(screen.getByRole('tab', { name: /the problem/i }));
    expect(screen.getByLabelText(/problem heading/i)).toBeTruthy();
    expect(screen.getByText('0 / 350')).toBeTruthy();

    // 3. What Is Inside
    fireEvent.click(screen.getByRole('tab', { name: /what is inside/i }));
    expect(screen.getByLabelText(/inside heading/i)).toBeTruthy();
    expect(screen.getByText('0 / 600')).toBeTruthy();

    // 4. Built for Every User
    fireEvent.click(screen.getByRole('tab', { name: /built for every user/i }));
    expect(screen.getByLabelText(/roles heading/i)).toBeTruthy();
    expect(screen.getByText('0 / 120')).toBeTruthy();

    // 5. FAQ
    fireEvent.click(screen.getByRole('tab', { name: /faq/i }));
    expect(screen.getByLabelText(/faq heading/i)).toBeTruthy();

    // 6. Final CTA
    fireEvent.click(screen.getByRole('tab', { name: /final cta/i }));
    expect(screen.getByLabelText(/cta heading/i)).toBeTruthy();
    expect(screen.getByText('0 / 400')).toBeTruthy();

    // 7. SEO
    fireEvent.click(screen.getByRole('tab', { name: /seo/i }));
    expect(screen.getByLabelText(/primary keyword/i)).toBeTruthy();
    expect(screen.getByText('0 / 100')).toBeTruthy();
    expect(screen.getByText('0 / 300')).toBeTruthy();
    expect(screen.getByText('0 / 255')).toBeTruthy();
    expect(screen.getByText('0 / 320')).toBeTruthy();
  });

  it('LandingPageEditorScreen adds, reorders (Move Up/Move Down), collapses, and removes repeatable items', async () => {
    createLandingPageMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_DRAFT_LANDING_PAGE,
          id: 77,
          revalidation: { triggered: true, tags: ['landing'], error: null },
        }),
    });

    render(<LandingPageEditorScreen />);

    // Title auto-slugs until manually edited
    const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/^slug/i) as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: 'Pegatto Retail Suite' } });
    expect(slugInput.value).toBe('pegatto-retail-suite');
    expect(screen.getByText('20 / 60')).toBeTruthy();

    // Switch to What Is Inside tab -> add 2 modules, reorder, collapse, remove
    fireEvent.click(screen.getByRole('tab', { name: /what is inside/i }));
    const addModuleBtn = screen.getByRole('button', { name: /add module/i });
    fireEvent.click(addModuleBtn);
    fireEvent.click(addModuleBtn);

    const nameInputs = screen.getAllByLabelText(/module name/i) as HTMLInputElement[];
    expect(nameInputs).toHaveLength(2);
    fireEvent.change(nameInputs[0], { target: { value: 'Inventory' } });
    fireEvent.change(nameInputs[1], { target: { value: 'POS Billing' } });

    // Move second module up -> POS Billing becomes first
    fireEvent.click(screen.getByRole('button', { name: /move module 2 up/i }));
    const reorderedInputs = screen.getAllByLabelText(/module name/i) as HTMLInputElement[];
    expect(reorderedInputs[0].value).toBe('POS Billing');
    expect(reorderedInputs[1].value).toBe('Inventory');

    // Move first module down -> back to Inventory first
    fireEvent.click(screen.getByRole('button', { name: /move module 1 down/i }));
    const movedDownInputs = screen.getAllByLabelText(/module name/i) as HTMLInputElement[];
    expect(movedDownInputs[0].value).toBe('Inventory');

    // Collapse module 1 -> its inputs hide
    fireEvent.click(screen.getByRole('button', { name: /collapse module 1/i }));
    expect(screen.getAllByLabelText(/module name/i)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /expand module 1/i }));
    expect(screen.getAllByLabelText(/module name/i)).toHaveLength(2);

    // Remove module 2 -> only Inventory remains
    fireEvent.click(screen.getByRole('button', { name: /remove module 2/i }));
    const remainingInputs = screen.getAllByLabelText(/module name/i) as HTMLInputElement[];
    expect(remainingInputs).toHaveLength(1);
    expect(remainingInputs[0].value).toBe('Inventory');

    // Repeat quick add/remove check on The Problem, Built for Every User, and FAQ
    fireEvent.click(screen.getByRole('tab', { name: /the problem/i }));
    fireEvent.click(screen.getByRole('button', { name: /add paragraph/i }));
    fireEvent.change(screen.getByLabelText(/paragraph text/i), {
      target: { value: 'Manual inventory counts fail daily.' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /built for every user/i }));
    fireEvent.click(screen.getByRole('button', { name: /add role/i }));
    fireEvent.change(screen.getByLabelText(/role title/i), {
      target: { value: 'Store Manager' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /faq/i }));
    fireEvent.click(screen.getByRole('button', { name: /add faq/i }));
    fireEvent.change(screen.getByLabelText(/question/i), {
      target: { value: 'Does it work offline?' },
    });

    // Save Draft
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    });

    expect(createLandingPageMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Pegatto Retail Suite',
        slug: 'pegatto-retail-suite',
        status: 'draft',
        problem_paragraphs: [{ text: 'Manual inventory counts fail daily.' }],
        modules: [{ name: 'Inventory', description: '' }],
        roles: [{ role: 'Store Manager', description: '' }],
        faq_items: [{ question: 'Does it work offline?', answer: '' }],
      }),
    );
    expect(routerReplaceMock).toHaveBeenCalledWith('/website-cms/pegatto/landing-pages/77');
    expect(toast.success).toHaveBeenCalledWith(expect.stringMatching(/revalidated/i));
  });

  it('LandingPageEditorScreen handles published Unpublish confirmation and Update, plus 400 error auto-tab-switch', async () => {
    vi.mocked(useGetPegattoLandingPageQuery).mockReturnValue({
      data: SAMPLE_PUBLISHED_LANDING_PAGE,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoLandingPageQuery>);

    updateLandingPageMock.mockReturnValueOnce({
      unwrap: () =>
        Promise.reject({
          status: 400,
          data: {
            modules: ['modules must contain between 4 and 8 items to publish.'],
            meta_title: ['Ensure this field has no more than 120 characters.'],
          },
        }),
    });

    render(<LandingPageEditorScreen landingPageId={12} />);

    expect(screen.getByRole('button', { name: /^unpublish$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^update$/i })).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^update$/i }));
    });

    // Auto-switches to first tab with 400 error ('What Is Inside' comes before 'SEO')
    expect(
      screen.getByRole('tab', { name: /what is inside/i }).getAttribute('aria-selected'),
    ).toBe('true');
    const alerts = await screen.findAllByRole('alert');
    expect(
      alerts.some((el) =>
        el.textContent?.includes('modules must contain between 4 and 8 items to publish.'),
      ),
    ).toBe(true);

    // Non-400 error (e.g. 500) must NOT map into fieldErrors or auto-switch tabs
    updateLandingPageMock.mockReturnValueOnce({
      unwrap: () =>
        Promise.reject({
          status: 500,
          data: {
            detail: 'Internal Server Error',
            hero_h1: 'Should not map as 400 field error',
          },
        }),
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^update$/i }));
    });
    expect(screen.queryByText('Should not map as 400 field error')).toBeNull();
    expect(
      screen.getByRole('tab', { name: /hero/i }).getAttribute('aria-selected'),
    ).toBe('false');
    expect(toast.error).toHaveBeenCalledWith('Internal Server Error');

    // Unpublish opens confirmation dialog BEFORE calling mutation
    updateLandingPageMock.mockReturnValueOnce({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_PUBLISHED_LANDING_PAGE,
          status: 'draft',
        }),
    });

    const callCountBeforeUnpublish = updateLandingPageMock.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /^unpublish$/i }));
    expect(updateLandingPageMock).toHaveBeenCalledTimes(callCountBeforeUnpublish);

    const confirmUnpublish = await screen.findByRole('button', {
      name: /confirm unpublish/i,
    });
    await act(async () => {
      fireEvent.click(confirmUnpublish);
    });

    expect(updateLandingPageMock).toHaveBeenLastCalledWith({
      id: 12,
      body: expect.objectContaining({
        status: 'draft',
      }),
    });
  });

  it('ProductDemosTab creates a demo with video + optional custom_thumbnail (Option B) and confirms delete', async () => {
    createDemoMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_DEMOS[0],
          id: 55,
          title: 'IT Ticketing Demo',
          slug: 'it-ticketing-demo',
          revalidation: { triggered: true, tags: ['demos'], error: null },
        }),
    });
    deleteDemoMock.mockReturnValue({
      unwrap: () => Promise.resolve(),
    });

    render(<ProductDemosTab />);

    expect(screen.getByText('Education Suite Overview')).toBeTruthy();
    expect(screen.getByText('education-walkthrough.mp4')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /new product demo/i }));

    const titleInput = await screen.findByLabelText(/^title/i);
    fireEvent.change(titleInput, { target: { value: 'IT Ticketing Demo' } });
    expect((screen.getByLabelText(/^slug/i) as HTMLInputElement).value).toBe(
      'it-ticketing-demo',
    );

    // Select required video + optional custom thumbnail via PegattoMediaPickerField
    const pickerButtons = screen.getAllByRole('button', { name: /choose \/ upload/i });
    fireEvent.click(pickerButtons[0]);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Select education-walkthrough.mp4' }),
    );

    fireEvent.click(pickerButtons[1]);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Select demo-thumb.webp' }),
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save demo/i }));
    });

    expect(createDemoMock).toHaveBeenCalledWith({
      title: 'IT Ticketing Demo',
      slug: 'it-ticketing-demo',
      product: 'education',
      video: 201,
      custom_thumbnail: 202,
    });
    expect(toast.success).toHaveBeenCalledWith(expect.stringMatching(/revalidated/i));

    // Delete confirmation
    fireEvent.click(
      screen.getByRole('button', { name: /delete education suite overview/i }),
    );
    const confirmDelete = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmDelete);
    });

    expect(deleteDemoMock).toHaveBeenCalledWith(31);
  });
});
