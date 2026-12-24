import { expect, test } from 'vitest';
import type { CampaignTemplate } from '@/service/api/campaignApi';
import { applyBrand, block, blockError, configKey, designSchema, importBlocks, kinds, preset, renderDesign, savedDesign } from './partnerEmailDesign';

test('all block types round-trip with responsive HTML and escaped content', () => {
  const design = designSchema.parse({ version:1, brand:'Purple', blocks:kinds.map(kind => ({
    ...block(kind,'Purple','{{name}} & <script>'), right:'Second column', url: kind === 'button' ? '{{register_url}}' : '', src:'https://example.org/logo.png',
    links:[{ label:'Site', url:'https://example.org' }],
  })) });
  expect(design.blocks.every(b => !blockError(b))).toBe(true);
  const html = renderDesign(design,'News');
  expect(html).toContain('partner-col');
  expect(html).toContain('{{name}} &amp; &lt;script&gt;');
  expect(html).not.toContain('<script>');
  expect(html).toContain('href="{{register_url}}"');
  const saved = { Body_Template:html, Channel_Metadata:{ preheader:'News', [configKey]:JSON.stringify(design) } } as unknown as CampaignTemplate;
  expect(savedDesign(saved)).toEqual(design);
  expect(savedDesign({ ...saved, Body_Template:'New content' })).toBeNull();
  expect(applyBrand(design,'Ocean').blocks[0].background).not.toEqual(design.blocks[0].background);
});

test('converts simple fragments and preserves unsupported layouts for advanced editing', () => {
  const design = importBlocks('<h1>Hello</h1><p>Welcome</p><a href="https://example.org">Join</a>','Ocean');
  expect(design?.blocks.map(b => b.kind)).toEqual(['heading','text','button']);
  for (const html of ['<table><tr><td>Hi</td></tr></table>', '<body><p>Hello</p></body>', '<p style="color:red">Hi</p>', '<a href="javascript:alert(1)">Link</a>']) {
    expect(importBlocks(html,'Purple')).toBeNull();
  }
  const design2 = preset(0);
  const button = design2.blocks.find(b => b.kind === 'button')!;
  button.url = 'javascript:alert(1)';
  expect(blockError(button)).toBeTruthy();
  expect(renderDesign(design2)).not.toContain('javascript:');
});

test('a new button requires user-provided text and destination', () => {
  const button = block('button', 'Purple');
  expect(button.text).toBe('');
  expect(button.url).toBe('');
  expect(blockError(button)).toBeTruthy();
  button.text = 'Explore';
  expect(blockError(button)).toBeTruthy();
  button.url = 'https://example.org/explore';
  expect(blockError(button)).toBe('');
});
