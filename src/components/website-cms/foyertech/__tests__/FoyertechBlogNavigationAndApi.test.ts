import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMenuGroups, isRouteActive } from '@/components/layout/Navigation';
import { baseApi } from '@/service/baseApi';
import {
  type CmsMediaReference,
  buildFoyertechBlogPostsQueryParams,
  foyertechCmsApi,
  useCreateFoyertechBlogAuthorMutation,
  useCreateFoyertechBlogCategoryMutation,
  useCreateFoyertechBlogPostMutation,
  useCreateFoyertechBlogTagMutation,
  useDeleteFoyertechBlogAuthorMutation,
  useDeleteFoyertechBlogCategoryMutation,
  useDeleteFoyertechBlogPostMutation,
  useDeleteFoyertechBlogTagMutation,
  useGetFoyertechBlogAuthorsQuery,
  useGetFoyertechBlogCategoriesQuery,
  useGetFoyertechBlogPostQuery,
  useGetFoyertechBlogPostsQuery,
  useGetFoyertechBlogTagsQuery,
  useUpdateFoyertechBlogAuthorMutation,
  useUpdateFoyertechBlogCategoryMutation,
  useUpdateFoyertechBlogPostMutation,
  useUpdateFoyertechBlogTagMutation,
} from '@/service/api/foyertechCmsApi';

const EXPECTED_BLOG_ENDPOINTS = [
  'getFoyertechBlogPosts',
  'getFoyertechBlogPost',
  'createFoyertechBlogPost',
  'updateFoyertechBlogPost',
  'deleteFoyertechBlogPost',
  'getFoyertechBlogCategories',
  'createFoyertechBlogCategory',
  'updateFoyertechBlogCategory',
  'deleteFoyertechBlogCategory',
  'getFoyertechBlogTags',
  'createFoyertechBlogTag',
  'updateFoyertechBlogTag',
  'deleteFoyertechBlogTag',
  'getFoyertechBlogAuthors',
  'createFoyertechBlogAuthor',
  'updateFoyertechBlogAuthor',
  'deleteFoyertechBlogAuthor',
] as const;

describe('Navigation Website CMS -> Foyertech Website Blog & Articles', () => {
  it('registers Blog & Articles immediately after Content & Pages under Foyertech Website', () => {
    const groups = getMenuGroups();
    const cmsGroup = groups.find((group) => group.title === 'Website CMS');
    expect(cmsGroup).toBeDefined();

    const foyertechItem = cmsGroup?.items.find((item) => item.label === 'Foyertech Website');
    expect(foyertechItem).toBeDefined();

    const subItems = foyertechItem?.subItems ?? [];
    const contentIdx = subItems.findIndex(
      (sub) => sub.label === 'Content & Pages' && sub.path === '/website-cms/foyertech/pages',
    );
    expect(contentIdx).toBeGreaterThanOrEqual(0);
    expect(subItems[contentIdx + 1]).toEqual({
      label: 'Blog & Articles',
      path: '/website-cms/foyertech/blog',
    });
  });

  it('highlights Blog & Articles for /blog, /blog/posts/new, and /blog/posts/12 without highlighting Content & Pages', () => {
    expect(isRouteActive('/website-cms/foyertech/blog', '/website-cms/foyertech/blog')).toBe(true);
    expect(
      isRouteActive('/website-cms/foyertech/blog', '/website-cms/foyertech/blog/posts/new'),
    ).toBe(true);
    expect(
      isRouteActive('/website-cms/foyertech/blog', '/website-cms/foyertech/blog/posts/12'),
    ).toBe(true);

    expect(isRouteActive('/website-cms/foyertech/pages', '/website-cms/foyertech/blog')).toBe(
      false,
    );
    expect(
      isRouteActive('/website-cms/foyertech/pages', '/website-cms/foyertech/blog/posts/new'),
    ).toBe(false);
    expect(
      isRouteActive('/website-cms/foyertech/pages', '/website-cms/foyertech/blog/posts/12'),
    ).toBe(false);

    expect(isRouteActive('/website-cms/foyertech/blog', '/website-cms/foyertech/pages')).toBe(
      false,
    );
  });
});

