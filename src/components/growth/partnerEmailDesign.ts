import { z } from 'zod';
import type { CampaignTemplate } from '@/service/api/campaignApi';
import { validLink } from './templateFields';

export const kinds = ['header','logo','image','heading','text','button','columns','divider','spacer','social','footer'] as const;
export type Kind = typeof kinds[number];
export const fonts = ['Arial', 'Georgia', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Times New Roman'] as const;
export const brands = {
  Purple: { accent: '#6222cc', dark: '#241447', tint: '#f4effd', font: 'Arial' },
  Ocean: { accent: '#036b89', dark: '#083344', tint: '#ecfeff', font: 'Verdana' },
  Forest: { accent: '#157354', dark: '#12372d', tint: '#edf8f3', font: 'Georgia' },
  Slate: { accent: '#334155', dark: '#0f172a', tint: '#f1f5f9', font: 'Tahoma' },
} as const;
export type Brand = keyof typeof brands;
const color = z.string().regex(/^#[\da-f]{6}$/i);
const integer = (min: number, max: number) => z.number().int().min(min).max(max);
const blockSchema = z.object({
  id: z.string().min(1), kind: z.enum(kinds), text: z.string(), right: z.string(),
  font: z.enum(fonts), size: integer(10, 64), color, background: color, accent: color,
  align: z.enum(['left','center','right']), padding: integer(0, 80), spacing: integer(0, 80),
  src: z.string(), alt: z.string(), width: integer(20, 600), url: z.string(),
  height: integer(1, 120), radius: integer(0, 40), bold: z.boolean(),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
});
export const designSchema = z.object({
  version: z.literal(1), brand: z.enum(['Purple','Ocean','Forest','Slate']),
  blocks: z.array(blockSchema),
}).refine(d => new Set(d.blocks.map(b => b.id)).size === d.blocks.length);
export type Block = z.infer<typeof blockSchema>;
export type Design = z.infer<typeof designSchema>;
export const configKey = 'visual_email_v1';
export const draftKey = 'email_draft';
export const id = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
export const label = (kind: Kind) => kind === 'social' ? 'Social links' : kind[0].toUpperCase() + kind.slice(1);

export function block(kind: Kind, brand: Brand, text?: string): Block {
  const b = brands[brand];
  const small = kind === 'footer' || kind === 'header' || kind === 'social';
  return {
    id: id(), kind, text: text ?? (kind === 'columns' ? 'Left column' : ''), right: kind === 'columns' && text === undefined ? 'Right column' : '',
    font: b.font, size: kind === 'heading' ? 30 : small ? 13 : 16,
    color: kind === 'button' || kind === 'header' ? '#ffffff' : kind === 'heading' ? b.dark : kind === 'social' ? b.accent : '#334155',
    accent: kind === 'divider' ? '#dbe1ea' : b.accent,
    background: kind === 'header' ? b.dark : kind === 'footer' || kind === 'columns' ? b.tint : '#ffffff',
    padding: kind === 'spacer' ? 0 : kind === 'divider' ? 8 : 18, spacing: 0,
    align: ['text','columns'].includes(kind) ? 'left' : 'center',
    src: '', alt: '', width: kind === 'logo' ? 128 : 540,
    url: '', height: kind === 'divider' ? 1 : 24,
    radius: 6, bold: ['header','heading','button'].includes(kind),
    links: kind === 'social' ? [{ label: '', url: '' }] : [],
  };
}

export type EmailStarter = {
  name: string;
  subject: string;
  brand: Brand;
  title: string;
  message: string;
  columns?: readonly [string, string];
  action: string;
};

export const starters: readonly EmailStarter[] = [
  { name: 'Partner invitation', subject: 'Join {{campaign_name}}', brand: 'Purple',
    title: 'Let’s grow together', message: 'Hi {{name}},\n\nWe’d love to welcome you to {{campaign_name}}. Discover the benefits of becoming a partner and how to get started.',
    action: 'Explore the programme' },
  { name: 'Welcome & onboarding', subject: 'Welcome to {{campaign_name}}', brand: 'Forest',
    title: 'Welcome aboard, {{name}}', message: 'Here are the first steps to get your partnership underway.',
    columns: ['01   Create your profile', '02   Meet your partner team'], action: 'Get started' },
  { name: 'Event reminder', subject: 'A reminder for {{campaign_name}}', brand: 'Ocean',
    title: 'Save your place', message: 'Hi {{name}},\n\nJoin us for {{campaign_name}}. We’ll answer your questions and walk through the next steps.',
    columns: ['Starts\n{{start_date}}', 'Ends\n{{end_date}}'], action: 'Register for the event' },
];

export const campaignStarters: readonly EmailStarter[] = [
  { name: 'Campaign launch', subject: 'Join {{campaign_name}}', brand: 'Purple',
    title: 'Introducing {{campaign_name}}', message: 'Hi {{name}},\n\nWe’re excited to invite you to {{campaign_name}}. Explore what’s new and register to get started.',
    action: 'Register now' },
  { name: 'Product showcase', subject: 'Discover {{product_name}}', brand: 'Forest',
    title: 'Built for your team, {{name}}', message: 'See how {{product_name}} helps teams move faster from day one.',
    columns: ['01   Explore features', '02   Book a walkthrough'], action: 'Get started' },
  { name: 'Event reminder', subject: 'A reminder for {{campaign_name}}', brand: 'Ocean',
    title: 'Save your place', message: 'Hi {{name}},\n\nJoin us for {{campaign_name}}. We’ll answer your questions and walk through the next steps.',
    columns: ['Starts\n{{start_date}}', 'Ends\n{{end_date}}'], action: 'Register for the event' },
];

export const startersFor = (module: 'campaign' | 'partner_recruitment' = 'partner_recruitment') =>
  module === 'campaign' ? campaignStarters : starters;

export function preset(index: number, module: 'campaign' | 'partner_recruitment' = 'partner_recruitment'): Design {
  const list = startersFor(module);
  const entry = list[index] ?? list[0];
  const brand = entry.brand;
  const headerText = module === 'campaign' ? 'CAMPAIGN UPDATE' : 'PARTNER PROGRAMME';
  const footerText = module === 'campaign' ? '{{campaign_name}}  /  Marketing team' : '{{campaign_name}}  /  Partner team';
  const blocks = [block('header', brand, headerText), block('heading', brand, entry.title),
    block('text', brand, entry.message)];
  if (entry.columns) blocks.push({ ...block('columns', brand, entry.columns[0]), right: entry.columns[1] });
  blocks.push({ ...block('button', brand, entry.action), url: '{{register_url}}' }, block('divider', brand), block('footer', brand, footerText));
  return { version: 1, brand, blocks };
}

export function applyBrand(design: Design, brand: Brand): Design {
  return { ...design, brand, blocks: design.blocks.map(item => {
    const { font, background, color, accent } = block(item.kind, brand);
    return { ...item, font, background, color, accent };
  }) };
}

export function imageSource(src: string) {
  return validLink(src) || /^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/]+=*$/.test(src);
}
export const destination = (url: string) => url === '{{register_url}}' || validLink(url);

export function blockError(item: Block) {
  if (['header','heading','text','button','footer','columns'].includes(item.kind) && !item.text.trim()) return 'Enter some text.';
  if (item.kind === 'columns' && !item.right.trim()) return 'Complete the second column.';
  if (item.kind === 'button' && !destination(item.url)) return 'Choose a registration link or a full website address.';
  if (item.kind === 'image' || item.kind === 'logo') {
    if (!imageSource(item.src)) return 'Upload an image or provide its full website address.';
    if (item.url && !destination(item.url)) return 'Check the image link.';
  }
  if (item.kind === 'social' && (!item.links.length || item.links.some(l => !l.label.trim() || !validLink(l.url)))) {
    return 'Add a name and a full website address for each social link.';
  }
  return '';
}

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
const text = (value: string) => escape(value).replace(/\r?\n/g, '<br>');
const table = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"';
const href = (url: string) => destination(url) ? escape(url) : '#';
export function fontStyle(b: Block) {
  return 'font-family:' + b.font + ',Arial,sans-serif;font-size:' + b.size + 'px;line-height:1.5;font-weight:' +
    (b.bold ? '700' : '400') + ';color:' + b.color + ';text-align:' + b.align + ';overflow-wrap:anywhere;';
}

function content(b: Block): string {
  const style = fontStyle(b);
  switch (b.kind) {
    case 'logo':
    case 'image': {
      if (!imageSource(b.src)) return text(b.alt);
      const width = Math.min(600 - b.padding * 2, b.width);
      const image = '<img src="' + escape(b.src) + '" alt="' + escape(b.alt) + '" width="' + width +
        '" style="display:inline-block;vertical-align:middle;border:0;width:100%;max-width:' + width + 'px;height:auto;border-radius:' + b.radius + 'px">';
      return b.url ? '<a href="' + href(b.url) + '">' + image + '</a>' : image;
    }
    case 'heading': return '<h2 style="margin:0;' + style + '">' + text(b.text) + '</h2>';
    case 'button':
      return table.replace(' width="100%"','') + ' align="' + b.align + '" style="display:inline-table"><tr><td bgcolor="' + b.accent +
        '" style="border-radius:' + b.radius + 'px;mso-padding-alt:12px 24px"><a href="' + href(b.url) +
        '" style="display:inline-block;text-decoration:none;padding:12px 24px;' + style + '">' + text(b.text) + '</a></td></tr></table>';
    case 'columns':
      return table + '><tr>' + [b.text, b.right].map((value,i) => '<td class="partner-col" width="50%" valign="top" style="padding-' +
        (i ? 'left' : 'right') + ':8px;' + style + '">' + text(value) + '</td>').join('') + '</tr></table>';
    case 'divider': return table + '><tr><td height="' + b.height + '" bgcolor="' + b.accent +
      '" style="font-size:1px;line-height:' + b.height + 'px">&nbsp;</td></tr></table>';
    case 'spacer': return '<div style="height:' + b.height + 'px;line-height:' + b.height + 'px;font-size:1px">&nbsp;</div>';
    case 'social': return b.links.map(l => '<a style="display:inline-block;padding:4px 8px;' + style + '" href="' + href(l.url) + '">' + text(l.label) + '</a>').join(' ');
    default: return text(b.text);
  }
}

export function renderDesign(design: Design, preheader = '') {
  const rows = design.blocks.map(b => '<tr><td align="' + b.align + '" bgcolor="' + b.background +
    '" style="padding:' + b.padding + 'px;' + fontStyle(b) + '">' + content(b) + '</td></tr>' +
    (b.spacing ? '<tr><td height="' + b.spacing + '" style="font-size:1px;line-height:' + b.spacing + 'px">&nbsp;</td></tr>' : '')).join('');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<style>@media only screen and (max-width:480px){.partner-col{display:block!important;width:100%!important;padding:6px 0!important}}</style></head>' +
    '<body style="margin:0;background:#f1f5f9">' +
    (preheader ? '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">' + text(preheader) + '</div>' : '') +
    table + ' bgcolor="#f1f5f9"><tr><td align="center">' +
    '<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->' +
    table + ' bgcolor="#ffffff" style="max-width:600px;margin:auto">' + rows + '</table>' +
    '<!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>';
}

export function savedDesign(template: CampaignTemplate) {
  const encoded = template.Channel_Metadata?.[configKey];
  if (!encoded) return null;
  try {
    const design = designSchema.parse(JSON.parse(encoded));
    // Never replace a newer HTML edit with stale visual data.
    return renderDesign(design, template.Channel_Metadata.preheader) === template.Body_Template ? design : null;
  } catch { return null; }
}

// Only lossless, unstyled fragments qualify for automatic conversion.
export function importBlocks(source: string, brand: Brand): Design | null {
  if (!source.trim() || /<(!doctype|html|head|body|style|script)\b/i.test(source)) return null;
  const fragment = document.createElement('template');
  fragment.innerHTML = source;
  const blocks: Block[] = [];
  for (const node of Array.from(fragment.content.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE && !node.textContent?.trim()) continue;
    if (node.nodeType === Node.TEXT_NODE) {
      blocks.push(block('text', brand, node.textContent || ''));
      continue;
    }
    if (!(node instanceof HTMLElement)) return null;
    const tag = node.localName;
    const attrs = node.getAttributeNames();
    if (tag === 'img' && attrs.every(a => ['src','alt'].includes(a)) && imageSource(node.getAttribute('src') || '')) {
      blocks.push({ ...block('image', brand), src: node.getAttribute('src')!, alt: node.getAttribute('alt') || '' });
    } else if (tag === 'a' && attrs.length === 1 && destination(node.getAttribute('href') || '') && !node.children.length) {
      blocks.push({ ...block('button', brand, node.textContent || ''), url: node.getAttribute('href')! });
    } else if (attrs.length || node.children.length) return null;
    else if (tag === 'hr') blocks.push(block('divider', brand));
    else if (['h1','h2','h3','p'].includes(tag)) blocks.push(block(tag === 'p' ? 'text' : 'heading', brand, node.textContent || ''));
    else return null;
  }
  return blocks.length ? { version: 1, brand, blocks } : null;
}

