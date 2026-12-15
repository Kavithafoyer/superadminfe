import fs from 'node:fs';
import path from 'node:path';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi } from '../../baseApi';
import {
  FOYERTECH_MAX_UPLOAD_BYTES,
  buildDeleteMediaUrl,
  buildMediaListQueryParams,
  buildMediaUploadFormData,
  foyertechCmsApi,
  useCreateFoyertechEmailConfigMutation,
  useDeleteFoyertechEmailConfigMutation,
  useDeleteFoyertechMediaMutation,
  useGetFoyertechEmailConfigsQuery,
  useGetFoyertechEmailSettingsQuery,
  useGetFoyertechIndustriesQuery,
  useGetFoyertechIndustryQuery,
  useGetFoyertechMediaListQuery,
  useGetFoyertechMediaQuery,
  useGetFoyertechPageQuery,
  useGetFoyertechPagesQuery,
  useGetFoyertechSchemasQuery,
  useGetFoyertechServiceQuery,
  useGetFoyertechServicesQuery,
  usePatchFoyertechIndustryMutation,
  usePatchFoyertechPageMutation,
  usePatchFoyertechServiceMutation,
  useTestFoyertechEmailConfigMutation,
  useUpdateFoyertechEmailConfigMutation,
  useUpdateFoyertechEmailSettingsMutation,
  useUpdateFoyertechMediaAltMutation,
  useUploadFoyertechMediaMutation,
} from '../foyertechCmsApi';

const EXPECTED_TAG_TYPES = [
  'FoyertechCmsSchemas',
  'FoyertechCmsPages',
  'FoyertechCmsServices',
  'FoyertechCmsIndustries',
  'FoyertechCmsMedia',
  'FoyertechCmsEmailConfigs',
  'FoyertechCmsEmailSettings',
] as const;

const EXPECTED_ENDPOINTS = [
  'getFoyertechSchemas',
  'getFoyertechPages',
  'getFoyertechPage',
  'patchFoyertechPage',
  'getFoyertechServices',
  'getFoyertechService',
  'patchFoyertechService',
  'getFoyertechIndustries',
  'getFoyertechIndustry',
  'patchFoyertechIndustry',
  'getFoyertechMediaList',
  'getFoyertechMedia',
  'uploadFoyertechMedia',
  'updateFoyertechMediaAlt',
  'deleteFoyertechMedia',
  'getFoyertechEmailConfigs',
  'createFoyertechEmailConfig',
  'updateFoyertechEmailConfig',
  'deleteFoyertechEmailConfig',
  'testFoyertechEmailConfig',
  'getFoyertechEmailSettings',
  'updateFoyertechEmailSettings',
] as const;

describe('foyertechCmsApi & baseApi tagTypes', () => {
  it('registers all 7 FoyertechCms* tagTypes on baseApi', () => {
    const baseApiSource = fs.readFileSync(
      path.resolve(__dirname, '../../baseApi.ts'),
      'utf8',
    );
    for (const tag of EXPECTED_TAG_TYPES) {
      expect(baseApiSource).toContain(`"${tag}"`);
    }
  });

  it('defines FOYERTECH_MAX_UPLOAD_BYTES as 50 MB', () => {
    expect(FOYERTECH_MAX_UPLOAD_BYTES).toBe(50 * 1024 * 1024);
  });

  it('exposes all 22 endpoints on foyertechCmsApi.endpoints and exports all 22 hooks', () => {
    for (const endpointName of EXPECTED_ENDPOINTS) {
      expect(foyertechCmsApi.endpoints[endpointName]).toBeDefined();
    }

    const exportedHooks = [
      useGetFoyertechSchemasQuery,
      useGetFoyertechPagesQuery,
      useGetFoyertechPageQuery,
      usePatchFoyertechPageMutation,
      useGetFoyertechServicesQuery,
      useGetFoyertechServiceQuery,
      usePatchFoyertechServiceMutation,
      useGetFoyertechIndustriesQuery,
      useGetFoyertechIndustryQuery,
      usePatchFoyertechIndustryMutation,
      useGetFoyertechMediaListQuery,
      useGetFoyertechMediaQuery,
      useUploadFoyertechMediaMutation,
      useUpdateFoyertechMediaAltMutation,
      useDeleteFoyertechMediaMutation,
      useGetFoyertechEmailConfigsQuery,
      useCreateFoyertechEmailConfigMutation,
      useUpdateFoyertechEmailConfigMutation,
      useDeleteFoyertechEmailConfigMutation,
      useTestFoyertechEmailConfigMutation,
      useGetFoyertechEmailSettingsQuery,
      useUpdateFoyertechEmailSettingsMutation,
    ];
    expect(exportedHooks).toHaveLength(22);
    for (const hook of exportedHooks) {
      expect(typeof hook).toBe('function');
    }
  });
});

