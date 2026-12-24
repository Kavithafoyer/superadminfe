export interface HtmlTemplateValues {
  headline: string;
  subtitle: string;
  bodyText: string;
  ctaLabel: string;
  ctaUrl?: string;
  imageUrl?: string;
}

export interface DefaultHtmlTemplate {
  id: string;
  label: string;
  category: string;
  subject: string;
  defaults: HtmlTemplateValues;
  html: string;
  accentBg: string;
  headerBg?: string;
  badgeColor?: string;
  highlightBg?: string;
  ctaColor: string;
}

interface HtmlTemplateSpec {
  id: string;
  label: string;
  category: string;
  subject: string;
  accentBg: string;
  headerBg?: string;
  headerTextColor?: string;
  badgeText?: string;
  badgeBg?: string;
  badgeColor?: string;
  highlightBg?: string;
  ctaColor?: string;
  defaults: HtmlTemplateValues;
}

const esc = (s: string) =>
  (s || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replace(/\r?\n/g, '<br/>');

const escAttr = (s: string) =>
  (s || '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function buildEmailHtml(spec: HtmlTemplateSpec, vals: HtmlTemplateValues): string {
  const btnColor = spec.ctaColor || '#6222cc';
  const imgSrc = (vals.imageUrl || '').trim();
  const safeImg = /^https?:\/\/|^data:image\//i.test(imgSrc) ? imgSrc : '';
  const imageBlock = safeImg
    ? `<div style="margin-bottom:14px;"><img src="${escAttr(safeImg)}" alt="Campaign banner" style="width:100%;max-height:220px;object-fit:cover;border-radius:10px;display:block;" /></div>`
    : '';
  const headerBlock = spec.headerBg
    ? `<div style="background:${spec.headerBg};color:${spec.headerTextColor || '#ffffff'};padding:22px;border-radius:12px;text-align:center;margin-bottom:16px;">` +
      (spec.badgeText ? `<p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">${esc(spec.badgeText)}</p>` : '') +
      `<h1 style="margin:0;font-size:22px;">${esc(vals.headline)}</h1>` +
      (vals.subtitle ? `<p style="margin:6px 0 0;font-size:12px;opacity:0.9;">${esc(vals.subtitle)}</p>` : '') +
      `</div>`
    : `<div style="text-align:center;margin-bottom:16px;">` +
      (spec.badgeText ? `<span style="display:inline-block;background:${spec.badgeBg || '#f3eafa'};color:${spec.badgeColor || '#6222cc'};font-size:10px;font-weight:700;padding:4px 10px;border-radius:99px;margin-bottom:8px;">${esc(spec.badgeText)}</span>` : '') +
      `<h1 style="margin:0;font-size:22px;color:#0f172a;">${esc(vals.headline)}</h1>` +
      (vals.subtitle ? `<p style="margin:6px 0 0;font-size:13px;color:#475569;">${esc(vals.subtitle)}</p>` : '') +
      `</div>`;

  const bodyBlock = spec.highlightBg
    ? `<div style="background:${spec.highlightBg};border-radius:12px;padding:18px;text-align:center;margin-bottom:10px;">` +
      `<p style="margin:0;font-size:13px;line-height:1.6;color:#1e293b;">${esc(vals.bodyText)}</p>` +
      `</div>`
    : `<p style="margin:0 0 10px;font-size:13px;color:#334155;line-height:1.6;">${esc(vals.bodyText)}</p>`;

  return [
    `<div style="font-family:Arial,sans-serif;background:${spec.accentBg};padding:24px;">`,
    `  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e2e8f0;">`,
    `    ${headerBlock}`,
    `    ${imageBlock}`,
    `    ${bodyBlock}`,
    `    <div style="text-align:center;padding-top:14px;">`,
    `      <a href="${escAttr(vals.ctaUrl || '{{register_url}}')}" style="display:inline-block;background:${btnColor};color:#ffffff;text-decoration:none;padding:11px 24px;border-radius:8px;font-size:13px;font-weight:600;">${esc(vals.ctaLabel)}</a>`,
    `    </div>`,
    `  </div>`,
    `</div>`,
  ].join('\n');
}

const TEMPLATE_SPECS: HtmlTemplateSpec[] = [
  {
    id: 'newsletter',
    label: 'Executive Newsletter',
    category: 'Newsletter',
    subject: '{{campaign_name}} — Quarterly Update',
    accentBg: '#f4f4f5',
    highlightBg: '#dbeafe',
    defaults: {
      headline: '{{campaign_name}}',
      subtitle: 'Progress & highlights for {{company_name}} ({{start_date}} – {{end_date}})',
      bodyText: 'Hi {{name}}, explore our latest milestones and growth initiatives for {{product_name}}.',
      ctaLabel: 'Read Full Update',
    },
  },
  {
    id: 'product_launch',
    label: 'Product Launch Showcase',
    category: 'Promotional',
    subject: 'Introducing {{product_name}} — {{campaign_name}}',
    accentBg: '#f8fafc',
    headerBg: '#6222cc',
    badgeText: 'New Release',
    defaults: {
      headline: '{{product_name}}',
      subtitle: '{{campaign_name}} · {{start_date}} – {{end_date}}',
      bodyText: 'Hi {{name}}, we are excited to invite {{company_name}} to experience our latest capabilities built for speed and scale.',
      ctaLabel: 'Explore Now',
    },
  },
  {
    id: 'partner_invite',
    label: 'Partner Program Invite',
    category: 'Partner Invite',
    subject: 'Partner Invitation: {{campaign_name}}',
    accentBg: '#f3eafa',
    badgeText: 'Official Invitation',
    highlightBg: '#f8fafc',
    defaults: {
      headline: '{{campaign_name}}',
      subtitle: 'Program: {{product_name}} · {{start_date}} to {{end_date}}',
      bodyText: 'Dear {{name}}, we would love to welcome {{partner_name}} to join our upcoming partner initiative.',
      ctaLabel: 'Accept Invitation',
    },
  },
  {
    id: 'welcome_onboarding',
    label: 'Welcome & Onboarding',
    category: 'Onboarding',
    subject: 'Welcome to {{product_name}}, {{name}}!',
    accentBg: '#ecfdf5',
    badgeText: 'Getting Started',
    badgeBg: '#d1fae5',
    badgeColor: '#059669',
    ctaColor: '#059669',
    defaults: {
      headline: 'Welcome aboard, {{name}}',
      subtitle: 'Getting started with {{product_name}} for {{company_name}}',
      bodyText: '1. Confirm your registration details\n2. Connect with our onboarding team\n3. Launch before {{end_date}}',
      ctaLabel: 'Complete Setup',
    },
  },
  {
    id: 'webinar_event',
    label: 'Live Webinar / Event',
    category: 'Event / Webinar',
    subject: 'Save Your Seat: {{campaign_name}}',
    accentBg: '#f1f5f9',
    headerBg: '#0f172a',
    badgeText: 'Live Session',
    defaults: {
      headline: '{{campaign_name}}',
      subtitle: '{{start_date}} – {{end_date}}',
      bodyText: 'Hi {{name}}, join our product experts for an interactive walkthrough of {{product_name}} tailored for {{company_name}}.',
      ctaLabel: 'Reserve My Seat',
    },
  },
  {
    id: 'promo_offer',
    label: 'Limited-Time Offer',
    category: 'Promotional',
    subject: 'Special Offer on {{product_name}} — Ends {{end_date}}',
    accentBg: '#fffbeb',
    badgeText: 'Limited Time Offer',
    badgeBg: '#fef3c7',
    badgeColor: '#b45309',
    highlightBg: '#fffbeb',
    defaults: {
      headline: '{{campaign_name}}',
      subtitle: 'Valid {{start_date}} to {{end_date}}',
      bodyText: 'Exclusive access to {{product_name}} for {{company_name}}. Claim your offer before it expires.',
      ctaLabel: 'Claim Offer Now',
    },
  },
  {
    id: 'case_study',
    label: 'Customer Spotlight',
    category: 'Announcement',
    subject: 'How Teams Scale with {{product_name}}',
    accentBg: '#f8fafc',
    badgeText: 'Customer Story',
    highlightBg: '#f1f5f9',
    defaults: {
      headline: 'Real Results with {{product_name}}',
      subtitle: 'Success highlight for {{company_name}}',
      bodyText: 'Hi {{name}}, discover how teams use {{product_name}} to streamline operations and accelerate growth.',
      ctaLabel: 'Read Case Study',
    },
  },
  {
    id: 'follow_up',
    label: 'Quick Personal Follow-Up',
    category: 'Follow-up',
    subject: 'Following up on {{campaign_name}}',
    accentBg: '#ffffff',
    defaults: {
      headline: 'Hi {{name}},',
      subtitle: 'Quick follow-up regarding {{campaign_name}}',
      bodyText: 'Just checking in to see if {{company_name}} would like to explore {{product_name}} before {{end_date}}.',
      ctaLabel: 'Schedule & Register',
    },
  },
];

export function renderHtmlTemplate(id: string, values?: Partial<HtmlTemplateValues>): string {
  const spec = TEMPLATE_SPECS.find((s) => s.id === id) ?? TEMPLATE_SPECS[0];
  return buildEmailHtml(spec, { ...spec.defaults, ...values });
}

export const DEFAULT_HTML_TEMPLATES: DefaultHtmlTemplate[] = TEMPLATE_SPECS.map((spec) => ({
  id: spec.id,
  label: spec.label,
  category: spec.category,
  subject: spec.subject,
  defaults: spec.defaults,
  html: buildEmailHtml(spec, spec.defaults),
  accentBg: spec.accentBg,
  headerBg: spec.headerBg,
  badgeColor: spec.badgeColor,
  highlightBg: spec.highlightBg,
  ctaColor: spec.ctaColor || '#6222cc',
}));
