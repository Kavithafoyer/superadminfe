import type { CampaignTemplate } from '../../service/api/campaignApi';

const escapeHtml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function campaignEmail(template: CampaignTemplate | undefined, subject: string, message: string,
  contacts: { name: string; email: string }[], recipients: string[], registerUrl: string,
  campaign: { Campaign_Name: string; Start_Date: string | null; End_Date: string | null; Product?: string | null }) {
  const names = new Map(contacts.map(c => [c.email.trim().toLowerCase(), c.name]));
  const contexts = Object.fromEntries(recipients.map(email => [email, { name: names.get(email) || 'there' }]));
  const name = contexts[recipients[0]]?.name || 'there';
  const values: Record<string, string> = {
    name, partner_name: name, company_name: name, campaign_name: campaign.Campaign_Name,
    start_date: campaign.Start_Date || '', end_date: campaign.End_Date || '',
    product_name: campaign.Product || '', register_url: registerUrl,
  };
  const preview = (s: string) => s.trim().replace(/{{\s*(\w+)\s*}}/g, (token, key) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : token);
  const label = template?.CTA_Label || 'Register Now';
  const url = /^https?:\/\//i.test(template?.CTA_Url || '') ? template!.CTA_Url : '{{register_url}}';
  const media = (template?.Media_Attachments || []).filter(m => /^https?:\/\//i.test(m.url));
  const anchor = (href: string, text: string) => '<p><a href="' + escapeHtml(href) + '">' + escapeHtml(text) + '</a></p>';
  const body = '<p>' + escapeHtml(message.trim()).replace(/\r?\n/g, '<br>') + '</p>' +
    anchor(url, label) + media.map(m => anchor(m.url, m.name)).join('') +
    '<p>Registration link: <a href="{{register_url}}">{{register_url}}</a></p>';
  return { subject: preview(subject), message: preview(message), label: preview(label), url: preview(url),
    files: (template?.Media_Attachments || []).filter(m => m.url.startsWith('data:')),
    media, payload: { body, recipient_contexts: contexts } };
}
