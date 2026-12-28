import { z } from 'zod';

const labels = {
  website_url: 'Website URL',
  linkedin_url: 'LinkedIn URL',
  support_email: 'Support email',
  unsubscribe_url: 'Unsubscribe URL',
};

type LinkKey = keyof typeof labels;

function valid(key: LinkKey, value: string) {
  if (/[{}<>"'\s]/.test(value)) return false;
  if (key === 'support_email') return z.string().email().safeParse(value).success;
  try {
    const url = new URL(value);
    return /^https?:\/\//i.test(value) && !!url.hostname && !url.username && !url.password;
  } catch { return false; }
}

// Keep registration dynamic until Django creates the campaign-specific link.
export function resolveEmailLinks(subject: string, body: string, metadata: Record<string, string> = {}) {
  const used = new Set<LinkKey>();
  const missing = new Set<LinkKey>();
  const replace = (input: string, html: boolean) => input.replace(
    /\{\{\s*(action_url|website_url|linkedin_url|support_email|unsubscribe_url)\s*\}\}/g,
    (token, key: LinkKey | 'action_url') => {
      if (key === 'action_url') return '{{register_url}}';
      used.add(key);
      const value = typeof metadata[key] === 'string' ? metadata[key].trim() : '';
      if (!valid(key, value)) {
        missing.add(key);
        return token;
      }
      return html ? value.replaceAll('&', '&amp;') : value;
    });
  const resolvedSubject = replace(subject, false);
  const resolvedBody = replace(body.replace(/(href\s*=\s*["'])\{\{\s*support_email\s*\}\}/gi, '$1mailto:{{support_email}}'), true);
  return {
    subject: resolvedSubject, body: resolvedBody,
    missingFields: [...missing].map(key => ({ key, label: labels[key] })),
    fields: [...used].map(key => ({ key, label: labels[key] })),
    issue: missing.size ? 'Open Templates, edit this email and complete Template links (' +
      [...missing].map(key => labels[key]).join(', ') + ').' : '',
  };
}
