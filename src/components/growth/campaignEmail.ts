import { resolveEmailLinks } from './emailLinks';
import type { CampaignTemplate } from '../../service/api/campaignApi';

export function sendingWindow(campaign: { Status: string; Start_Date: string | null; End_Date: string | null }) {
  const today = new Date().toLocaleDateString('sv-SE');
  if (campaign.Status !== 'Running') return 'Only running campaigns can send immediately.';
  if ((campaign.Start_Date && campaign.Start_Date.slice(0, 10) > today) ||
      (campaign.End_Date && campaign.End_Date.slice(0, 10) < today)) return 'Today is outside the campaign dates.';
  return '';
}

export function deliveryIssue(campaign: Parameters<typeof sendingWindow>[0] & { Channels: unknown; Tracking_Mode?: string }) {
  if (!Array.isArray(campaign.Channels) || !campaign.Channels.some(ch => /^(mail|email)$/i.test(String(ch).trim()))) {
    return 'Enable the email channel before sending.';
  }
  if ('Tracking_Mode' in campaign && campaign.Tracking_Mode !== 'Live') return 'Live tracking is required.';
  return sendingWindow(campaign);
}

const escapeHtml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function campaignEmail(template: Pick<CampaignTemplate, 'Media_Attachments'> & Partial<Pick<CampaignTemplate, 'CTA_Label' | 'CTA_Url' | 'Channel_Metadata'>> | undefined, subject: string, message: string,
  contacts: { name: string; email: string; imported_name?: string; company_name?: string; partner_name?: string }[], recipients: string[], registerUrl: string,
  campaign: { Campaign_Name: string; Campaign_ID?: string; Recruitment_Campaign_ID?: string;
    Period_Label?: string; Objective?: string; Target_Audience?: string; Target_Region?: string; Start_Date: string | null; End_Date: string | null; Product?: string | null; Product_Id?: number | { Product_Name: string } | null }, previewEmail?: string) {
  const linksConfig = resolveEmailLinks(subject, message, template?.Channel_Metadata);
  subject = linksConfig.subject;
  message = linksConfig.body;
  const byEmail = new Map(contacts.map(c => [c.email.trim().toLowerCase(), c]));
  const contexts = Object.fromEntries(recipients.map(address => {
    const email = address.trim().toLowerCase();
    const row = byEmail.get(email);
    const name = row?.imported_name?.trim() || row?.name?.trim();
    return [email, { name: name || email,
      ...(row?.imported_name ? { imported_name: row.imported_name } : {}),
      company_name: row?.company_name || '', partner_name: row?.partner_name || '' }];
  }));
  const email = (previewEmail || recipients[0] || '').trim().toLowerCase();
  const person = contexts[email];
  const values: Record<string, string> = {
    name: person?.name || '[Recipient name]', email, company_name: person?.company_name || '', partner_name: person?.partner_name || '',
    campaign_name: campaign.Campaign_Name,
    campaign_id: campaign.Campaign_ID || campaign.Recruitment_Campaign_ID || '',
    campaign_period: campaign.Period_Label?.trim() || [campaign.Start_Date, campaign.End_Date].filter(Boolean).join(' to '),
    objective: campaign.Objective || '', target_audience: campaign.Target_Audience || '',
    target_region: campaign.Target_Region || (campaign.Recruitment_Campaign_ID ? 'Global' : ''),
    start_date: campaign.Start_Date || '', end_date: campaign.End_Date || '',
    product_name: campaign.Product || (typeof campaign.Product_Id === 'object' && campaign.Product_Id?.Product_Name) || '', register_url: registerUrl,
  };
  const preview = (s: string, html = false) => s.trim().replace(/{{\s*(\w+)\s*}}/g, (token, key) =>
    Object.prototype.hasOwnProperty.call(values, key) ? (html ? escapeHtml(values[key]) : values[key]) : token);
  const label = template?.CTA_Label?.trim();
  const url = template?.CTA_Url === '{{action_url}}' ? '{{register_url}}' : template?.CTA_Url;
  const media = (template?.Media_Attachments || []).filter(m => /^https?:\/\//i.test(m.url));
  const anchor = (href: string, text: string) => '<p><a href="' + escapeHtml(href) + '">' + escapeHtml(text) + '</a></p>';
  const isHtml = /<[a-z][\s\S]*>/i.test(message);
  const links = media.map(m => m.type === 'send-button'
    ? '<p style="margin:16px 0;text-align:center"><a href="' + escapeHtml(m.url) +
      '" style="display:inline-block;background-color:#6222cc;color:#ffffff;padding:12px 22px;border-radius:8px;font-weight:600;text-decoration:none">' +
      escapeHtml(m.name) + '</a></p>'
    : anchor(m.url, m.name || m.url)).join('');
  const html = message.trim();
  const body = isHtml
    ? (/<\/body\s*>/i.test(html) ? html.replace(/<\/body\s*>/i, match => links + match) : html + links)
    : '<p>' + escapeHtml(message.trim()).replace(/\r?\n/g, '<br>') + '</p>' +
      (label && url && (url === '{{register_url}}' || /^https?:\/\//i.test(url)) ? anchor(url, label) : '') + links;
  const tokens = Array.from((subject + ' ' + body).matchAll(/{{\s*(\w+)\s*}}/g), match => match[1]);
  const missing = [...new Set(tokens
    .filter(key => {
      if (key === 'company_name' || key === 'partner_name') {
        return Object.values(contexts).some(row => !row[key]);
      }
      return key !== 'register_url' && (!Object.prototype.hasOwnProperty.call(values, key) || !values[key]);
    }))];
  return { linkIssue: linksConfig.issue, html: preview(body, true), missing, subject: preview(subject),
    files: (template?.Media_Attachments || []).filter(m => m.url.startsWith('data:')),
    payload: { subject: subject.trim(), body, recipient_contexts: contexts } };
}
