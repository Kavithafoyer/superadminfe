import fs from 'node:fs';
import path from 'node:path';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi } from '../../baseApi';
import { type CmsFieldDef } from '../foyertechCmsApi';
import {
  PEGATTO_ASSESSMENT_PRODUCTS,
  PEGATTO_AUTHOR_ROLES,
  PEGATTO_COMMENT_STATUSES,
  PEGATTO_CTA_VARIANTS,
  PEGATTO_EMAIL_PURPOSES,
  PEGATTO_LANDING_INDUSTRIES,
  PEGATTO_MAX_IMAGE_BYTES,
  PEGATTO_MAX_VIDEO_BYTES,
  PEGATTO_NEWSLETTER_SOURCES,
  PEGATTO_NEWSLETTER_STATUSES,
  PEGATTO_PRODUCT_DEMO_OPTIONS,
  PEGATTO_PUBLISH_STATUSES,
  buildPegattoDeleteMediaUrl,
  buildPegattoMediaUploadFormData,
  buildPegattoQueryString,
  pegattoCmsApi,
  useCreatePegattoAssessmentTemplateMutation,
  useCreatePegattoAuthorMutation,
  useCreatePegattoCategoryMutation,
  useCreatePegattoEmailConfigMutation,
  useCreatePegattoLandingPageMutation,
  useCreatePegattoNewsletterSubscriberMutation,
  useCreatePegattoPostMutation,
  useCreatePegattoProductDemoMutation,
  useCreatePegattoTagMutation,
  useDeletePegattoAssessmentSubmissionMutation,
  useDeletePegattoAssessmentTemplateMutation,
  useDeletePegattoAuthorMutation,
  useDeletePegattoCategoryMutation,
  useDeletePegattoCommentMutation,
  useDeletePegattoEmailConfigMutation,
  useDeletePegattoLandingPageMutation,
  useDeletePegattoMediaMutation,
  useDeletePegattoNewsletterSubscriberMutation,
  useDeletePegattoPostMutation,
  useDeletePegattoProductDemoMutation,
  useDeletePegattoTagMutation,
  useGetPegattoAssessmentSubmissionQuery,
  useGetPegattoAssessmentSubmissionsQuery,
  useGetPegattoAssessmentTemplatesQuery,
  useGetPegattoAuthorsQuery,
  useGetPegattoCategoriesQuery,
  useGetPegattoCommentsOverviewQuery,
  useGetPegattoEmailConfigsQuery,
  useGetPegattoEmailSettingsQuery,
  useGetPegattoLandingPageQuery,
  useGetPegattoLandingPagesQuery,
  useGetPegattoMediaListQuery,
  useGetPegattoMediaQuery,
  useGetPegattoNewsletterSubscribersQuery,
  useGetPegattoPageQuery,
  useGetPegattoPagesQuery,
  useGetPegattoPostCommentsThreadQuery,
  useGetPegattoPostQuery,
  useGetPegattoPostsQuery,
  useGetPegattoProductDemosQuery,
  useGetPegattoProductPageQuery,
  useGetPegattoProductPagesQuery,
  useGetPegattoSchemasQuery,
  useGetPegattoTagsQuery,
  usePatchPegattoPageMutation,
  usePatchPegattoProductPageMutation,
  useReplyPegattoCommentMutation,
  useTestPegattoEmailConfigMutation,
  useUpdatePegattoAssessmentTemplateMutation,
  useUpdatePegattoAuthorMutation,
  useUpdatePegattoCategoryMutation,
  useUpdatePegattoCommentStatusMutation,
  useUpdatePegattoEmailConfigMutation,
  useUpdatePegattoEmailSettingsMutation,
  useUpdatePegattoLandingPageMutation,
  useUpdatePegattoMediaMutation,
  useUpdatePegattoNewsletterSubscriberMutation,
  useUpdatePegattoPostMutation,
  useUpdatePegattoProductDemoMutation,
  useUpdatePegattoTagMutation,
  useUploadPegattoMediaMutation,
  validatePegattoMediaFile,
} from '../pegattoCmsApi';