describe('foyertechCmsApi blog query helpers and hooks', () => {
  it('supports blog_post and blog_author in CmsMediaReference.type', () => {
    const refs: CmsMediaReference[] = [
      { type: 'blog_post', slug: 'my-post', tags: ['collection:blog:my-post'] },
      { type: 'blog_author', slug: 'jane-doe', tags: ['collection:blog:author:jane-doe'] },
    ];
    expect(refs.map((r) => r.type)).toEqual(['blog_post', 'blog_author']);
  });

  it('buildFoyertechBlogPostsQueryParams encodes non-empty params and omits empty ones', () => {
    expect(buildFoyertechBlogPostsQueryParams()).toBe('');
    expect(buildFoyertechBlogPostsQueryParams({})).toBe('');
    expect(
      buildFoyertechBlogPostsQueryParams({
        page: 1,
        status: '',
        category: '   ',
        author: '',
        search: '   ',
        featured: undefined,
      }),
    ).toBe('page=1');

    expect(
      buildFoyertechBlogPostsQueryParams({
        page: 2,
        page_size: 20,
        status: 'published',
        category: 5,
        author: 'jane-doe',
        featured: false,
        search: ' ai & cloud ',
      }),
    ).toBe(
      'page=2&page_size=20&status=published&category=5&author=jane-doe&featured=false&search=ai+%26+cloud',
    );
  });

  it('exposes all 17 blog endpoints and exports all 17 blog hooks', () => {
    for (const endpointName of EXPECTED_BLOG_ENDPOINTS) {
      expect(foyertechCmsApi.endpoints[endpointName]).toBeDefined();
    }

    const exportedHooks = [
      useGetFoyertechBlogPostsQuery,
      useGetFoyertechBlogPostQuery,
      useCreateFoyertechBlogPostMutation,
      useUpdateFoyertechBlogPostMutation,
      useDeleteFoyertechBlogPostMutation,
      useGetFoyertechBlogCategoriesQuery,
      useCreateFoyertechBlogCategoryMutation,
      useUpdateFoyertechBlogCategoryMutation,
      useDeleteFoyertechBlogCategoryMutation,
      useGetFoyertechBlogTagsQuery,
      useCreateFoyertechBlogTagMutation,
      useUpdateFoyertechBlogTagMutation,
      useDeleteFoyertechBlogTagMutation,
      useGetFoyertechBlogAuthorsQuery,
      useCreateFoyertechBlogAuthorMutation,
      useUpdateFoyertechBlogAuthorMutation,
      useDeleteFoyertechBlogAuthorMutation,
    ];
    expect(exportedHooks).toHaveLength(17);
    for (const hook of exportedHooks) {
      expect(typeof hook).toBe('function');
    }
  });
});

describe('foyertechCmsApi blog endpoint dispatch paths and methods', () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = 'http://127.0.0.1:8001';
  });

  afterEach(() => {
    if (originalApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    }
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('dispatches blog posts, categories, tags, and authors requests to expected URLs and methods', async () => {
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      const method = input instanceof Request ? input.method : 'GET';
      if (method === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      const body = url.includes('/blog/posts/?')
        ? { count: 0, next: null, previous: null, results: [] }
        : url.includes('/blog/posts/12/')
          ? { id: 12, title: 'Updated' }
          : [];
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const store = configureStore({
      reducer: {
        [baseApi.reducerPath]: baseApi.reducer,
      },
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(baseApi.middleware),
    });

    await store.dispatch(
      foyertechCmsApi.endpoints.getFoyertechBlogPosts.initiate({
        page: 2,
        status: 'published',
        featured: true,
      }),
    );
    await store.dispatch(
      foyertechCmsApi.endpoints.updateFoyertechBlogPost.initiate({
        id: 12,
        body: { title: 'Updated' },
      }),
    );
    await store.dispatch(
      foyertechCmsApi.endpoints.getFoyertechBlogTags.initiate({ search: ' cloud ' }),
    );
    await store.dispatch(
      foyertechCmsApi.endpoints.createFoyertechBlogCategory.initiate({ name: 'Guides' }),
    );
    await store.dispatch(foyertechCmsApi.endpoints.deleteFoyertechBlogAuthor.initiate(4));

    const calls = fetchMock.mock.calls.map(([req]) => {
      if (req instanceof Request) {
        return { url: req.url, method: req.method };
      }
      return { url: String(req), method: 'GET' };
    });

    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/blog/posts/?page=2&status=published&featured=true',
      method: 'GET',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/blog/posts/12/',
      method: 'PATCH',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/blog/tags/?search=cloud',
      method: 'GET',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/blog/categories/',
      method: 'POST',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/blog/authors/4/',
      method: 'DELETE',
    });
  });
});
