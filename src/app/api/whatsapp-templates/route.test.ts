// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { GET, POST } from './route';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('POST requires token and validates WABA ID and Graph API version', async () => {
  vi.stubEnv('WHATSAPP_ACCESS_TOKEN', '');
  vi.stubEnv('META_ACCESS_TOKEN', '');

  const missingTokenRes = await POST(
    new Request('https://local.invalid/api/whatsapp-templates', {
      method: 'POST',
      body: JSON.stringify({ waba_id: '3166049346937528', graph_api_version: 'v22.0' }),
    }),
  );
  expect(missingTokenRes.status).toBe(400);

  const invalidWabaRes = await POST(
    new Request('https://local.invalid/api/whatsapp-templates', {
      method: 'POST',
      body: JSON.stringify({ waba_id: 'abc', token: 'test-token' }),
    }),
  );
  expect(invalidWabaRes.status).toBe(400);
});

test('POST calls Meta Graph API message_templates with Bearer token, params, and redirect error', async () => {
  const mockFetch = vi.fn().mockResolvedValueOnce(
    Response.json({
      data: [{ id: '1', name: 'hello_world', status: 'APPROVED', language: 'en_US', category: 'UTILITY' }],
    }),
  );
  vi.stubGlobal('fetch', mockFetch);

  const res = await POST(
    new Request('https://local.invalid/api/whatsapp-templates', {
      method: 'POST',
      body: JSON.stringify({
        waba_id: '3166049346937528',
        graph_api_version: 'v22.0',
        token: 'my-meta-token',
        params: { limit: 25, status: 'APPROVED' },
      }),
    }),
  );

  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.data).toHaveLength(1);
  expect(body.data[0].name).toBe('hello_world');

  const [url, init] = mockFetch.mock.calls[0];
  expect(url).toBe(
    'https://graph.facebook.com/v22.0/3166049346937528/message_templates?limit=25&status=APPROVED',
  );
  expect(init.method).toBe('GET');
  expect(init.headers).toEqual({ Authorization: 'Bearer my-meta-token' });
  expect(init.redirect).toBe('error');
});

test('GET uses WHATSAPP_ACCESS_TOKEN from env and defaults to WABA ID 3166049346937528', async () => {
  vi.stubEnv('WHATSAPP_ACCESS_TOKEN', 'env-token');
  const mockFetch = vi.fn().mockResolvedValueOnce(Response.json({ data: [] }));
  vi.stubGlobal('fetch', mockFetch);

  const unauthRes = await GET(
    new Request('https://local.invalid/api/whatsapp-templates?limit=10'),
  );
  expect(unauthRes.status).toBe(401);

  const res = await GET(
    new Request('https://local.invalid/api/whatsapp-templates?limit=10', {
      headers: { authorization: 'Bearer crm-session-token' },
    }),
  );
  expect(res.status).toBe(200);
  const [url, init] = mockFetch.mock.calls[0];
  expect(url).toBe(
    'https://graph.facebook.com/v22.0/3166049346937528/message_templates?limit=10',
  );
  expect(init.headers).toEqual({ Authorization: 'Bearer env-token' });
});
