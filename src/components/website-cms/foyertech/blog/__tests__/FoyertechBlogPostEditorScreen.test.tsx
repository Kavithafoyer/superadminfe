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
  type CmsMediaItem,
  type FoyertechBlogAuthor,
  type FoyertechBlogCategory,
  type FoyertechBlogPost,
  type FoyertechBlogTag,
  useCreateFoyertechBlogPostMutation,
  useCreateFoyertechBlogTagMutation,
  useDeleteFoyertechBlogPostMutation,
  useGetFoyertechBlogAuthorsQuery,
  useGetFoyertechBlogCategoriesQuery,
  useGetFoyertechBlogPostQuery,
  useGetFoyertechBlogTagsQuery,
  useGetFoyertechMediaListQuery,
  useUpdateFoyertechBlogPostMutation,
  useUploadFoyertechMediaMutation,
} from '@/service/api/foyertechCmsApi';
import { FoyertechBlogPostEditorScreen } from '../FoyertechBlogPostEditorScreen';

const routerPushMock = vi.fn();
const routerReplaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    replace: routerReplaceMock,
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/website-cms/foyertech/blog/posts/new',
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

vi.mock('@/service/api/foyertechCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/foyertechCmsApi')>();
  return {
    ...actual,
    useGetFoyertechBlogPostQuery: vi.fn(),
    useCreateFoyertechBlogPostMutation: vi.fn(),
    useUpdateFoyertechBlogPostMutation: vi.fn(),
    useDeleteFoyertechBlogPostMutation: vi.fn(),
    useGetFoyertechBlogCategoriesQuery: vi.fn(),
    useGetFoyertechBlogAuthorsQuery: vi.fn(),
    useGetFoyertechBlogTagsQuery: vi.fn(),
    useCreateFoyertechBlogTagMutation: vi.fn(),
    useGetFoyertechMediaListQuery: vi.fn(),
    useUploadFoyertechMediaMutation: vi.fn(),
  };
});

const SAMPLE_CATEGORIES: FoyertechBlogCategory[] = [
  {
    id: 1,
    name: 'AI Engineering',
    slug: 'ai-engineering',
    description: 'Applied AI architectures',
    display_order: 1,
    post_count: 4,
    updated_by: 1,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-02T10:00:00Z',
  },
];

const SAMPLE_AUTHORS: FoyertechBlogAuthor[] = [
  {
    id: 7,
    name: 'Elena Rostova',
    slug: 'elena-rostova',
    email: 'elena@foyertech.com',
    role: 'editor',
    job_title: 'Principal AI Architect',
    credentials: 'Ph.D. Computer Science',
    avatar: null,
    resolved_avatar: null,
    bio: 'Leads enterprise AI architecture.',
    linkedin: '',
    post_count: 3,
    created_by: 1,
    updated_by: 1,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-02T10:00:00Z',
  },
];

const SAMPLE_TAGS: FoyertechBlogTag[] = [
  {
    id: 10,
    name: 'AI Automation',
    slug: 'ai-automation',
    updated_by: 1,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-02T10:00:00Z',
  },
];