const EXPECTED_PEGATTO_TAGS = [
  'PegattoCmsMedia',
  'PegattoCmsAuthors',
  'PegattoCmsCategories',
  'PegattoCmsTags',
  'PegattoCmsPosts',
  'PegattoCmsLandingPages',
  'PegattoCmsProductDemos',
  'PegattoCmsComments',
  'PegattoCmsNewsletter',
  'PegattoCmsAssessmentTemplates',
  'PegattoCmsAssessmentSubmissions',
  'PegattoCmsEmailConfigs',
  'PegattoCmsEmailSettings',
  'PegattoCmsSchemas',
  'PegattoCmsPages',
  'PegattoCmsProductPages',
] as const;

const EXPECTED_ENDPOINTS = [
  'getPegattoMediaList',
  'getPegattoMedia',
  'uploadPegattoMedia',
  'updatePegattoMedia',
  'deletePegattoMedia',
  'getPegattoAuthors',
  'createPegattoAuthor',
  'updatePegattoAuthor',
  'deletePegattoAuthor',
  'getPegattoCategories',
  'createPegattoCategory',
  'updatePegattoCategory',
  'deletePegattoCategory',
  'getPegattoTags',
  'createPegattoTag',
  'updatePegattoTag',
  'deletePegattoTag',
  'getPegattoPosts',
  'getPegattoPost',
  'createPegattoPost',
  'updatePegattoPost',
  'deletePegattoPost',
  'getPegattoLandingPages',
  'getPegattoLandingPage',
  'createPegattoLandingPage',
  'updatePegattoLandingPage',
  'deletePegattoLandingPage',
  'getPegattoProductDemos',
  'createPegattoProductDemo',
  'updatePegattoProductDemo',
  'deletePegattoProductDemo',
  'getPegattoCommentsOverview',
  'getPegattoPostCommentsThread',
  'replyPegattoComment',
  'updatePegattoCommentStatus',
  'deletePegattoComment',
  'getPegattoNewsletterSubscribers',
  'createPegattoNewsletterSubscriber',
  'updatePegattoNewsletterSubscriber',
  'deletePegattoNewsletterSubscriber',
  'getPegattoAssessmentTemplates',
  'createPegattoAssessmentTemplate',
  'updatePegattoAssessmentTemplate',
  'deletePegattoAssessmentTemplate',
  'getPegattoAssessmentSubmissions',
  'getPegattoAssessmentSubmission',
  'deletePegattoAssessmentSubmission',
  'getPegattoEmailConfigs',
  'createPegattoEmailConfig',
  'updatePegattoEmailConfig',
  'deletePegattoEmailConfig',
  'testPegattoEmailConfig',
  'getPegattoEmailSettings',
  'updatePegattoEmailSettings',
  'getPegattoSchemas',
  'getPegattoPages',
  'getPegattoPage',
  'patchPegattoPage',
  'getPegattoProductPages',
  'getPegattoProductPage',
  'patchPegattoProductPage',
] as const;

