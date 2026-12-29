import { NextRequest, NextResponse } from 'next/server';
import https from 'node:https';
import http from 'node:http';

const DEFAULT_FLAGS = {
  enforce_https: true,
  remember_me: true,
  device_tracking: true,
  login_notifications: true,
};

function fetchJson(url: string, headers: Record<string, string>): Promise<any> {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https://');
    const mod = isHttps ? https : http;
    const req = mod.request(
      url,
      {
        method: 'GET',
        headers,
        ...(isHttps ? { rejectUnauthorized: false } : {}),
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(body));
            } catch (e) {
              reject(e);
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(4000, () => {
      req.destroy(new Error('Timeout'));
    });
    req.end();
  });
}

export async function GET(request: NextRequest) {
  try {
    const tenant = request.nextUrl.searchParams.get('tenant') || 'pegatto_superadmin';
    const rawHost = process.env.NEXT_PUBLIC_API_URL || 'https://127.0.0.1:8000';
    const host = rawHost.replace(/\/+$/, '');
    const data = await fetchJson(`${host}/${tenant}/useradmin/security-flags/`, {
      Accept: 'application/json',
      db: tenant,
    });
    return NextResponse.json(data, { status: 200 });
  } catch {
    return NextResponse.json(DEFAULT_FLAGS, { status: 200 });
  }
}