const SAMPLE_MEDIA_ITEM: CmsMediaItem = {
  id: 55,
  alt: 'Enterprise architecture diagram',
  filename: 'architecture-diagram.webp',
  r2_key: 'foyertech/architecture-diagram.webp',
  url: 'https://cdn.foyertech.test/architecture-diagram.webp',
  mime_type: 'image/webp',
  filesize: 120_000,
  width: 1200,
  height: 630,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

const SAMPLE_POST: FoyertechBlogPost = {
  id: 42,
  title: 'Enterprise AI Workflow Guide',
  subtitle: 'Deploying production LLM pipelines safely',
  slug: 'enterprise-ai-workflow-guide',
  featured_image: 55,
  excerpt: 'Practical guide to reliable enterprise AI agents.',
  content_html: '<h2>Architecture</h2><p>Enterprise AI pipelines require strict evaluation.</p>',
  word_count: 7,
  read_time: '6 min read',
  category: 1,
  tags: [10],
  author: 7,
  related_services: ['ai-automation', 'software-testing'],
  related_products: ['pegatto-crm'],
  faq_items: [
    { question: 'How fast can teams deploy?', answer: 'Most teams ship in 4 weeks.' },
  ],
  cta: {
    eyebrow: 'Talk to us',
    heading: 'Start automating',
    description: 'Schedule a workshop.',
    buttonText: 'Contact Sales',
    buttonHref: '/contact',
  },
  status: 'published',
  published_at: '2026-12-10T09:30:00Z',
  featured: true,
  primary_keyword: 'enterprise ai workflow',
  secondary_keywords: 'llm pipelines, automation',
  canonical_url: 'https://foyertech.com/blog/enterprise-ai-workflow-guide',
  meta_title: 'Enterprise AI Workflow Guide | Foyertech',
  meta_description: 'Deploying production LLM pipelines safely across enterprise teams.',
  meta_image: 56,
  resolved_media: {
    featured_image: {
      id: 55,
      url: 'https://cdn.foyertech.test/architecture-diagram.webp',
      alt: 'Enterprise architecture diagram',
      filename: 'architecture-diagram.webp',
      mimeType: 'image/webp',
      filesize: 120_000,
      width: 1200,
      height: 630,
    },
    meta_image: {
      id: 56,
      url: 'https://cdn.foyertech.test/og-card.webp',
      alt: 'OG social card',
      filename: 'og-card.webp',
      mimeType: 'image/webp',
      filesize: 92_000,
      width: 1200,
      height: 630,
    },
  },
  category_summary: { id: 1, name: 'AI Engineering', slug: 'ai-engineering' },
  author_summary: {
    id: 7,
    name: 'Elena Rostova',
    slug: 'elena-rostova',
    job_title: 'Principal AI Architect',
    credentials: 'Ph.D. Computer Science',
    avatar_url: null,
  },
  tag_summaries: [{ id: 10, name: 'AI Automation', slug: 'ai-automation' }],
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-09T10:00:00Z',
  updated_at: '2026-12-10T09:30:00Z',
};

function installDomPolyfills() {
  if (typeof window !== 'undefined' && !window.PointerEvent) {
    window.PointerEvent = window.MouseEvent as typeof PointerEvent;
  }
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
}

describe('FoyertechBlogPostEditorScreen', () => {
  const createPostMock = vi.fn();
  const updatePostMock = vi.fn();
  const deletePostMock = vi.fn();
  const refetchPostMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    installDomPolyfills();

    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: refetchPostMock,
    } as never);
    vi.mocked(useCreateFoyertechBlogPostMutation).mockReturnValue([
      createPostMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useUpdateFoyertechBlogPostMutation).mockReturnValue([
      updatePostMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useDeleteFoyertechBlogPostMutation).mockReturnValue([
      deletePostMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useGetFoyertechBlogCategoriesQuery).mockReturnValue({
      data: SAMPLE_CATEGORIES,
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);
    vi.mocked(useGetFoyertechBlogAuthorsQuery).mockReturnValue({
      data: SAMPLE_AUTHORS,
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);
    vi.mocked(useGetFoyertechBlogTagsQuery).mockReturnValue({
      data: SAMPLE_TAGS,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);
    vi.mocked(useCreateFoyertechBlogTagMutation).mockReturnValue([
      vi.fn(),
      { isLoading: false },
    ] as never);

    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue({
      data: {
        count: 1,
        next: null,
        previous: null,
        results: [SAMPLE_MEDIA_ITEM],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);
    vi.mocked(useUploadFoyertechMediaMutation).mockReturnValue([
      vi.fn(),
      { isLoading: false },
    ] as never);
  });

  afterEach(() => {
    cleanup();
  });

  it('hydrates edit mode asynchronously from loading state without empty-overwrite race and supports View on Site + Delete', async () => {
    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
      isFetching: true,
      isError: false,
      error: undefined,
      refetch: refetchPostMock,
    } as never);

    const { rerender } = render(
      <FoyertechBlogPostEditorScreen mode="edit" postId={42} />,
    );

    expect(screen.getByLabelText(/loading article editor/i)).toBeTruthy();

    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: SAMPLE_POST,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: refetchPostMock,
    } as never);

    rerender(<FoyertechBlogPostEditorScreen mode="edit" postId={42} />);

    // Content tab fields + TipTap HTML hydrated cleanly
    expect((screen.getByLabelText(/^title/i) as HTMLInputElement).value).toBe(
      'Enterprise AI Workflow Guide',
    );
    expect((screen.getByLabelText(/^subtitle/i) as HTMLInputElement).value).toBe(
      'Deploying production LLM pipelines safely',
    );
    expect((screen.getByLabelText(/^slug/i) as HTMLInputElement).value).toBe(
      'enterprise-ai-workflow-guide',
    );
    expect((screen.getByLabelText(/^excerpt/i) as HTMLTextAreaElement).value).toBe(
      'Practical guide to reliable enterprise AI agents.',
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'Architecture' })).toBeTruthy();
      expect(
        screen.getByText('Enterprise AI pipelines require strict evaluation.'),
      ).toBeTruthy();
    });

    // FAQ hydrated
    expect((screen.getByDisplayValue('How fast can teams deploy?') as HTMLInputElement)).toBeTruthy();
    expect((screen.getByDisplayValue('Most teams ship in 4 weeks.') as HTMLTextAreaElement)).toBeTruthy();

    // Header breadcrumbs, status badge, View on Site link, Save Changes
    const viewLink = screen.getByRole('link', { name: /view on site/i });
    expect(viewLink.getAttribute('href')).toBe(
      'https://foyertech.com/blog/enterprise-ai-workflow-guide',
    );
    expect(screen.getByRole('button', { name: /save changes/i })).toBeTruthy();

    // SEO tab hydration + resolved meta_image
    fireEvent.click(screen.getByRole('tab', { name: /^seo$/i }));
    expect((screen.getByLabelText(/primary keyword/i) as HTMLInputElement).value).toBe(
      'enterprise ai workflow',
    );
    expect((screen.getByLabelText(/meta title/i) as HTMLInputElement).value).toBe(
      'Enterprise AI Workflow Guide | Foyertech',
    );
    expect(screen.getByText('og-card.webp')).toBeTruthy();

    // Settings tab hydration + resolved featured_image + services/products + CTA
    fireEvent.click(screen.getByRole('tab', { name: /settings/i }));
    expect(screen.getByText('architecture-diagram.webp')).toBeTruthy();
    expect(screen.getByText('AI Automation')).toBeTruthy();
    expect((screen.getByDisplayValue('Contact Sales') as HTMLInputElement)).toBeTruthy();

    const aiServiceCheckbox = screen.getByRole('checkbox', {
      name: /ai & intelligent automation/i,
    });
    expect(aiServiceCheckbox.getAttribute('aria-checked')).toBe('true');

    const pegattoCheckbox = screen.getByRole('checkbox', {
      name: /pegatto platform suite/i,
    });
    expect(pegattoCheckbox.getAttribute('aria-checked')).toBe('true');

    // Delete flow via ConfirmDeleteDialog
    deletePostMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          revalidation: { triggered: true, tags: ['blog'], error: null },
        }),
    });
    fireEvent.click(screen.getByRole('button', { name: /^delete$/i }));
    const confirmDelete = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmDelete);
    });
    expect(deletePostMock).toHaveBeenCalledWith(42);
    expect(routerPushMock).toHaveBeenCalledWith('/website-cms/foyertech/blog');
  });

  it('renders error state with Retry and Back to Articles in edit mode when query fails', () => {
    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: false,
      isError: true,
      error: { status: 404, data: { detail: 'Article not found.' } },
      refetch: refetchPostMock,
    } as never);

    render(<FoyertechBlogPostEditorScreen mode="edit" postId={999} />);

    expect(screen.getByText('Article not found.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(refetchPostMock).toHaveBeenCalledTimes(1);

    const backLink = screen.getByRole('link', { name: /back to articles/i });
    expect(backLink.getAttribute('href')).toBe('/website-cms/foyertech/blog');
  });

  it('auto-generates slug in create mode, manages up to 10 FAQs, and inserts inline image via Foyertech MediaPickerModal', async () => {
    render(<FoyertechBlogPostEditorScreen mode="create" />);

    const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/^slug/i) as HTMLInputElement;

    fireEvent.change(titleInput, { target: { value: 'AI Testing in 2026!' } });
    expect(slugInput.value).toBe('ai-testing-in-2026');

    fireEvent.change(slugInput, { target: { value: 'custom-slug-2026' } });
    fireEvent.change(titleInput, { target: { value: 'Updated Title Ignored By Slug' } });
    expect(slugInput.value).toBe('custom-slug-2026');

    // FAQ helper clarifying no automated FAQPage JSON-LD
    expect(screen.getByText(/FAQPage/i)).toBeTruthy();

    // Add 10 FAQ items and verify cap at 10
    const addFaqButton = screen.getByRole('button', { name: /add faq/i });
    for (let i = 0; i < 10; i += 1) {
      fireEvent.click(addFaqButton);
    }
    expect((addFaqButton as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/maximum of 10/i)).toBeTruthy();

    // Test reorder + remove on FAQs
    const questionInputs = screen.getAllByPlaceholderText(/enter question/i) as HTMLInputElement[];
    fireEvent.change(questionInputs[0], { target: { value: 'First Q' } });
    fireEvent.change(questionInputs[1], { target: { value: 'Second Q' } });

    const moveDownButtons = screen.getAllByRole('button', { name: /move faq 1 down/i });
    fireEvent.click(moveDownButtons[0]);

    const reorderedInputs = screen.getAllByPlaceholderText(/enter question/i) as HTMLInputElement[];
    expect(reorderedInputs[0].value).toBe('Second Q');
    expect(reorderedInputs[1].value).toBe('First Q');

    const removeButtons = screen.getAllByRole('button', { name: /remove faq/i });
    fireEvent.click(removeButtons[0]);
    expect((addFaqButton as HTMLButtonElement).disabled).toBe(false);

    // Inline rich-text image insertion via Foyertech MediaPickerModal
    await waitFor(() => {
      expect(document.querySelector('.shared-prose .ProseMirror')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Insert Image' }));
    });

    expect(screen.getByRole('heading', { name: /media library/i })).toBeTruthy();
    expect(useGetFoyertechMediaListQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, page_size: 12 }),
      expect.objectContaining({ skip: false }),
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /select architecture-diagram\.webp/i }));
    });

    await waitFor(() => {
      const insertedImg = document.querySelector('.shared-prose img') as HTMLImageElement | null;
      expect(insertedImg).toBeTruthy();
      expect(insertedImg?.getAttribute('src')).toBe(
        'https://cdn.foyertech.test/architecture-diagram.webp',
      );
      expect(insertedImg?.getAttribute('alt')).toBe('Enterprise architecture diagram');
    });
  });

  it('updates SEO Live SERP Preview and Word Count / Read Time summary dynamically', () => {
    render(<FoyertechBlogPostEditorScreen mode="create" />);

    fireEvent.change(screen.getByLabelText(/^title/i), {
      target: { value: 'Automated QA Guide' },
    });
    fireEvent.change(screen.getByLabelText(/^excerpt/i), {
      target: { value: 'Short excerpt fallback for search snippet.' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /^seo/i }));

    // Initial SERP fallback values
    const serpPreview = screen.getByRole('region', { name: /live serp preview/i });
    expect(within(serpPreview).getByText('Automated QA Guide')).toBeTruthy();
    expect(
      within(serpPreview).getByText('https://foyertech.com/blog/automated-qa-guide'),
    ).toBeTruthy();
    expect(
      within(serpPreview).getByText('Short excerpt fallback for search snippet.'),
    ).toBeTruthy();
    expect(screen.getByText(/0 words/i)).toBeTruthy();
    expect(screen.getByText(/1 min read/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/meta title/i), {
      target: { value: 'Custom SEO Meta Title' },
    });
    fireEvent.change(screen.getByLabelText(/canonical url/i), {
      target: { value: 'https://foyertech.com/blog/custom-canonical' },
    });
    fireEvent.change(screen.getByLabelText(/meta description/i), {
      target: { value: 'Custom SERP meta description text.' },
    });

    expect(within(serpPreview).getByText('Custom SEO Meta Title')).toBeTruthy();
    expect(
      within(serpPreview).getByText('https://foyertech.com/blog/custom-canonical'),
    ).toBeTruthy();
    expect(
      within(serpPreview).getByText('Custom SERP meta description text.'),
    ).toBeTruthy();
  });

  it('toggles related_services & related_products, submits Publish payload, and fires revalidation + IndexNow toasts', async () => {
    createPostMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            ...SAMPLE_POST,
            id: 77,
            revalidation: { triggered: true, tags: ['blog'], error: null },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            ...SAMPLE_POST,
            id: 78,
            revalidation: { triggered: false, tags: [], error: 'Cloudflare edge timeout' },
            indexnow: { pinged: false, error: 'IndexNow rate limited' },
          }),
      });

    render(<FoyertechBlogPostEditorScreen mode="create" />);

    fireEvent.change(screen.getByLabelText(/^title/i), {
      target: { value: 'New Foyertech Article' },
    });
    fireEvent.change(screen.getByLabelText(/^excerpt/i), {
      target: { value: 'Summary for enterprise teams.' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /settings/i }));

    fireEvent.click(screen.getByRole('checkbox', { name: /ai & intelligent automation/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /data analytics & business intelligence/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /qintra qa platform/i }));

    fireEvent.change(screen.getByLabelText(/cta heading/i), {
      target: { value: 'Book an Architecture Review' },
    });
    fireEvent.change(screen.getByLabelText(/cta button text/i), {
      target: { value: 'Schedule Call' },
    });
    fireEvent.change(screen.getByLabelText(/cta button url/i), {
      target: { value: '/contact' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^publish$/i }));
    });

    expect(createPostMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'New Foyertech Article',
        slug: 'new-foyertech-article',
        excerpt: 'Summary for enterprise teams.',
        status: 'published',
        related_services: ['ai-automation', 'data-analytics'],
        related_products: ['qintra'],
        cta: expect.objectContaining({
          heading: 'Book an Architecture Review',
          buttonText: 'Schedule Call',
          buttonHref: '/contact',
        }),
      }),
    );
    expect(toast.success).toHaveBeenCalledWith('Article published. Cache revalidated.');
    expect(routerReplaceMock).toHaveBeenCalledWith('/website-cms/foyertech/blog/posts/77');

    // Second submit verifying warning toasts for revalidation.error & indexnow.error
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^publish$/i }));
    });

    expect(toast.warning).toHaveBeenCalledWith(
      'Article published. Cache revalidation failed: Cloudflare edge timeout',
    );
    expect(toast.warning).toHaveBeenCalledWith(
      'IndexNow ping failed: IndexNow rate limited',
    );
  });

  it('maps 400 validation errors across tabs and switches activeTab to the first offending tab without wiping unsaved edits', async () => {
    updatePostMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: {
              related_services: ['Unknown service slug.'],
              meta_description: ['Meta description is too long.'],
            },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: {
              meta_description: ['Ensure this field has no more than 160 characters.'],
            },
          }),
      });

    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: SAMPLE_POST,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: refetchPostMock,
    } as never);

    render(<FoyertechBlogPostEditorScreen mode="edit" postId={42} />);

    // Unsaved edit on title
    const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: 'Unsaved Edited Title' } });

    // Submit 1: first error is related_services -> switches to Settings tab
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    });

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /settings/i }).getAttribute('aria-selected')).toBe(
        'true',
      );
    });
    expect(screen.getByText('Unknown service slug.')).toBeTruthy();

    // Submit 2: first error is meta_description -> switches to SEO tab
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    });

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /^seo/i }).getAttribute('aria-selected')).toBe(
        'true',
      );
    });
    expect(screen.getByText('Ensure this field has no more than 160 characters.')).toBeTruthy();

    // Verify unsaved title edit was preserved
    fireEvent.click(screen.getByRole('tab', { name: /^content/i }));
    expect((screen.getByLabelText(/^title/i) as HTMLInputElement).value).toBe(
      'Unsaved Edited Title',
    );
  });

  it('submits updated payload in edit mode with Save Changes and maps nested FAQ 400 errors to Content tab', async () => {
    updatePostMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: {
              faq_items: [{ question: ['FAQ question cannot be blank.'] }],
            },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            ...SAMPLE_POST,
            title: 'Updated Enterprise Guide',
            updated_at: '2026-12-11T10:00:00Z',
            revalidation: { triggered: true, tags: ['blog'], error: null },
          }),
      });

    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: SAMPLE_POST,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: refetchPostMock,
    } as never);

    render(<FoyertechBlogPostEditorScreen mode="edit" postId={42} />);

    // Verify live word count on SEO tab matches hydrated content_html ("Enterprise AI pipelines require strict evaluation." + "Architecture" = 7 words)
    fireEvent.click(screen.getByRole('tab', { name: /^seo/i }));
    expect(screen.getByText(/7 words/i)).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    });

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /^content/i }).getAttribute('aria-selected')).toBe(
        'true',
      );
    });
    expect(screen.getByText('FAQ question cannot be blank.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^title/i), {
      target: { value: 'Updated Enterprise Guide' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    });

    expect(updatePostMock).toHaveBeenLastCalledWith({
      id: 42,
      body: expect.objectContaining({
        title: 'Updated Enterprise Guide',
        status: 'published',
      }),
    });
    expect(toast.success).toHaveBeenCalledWith('Article updated. Cache revalidated.');
  });

  it('derives View on Site and header status from persisted server state, unpublishes via Save Draft, and preserves isDirty edits across background refetch', async () => {
    const draftPost: FoyertechBlogPost = {
      ...SAMPLE_POST,
      id: 42,
      status: 'draft',
      slug: 'persisted-published-slug',
      updated_at: '2026-12-12T08:00:00Z',
    };

    updatePostMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            ...draftPost,
            revalidation: { triggered: true, tags: ['blog'], error: null },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            ...draftPost,
            title: 'Draft Followup',
            updated_at: '2026-12-12T09:00:00Z',
            revalidation: { triggered: true, tags: ['blog'], error: null },
          }),
      });

    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: SAMPLE_POST,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: refetchPostMock,
    } as never);

    const { rerender } = render(
      <FoyertechBlogPostEditorScreen mode="edit" postId={42} />,
    );

    // Edit slug locally and switch Status Select to Draft without saving -> View on Site MUST still point to persisted slug
    fireEvent.change(screen.getByLabelText(/^slug/i), {
      target: { value: 'unsaved-broken-slug' },
    });

    fireEvent.click(screen.getByRole('tab', { name: /settings/i }));
    const statusTrigger = screen.getByLabelText(/^status$/i);
    fireEvent.click(statusTrigger);
    const draftOption = await screen.findByRole('option', { name: 'Draft' });
    fireEvent.pointerDown(draftOption);
    fireEvent.click(draftOption);

    expect(screen.getByText(/pending status:/i)).toBeTruthy();

    const viewLink = screen.getByRole('link', { name: /view on site/i });
    expect(viewLink.getAttribute('href')).toBe(
      'https://foyertech.com/blog/enterprise-ai-workflow-guide',
    );
    expect(screen.getByRole('button', { name: /save changes/i })).toBeTruthy();

    // Background RTK Query refetch with newer updated_at must NOT overwrite unsaved edits while isDirty is true
    fireEvent.click(screen.getByRole('tab', { name: /^content$/i }));
    fireEvent.change(screen.getByLabelText(/^title/i), {
      target: { value: 'Locally Edited Title' },
    });

    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: {
        ...SAMPLE_POST,
        title: 'Stale Server Title From Refetch',
        updated_at: '2026-12-11T15:00:00Z',
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: refetchPostMock,
    } as never);
    rerender(<FoyertechBlogPostEditorScreen mode="edit" postId={42} />);

    expect((screen.getByLabelText(/^title/i) as HTMLInputElement).value).toBe(
      'Locally Edited Title',
    );

    // Unpublish via Save Draft button -> emits unpublish toast and syncs persisted state when query updates
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    });

    expect(updatePostMock).toHaveBeenCalledWith({
      id: 42,
      body: expect.objectContaining({ status: 'draft' }),
    });
    expect(toast.success).toHaveBeenCalledWith(
      'Article unpublished and saved as draft. Cache revalidated.',
    );

    vi.mocked(useGetFoyertechBlogPostQuery).mockReturnValue({
      data: draftPost,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: refetchPostMock,
    } as never);
    rerender(<FoyertechBlogPostEditorScreen mode="edit" postId={42} />);

    expect(screen.queryByRole('link', { name: /view on site/i })).toBeNull();
    expect(screen.getByRole('button', { name: /^publish$/i })).toBeTruthy();

    // Save Draft on an already-draft post emits "Draft saved."
    fireEvent.change(screen.getByLabelText(/^title/i), {
      target: { value: 'Draft Followup' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    });

    expect(toast.success).toHaveBeenCalledWith('Draft saved. Cache revalidated.');
  });

  it('supports Category/Author selects, MediaPickerField featured_image selection, and FAQ label/error remapping', async () => {
    const secondCategory: FoyertechBlogCategory = {
      ...SAMPLE_CATEGORIES[0],
      id: 2,
      name: 'Cloud Architecture',
      slug: 'cloud-architecture',
    };
    const secondAuthor: FoyertechBlogAuthor = {
      ...SAMPLE_AUTHORS[0],
      id: 8,
      name: 'Marcus Vance',
      slug: 'marcus-vance',
      email: 'marcus@foyertech.com',
    };

    vi.mocked(useGetFoyertechBlogCategoriesQuery).mockReturnValue({
      data: [SAMPLE_CATEGORIES[0], secondCategory],
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);
    vi.mocked(useGetFoyertechBlogAuthorsQuery).mockReturnValue({
      data: [SAMPLE_AUTHORS[0], secondAuthor],
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);

    createPostMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: {
              faq_items: [
                { question: ['First FAQ question error.'] },
                { question: ['Second FAQ question error.'] },
              ],
            },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            ...SAMPLE_POST,
            id: 88,
            status: 'draft',
            revalidation: { triggered: true, tags: ['blog'], error: null },
          }),
      });

    render(<FoyertechBlogPostEditorScreen mode="create" />);

    fireEvent.change(screen.getByLabelText(/^title/i), {
      target: { value: 'Settings & FAQ Verification' },
    });

    // Add 2 FAQs and verify unique htmlFor/id association on Question & Answer
    const addFaqBtn = screen.getByRole('button', { name: /add faq/i });
    fireEvent.click(addFaqBtn);
    fireEvent.click(addFaqBtn);

    const questionLabels = screen.getAllByLabelText('Question') as HTMLInputElement[];
    const answerLabels = screen.getAllByLabelText('Answer') as HTMLTextAreaElement[];
    expect(questionLabels).toHaveLength(2);
    expect(answerLabels).toHaveLength(2);
    expect(questionLabels[0].id).not.toBe(questionLabels[1].id);
    expect(answerLabels[0].id).not.toBe(answerLabels[1].id);

    // Trigger FAQ 400 validation errors, then reorder and remove to verify error remapping
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    });
    expect(screen.getByText('First FAQ question error.')).toBeTruthy();
    expect(screen.getByText('Second FAQ question error.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /move faq 1 down/i }));
    fireEvent.click(screen.getByRole('button', { name: /remove faq 1/i }));
    expect(screen.queryByText('Second FAQ question error.')).toBeNull();
    expect(screen.getByText('First FAQ question error.')).toBeTruthy();

    // Clear remaining FAQ error via input change
    fireEvent.change(screen.getByLabelText('Question'), {
      target: { value: 'Valid question?' },
    });
    expect(screen.queryByText('First FAQ question error.')).toBeNull();

    // Switch to Settings & Linking tab: select Category, Author, and Featured Image via MediaPickerField
    fireEvent.click(screen.getByRole('tab', { name: /settings/i }));

    fireEvent.click(screen.getByLabelText(/^category$/i));
    const categoryOption = await screen.findByRole('option', { name: 'Cloud Architecture' });
    fireEvent.pointerDown(categoryOption);
    fireEvent.click(categoryOption);

    fireEvent.click(screen.getByLabelText(/^author$/i));
    const authorOption = await screen.findByRole('option', { name: 'Marcus Vance' });
    fireEvent.pointerDown(authorOption);
    fireEvent.click(authorOption);

    const chooseUploadButtons = screen.getAllByRole('button', { name: /choose \/ upload/i });
    await act(async () => {
      fireEvent.click(chooseUploadButtons[0]);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /select architecture-diagram\.webp/i }));
    });
    expect(screen.getByText('architecture-diagram.webp')).toBeTruthy();

    // In create mode, even after selecting Published in Status dropdown, View on Site does not appear
    fireEvent.click(screen.getByLabelText(/^status$/i));
    const publishedOption = await screen.findByRole('option', { name: 'Published' });
    fireEvent.pointerDown(publishedOption);
    fireEvent.click(publishedOption);
    expect(screen.queryByRole('link', { name: /view on site/i })).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    });

    expect(createPostMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        category: 2,
        author: 8,
        featured_image: 55,
        status: 'draft',
      }),
    );
  });
});