describe('pegattoCmsApi & baseApi tagTypes', () => {
  it('registers all 16 PegattoCms* tagTypes on baseApi and no PegattoCmsLeads tag', () => {
    const baseApiSource = fs.readFileSync(
      path.resolve(__dirname, '../../baseApi.ts'),
      'utf8',
    );
    for (const tag of EXPECTED_PEGATTO_TAGS) {
      expect(baseApiSource).toContain(`"${tag}"`);
    }
    expect(baseApiSource).not.toContain('PegattoCmsLeads');
  });

  it('defines exact upload limits and choice constants matching pegatto_cms/constants.py', () => {
    expect(PEGATTO_MAX_IMAGE_BYTES).toBe(2 * 1024 * 1024);
    expect(PEGATTO_MAX_VIDEO_BYTES).toBe(80 * 1024 * 1024);

    expect(PEGATTO_AUTHOR_ROLES.map((c) => c.value)).toEqual([
      'super_admin',
      'admin',
      'content_manager',
      'author',
      'reviewer',
    ]);
    expect(PEGATTO_PUBLISH_STATUSES.map((c) => c.value)).toEqual(['draft', 'published']);
    expect(PEGATTO_CTA_VARIANTS.map((c) => c.value)).toEqual(['primary', 'secondary', 'accent']);
    expect(PEGATTO_LANDING_INDUSTRIES.map((c) => c.value)).toEqual([
      'pegatto-education',
      'pegatto-it',
      'pegatto-people',
      'pegatto-retail',
      'pegatto-real-estate',
    ]);
    expect(PEGATTO_PRODUCT_DEMO_OPTIONS.map((c) => c.value)).toEqual([
      'education',
      'it',
      'retail',
      'real-estate',
      'people',
      'qintra',
    ]);
    expect(PEGATTO_ASSESSMENT_PRODUCTS.map((c) => c.value)).toEqual([
      'education',
      'it',
      'retail',
      'real-estate',
      'people',
    ]);
    expect(PEGATTO_COMMENT_STATUSES.map((c) => c.value)).toEqual(['published', 'pending', 'spam']);
    expect(PEGATTO_NEWSLETTER_STATUSES.map((c) => c.value)).toEqual(['active', 'unsubscribed']);
    expect(PEGATTO_NEWSLETTER_SOURCES.map((c) => c.value)).toEqual([
      'blog_cta',
      'contact_form',
      'product_enquiry',
      'footer',
      'other',
    ]);
    expect(PEGATTO_EMAIL_PURPOSES.map((c) => c.value)).toEqual([
      'default',
      'notifications',
      'newsletters',
      'partners',
      'other',
    ]);
  });

  it('exposes all 61 endpoints on pegattoCmsApi.endpoints and exports all 61 hooks', () => {
    for (const endpointName of EXPECTED_ENDPOINTS) {
      expect(pegattoCmsApi.endpoints[endpointName]).toBeDefined();
    }

    const exportedHooks = [
      useGetPegattoMediaListQuery,
      useGetPegattoMediaQuery,
      useUploadPegattoMediaMutation,
      useUpdatePegattoMediaMutation,
      useDeletePegattoMediaMutation,
      useGetPegattoAuthorsQuery,
      useCreatePegattoAuthorMutation,
      useUpdatePegattoAuthorMutation,
      useDeletePegattoAuthorMutation,
      useGetPegattoCategoriesQuery,
      useCreatePegattoCategoryMutation,
      useUpdatePegattoCategoryMutation,
      useDeletePegattoCategoryMutation,
      useGetPegattoTagsQuery,
      useCreatePegattoTagMutation,
      useUpdatePegattoTagMutation,
      useDeletePegattoTagMutation,
      useGetPegattoPostsQuery,
      useGetPegattoPostQuery,
      useCreatePegattoPostMutation,
      useUpdatePegattoPostMutation,
      useDeletePegattoPostMutation,
      useGetPegattoLandingPagesQuery,
      useGetPegattoLandingPageQuery,
      useCreatePegattoLandingPageMutation,
      useUpdatePegattoLandingPageMutation,
      useDeletePegattoLandingPageMutation,
      useGetPegattoProductDemosQuery,
      useCreatePegattoProductDemoMutation,
      useUpdatePegattoProductDemoMutation,
      useDeletePegattoProductDemoMutation,
      useGetPegattoCommentsOverviewQuery,
      useGetPegattoPostCommentsThreadQuery,
      useReplyPegattoCommentMutation,
      useUpdatePegattoCommentStatusMutation,
      useDeletePegattoCommentMutation,
      useGetPegattoNewsletterSubscribersQuery,
      useCreatePegattoNewsletterSubscriberMutation,
      useUpdatePegattoNewsletterSubscriberMutation,
      useDeletePegattoNewsletterSubscriberMutation,
      useGetPegattoAssessmentTemplatesQuery,
      useCreatePegattoAssessmentTemplateMutation,
      useUpdatePegattoAssessmentTemplateMutation,
      useDeletePegattoAssessmentTemplateMutation,
      useGetPegattoAssessmentSubmissionsQuery,
      useGetPegattoAssessmentSubmissionQuery,
      useDeletePegattoAssessmentSubmissionMutation,
      useGetPegattoEmailConfigsQuery,
      useCreatePegattoEmailConfigMutation,
      useUpdatePegattoEmailConfigMutation,
      useDeletePegattoEmailConfigMutation,
      useTestPegattoEmailConfigMutation,
      useGetPegattoEmailSettingsQuery,
      useUpdatePegattoEmailSettingsMutation,
      useGetPegattoSchemasQuery,
      useGetPegattoPagesQuery,
      useGetPegattoPageQuery,
      usePatchPegattoPageMutation,
      useGetPegattoProductPagesQuery,
      useGetPegattoProductPageQuery,
      usePatchPegattoProductPageMutation,
    ];
    expect(exportedHooks).toHaveLength(61);
    for (const hook of exportedHooks) {
      expect(typeof hook).toBe('function');
    }
  });
});

