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
  type FoyertechBlogAuthor,
  type FoyertechBlogCategory,
  type FoyertechBlogPost,
  type FoyertechBlogTag,
  useCreateFoyertechBlogAuthorMutation,
  useCreateFoyertechBlogCategoryMutation,
  useCreateFoyertechBlogTagMutation,
  useDeleteFoyertechBlogAuthorMutation,
  useDeleteFoyertechBlogCategoryMutation,
  useDeleteFoyertechBlogPostMutation,
  useDeleteFoyertechBlogTagMutation,
  useGetFoyertechBlogAuthorsQuery,
  useGetFoyertechBlogCategoriesQuery,
  useGetFoyertechBlogPostsQuery,
  useGetFoyertechBlogTagsQuery,
  useGetFoyertechMediaListQuery,
  useUpdateFoyertechBlogAuthorMutation,
  useUpdateFoyertechBlogCategoryMutation,
  useUpdateFoyertechBlogTagMutation,
  useUploadFoyertechMediaMutation,
} from '@/service/api/foyertechCmsApi';
import {
  FOYERTECH_AUTHOR_ROLE_OPTIONS,
  FOYERTECH_PRODUCT_OPTIONS,
  FOYERTECH_SERVICE_OPTIONS,
  countPlainWordsFromHtml,
  datetimeLocalToIso,
  extractBlogFieldErrors,
  formatBlogDateTime,
  formatBlogSlug,
  getFoyertechBlogApiErrorMessage,
  isoToDatetimeLocal,
  showBlogRevalidationToast,
} from '../blogHelpers';
import { FoyertechBlogTagsCombobox } from '../FoyertechBlogTagsCombobox';
import { FoyertechPostsListTab } from '../FoyertechPostsListTab';
import { FoyertechCategoriesTab } from '../FoyertechCategoriesTab';
import { FoyertechTagsTab } from '../FoyertechTagsTab';
import { FoyertechAuthorsTab } from '../FoyertechAuthorsTab';
import { FoyertechBlogHub } from '../FoyertechBlogHub';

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
    useGetFoyertechBlogPostsQuery: vi.fn(),
    useDeleteFoyertechBlogPostMutation: vi.fn(),
    useGetFoyertechBlogCategoriesQuery: vi.fn(),
    useCreateFoyertechBlogCategoryMutation: vi.fn(),
    useUpdateFoyertechBlogCategoryMutation: vi.fn(),
    useDeleteFoyertechBlogCategoryMutation: vi.fn(),
    useGetFoyertechBlogTagsQuery: vi.fn(),
    useCreateFoyertechBlogTagMutation: vi.fn(),
    useUpdateFoyertechBlogTagMutation: vi.fn(),
    useDeleteFoyertechBlogTagMutation: vi.fn(),
    useGetFoyertechBlogAuthorsQuery: vi.fn(),
    useCreateFoyertechBlogAuthorMutation: vi.fn(),
    useUpdateFoyertechBlogAuthorMutation: vi.fn(),
    useDeleteFoyertechBlogAuthorMutation: vi.fn(),
    useGetFoyertechMediaListQuery: vi.fn(),
    useUploadFoyertechMediaMutation: vi.fn(),
  };
});

