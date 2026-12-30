import { z } from 'zod';

const DEFAULT_WABA_ID = process.env.WHATSAPP_WABA_ID || '3166049346937528';
const DEFAULT_GRAPH_VERSION = process.env.WHATSAPP_GRAPH_API_VERSION || 'v22.0';

const bodySchema = z.object({
  waba_id: z.string().trim().regex(/^\d{5,30}$/, 'Invalid WABA ID').optional(),
  graph_api_version: z.string().trim().regex(/^v\d+\.\d+$/, 'Invalid Graph API version').optional(),
  token: z.string().trim().optional(),
  params: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});

function resolveToken(explicitToken?: string): string {
  return (
    explicitToken?.trim() ||
    process.env.WHATSAPP_ACCESS_TOKEN?.trim() ||
    process.env.META_ACCESS_TOKEN?.trim() ||
    ''
  );
}

async function fetchMetaTemplates({
  wabaId,
  graphApiVersion,
  token,
  params,
}: {
  wabaId: string;
  graphApiVersion: string;
  token: string;
  params?: Record<string, string | number | boolean>;
}) {
  if (!token) {
    return Response.json(
      {
        error:
          'Meta Access Token is required. Enter your token or configure WHATSAPP_ACCESS_TOKEN in .env.local.',
      },
      { status: 400 },
    );
  }

  const url = new URL(
    `https://graph.facebook.com/${graphApiVersion}/${wabaId}/message_templates`,
  );
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  try {
    const metaResponse = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });

    const data = await metaResponse.json().catch(() => null);
    if (!metaResponse.ok) {
      const metaMessage =
        (data as { error?: { message?: string } } | null)?.error?.message ||
        `Meta Graph API returned status ${metaResponse.status}`;
      return Response.json(
        { error: metaMessage, details: data },
        { status: metaResponse.status },
      );
    }

    return Response.json(data, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'TimeoutError'
        ? 'Request to Meta Graph API timed out.'
        : 'Failed to reach Meta Graph API.';
    return Response.json({ error: message }, { status: 502 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const wabaId = searchParams.get('waba_id')?.trim() || DEFAULT_WABA_ID;
  const graphApiVersion =
    searchParams.get('graph_api_version')?.trim() || DEFAULT_GRAPH_VERSION;

  if (!/^\d{5,30}$/.test(wabaId)) {
    return Response.json({ error: 'Invalid WABA ID' }, { status: 400 });
  }
  if (!/^v\d+\.\d+$/.test(graphApiVersion)) {
    return Response.json({ error: 'Invalid Graph API version' }, { status: 400 });
  }

  const params: Record<string, string> = {};
  for (const key of ['limit', 'status', 'name', 'after', 'before', 'fields']) {
    const val = searchParams.get(key);
    if (val) params[key] = val;
  }

  const explicitToken = request.headers.get('x-meta-token') ?? undefined;
  const hasAuth = Boolean(request.headers.get('authorization')?.trim());
  if (!explicitToken && !hasAuth && (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN)) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }
  const token = resolveToken(explicitToken);
  return fetchMetaTemplates({ wabaId, graphApiVersion, token, params });
}

export async function POST(request: Request) {
  const raw = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(raw ?? {});
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || 'Invalid request payload' },
      { status: 400 },
    );
  }

  const wabaId = parsed.data.waba_id || DEFAULT_WABA_ID;
  const graphApiVersion = parsed.data.graph_api_version || DEFAULT_GRAPH_VERSION;
  const explicitToken = parsed.data.token;
  const hasAuth = Boolean(request.headers.get('authorization')?.trim());
  if (!explicitToken && !hasAuth && (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN)) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }
  const token = resolveToken(explicitToken);

  return fetchMetaTemplates({
    wabaId,
    graphApiVersion,
    token,
    params: parsed.data.params,
  });
}
