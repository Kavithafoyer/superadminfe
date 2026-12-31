declare global {
  interface Window {
    __ENV__?: {
      NEXT_PUBLIC_API_URL?: string;
      NEXT_PUBLIC_TENANT_NAME?: string;
    };
  }
}

export function getTenantName(
  hostname = typeof window === 'undefined' ? '' : window.location.hostname,
): string {
  if (typeof window !== 'undefined') {
    const storedTenant =
      localStorage.getItem('tenant') ||
      localStorage.getItem('tenant_name') ||
      localStorage.getItem('tenantName');
    if (storedTenant) return storedTenant;
  }
  const labels = hostname.toLowerCase().replace(/\.$/, '').split('.');
  const [subdomain] = labels;
  const isLocalTenant = labels.length > 1 && labels.at(-1) === 'localhost';
  const isDomainTenant = labels.length > 2 && !labels.every((label) => /^\d+$/.test(label));

  if (
    (isLocalTenant || isDomainTenant) &&
    /^[a-z0-9_-]+$/.test(subdomain) &&
    subdomain !== 'www' &&
    subdomain !== 'superadmin' &&
    subdomain !== 'pegattosa'
  ) {
    return subdomain;
  }

  const envTenant =
    (typeof window !== 'undefined' ? window.__ENV__?.NEXT_PUBLIC_TENANT_NAME : undefined) ||
    process.env.NEXT_PUBLIC_TENANT_NAME;

  return envTenant || 'pegatto_superadmin';
}

/**
 * Normalizes an API host URL from `.env` (`NEXT_PUBLIC_API_URL`) to ensure it always
 * includes a protocol (http:// or https://) and trims trailing slashes.
 * Does not fall back to window.location.origin or hardcoded hosts.
 */
export function normalizeApiUrl(rawUrl?: string, allowEmpty = false): string {
  const url = (
    rawUrl ||
    (typeof window !== 'undefined' ? window.__ENV__?.NEXT_PUBLIC_API_URL : undefined) ||
    process.env.NEXT_PUBLIC_API_URL ||
    ''
  ).trim();
  if (!url) {
    if (allowEmpty) return '';
    throw new Error('NEXT_PUBLIC_API_URL is not configured. Set NEXT_PUBLIC_API_URL in your .env file.');
  }
  let cleaned = url.replace(/\/$/, '');
  if (!/^https?:\/\//i.test(cleaned)) {
    if (/^(localhost|127\.0\.0\.1|192\.168\.|10\.|0\.0\.0\.0)/i.test(cleaned)) {
      cleaned = `http://${cleaned}`;
    } else {
      cleaned = `https://${cleaned}`;
    }
  }
  return cleaned;
}

