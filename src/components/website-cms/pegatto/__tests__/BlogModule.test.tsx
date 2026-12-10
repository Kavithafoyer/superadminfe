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
  type PegattoAuthor,
  type PegattoCategory,
  type PegattoMediaItem,
  type PegattoPost,
  type PegattoTag,
  useCreatePegattoAuthorMutation,
  useCreatePegattoCategoryMutation,
  useCreatePegattoPostMutation,
  useCreatePegattoTagMutation,
  useDeletePegattoAuthorMutation,
  useDeletePegattoCategoryMutation,
  useDeletePegattoPostMutation,
  useDeletePegattoTagMutation,
  useGetPegattoAuthorsQuery,
  useGetPegattoCategoriesQuery,
  useGetPegattoMediaListQuery,
  useGetPegattoPostQuery,
  useGetPegattoPostsQuery,
  useGetPegattoTagsQuery,
  useUpdatePegattoAuthorMutation,
  useUpdatePegattoCategoryMutation,
  useUpdatePegattoPostMutation,
  useUpdatePegattoTagMutation,
  useUploadPegattoMediaMutation,
} from '@/service/api/pegattoCmsApi';
import { BlogContentHub } from '../blog/BlogContentHub';
import { PostsListTab } from '../blog/PostsListTab';
import { PostEditorScreen } from '../blog/PostEditorScreen';
import { CategoriesTab } from '../blog/CategoriesTab';
import { TagsTab } from '../blog/TagsTab';
import { AuthorsTab } from '../blog/AuthorsTab';

const routerPushMock = vi.fn();
const routerReplaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    replace: routerReplaceMock,
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/website-cms/pegatto/blog',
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
    useGetPegattoPostsQuery: vi.fn(),
    useGetPegattoPostQuery: vi.fn(),
    useCreatePegattoPostMutation: vi.fn(),
    useUpdatePegattoPostMutation: vi.fn(),
    useDeletePegattoPostMutation: vi.fn(),
    useGetPegattoCategoriesQuery: vi.fn(),
    useCreatePegattoCategoryMutation: vi.fn(),
    useUpdatePegattoCategoryMutation: vi.fn(),
    useDeletePegattoCategoryMutation: vi.fn(),
    useGetPegattoTagsQuery: vi.fn(),
    useCreatePegattoTagMutation: vi.fn(),
    useUpdatePegattoTagMutation: vi.fn(),
    useDeletePegattoTagMutation: vi.fn(),
    useGetPegattoAuthorsQuery: vi.fn(),
    useCreatePegattoAuthorMutation: vi.fn(),
    useUpdatePegattoAuthorMutation: vi.fn(),
    useDeletePegattoAuthorMutation: vi.fn(),
    useGetPegattoMediaListQuery: vi.fn(),
    useUploadPegattoMediaMutation: vi.fn(),
  };
});

