import { z } from 'zod';
import { normalizeApiUrl } from '@/service/tenant';

const requestSchema = z.object({
  tenant: z.string().regex(/^[\w-]+$/),
  to: z.string().trim().email(),
  subject: z.string().trim().min(1).max(998).regex(/^[^\r\n]+$/),
  html: z.string().min(1).max(2_000_000),
});
const fail = (status: number, message: string) => Response.json({ message }, { status });

export async function POST(request: Request) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return fail(401, 'Sign in to send a test.');
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, 'Check the email address, subject and message size.');
  const { tenant, to, subject, html } = parsed.data;
  const { RESEND_API_KEY, TEMPLATE_TEST_FROM, TEMPLATE_TEST_RECIPIENTS, TEMPLATE_TEST_TENANT } = process.env;
  if (!RESEND_API_KEY || !TEMPLATE_TEST_FROM || !TEMPLATE_TEST_RECIPIENTS)
    return fail(503, 'Test email is unavailable. Ask an administrator to configure test delivery.');
  if (tenant !== (TEMPLATE_TEST_TENANT || process.env.NEXT_PUBLIC_TENANT_NAME || 'pegatto_superadmin'))
    return fail(403, 'Test delivery is unavailable for this workspace.');
  try {
    const options = { cache: 'no-store', redirect: 'error' } as const;
    const auth = await fetch(normalizeApiUrl() + '/' + tenant + '/superadmin/CommunicationTemplateListwithPagination/?module=partner_recruitment&page=1&page_size=1', {
      ...options, headers: { authorization, db: request.headers.get('db') || 'crmuseradmin1' }, signal: AbortSignal.timeout(10000),
    });
    if (!auth.ok || !Array.isArray((await auth.json())?.results))
      return fail(auth.status === 401 ? 401 : 403, 'Could not verify access to partner templates.');
    if (!TEMPLATE_TEST_RECIPIENTS.split(',').some(value => value.trim().toLowerCase() === to.toLowerCase()))
      return fail(403, 'Choose an approved test address.');
    const result = await fetch('https://api.resend.com/emails', {
      ...options, method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: TEMPLATE_TEST_FROM, to: [to], subject: '[Test] ' + subject, html }),
    });
    if (result.ok && (await result.json())?.id) return Response.json({ sent: true });
  } catch {
    return fail(502, 'Unable to confirm test delivery. Check your inbox before retrying.');
  }
  return fail(502, 'The email provider declined the test message.');
}