describe('pegattoCmsApi pure helpers', () => {
  it('validatePegattoMediaFile enforces 2 MB image limit, 80 MB video limit, and allowed file types', () => {
    const validImage = new File([new Uint8Array(1024)], 'hero.webp', { type: 'image/webp' });
    expect(validatePegattoMediaFile(validImage)).toBeNull();

    const exactLimitImage = new File([new Uint8Array(PEGATTO_MAX_IMAGE_BYTES)], 'exact.png', {
      type: 'image/png',
    });
    expect(validatePegattoMediaFile(exactLimitImage)).toBeNull();

    const oversizedImage = new File([new Uint8Array(PEGATTO_MAX_IMAGE_BYTES + 1)], 'huge.jpg', {
      type: 'image/jpeg',
    });
    expect(validatePegattoMediaFile(oversizedImage)).toMatch(/2 MB/i);

    const validVideoByExt = new File([new Uint8Array(2048)], 'demo.mp4', {
      type: 'application/octet-stream',
    });
    expect(validatePegattoMediaFile(validVideoByExt)).toBeNull();

    const oversizedVideo = {
      name: 'demo.mp4',
      type: 'video/mp4',
      size: PEGATTO_MAX_VIDEO_BYTES + 1,
    } as File;
    expect(validatePegattoMediaFile(oversizedVideo)).toMatch(/80 MB/i);

    const emptyFile = new File([], 'empty.png', { type: 'image/png' });
    expect(validatePegattoMediaFile(emptyFile)).toMatch(/empty/i);

    const disallowedFile = new File(['hello'], 'notes.pdf', { type: 'application/pdf' });
    expect(validatePegattoMediaFile(disallowedFile)).toMatch(/unsupported/i);
  });

  it('buildPegattoMediaUploadFormData appends file, trimmed alt, optional caption, notes, and category', () => {
    const file = new File(['img'], 'cover.png', { type: 'image/png' });
    const formData = buildPegattoMediaUploadFormData(file, {
      alt: '  Cover image  ',
      caption: '  Product hero  ',
      notes: '  Used on blog  ',
      category: 4,
    });

    expect(formData).toBeInstanceOf(FormData);
    expect(formData.get('file')).toBe(file);
    expect(formData.get('alt')).toBe('Cover image');
    expect(formData.get('caption')).toBe('Product hero');
    expect(formData.get('notes')).toBe('Used on blog');
    expect(formData.get('category')).toBe('4');

    const minimalForm = buildPegattoMediaUploadFormData(file, {
      alt: 'Minimal',
      category: null,
    });
    expect(minimalForm.get('alt')).toBe('Minimal');
    expect(minimalForm.get('category')).toBeNull();
  });

  it('buildPegattoDeleteMediaUrl formats force flag cleanly', () => {
    expect(buildPegattoDeleteMediaUrl(9)).toBe('pegatto-cms/admin/media/9/');
    expect(buildPegattoDeleteMediaUrl(9, false)).toBe('pegatto-cms/admin/media/9/');
    expect(buildPegattoDeleteMediaUrl(9, true)).toBe('pegatto-cms/admin/media/9/?force=true');
  });

  it('buildPegattoQueryString omits empty, null, undefined, and whitespace-only values', () => {
    expect(buildPegattoQueryString()).toBe('');
    expect(buildPegattoQueryString({})).toBe('');
    expect(
      buildPegattoQueryString({
        page: 1,
        search: '   ',
        status: '',
        category: null,
        featured: undefined,
      }),
    ).toBe('page=1');
    expect(
      buildPegattoQueryString({
        status: 'published',
        featured: true,
        page: 2,
        page_size: 20,
        search: ' erp ',
      }),
    ).toBe('status=published&featured=true&page=2&page_size=20&search=erp');
  });
});

