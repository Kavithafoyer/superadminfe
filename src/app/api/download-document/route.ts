import http from 'node:http';
import https from 'node:https';
import { unzipSync, strFromU8 } from 'fflate';
import { NextRequest, NextResponse } from 'next/server';

function isWordDocument(buffer: Buffer) {
  if (buffer.subarray(0, 4).toString('hex') !== '504b0304') return false;
  try {
    const files = unzipSync(buffer, {
      filter: entry => entry.name === '[Content_Types].xml' && entry.originalSize <= 128 * 1024,
    });
    const types = files['[Content_Types].xml'];
    return !!types && strFromU8(types).includes('application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml');
  } catch {
    return false;
  }
}

function fetchBuffer(
  targetUrl: URL,
  allowSelfSigned: boolean
): Promise<{ status: number; contentType: string; buffer: Buffer }> {
  return new Promise((resolve, reject) => {
    const client = targetUrl.protocol === 'https:' ? https : http;
    const req = client.request(
      targetUrl,
      {
        method: 'GET',
        ...(targetUrl.protocol === 'https:' && allowSelfSigned ? { rejectUnauthorized: false } : {}),
      },
      (res) => {
        const status = res.statusCode || 500;
        if (status >= 300 && status < 400 && res.headers.location) {
          const nextUrl = new URL(res.headers.location, targetUrl);
          res.resume();
          fetchBuffer(nextUrl, allowSelfSigned).then(resolve, reject);
          return;
        }
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        res.on('end', () => {
          resolve({
            status,
            contentType: String(res.headers['content-type'] || 'application/octet-stream'),
            buffer: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

export async function GET(req: NextRequest) {
  const fileUrl = req.nextUrl.searchParams.get('url');
  const fileName = req.nextUrl.searchParams.get('name') || 'document';

  if (!fileUrl) {
    return NextResponse.json({ error: 'Missing file URL' }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(fileUrl);
  } catch {
    return NextResponse.json({ error: 'Invalid file URL' }, { status: 400 });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return NextResponse.json({ error: 'Unsupported protocol' }, { status: 400 });
  }

  const allowSelfSigned =
    process.env.NODE_ENV !== 'production' ||
    parsed.hostname === '163.123.181.180' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === 'localhost';

  try {
    const upstream = await fetchBuffer(parsed, allowSelfSigned);
    if (upstream.status < 200 || upstream.status >= 300) {
      return NextResponse.json(
        { error: `Failed to fetch document (${upstream.status})` },
        { status: upstream.status }
      );
    }

    const word = isWordDocument(upstream.buffer);
    const name = word && !/\.docx$/i.test(fileName) ? fileName + '.docx' : fileName;
    const safeName = name.replace(/[^\x20-\x7e]|["\\/]/g, '_');
    return new NextResponse(new Uint8Array(upstream.buffer), {
      status: 200,
      headers: {
        'Content-Type': word ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : upstream.contentType,
        'Content-Disposition': `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(name).replace(/'/g, '%27')}`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Download failed' },
      { status: 502 }
    );
  }
}