describe('foyertechCmsApi pure helpers', () => {
  it('buildMediaUploadFormData appends file and trimmed alt', () => {
    const file = new File(['hello'], 'hero.png', { type: 'image/png' });
    const formData = buildMediaUploadFormData(file, '  Hero banner  ');

    expect(formData).toBeInstanceOf(FormData);
    expect(formData.get('file')).toBe(file);
    expect(formData.get('alt')).toBe('Hero banner');
  });

  it('buildDeleteMediaUrl formats force flag cleanly', () => {
    expect(buildDeleteMediaUrl(7)).toBe('foyertech-cms/admin/media/7/');
    expect(buildDeleteMediaUrl(7, false)).toBe('foyertech-cms/admin/media/7/');
    expect(buildDeleteMediaUrl(7, true)).toBe('foyertech-cms/admin/media/7/?force=true');
  });

  it('buildMediaListQueryParams omits empty values and builds clean query string', () => {
    expect(buildMediaListQueryParams()).toBe('');
    expect(buildMediaListQueryParams({})).toBe('');
    expect(
      buildMediaListQueryParams({
        page: 1,
        search: '   ',
        mime_type: '',
      }),
    ).toBe('page=1');
    expect(
      buildMediaListQueryParams({
        page: 2,
        page_size: 24,
        search: ' hero ',
        mime_type: 'image/',
      }),
    ).toBe('page=2&page_size=24&search=hero&mime_type=image%2F');
  });
});

describe('foyertechCmsApi endpoint dispatch paths and methods', () => {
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

  it('dispatches media list, delete with force, and test-email requests to expected URLs and methods', async () => {
    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      const body = url.includes('/test/')
        ? { ok: true, error: null }
        : { count: 0, next: null, previous: null, results: [] };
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
      foyertechCmsApi.endpoints.getFoyertechMediaList.initiate({
        page: 2,
        search: 'logo',
      }),
    );
    await store.dispatch(
      foyertechCmsApi.endpoints.deleteFoyertechMedia.initiate({
        id: 7,
        force: true,
      }),
    );
    await store.dispatch(
      foyertechCmsApi.endpoints.testFoyertechEmailConfig.initiate({
        id: 3,
        to: 'ops@foyertech.com',
      }),
    );

    const calls = fetchMock.mock.calls.map(([req]) => {
      if (req instanceof Request) {
        return { url: req.url, method: req.method };
      }
      return { url: String(req), method: 'GET' };
    });

    expect(calls).toEqual([
      {
        url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/media/?page=2&search=logo',
        method: 'GET',
      },
      {
        url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/media/7/?force=true',
        method: 'DELETE',
      },
      {
        url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/media/?page=2&search=logo',
        method: 'GET',
      },
      {
        url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/email-configs/3/test/',
        method: 'POST',
      },
    ]);
  });

  it('dispatches getFoyertechEmailSettings (GET) and updateFoyertechEmailSettings (PUT) to expected URLs', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => {
      return new Response(
        JSON.stringify({
          id: 1,
          enabled: true,
          recipient_emails: ['info@foyertech.com'],
          notify_contact: true,
          send_visitor_confirmation: true,
          updated_by: 1,
          created_at: '2026-12-10T08:00:00Z',
          updated_at: '2026-12-10T09:00:00Z',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const store = configureStore({
      reducer: {
        [baseApi.reducerPath]: baseApi.reducer,
      },
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(baseApi.middleware),
    });

    await store.dispatch(foyertechCmsApi.endpoints.getFoyertechEmailSettings.initiate());
    await store.dispatch(
      foyertechCmsApi.endpoints.updateFoyertechEmailSettings.initiate({
        enabled: false,
        recipient_emails: ['karthik@foyertech.com'],
        notify_contact: true,
        send_visitor_confirmation: false,
      }),
    );

    const calls = fetchMock.mock.calls.map(([req]) => {
      if (req instanceof Request) {
        return { url: req.url, method: req.method };
      }
      return { url: String(req), method: 'GET' };
    });

    expect(calls).toEqual([
      {
        url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/email-settings/',
        method: 'GET',
      },
      {
        url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/email-settings/',
        method: 'PUT',
      },
      {
        url: 'http://127.0.0.1:8001/pegatto_superadmin/foyertech-cms/admin/email-settings/',
        method: 'GET',
      },
    ]);
  });
});