describe('pegattoCmsApi endpoint dispatch paths and methods', () => {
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

  it('dispatches requests to pegatto-cms/admin endpoints with expected URLs and HTTP methods', async () => {
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      let body: unknown = { count: 0, next: null, previous: null, results: [] };
      if (url.includes('/test/')) {
        body = { ok: true, error: null };
      } else if (url.includes('/comments/overview/') || url.includes('/comments/thread/')) {
        body = [];
      } else if (url.includes('/comments/reply/') || url.includes('/status/')) {
        body = { id: 1, replies: [] };
      } else if (url.includes('/email-settings/')) {
        body = { id: 1, enabled: true, recipient_emails: ['admin@pegatto.in'] };
      }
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
      pegattoCmsApi.endpoints.getPegattoMediaList.initiate({
        resource_type: 'image',
        search: 'banner',
        page: 2,
      }),
    );
    await store.dispatch(
      pegattoCmsApi.endpoints.deletePegattoMedia.initiate({ id: 14, force: true }),
    );
    await store.dispatch(
      pegattoCmsApi.endpoints.getPegattoPosts.initiate({
        status: 'published',
        featured: true,
        search: 'ai',
      }),
    );
    await store.dispatch(
      pegattoCmsApi.endpoints.getPegattoPostCommentsThread.initiate(42),
    );
    await store.dispatch(
      pegattoCmsApi.endpoints.replyPegattoComment.initiate({
        post_id: 42,
        parent_id: 5,
        content: 'Thanks for reading!',
      }),
    );
    await store.dispatch(
      pegattoCmsApi.endpoints.updatePegattoCommentStatus.initiate({
        id: 5,
        status: 'published',
      }),
    );
    await store.dispatch(
      pegattoCmsApi.endpoints.getPegattoAssessmentSubmissions.initiate({
        product: 'education',
        requested_demo: true,
      }),
    );
    await store.dispatch(
      pegattoCmsApi.endpoints.testPegattoEmailConfig.initiate({
        id: 3,
        to: 'ops@pegatto.in',
      }),
    );
    await store.dispatch(
      pegattoCmsApi.endpoints.updatePegattoEmailSettings.initiate({
        enabled: true,
        notify_comments: false,
      }),
    );

    const calls = fetchMock.mock.calls.map(([req]) => {
      if (req instanceof Request) {
        return { url: req.url, method: req.method };
      }
      return { url: String(req), method: 'GET' };
    });

    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/media/?resource_type=image&search=banner&page=2',
      method: 'GET',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/media/14/?force=true',
      method: 'DELETE',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/posts/?status=published&featured=true&search=ai',
      method: 'GET',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/comments/thread/42/',
      method: 'GET',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/comments/reply/',
      method: 'POST',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/comments/5/status/',
      method: 'PATCH',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/assessment-submissions/?product=education&requested_demo=true',
      method: 'GET',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/email-configs/3/test/',
      method: 'POST',
    });
    expect(calls).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/email-settings/',
      method: 'PATCH',
    });
  });

  it('createPegattoPost and updatePegattoPost invalidate PegattoCmsComments OVERVIEW tag', async () => {
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      let body: unknown = { id: 99, title: 'Post', slug: 'post', status: 'draft' };
      if (url.includes('/comments/overview/')) {
        body = [];
      }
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
      pegattoCmsApi.endpoints.getPegattoCommentsOverview.initiate(),
    );
    const overviewCallsCount = () =>
      fetchMock.mock.calls.filter(([req]) => {
        const url = req instanceof Request ? req.url : String(req);
        return url.includes('/comments/overview/');
      }).length;

    expect(overviewCallsCount()).toBe(1);

    await store.dispatch(
      pegattoCmsApi.endpoints.createPegattoPost.initiate({
        title: 'New Post',
        slug: 'new-post',
        content_html: '<p>Hello</p>',
        status: 'draft',
      }),
    );
    await vi.waitFor(() => {
      expect(overviewCallsCount()).toBe(2);
    });

    await store.dispatch(
      pegattoCmsApi.endpoints.updatePegattoPost.initiate({
        id: 99,
        body: { title: 'Renamed Post' },
      }),
    );
    await vi.waitFor(() => {
      expect(overviewCallsCount()).toBe(3);
    });
  });

  it('dispatches schemas, pages, and product-pages GET/PATCH endpoints with expected URLs, methods, payloads, and schema shape', async () => {
    const schemaPayload = {
      pages: {
        home: {
          slug: 'home',
          title: 'Home Page',
          tabs: [
            {
              name: 'hero',
              label: 'Hero',
              fields: [
                { name: 'headline', label: 'Headline', type: 'text', hint: 'Main title' },
                { name: 'hero_media', label: 'Hero Media', type: 'media', accept: 'image' },
              ],
            },
          ],
        },
      },
      product: {
        slug: 'product',
        title: 'Product Page',
        tabs: [
          {
            name: 'overview',
            label: 'Overview',
            fields: [
              { name: 'summary', label: 'Summary', type: 'textarea', rows: 4 },
              {
                name: 'features',
                label: 'Features',
                type: 'array',
                itemLabel: 'Feature',
                fields: [{ name: 'title', label: 'Title', type: 'text' }],
              },
            ],
          },
        ],
      },
    };

    const recordedRequests: Array<{ url: string; method: string; body: string | null }> = [];
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      const method = input instanceof Request ? input.method : 'GET';
      const reqBody = input instanceof Request ? await input.clone().text() : null;
      recordedRequests.push({ url, method, body: reqBody });

      let body: unknown = [];
      if (url.endsWith('/schemas/')) {
        body = schemaPayload;
      } else if (url.endsWith('/pages/')) {
        body = [{ id: 1, slug: 'home', title: 'Home', updated_at: '2026-12-14T00:00:00Z', updated_by: 1 }];
      } else if (url.endsWith('/pages/home/')) {
        body = {
          id: 1,
          slug: 'home',
          title: method === 'PATCH' ? 'Updated Home' : 'Home',
          content: { hero: { headline: 'Welcome' } },
          resolved_media: {},
          updated_at: '2026-12-14T00:00:00Z',
          updated_by: 1,
        };
      } else if (url.endsWith('/product-pages/')) {
        body = [
          {
            id: 2,
            slug: 'pegatto-it',
            title: 'Pegatto IT',
            display_order: 1,
            updated_at: '2026-12-14T00:00:00Z',
            updated_by: 1,
          },
        ];
      } else if (url.endsWith('/product-pages/pegatto-it/')) {
        body = {
          id: 2,
          slug: 'pegatto-it',
          title: method === 'PATCH' ? 'Updated IT' : 'Pegatto IT',
          display_order: 1,
          content: { overview: { summary: 'IT ops' } },
          resolved_media: {},
          updated_at: '2026-12-14T00:00:00Z',
          updated_by: 1,
        };
      }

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

    const schemasRes = await store.dispatch(
      pegattoCmsApi.endpoints.getPegattoSchemas.initiate(),
    );
    expect(schemasRes.data).toEqual(schemaPayload);
    expect(schemasRes.data?.pages.home.slug).toBe('home');
    expect(schemasRes.data?.product.slug).toBe('product');

    const typedField: CmsFieldDef = {
      name: 'hero_media',
      label: 'Hero Media',
      type: 'media',
      accept: 'image',
      hint: 'Recommended 16:9',
      rows: 4,
      itemLabel: 'Slide',
    };
    expect(typedField.accept).toBe('image');

    const countGet = (suffix: string) =>
      recordedRequests.filter((r) => r.method === 'GET' && r.url.endsWith(suffix)).length;

    await store.dispatch(pegattoCmsApi.endpoints.getPegattoPages.initiate());
    await store.dispatch(pegattoCmsApi.endpoints.getPegattoPage.initiate('home'));
    expect(countGet('/pages/')).toBe(1);
    expect(countGet('/pages/home/')).toBe(1);

    await store.dispatch(
      pegattoCmsApi.endpoints.patchPegattoPage.initiate({
        slug: 'home',
        body: { title: 'Updated Home', content: { hero: { headline: 'New' } } },
      }),
    );

    await vi.waitFor(() => {
      expect(countGet('/pages/')).toBe(2);
      expect(countGet('/pages/home/')).toBe(2);
    });

    await store.dispatch(pegattoCmsApi.endpoints.getPegattoProductPages.initiate());
    await store.dispatch(
      pegattoCmsApi.endpoints.getPegattoProductPage.initiate('pegatto-it'),
    );
    expect(countGet('/product-pages/')).toBe(1);
    expect(countGet('/product-pages/pegatto-it/')).toBe(1);

    await store.dispatch(
      pegattoCmsApi.endpoints.patchPegattoProductPage.initiate({
        slug: 'pegatto-it',
        body: { title: 'Updated IT', content: { overview: { summary: 'Updated' } } },
      }),
    );

    await vi.waitFor(() => {
      expect(countGet('/product-pages/')).toBe(2);
      expect(countGet('/product-pages/pegatto-it/')).toBe(2);
    });

    expect(recordedRequests).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/schemas/',
      method: 'GET',
      body: '',
    });
    expect(recordedRequests).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/pages/',
      method: 'GET',
      body: '',
    });
    expect(recordedRequests).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/pages/home/',
      method: 'GET',
      body: '',
    });
    expect(recordedRequests).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/pages/home/',
      method: 'PATCH',
      body: JSON.stringify({
        title: 'Updated Home',
        content: { hero: { headline: 'New' } },
      }),
    });
    expect(recordedRequests).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/product-pages/',
      method: 'GET',
      body: '',
    });
    expect(recordedRequests).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/product-pages/pegatto-it/',
      method: 'GET',
      body: '',
    });
    expect(recordedRequests).toContainEqual({
      url: 'http://127.0.0.1:8001/pegatto_superadmin/pegatto-cms/admin/product-pages/pegatto-it/',
      method: 'PATCH',
      body: JSON.stringify({
        title: 'Updated IT',
        content: { overview: { summary: 'Updated' } },
      }),
    });
  });

  it('updatePegattoMedia and deletePegattoMedia invalidate PegattoCmsPages and PegattoCmsProductPages', async () => {
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      let body: unknown = {};
      if (url.endsWith('/pages/')) {
        body = [{ id: 1, slug: 'home', title: 'Home', updated_at: '2026-12-14T00:00:00Z', updated_by: 1 }];
      } else if (url.endsWith('/pages/home/')) {
        body = {
          id: 1,
          slug: 'home',
          title: 'Home',
          content: {},
          resolved_media: {},
          updated_at: '2026-12-14T00:00:00Z',
          updated_by: 1,
        };
      } else if (url.endsWith('/product-pages/')) {
        body = [
          {
            id: 2,
            slug: 'pegatto-it',
            title: 'Pegatto IT',
            display_order: 1,
            updated_at: '2026-12-14T00:00:00Z',
            updated_by: 1,
          },
        ];
      } else if (url.endsWith('/product-pages/pegatto-it/')) {
        body = {
          id: 2,
          slug: 'pegatto-it',
          title: 'Pegatto IT',
          display_order: 1,
          content: {},
          resolved_media: {},
          updated_at: '2026-12-14T00:00:00Z',
          updated_by: 1,
        };
      } else if (url.includes('/media/')) {
        body = { id: 7, alt: 'Updated alt' };
      }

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

    const countPath = (suffix: string) =>
      fetchMock.mock.calls.filter(([req]) => {
        const url = req instanceof Request ? req.url : String(req);
        const method = req instanceof Request ? req.method : 'GET';
        return method === 'GET' && url.endsWith(suffix);
      }).length;

    await store.dispatch(pegattoCmsApi.endpoints.getPegattoPages.initiate());
    await store.dispatch(pegattoCmsApi.endpoints.getPegattoPage.initiate('home'));
    await store.dispatch(pegattoCmsApi.endpoints.getPegattoProductPages.initiate());
    await store.dispatch(pegattoCmsApi.endpoints.getPegattoProductPage.initiate('pegatto-it'));

    expect(countPath('/pages/')).toBe(1);
    expect(countPath('/pages/home/')).toBe(1);
    expect(countPath('/product-pages/')).toBe(1);
    expect(countPath('/product-pages/pegatto-it/')).toBe(1);

    await store.dispatch(
      pegattoCmsApi.endpoints.updatePegattoMedia.initiate({
        id: 7,
        body: { alt: 'Updated alt' },
      }),
    );

    await vi.waitFor(() => {
      expect(countPath('/pages/')).toBe(2);
      expect(countPath('/pages/home/')).toBe(2);
      expect(countPath('/product-pages/')).toBe(2);
      expect(countPath('/product-pages/pegatto-it/')).toBe(2);
    });

    await store.dispatch(
      pegattoCmsApi.endpoints.deletePegattoMedia.initiate({
        id: 7,
        force: true,
      }),
    );

    await vi.waitFor(() => {
      expect(countPath('/pages/')).toBe(3);
      expect(countPath('/pages/home/')).toBe(3);
      expect(countPath('/product-pages/')).toBe(3);
      expect(countPath('/product-pages/pegatto-it/')).toBe(3);
    });
  });
});
