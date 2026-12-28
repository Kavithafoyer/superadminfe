// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { POST } from './route';

const approved = 'tester@example.org';
function run(to = approved, authorization = 'Bearer demo') {
  return POST(new Request('https://local.invalid/api/partner-template-test', {
    method: 'POST', headers: { authorization, db: 'testdb' },
    body: JSON.stringify({ subject: 'Invite', to, html: '<b>Hi</b>', tenant: 'demo' }),
  }));
}
function setup() {
  vi.stubEnv('NEXT_PUBLIC_API_URL','https://mock.invalid');
  vi.stubEnv('TEMPLATE_TEST_TENANT','demo');
  vi.stubEnv('RESEND_API_KEY','fake');
  vi.stubEnv('TEMPLATE_TEST_FROM','from@example.org');
  vi.stubEnv('TEMPLATE_TEST_RECIPIENTS',approved);
  const fetch = vi.fn();
  vi.stubGlobal('fetch',fetch);
  return fetch;
}
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test('requires a session, template access and an approved recipient before delivery', async () => {
  const fetch = setup();
  expect((await run(approved,'')).status).toBe(401);
  expect((await run('invalid')).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
  fetch.mockResolvedValueOnce(new Response(null,{ status:403 }));
  expect((await run()).status).toBe(403);
  fetch.mockResolvedValueOnce(Response.json({ results: [] }));
  expect((await run('other@example.org')).status).toBe(403);
  expect(fetch).toHaveBeenCalledTimes(2);
  vi.stubEnv('RESEND_API_KEY','');
  expect((await run()).status).toBe(503);
});

test('sends only the test message and keeps session credentials with the backend', async () => {
  const fetch = setup();
  fetch.mockResolvedValueOnce(Response.json({ results: [] })).mockResolvedValueOnce(Response.json({ id:'accepted' }));
  expect(await (await run()).json()).toEqual({ sent:true });
  expect(fetch.mock.calls[0][1].headers).toEqual({ authorization:'Bearer demo', db:'testdb' });
  const [url, request] = fetch.mock.calls[1];
  expect(url).toBe('https://api.resend.com/emails');
  expect(request.headers.Authorization).toBe('Bearer fake');
  expect(JSON.parse(request.body)).toEqual({ from:'from@example.org', to:[approved], html:'<b>Hi</b>', subject:'[Test] Invite' });
});
