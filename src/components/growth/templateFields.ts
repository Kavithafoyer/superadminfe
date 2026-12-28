export const DYNAMIC_VARIABLES = [
  '{{name}}',
  '{{company_name}}',
  '{{partner_name}}',
  '{{campaign_name}}',
  '{{email}}',
  '{{campaign_period}}',
  '{{campaign_id}}',
  '{{objective}}',
  '{{target_audience}}',
  '{{target_region}}',
  '{{product_name}}',
  '{{start_date}}',
  '{{end_date}}',
  '{{register_url}}',
] as const;

export const fieldNames: Record<typeof DYNAMIC_VARIABLES[number], string> = {
  '{{name}}': 'Recipient name',
  '{{company_name}}': 'Company name',
  '{{partner_name}}': 'Partner name',
  '{{campaign_name}}': 'Campaign name',
  '{{email}}': 'Recipient email',
  '{{campaign_period}}': 'Campaign period',
  '{{campaign_id}}': 'Campaign ID',
  '{{objective}}': 'Campaign objective',
  '{{target_audience}}': 'Target audience',
  '{{target_region}}': 'Target region',
  '{{product_name}}': 'Product name',
  '{{start_date}}': 'Start date',
  '{{end_date}}': 'End date',
  '{{register_url}}': 'Registration link',
};

export function displayFields(text: string) {
  return DYNAMIC_VARIABLES.reduce<string>((value, key) => value.replaceAll(key, '[' + fieldNames[key] + ']'), text);
}

export function storeFields(text: string) {
  return DYNAMIC_VARIABLES.reduce<string>((value, key) => value.replaceAll('[' + fieldNames[key] + ']', key), text);
}

const SAMPLE_CONTEXT: Record<string, string> = {
  name: 'Aarav Sharma',
  company_name: 'Acme Technologies',
  partner_name: 'Apex Cloud Partners',
  campaign_name: 'Q1 Growth Drive',
  email: 'aarav@example.org',
  campaign_period: '2027-01-10 to 2027-03-31',
  campaign_id: 'CMP-101',
  objective: 'Product launch',
  target_audience: 'Leads',
  target_region: 'South India',
  product_name: 'Pegatto CRM',
  start_date: '2027-01-10',
  end_date: '2027-03-31',
  register_url: 'https://app.pegatto.com/campaign-register?campaign=CMP-101',
};

export function renderTemplateWithSample(text: string): string {
  return (text || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key: string) =>
    SAMPLE_CONTEXT[key] ?? match
  );
}

export function extractTemplateVariables(...fields: string[]): string[] {
  const tokens = fields.join('\n').replace(/{{\s*(\w+)\s*}}/g, '{{$1}}');
  return DYNAMIC_VARIABLES.filter(variable => tokens.includes(variable));
}

export function validLink(value: string) {
  if (!/^https?:\/\/[^/\s]/i.test(value) || /[\s<>"\\]/.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