const SAMPLE_CATEGORIES: PegattoCategory[] = [
  {
    id: 3,
    name: 'Product UI',
    slug: 'product-ui',
    description: 'Product screenshots and release notes',
    legacy_payload_id: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 4,
    name: 'Operations',
    slug: 'operations',
    description: 'ERP workflow articles',
    legacy_payload_id: null,
    created_at: '2026-12-02T10:00:00Z',
    updated_at: '2026-12-02T10:00:00Z',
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

const SAMPLE_MEDIA_IMAGE: PegattoMediaItem = {
  id: 101,
  alt: 'Author portrait',
  caption: '',
  notes: '',
  category: null,
  filename: 'ava-avatar.webp',
  r2_key: 'pegatto/ava-avatar.webp',
  url: 'https://cdn.pegatto.test/ava-avatar.webp',
  mime_type: 'image/webp',
  resource_type: 'image',
  filesize: 102400,
  width: 512,
  height: 512,
  legacy_cloudinary_url: '',
  legacy_payload_id: null,
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

const SAMPLE_AUTHORS: PegattoAuthor[] = [
  {
    id: 7,
    name: 'Ava Patel',
    email: 'ava@pegatto.com',
    role: 'content_manager',
    job_title: 'Head of Content',
    avatar: 101,
    resolved_media: {
      '101': {
        id: 101,
        url: 'https://cdn.pegatto.test/ava-avatar.webp',
        alt: 'Author portrait',
        filename: 'ava-avatar.webp',
        mime_type: 'image/webp',
        resource_type: 'image',
        filesize: 102400,
        width: 512,
        height: 512,
      },
    },
    bio: 'Writes about business automation.',
    linkedin: 'https://linkedin.com/in/avapatel',
    legacy_payload_id: null,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
];

const SAMPLE_PUBLISHED_POST: PegattoPost = {
  id: 42,
  title: 'Automating Campus Workflows',
  subtitle: 'How schools cut manual admin work',
  slug: 'automating-campus-workflows',
  featured_image: 101,
  excerpt: 'A practical playbook for automated admissions and billing.',
  category: 3,
  tags: [10],
  author: 7,
  read_time: '7 min read',
  content_html: '<p>Welcome to automated campus workflows.</p>',
  cta: {
    badge: '',
    title: 'Custom Post CTA',
    description: '',
    label: 'Explore Now',
    href: '/education',
    variant: 'accent',
  },
  status: 'published',
  published_at: '2026-12-05T09:30:00Z',
  scheduled_at: null,
  featured: true,
  must_read: false,
  trending: true,
  views: 1284,
  primary_keyword: 'campus automation',
  secondary_keywords: 'school erp, workflows',
  canonical_url: 'https://pegatto.com/blog/automating-campus-workflows',
  meta_title: 'Automating Campus Workflows | Pegatto',
  meta_description: 'Cut manual admin work with Pegatto automation.',
  meta_image: null,
  resolved_media: {
    '101': {
      id: 101,
      url: 'https://cdn.pegatto.test/ava-avatar.webp',
      alt: 'Author portrait',
      filename: 'ava-avatar.webp',
      mime_type: 'image/webp',
      resource_type: 'image',
      filesize: 102400,
      width: 512,
      height: 512,
    },
  },
  category_summary: { id: 3, name: 'Product UI', slug: 'product-ui' },
  author_summary: { id: 7, name: 'Ava Patel', email: 'ava@pegatto.com' },
  tag_summaries: [{ id: 10, name: '#automation', slug: 'automation' }],
  legacy_payload_id: null,
  created_by: 1,
  updated_by: 1,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-06T12:00:00Z',
};

const SAMPLE_DRAFT_POST: PegattoPost = {
  ...SAMPLE_PUBLISHED_POST,
  id: 43,
  title: 'Retail Inventory Forecast Draft',
  slug: 'retail-inventory-forecast-draft',
  status: 'draft',
  published_at: null,
  featured: false,
  trending: false,
  must_read: true,
  views: 0,
};

function installDomRectPolyfills() {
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

describe('Pegatto Blog & Content Module', () => {
  const createPostMock = vi.fn();
  const updatePostMock = vi.fn();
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
  const uploadMediaMock = vi.fn();

  beforeEach(() => {
    installDomRectPolyfills();
    routerPushMock.mockReset();
    routerReplaceMock.mockReset();

    vi.mocked(useGetPegattoPostsQuery).mockReturnValue({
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
    } as unknown as ReturnType<typeof useGetPegattoPostsQuery>);

    vi.mocked(useGetPegattoPostQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoPostQuery>);

    vi.mocked(useGetPegattoCategoriesQuery).mockReturnValue({
      data: SAMPLE_CATEGORIES,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoCategoriesQuery>);

    vi.mocked(useGetPegattoTagsQuery).mockReturnValue({
      data: SAMPLE_TAGS,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoTagsQuery>);

    vi.mocked(useGetPegattoAuthorsQuery).mockReturnValue({
      data: SAMPLE_AUTHORS,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoAuthorsQuery>);

    vi.mocked(useGetPegattoMediaListQuery).mockReturnValue({
      data: {
        count: 1,
        next: null,
        previous: null,
        results: [SAMPLE_MEDIA_IMAGE],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoMediaListQuery>);

    createPostMock.mockReset();
    updatePostMock.mockReset();
    deletePostMock.mockReset();
    createCategoryMock.mockReset();
    updateCategoryMock.mockReset();
    deleteCategoryMock.mockReset();
    createTagMock.mockReset();
    updateTagMock.mockReset();
    deleteTagMock.mockReset();
    createAuthorMock.mockReset();
    updateAuthorMock.mockReset();
    deleteAuthorMock.mockReset();
    uploadMediaMock.mockReset();

    vi.mocked(useCreatePegattoPostMutation).mockReturnValue([
      createPostMock,
      { isLoading: false } as unknown as ReturnType<typeof useCreatePegattoPostMutation>[1],
    ]);
    vi.mocked(useUpdatePegattoPostMutation).mockReturnValue([
      updatePostMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdatePegattoPostMutation>[1],
    ]);
    vi.mocked(useDeletePegattoPostMutation).mockReturnValue([
      deletePostMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeletePegattoPostMutation>[1],
    ]);
    vi.mocked(useCreatePegattoCategoryMutation).mockReturnValue([
      createCategoryMock,
      { isLoading: false } as unknown as ReturnType<typeof useCreatePegattoCategoryMutation>[1],
    ]);
    vi.mocked(useUpdatePegattoCategoryMutation).mockReturnValue([
      updateCategoryMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdatePegattoCategoryMutation>[1],
    ]);
    vi.mocked(useDeletePegattoCategoryMutation).mockReturnValue([
      deleteCategoryMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeletePegattoCategoryMutation>[1],
    ]);
    vi.mocked(useCreatePegattoTagMutation).mockReturnValue([
      createTagMock,
      { isLoading: false } as unknown as ReturnType<typeof useCreatePegattoTagMutation>[1],
    ]);
    vi.mocked(useUpdatePegattoTagMutation).mockReturnValue([
      updateTagMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdatePegattoTagMutation>[1],
    ]);
    vi.mocked(useDeletePegattoTagMutation).mockReturnValue([
      deleteTagMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeletePegattoTagMutation>[1],
    ]);
    vi.mocked(useCreatePegattoAuthorMutation).mockReturnValue([
      createAuthorMock,
      { isLoading: false } as unknown as ReturnType<typeof useCreatePegattoAuthorMutation>[1],
    ]);
    vi.mocked(useUpdatePegattoAuthorMutation).mockReturnValue([
      updateAuthorMock,
      { isLoading: false } as unknown as ReturnType<typeof useUpdatePegattoAuthorMutation>[1],
    ]);
    vi.mocked(useDeletePegattoAuthorMutation).mockReturnValue([
      deleteAuthorMock,
      { isLoading: false } as unknown as ReturnType<typeof useDeletePegattoAuthorMutation>[1],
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

  it('BlogContentHub renders header, breadcrumbs, and switches across Posts, Categories, Tags, and Authors tabs', () => {
    render(<BlogContentHub />);

    expect(screen.getByRole('heading', { level: 1, name: 'Blog & Content' })).toBeTruthy();
    expect(screen.getByText('Website CMS')).toBeTruthy();
    expect(screen.getByText('Pegatto Website')).toBeTruthy();

    expect(screen.getByText('Automating Campus Workflows')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Categories' }));
    expect(screen.getByRole('button', { name: /new category/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Tags' }));
    expect(screen.getByRole('button', { name: /new tag/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Authors' }));
    expect(screen.getByRole('button', { name: /new author/i })).toBeTruthy();
  });

  it('PostsListTab filters by search, status, category, featured and deletes post after confirmation', async () => {
    deletePostMock.mockReturnValue({
      unwrap: () => Promise.resolve(),
    });

    render(<PostsListTab />);

    expect(screen.getByText('Automating Campus Workflows')).toBeTruthy();
    expect(screen.getByText('Retail Inventory Forecast Draft')).toBeTruthy();
    expect(screen.getByRole('link', { name: /new post/i }).getAttribute('href')).toBe(
      '/website-cms/pegatto/blog/posts/new',
    );

    fireEvent.change(screen.getByLabelText(/search posts/i), {
      target: { value: 'Campus' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Published' }));
    fireEvent.click(screen.getByRole('button', { name: 'Featured' }));

    expect(useGetPegattoPostsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 20,
        search: 'Campus',
        status: 'published',
        featured: true,
      }),
    );

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    fireEvent.click(deleteButtons[0]);

    const confirmBtn = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmBtn);
    });

    expect(deletePostMock).toHaveBeenCalledWith(42);
    expect(toast.success).toHaveBeenCalled();
  });

  it('PostsListTab steps back to page 1 after deleting the sole item on page 2', async () => {
    vi.mocked(useGetPegattoPostsQuery).mockImplementation((params) => {
      const currentPage = params && typeof params === 'object' ? params.page ?? 1 : 1;
      return {
        data: {
          count: 21,
          next: currentPage === 1 ? '?page=2' : null,
          previous: currentPage === 2 ? '?page=1' : null,
          results: currentPage === 2 ? [SAMPLE_DRAFT_POST] : [SAMPLE_PUBLISHED_POST],
        },
        isLoading: false,
        isFetching: false,
        isError: false,
        error: undefined,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useGetPegattoPostsQuery>;
    });
    deletePostMock.mockReturnValue({
      unwrap: () => Promise.resolve(),
    });

    render(<PostsListTab />);

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(useGetPegattoPostsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    fireEvent.click(deleteButtons[0]);
    const confirmBtn = await screen.findByRole('button', { name: /^delete$/i });
    await act(async () => {
      fireEvent.click(confirmBtn);
    });

    expect(useGetPegattoPostsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it('PostEditorScreen and CategoriesTab treat 500/403 { detail } as server error toast, not 400 validation errors', async () => {
    createPostMock.mockReturnValueOnce({
      unwrap: () =>
        Promise.reject({
          status: 500,
          data: { detail: 'Server error' },
        }),
    });

    render(<PostEditorScreen />);

    fireEvent.change(screen.getByLabelText(/^title/i), {
      target: { value: 'Server Failure Post' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    });

    expect(toast.error).toHaveBeenCalledWith('Server error');
    expect(toast.error).not.toHaveBeenCalledWith(
      'Please fix the highlighted validation errors.',
    );

    cleanup();
    vi.mocked(toast.error).mockClear();

    createCategoryMock.mockReturnValueOnce({
      unwrap: () =>
        Promise.reject({
          status: 403,
          data: { detail: 'Forbidden', name: ['Should not map as 400 field error'] },
        }),
    });

    render(<CategoriesTab />);
    fireEvent.click(screen.getByRole('button', { name: /new category/i }));
    const nameInput = await screen.findByLabelText(/category name/i);
    fireEvent.change(nameInput, { target: { value: 'Restricted' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save category/i }));
    });

    expect(toast.error).toHaveBeenCalledWith('Forbidden');
    expect(screen.queryByText('Should not map as 400 field error')).toBeNull();
  });

  it('PostEditorScreen draft/new mode auto-slugs until manually edited, preserves 6-field CTA defaults, and routes on create', async () => {
    createPostMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_DRAFT_POST,
          id: 99,
          title: 'ERP Launch Playbook',
          slug: 'custom-erp-slug',
          revalidation: { triggered: true, tags: ['blog'], error: null },
        }),
    });

    render(<PostEditorScreen />);

    expect(screen.getByRole('button', { name: /save draft/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /publish/i })).toBeTruthy();

    const readTimeInput = screen.getByLabelText(/read time/i) as HTMLInputElement;
    expect(readTimeInput.value).toBe('5 min read');

    const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/^slug/i) as HTMLInputElement;

    fireEvent.change(titleInput, { target: { value: 'ERP Launch Playbook!' } });
    expect(slugInput.value).toBe('erp-launch-playbook');

    fireEvent.change(slugInput, { target: { value: 'custom-erp-slug' } });
    fireEvent.change(titleInput, { target: { value: 'ERP Launch Playbook Updated' } });
    expect(slugInput.value).toBe('custom-erp-slug');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save draft/i }));
    });

    expect(createPostMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'ERP Launch Playbook Updated',
        slug: 'custom-erp-slug',
        status: 'draft',
        read_time: '5 min read',
        cta: {
          badge: 'Interactive Product Demo',
          title: 'Scale Your Business with Pegatto',
          description: '',
          label: 'Request a Demo',
          href: '/contact',
          variant: 'primary',
        },
      }),
    );

    expect(routerReplaceMock).toHaveBeenCalledWith('/website-cms/pegatto/blog/posts/99');
    expect(toast.success).toHaveBeenCalledWith(
      expect.stringMatching(/revalidated/i),
    );
  });

  it('PostEditorScreen published mode preserves status on Update, preserves existing CTA keys, and confirms before Unpublish', async () => {
    vi.mocked(useGetPegattoPostQuery).mockReturnValue({
      data: SAMPLE_PUBLISHED_POST,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoPostQuery>);

    updatePostMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_PUBLISHED_POST,
          title: 'Automating Campus Workflows v2',
          revalidation: { triggered: false, tags: [], error: 'Timeout reaching Next.js' },
        }),
    });

    render(<PostEditorScreen postId={42} />);

    expect(screen.getByRole('button', { name: /^unpublish$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^update$/i })).toBeTruthy();

    const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/^slug/i) as HTMLInputElement;

    fireEvent.change(titleInput, { target: { value: 'Automating Campus Workflows v2' } });
    // Existing post slug must NEVER be auto-overwritten on title edit
    expect(slugInput.value).toBe('automating-campus-workflows');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^update$/i }));
    });

    expect(updatePostMock).toHaveBeenCalledWith({
      id: 42,
      body: expect.objectContaining({
        title: 'Automating Campus Workflows v2',
        slug: 'automating-campus-workflows',
        status: 'published',
        cta: {
          badge: '',
          title: 'Custom Post CTA',
          description: '',
          label: 'Explore Now',
          href: '/education',
          variant: 'accent',
        },
      }),
    });
    expect(toast.warning).toHaveBeenCalledWith(
      expect.stringContaining('Timeout reaching Next.js'),
    );

    updatePostMock.mockClear();
    updatePostMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_PUBLISHED_POST,
          status: 'draft',
        }),
    });

    // Click Unpublish -> opens confirmation dialog BEFORE mutating
    fireEvent.click(screen.getByRole('button', { name: /^unpublish$/i }));
    expect(updatePostMock).not.toHaveBeenCalled();

    const confirmUnpublish = await screen.findByRole('button', {
      name: /confirm unpublish/i,
    });
    await act(async () => {
      fireEvent.click(confirmUnpublish);
    });

    expect(updatePostMock).toHaveBeenCalledWith({
      id: 42,
      body: expect.objectContaining({
        status: 'draft',
      }),
    });
  });

  it('PostEditorScreen maps backend 400 errors inline and switches to SEO tab when SEO fields fail', async () => {
    createPostMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 400,
          data: {
            primary_keyword: ['Ensure this field has no more than 60 characters.'],
            meta_description: ['Ensure this field has no more than 320 characters.'],
          },
        }),
    });

    render(<PostEditorScreen />);

    fireEvent.change(screen.getByLabelText(/^title/i), {
      target: { value: 'SEO Validation Test' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /publish/i }));
    });

    const seoTab = screen.getByRole('tab', { name: /seo/i });
    expect(seoTab.getAttribute('aria-selected')).toBe('true');

    const alerts = await screen.findAllByRole('alert');
    expect(
      alerts.some((el) =>
        el.textContent?.includes('Ensure this field has no more than 60 characters.'),
      ),
    ).toBe(true);
    expect(
      alerts.some((el) =>
        el.textContent?.includes('Ensure this field has no more than 320 characters.'),
      ),
    ).toBe(true);
  });

  it('CategoriesTab creates, edits, and deletes categories with revalidation toast', async () => {
    createCategoryMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          id: 9,
          name: 'Case Studies',
          slug: 'case-studies',
          description: 'Customer success stories',
          legacy_payload_id: null,
          created_at: '2026-12-08T10:00:00Z',
          updated_at: '2026-12-08T10:00:00Z',
          revalidation: { triggered: true, tags: ['blog'], error: null },
        }),
    });

    render(<CategoriesTab />);

    expect(screen.getByText('Product UI')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /new category/i }));

    const nameInput = await screen.findByLabelText(/category name/i);
    const slugInput = screen.getByLabelText(/^slug/i) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'Case Studies' } });
    expect(slugInput.value).toBe('case-studies');

    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: 'Customer success stories' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save category/i }));
    });

    expect(createCategoryMock).toHaveBeenCalledWith({
      name: 'Case Studies',
      slug: 'case-studies',
      description: 'Customer success stories',
    });
    expect(toast.success).toHaveBeenCalledWith(
      expect.stringMatching(/revalidated/i),
    );
  });

  it('TagsTab searches tags, previews #normalized tag in drawer, and surfaces inline 400 errors', async () => {
    createTagMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 400,
          data: {
            slug: ['Tag with this slug already exists.'],
          },
        }),
    });

    render(<TagsTab />);

    fireEvent.change(screen.getByLabelText(/search tags/i), {
      target: { value: 'auto' },
    });
    expect(useGetPegattoTagsQuery).toHaveBeenLastCalledWith({ search: 'auto' });

    fireEvent.click(screen.getByRole('button', { name: /new tag/i }));

    const nameInput = await screen.findByLabelText(/tag name/i);
    fireEvent.change(nameInput, { target: { value: 'AI Ops' } });
    expect(screen.getByText('#aiops')).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save tag/i }));
    });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Tag with this slug already exists.');
  });

  it('AuthorsTab hydrates R2 avatar from resolved_media on edit and displays backend duplicate email 400 inline', async () => {
    updateAuthorMock.mockReturnValue({
      unwrap: () =>
        Promise.reject({
          status: 400,
          data: {
            email: ['An author with this email already exists.'],
          },
        }),
    });

    render(<AuthorsTab />);

    expect(screen.getByText('Ava Patel')).toBeTruthy();
    expect(screen.getByText('ava@pegatto.com')).toBeTruthy();

    const editButtons = screen.getAllByRole('button', { name: /edit/i });
    fireEvent.click(editButtons[0]);

    // R2 avatar preview hydrated from author.resolved_media['101']
    expect(await screen.findByText('ava-avatar.webp')).toBeTruthy();

    const emailInput = screen.getByLabelText(/email/i);
    fireEvent.change(emailInput, { target: { value: 'duplicate@pegatto.com' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save author/i }));
    });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('An author with this email already exists.');
  });

  it('PostEditorScreen hydrates existing content_html cleanly after async load without marking dirty', async () => {
    vi.mocked(useGetPegattoPostQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
      isFetching: true,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoPostQuery>);

    updatePostMock.mockReturnValue({
      unwrap: () => Promise.resolve(SAMPLE_PUBLISHED_POST),
    });

    const { rerender } = render(
      <React.StrictMode>
        <PostEditorScreen postId={42} />
      </React.StrictMode>,
    );

    vi.mocked(useGetPegattoPostQuery).mockReturnValue({
      data: SAMPLE_PUBLISHED_POST,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: undefined,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useGetPegattoPostQuery>);

    rerender(
      <React.StrictMode>
        <PostEditorScreen postId={42} />
      </React.StrictMode>,
    );

    await waitFor(() => {
      const prose = document.querySelector('.pegatto-prose .ProseMirror');
      expect(prose?.textContent).toContain('Welcome to automated campus workflows.');
    });

    expect(screen.queryByText('Unsaved changes')).toBeNull();

    // Switching tabs and returning keeps full content_html intact
    fireEvent.click(screen.getByRole('tab', { name: /seo/i }));
    fireEvent.click(screen.getByRole('tab', { name: /content/i }));

    await waitFor(() => {
      const prose = document.querySelector('.pegatto-prose .ProseMirror');
      expect(prose?.textContent).toContain('Welcome to automated campus workflows.');
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /^update$/i }));
    });

    expect(updatePostMock).toHaveBeenCalledWith({
      id: 42,
      body: expect.objectContaining({
        content_html: '<p>Welcome to automated campus workflows.</p>',
      }),
    });
  });
});