const SAMPLE_CATEGORIES: FoyertechBlogCategory[] = [
  {
    id: 1,
    name: 'AI Engineering',
    slug: 'ai-engineering',
    description: 'Applied AI architectures and automation',
    display_order: 1,
    post_count: 4,
    updated_by: 1,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-02T10:00:00Z',
  },
  {
    id: 2,
    name: 'Quality Assurance',
    slug: 'quality-assurance',
    description: 'Automated test engineering insights',
    display_order: 2,
    post_count: 2,
    updated_by: 1,
    created_at: '2026-12-03T10:00:00Z',
    updated_at: '2026-12-04T10:00:00Z',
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
  {
    id: 11,
    name: 'Cloud Security',
    slug: 'cloud-security',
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
    avatar: 55,
    resolved_avatar: {
      id: 55,
      url: 'https://cdn.foyertech.test/elena-avatar.webp',
      alt: 'Elena Rostova headshot',
      filename: 'elena-avatar.webp',
      mimeType: 'image/webp',
      filesize: 84000,
      width: 400,
      height: 400,
    },
    bio: 'Leads enterprise AI and automation architecture.',
    linkedin: 'https://linkedin.com/in/elenarostova',
    post_count: 3,
    created_by: 1,
    updated_by: 1,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-02T10:00:00Z',
  },
];

const SAMPLE_PUBLISHED_POST: FoyertechBlogPost = {
  id: 42,
  title: 'Enterprise AI Workflow Guide',
  subtitle: 'Deploying production LLM pipelines safely',
  slug: 'enterprise-ai-workflow-guide',
  featured_image: 55,
  excerpt: 'Practical guide to reliable enterprise AI agents.',
  content_html: '<p>Enterprise AI pipelines require strict evaluation.</p>',
  word_count: 7,
  read_time: '6 min read',
  category: 1,
  tags: [10],
  author: 7,
  related_services: ['ai-automation'],
  related_products: ['pegatto-crm'],
  faq_items: [{ question: 'How fast?', answer: 'Weeks.' }],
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
  meta_description: 'Deploying production LLM pipelines safely.',
  meta_image: null,
  resolved_media: {},
  category_summary: { id: 1, name: 'AI Engineering', slug: 'ai-engineering' },
  author_summary: {
    id: 7,
    name: 'Elena Rostova',
    slug: 'elena-rostova',
    job_title: 'Principal AI Architect',
    credentials: 'Ph.D. Computer Science',
    avatar_url: 'https://cdn.foyertech.test/elena-avatar.webp',
  },
  tag_summaries: [{ id: 10, name: 'AI Automation', slug: 'ai-automation' }],
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-09T10:00:00Z',
  updated_at: '2026-12-10T09:30:00Z',
};

const SAMPLE_DRAFT_POST: FoyertechBlogPost = {
  ...SAMPLE_PUBLISHED_POST,
  id: 43,
  title: 'QA Automation Checklist',
  slug: 'qa-automation-checklist',
  category: 2,
  category_summary: { id: 2, name: 'Quality Assurance', slug: 'quality-assurance' },
  related_services: ['software-testing'],
  related_products: ['qintra'],
  status: 'draft',
  published_at: null,
  featured: false,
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

describe('blogHelpers', () => {
  it('exposes canonical Foyertech service, product, and author role options', () => {
    expect(FOYERTECH_SERVICE_OPTIONS.map((o) => o.value)).toEqual([
      'ai-automation',
      'custom-software-development',
      'software-testing',
      'saas-product-engineering',
      'data-analytics',
      'it-consulting',
    ]);
    expect(FOYERTECH_PRODUCT_OPTIONS.map((o) => o.value)).toEqual([
      'pegatto-crm',
      'qintra',
    ]);
    expect(FOYERTECH_AUTHOR_ROLE_OPTIONS.map((o) => o.value)).toEqual([
      'super_admin',
      'admin',
      'editor',
      'contributor',
    ]);
  });

  it('formats slugs, dates, plain word counts, and nested 400 DRF errors cleanly', () => {
    expect(formatBlogSlug('  AI & Cloud Automation! ')).toBe('ai-cloud-automation');
    expect(formatBlogDateTime(null)).toBe('—');
    expect(formatBlogDateTime('not-a-date')).toBe('not-a-date');

    const localVal = isoToDatetimeLocal('2026-12-10T09:30:00Z');
    expect(localVal).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(datetimeLocalToIso('')).toBeNull();
    expect(datetimeLocalToIso(localVal)).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    expect(countPlainWordsFromHtml('')).toBe(0);
    expect(countPlainWordsFromHtml('<p>&nbsp; </p>')).toBe(0);
    expect(
      countPlainWordsFromHtml('<p>Hello <strong>Foyertech</strong></p><p>World  today!</p>'),
    ).toBe(4);

    expect(extractBlogFieldErrors({ status: 500, data: { name: ['Ignored'] } })).toEqual({});
    expect(
      extractBlogFieldErrors({
        status: 400,
        data: {
          title: ['Title is required.'],
          cta: { buttonHref: ['Enter a valid URL.'] },
          faq_items: [{ question: ['Question required.'] }, {}],
        },
      }),
    ).toEqual({
      title: 'Title is required.',
      'cta.buttonHref': 'Enter a valid URL.',
      'faq_items.0.question': 'Question required.',
    });

    expect(
      getFoyertechBlogApiErrorMessage(
        { status: 409, data: { detail: 'Category is referenced by 4 posts.' } },
        'Fallback error',
      ),
    ).toBe('Category is referenced by 4 posts.');

    expect(
      getFoyertechBlogApiErrorMessage(
        {
          status: 404,
          data: '<!DOCTYPE html><html lang="en"><head><title>Page not found at /pegatto_superadmin/foyertech-cms/admin/blog/posts/</title></head><body><h1>404</h1></body></html>',
        },
        'Failed to load blog articles.',
      ),
    ).toBe(
      'Failed to load blog articles. (HTTP 404: Page not found at /pegatto_superadmin/foyertech-cms/admin/blog/posts/)',
    );
  });

  it('emits 3-state revalidation toasts and additional IndexNow warning when indexnow.error is set', () => {
    vi.clearAllMocks();

    showBlogRevalidationToast(
      { revalidation: { triggered: true, tags: ['blog'], error: null } },
      'Saved post.',
    );
    expect(toast.success).toHaveBeenCalledWith('Saved post. Cache revalidated.');

    showBlogRevalidationToast(
      { revalidation: { triggered: false, tags: [], error: 'Revalidation failed' } },
      'Saved post.',
    );
    expect(toast.warning).toHaveBeenCalledWith(
      'Saved post. Cache revalidation failed: Revalidation failed',
    );

    vi.clearAllMocks();
    showBlogRevalidationToast(
      {
        revalidation: { triggered: true, tags: ['blog'], error: null },
        indexnow: { pinged: false, error: 'IndexNow quota exceeded' },
      },
      'Published post.',
    );
    expect(toast.success).toHaveBeenCalledWith('Published post. Cache revalidated.');
    expect(toast.warning).toHaveBeenCalledWith(
      expect.stringContaining('IndexNow quota exceeded'),
    );
  });
});

describe('Foyertech Blog Hub, Lists, Taxonomy, Authors, and Tags Combobox', () => {
  const deletePostMock = vi.fn();
  const createCategoryMock = vi.fn();
  const updateCategoryMock = vi.fn();
  const deleteCategoryMock = vi.fn();
  const createTagMock = vi.fn();
  const updateTagMock = vi.fn();
  const deleteTagMock = vi.fn();
  const createAuthorMock = vi.fn();
  const updateAuthorMock = vi.fn();
  const deleteAuthorMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    installDomPolyfills();
    window.history.replaceState({}, '', '/website-cms/foyertech/blog');

    vi.mocked(useGetFoyertechBlogPostsQuery).mockReturnValue({
      data: {
        count: 2,
        next: null,
        previous: null,
        results: [SAMPLE_PUBLISHED_POST, SAMPLE_DRAFT_POST],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);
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
    vi.mocked(useCreateFoyertechBlogCategoryMutation).mockReturnValue([
      createCategoryMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useUpdateFoyertechBlogCategoryMutation).mockReturnValue([
      updateCategoryMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useDeleteFoyertechBlogCategoryMutation).mockReturnValue([
      deleteCategoryMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useGetFoyertechBlogTagsQuery).mockReturnValue({
      data: SAMPLE_TAGS,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);
    vi.mocked(useCreateFoyertechBlogTagMutation).mockReturnValue([
      createTagMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useUpdateFoyertechBlogTagMutation).mockReturnValue([
      updateTagMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useDeleteFoyertechBlogTagMutation).mockReturnValue([
      deleteTagMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useGetFoyertechBlogAuthorsQuery).mockReturnValue({
      data: SAMPLE_AUTHORS,
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);
    vi.mocked(useCreateFoyertechBlogAuthorMutation).mockReturnValue([
      createAuthorMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useUpdateFoyertechBlogAuthorMutation).mockReturnValue([
      updateAuthorMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useDeleteFoyertechBlogAuthorMutation).mockReturnValue([
      deleteAuthorMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useGetFoyertechMediaListQuery).mockReturnValue({
      data: { count: 0, next: null, previous: null, results: [] },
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

  it('FoyertechBlogHub renders breadcrumbs, syncs initial ?tab=, and switches tabs', () => {
    window.history.replaceState({}, '', '/website-cms/foyertech/blog?tab=authors');
    render(<FoyertechBlogHub />);

    expect(screen.getByRole('heading', { level: 1, name: 'Blog & Articles' })).toBeTruthy();
    const breadcrumbNav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumbNav.textContent).toContain('Website CMS');
    expect(breadcrumbNav.textContent).toContain('Foyertech Website');
    expect(breadcrumbNav.textContent).toContain('Blog & Articles');

    const foyertechCrumb = screen.getByRole('link', { name: 'Foyertech Website' });
    expect(foyertechCrumb.getAttribute('href')).toBe('/website-cms/foyertech/blog');

    expect(screen.getByRole('tab', { name: 'Authors' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByText('Elena Rostova')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Categories' }));
    expect(screen.getByRole('tab', { name: 'Categories' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByText('AI Engineering')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Tags' }));
    expect(screen.getByText('AI Automation')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Posts' }));
    expect(screen.getByText('Enterprise AI Workflow Guide')).toBeTruthy();
  });

  it('FoyertechPostsListTab renders filters, service/product badges, New/Edit links, and delete revalidation toasts', async () => {
    deletePostMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            revalidation: { triggered: true, tags: ['blog'], error: null },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            revalidation: { triggered: false, tags: [], error: 'Upstream timeout' },
          }),
      });

    render(<FoyertechPostsListTab />);

    const newArticleLink = screen.getByRole('link', { name: /new article/i });
    expect(newArticleLink.getAttribute('href')).toBe('/website-cms/foyertech/blog/posts/new');

    const postTitleLink = screen.getByRole('link', { name: 'Enterprise AI Workflow Guide' });
    expect(postTitleLink.getAttribute('href')).toBe('/website-cms/foyertech/blog/posts/42');

    const editLinks = screen.getAllByRole('link', { name: /edit/i });
    expect(editLinks[0].getAttribute('href')).toBe('/website-cms/foyertech/blog/posts/42');

    // Service & product badges
    expect(screen.getByText('AI & Intelligent Automation')).toBeTruthy();
    expect(screen.getByText('Pegatto Platform Suite')).toBeTruthy();
    expect(screen.getByText('Software Testing & QA')).toBeTruthy();
    expect(screen.getByText('Qintra QA Platform')).toBeTruthy();

    // Filters trigger query params
    fireEvent.change(screen.getByLabelText(/search posts/i), {
      target: { value: 'enterprise' },
    });
    expect(useGetFoyertechBlogPostsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'enterprise', page: 1, page_size: 20 }),
    );

    fireEvent.click(screen.getByRole('button', { name: /^published$/i }));
    expect(useGetFoyertechBlogPostsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'published', page: 1 }),
    );

    fireEvent.click(screen.getByRole('button', { name: /^featured$/i }));
    expect(useGetFoyertechBlogPostsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ featured: true, page: 1 }),
    );

    // Delete 1 -> triggered success
    fireEvent.click(screen.getByRole('button', { name: 'Delete Enterprise AI Workflow Guide' }));
    const confirmDelete1 = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmDelete1);
    });
    expect(deletePostMock).toHaveBeenCalledWith(42);
    expect(toast.success).toHaveBeenCalledWith(
      'Deleted "Enterprise AI Workflow Guide". Cache revalidated.',
    );

    // Delete 2 -> revalidation warning
    fireEvent.click(screen.getByRole('button', { name: 'Delete QA Automation Checklist' }));
    const confirmDelete2 = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmDelete2);
    });
    expect(deletePostMock).toHaveBeenCalledWith(43);
    expect(toast.warning).toHaveBeenCalledWith(
      'Deleted "QA Automation Checklist". Cache revalidation failed: Upstream timeout',
    );
  });

  it('FoyertechCategoriesTab creates/edits categories and handles 409 Conflict delete safely', async () => {
    createCategoryMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          id: 9,
          name: 'Case Studies',
          slug: 'case-studies',
          description: 'Customer wins',
          display_order: 3,
          post_count: 0,
          updated_by: 1,
          created_at: '2026-12-08T10:00:00Z',
          updated_at: '2026-12-08T10:00:00Z',
          revalidation: { triggered: true, tags: ['blog'], error: null },
        }),
    });

    deleteCategoryMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 409,
          data: { detail: 'Cannot delete category while 4 posts still reference it.' },
        }),
    });

    render(<FoyertechCategoriesTab />);

    expect(screen.getByText('AI Engineering')).toBeTruthy();
    expect(screen.getByText('ai-engineering')).toBeTruthy();

    // Create category
    fireEvent.click(screen.getByRole('button', { name: /new category/i }));
    const nameInput = await screen.findByLabelText(/category name/i);
    const slugInput = screen.getByLabelText(/^slug/i) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'Case Studies' } });
    expect(slugInput.value).toBe('case-studies');

    fireEvent.change(screen.getByLabelText(/display order/i), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: 'Customer wins' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save category/i }));
    });

    expect(createCategoryMock).toHaveBeenCalledWith({
      name: 'Case Studies',
      slug: 'case-studies',
      description: 'Customer wins',
      display_order: 3,
    });
    expect(toast.success).toHaveBeenCalledWith('Created category "Case Studies". Cache revalidated.');

    // Delete 409 Conflict
    fireEvent.click(screen.getByRole('button', { name: 'Delete AI Engineering' }));
    const confirmDelete = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmDelete);
    });

    expect(deleteCategoryMock).toHaveBeenCalledWith(1);
    expect(toast.error).toHaveBeenCalledWith(
      'Cannot delete category while 4 posts still reference it.',
    );
    expect(screen.getByText('AI Engineering')).toBeTruthy();
  });

  it('FoyertechAuthorsTab hydrates MediaPickerField from resolved_avatar, handles edit, and handles 409 Conflict delete', async () => {
    updateAuthorMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 400,
          data: { email: ['An author with this email already exists.'] },
        }),
    });
    deleteAuthorMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 409,
          data: { detail: 'Cannot delete author with 3 assigned posts.' },
        }),
    });

    render(<FoyertechAuthorsTab />);

    expect(screen.getByText('Elena Rostova')).toBeTruthy();
    expect(screen.getByText('Ph.D. Computer Science')).toBeTruthy();
    expect(screen.getByText('elena-rostova')).toBeTruthy();

    // Edit author -> MediaPickerField hydrated
    fireEvent.click(screen.getByRole('button', { name: 'Edit Elena Rostova' }));
    expect(await screen.findByText('elena-avatar.webp')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'taken@foyertech.com' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save author/i }));
    });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('An author with this email already exists.');

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    // Delete 409 Conflict
    fireEvent.click(screen.getByRole('button', { name: 'Delete Elena Rostova' }));
    const confirmDelete = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmDelete);
    });

    expect(deleteAuthorMock).toHaveBeenCalledWith(7);
    expect(toast.error).toHaveBeenCalledWith('Cannot delete author with 3 assigned posts.');
    expect(screen.getByText('Elena Rostova')).toBeTruthy();
  });

  it('FoyertechTagsTab preserves plain labels without # and shows 400 error for invalid tags like ###', async () => {
    createTagMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            id: 12,
            name: 'AI Automation',
            slug: 'ai-automation',
            updated_by: 1,
            created_at: '2026-12-08T10:00:00Z',
            updated_at: '2026-12-08T10:00:00Z',
            revalidation: { triggered: true, tags: ['blog'], error: null },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: { name: ['Tag name must contain alphanumeric characters.'] },
          }),
      });

    render(<FoyertechTagsTab />);

    expect(screen.getByText('AI Automation')).toBeTruthy();
    expect(screen.queryByText(/^#/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Edit AI Automation' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete AI Automation' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/search tags/i), {
      target: { value: 'automation' },
    });
    expect(useGetFoyertechBlogTagsQuery).toHaveBeenLastCalledWith({ search: 'automation' });

    fireEvent.click(screen.getByRole('button', { name: /new tag/i }));
    const nameInput = await screen.findByLabelText(/tag name/i);
    fireEvent.change(nameInput, { target: { value: '  AI Automation  ' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save tag/i }));
    });

    expect(createTagMock).toHaveBeenCalledWith({
      name: 'AI Automation',
      slug: 'ai-automation',
    });

    // Reopen and submit invalid "###"
    fireEvent.click(screen.getByRole('button', { name: /new tag/i }));
    const badInput = await screen.findByLabelText(/tag name/i);
    fireEvent.change(badInput, { target: { value: '###' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save tag/i }));
    });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Tag name must contain alphanumeric characters.');
  });

  it('FoyertechBlogTagsCombobox renders plain-label pills, creates plain tags verbatim, and surfaces 400 inline', async () => {
    const onChangeMock = vi.fn();
    createTagMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            id: 20,
            name: 'AI Automation',
            slug: 'ai-automation',
            updated_by: 1,
            created_at: '2026-12-08T10:00:00Z',
            updated_at: '2026-12-08T10:00:00Z',
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: { name: ['Tag name must contain at least one letter or digit.'] },
          }),
      });

    render(
      <FoyertechBlogTagsCombobox
        selectedIds={[11]}
        selectedSummaries={[{ id: 11, name: 'Cloud Security', slug: 'cloud-security' }]}
        onChange={onChangeMock}
      />,
    );

    expect(screen.getByText('Cloud Security')).toBeTruthy();
    expect(screen.queryByText('#Cloud Security')).toBeNull();

    // Open popover
    fireEvent.click(screen.getByRole('button', { name: /add tags/i }));
    const searchInput = await screen.findByLabelText(/search tags/i);

    // Search new plain label "AI Automation" when not matched
    vi.mocked(useGetFoyertechBlogTagsQuery).mockReturnValue({
      data: [SAMPLE_TAGS[1]],
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as never);

    fireEvent.change(searchInput, { target: { value: '  AI Automation  ' } });
    const createBtn = await screen.findByRole('button', { name: 'Create "AI Automation"' });
    expect(createBtn.textContent).toBe('Create "AI Automation"');

    await act(async () => {
      fireEvent.click(createBtn);
    });

    expect(createTagMock).toHaveBeenCalledWith({ name: 'AI Automation' });
    expect(onChangeMock).toHaveBeenCalledWith(
      [11, 20],
      [
        { id: 11, name: 'Cloud Security', slug: 'cloud-security' },
        { id: 20, name: 'AI Automation', slug: 'ai-automation' },
      ],
    );

    // Bad tag "###" shows inline 400 error inside popover
    fireEvent.change(searchInput, { target: { value: '###' } });
    const badCreateBtn = await screen.findByRole('button', { name: /create "###"/i });
    await act(async () => {
      fireEvent.click(badCreateBtn);
    });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Tag name must contain at least one letter or digit.');
  });
});
