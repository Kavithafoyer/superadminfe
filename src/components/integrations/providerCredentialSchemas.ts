export type CredentialTarget =
  | 'App_Id'
  | 'Phone_Instance_Id'
  | 'Waba_Id'
  | 'Api_Key'
  | 'Api_Secret'
  | 'Access_Token'
  | 'Verify_Token'
  | `extra:${string}`;

export interface ProviderCredentialField {
  key: string;
  label: string;
  target: CredentialTarget;
  required?: boolean;
  secret?: boolean;
  placeholder?: string;
  type?: 'text' | 'password' | 'number' | 'email' | 'url' | 'select';
  options?: string[];
}

export interface ProviderCredentialSchema {
  key: string;
  label: string;
  authMethods: string[];
  fieldsByAuth: Record<string, ProviderCredentialField[]>;
  supportedEvents: string[];
}

const SMTP_FIELDS: ProviderCredentialField[] = [
  { key: 'smtp_host', label: 'SMTP Host', target: 'extra:smtp_host', required: true, placeholder: 'smtp.example.com' },
  { key: 'smtp_port', label: 'SMTP Port', target: 'extra:smtp_port', required: true, type: 'number', placeholder: '587' },
  { key: 'username', label: 'Username / Email', target: 'App_Id', required: true, placeholder: 'user@example.com' },
  { key: 'password', label: 'Password / App Password', target: 'Api_Secret', required: true, secret: true },
  { key: 'sender_email', label: 'Sender Email', target: 'extra:sender_email', type: 'email', placeholder: 'noreply@example.com' },
  { key: 'encryption', label: 'Encryption Type', target: 'extra:encryption', type: 'select', options: ['TLS', 'SSL', 'None'] },
];

const OAUTH_FIELDS: ProviderCredentialField[] = [
  { key: 'client_id', label: 'Client ID', target: 'App_Id', required: true },
  { key: 'client_secret', label: 'Client Secret', target: 'Api_Secret', required: true, secret: true },
  { key: 'redirect_uri', label: 'Redirect URI', target: 'extra:redirect_uri', type: 'url', placeholder: 'https://...' },
  { key: 'scopes', label: 'Scopes (comma-separated)', target: 'extra:scopes', placeholder: 'read,write' },
  { key: 'access_token', label: 'Access Token (optional)', target: 'Access_Token', secret: true },
];

export const PROVIDER_CREDENTIAL_SCHEMAS: ProviderCredentialSchema[] = [
  {
    key: 'gmail',
    label: 'Gmail',
    authMethods: ['SMTP Authentication', 'OAuth 2.0'],
    fieldsByAuth: { 'SMTP Authentication': SMTP_FIELDS, 'OAuth 2.0': OAUTH_FIELDS },
    supportedEvents: ['email.sent', 'email.bounced'],
  },
  {
    key: 'godaddy',
    label: 'GoDaddy',
    authMethods: ['SMTP Authentication'],
    fieldsByAuth: { 'SMTP Authentication': SMTP_FIELDS },
    supportedEvents: ['email.sent', 'email.bounced'],
  },
  {
    key: 'outlook',
    label: 'Outlook',
    authMethods: ['OAuth 2.0'],
    fieldsByAuth: {
      'OAuth 2.0': [
        { key: 'tenant_id', label: 'Tenant ID', target: 'extra:tenant_id', required: true },
        ...OAUTH_FIELDS,
      ],
    },
    supportedEvents: ['email.sent', 'email.received'],
  },
  {
    key: 'zoho',
    label: 'Zoho Mail',
    authMethods: ['SMTP Authentication', 'OAuth 2.0'],
    fieldsByAuth: { 'SMTP Authentication': SMTP_FIELDS, 'OAuth 2.0': OAUTH_FIELDS },
    supportedEvents: ['email.sent', 'email.bounced'],
  },
  {
    key: 'sendgrid',
    label: 'SendGrid',
    authMethods: ['API Key'],
    fieldsByAuth: {
      'API Key': [
        { key: 'api_key', label: 'API Key', target: 'Api_Key', required: true, secret: true },
        { key: 'sender_email', label: 'Sender Email', target: 'extra:sender_email', required: true, type: 'email' },
        { key: 'sender_name', label: 'Sender Name', target: 'extra:sender_name' },
      ],
    },
    supportedEvents: ['delivered', 'open', 'click', 'bounce', 'dropped'],
  },
  {
    key: 'mailgun',
    label: 'Mailgun',
    authMethods: ['API Key'],
    fieldsByAuth: {
      'API Key': [
        { key: 'api_key', label: 'API Key', target: 'Api_Key', required: true, secret: true },
        { key: 'domain', label: 'Sending Domain', target: 'extra:domain', required: true },
        { key: 'region', label: 'Region', target: 'extra:region', type: 'select', options: ['US', 'EU'] },
      ],
    },
    supportedEvents: ['delivered', 'failed', 'opened', 'clicked'],
  },
  {
    key: 'ses',
    label: 'Amazon SES',
    authMethods: ['AWS Credentials', 'SMTP Authentication'],
    fieldsByAuth: {
      'AWS Credentials': [
        { key: 'access_key_id', label: 'AWS Access Key ID', target: 'Api_Key', required: true },
        { key: 'secret_access_key', label: 'AWS Secret Access Key', target: 'Api_Secret', required: true, secret: true },
        { key: 'region', label: 'AWS Region', target: 'extra:region', required: true, placeholder: 'ap-south-1' },
      ],
      'SMTP Authentication': SMTP_FIELDS,
    },
    supportedEvents: ['Send', 'Delivery', 'Bounce', 'Complaint'],
  },
  {
    key: 'smtp',
    label: 'Custom SMTP',
    authMethods: ['SMTP Authentication'],
    fieldsByAuth: { 'SMTP Authentication': SMTP_FIELDS },
    supportedEvents: ['email.sent', 'email.failed'],
  },
  {
    key: 'whatsapp',
    label: 'Meta WhatsApp',
    authMethods: ['Access Token'],
    fieldsByAuth: {
      'Access Token': [
        { key: 'phone_id', label: 'Phone Number ID', target: 'Phone_Instance_Id', required: true },
        { key: 'waba_id', label: 'Business Account ID (WABA)', target: 'Waba_Id', required: true },
        { key: 'access_token', label: 'Permanent Access Token', target: 'Access_Token', required: true, secret: true },
        { key: 'graph_version', label: 'Graph API Version', target: 'extra:graph_version', placeholder: 'v22.0' },
        { key: 'verify_token', label: 'Webhook Verify Token', target: 'Verify_Token', secret: true },
        { key: 'app_secret', label: 'App Secret', target: 'Api_Secret', secret: true },
      ],
    },
    supportedEvents: ['messages', 'message_template_status_update'],
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    authMethods: ['OAuth 2.0'],
    fieldsByAuth: { 'OAuth 2.0': OAUTH_FIELDS },
    supportedEvents: ['post.published', 'post.failed'],
  },
  {
    key: 'facebook',
    label: 'Facebook',
    authMethods: ['OAuth 2.0'],
    fieldsByAuth: { 'OAuth 2.0': OAUTH_FIELDS },
    supportedEvents: ['feed', 'leadgen', 'messages'],
  },
  {
    key: 'instagram',
    label: 'Instagram',
    authMethods: ['OAuth 2.0'],
    fieldsByAuth: { 'OAuth 2.0': OAUTH_FIELDS },
    supportedEvents: ['comments', 'messages'],
  },
  {
    key: 'razorpay',
    label: 'Razorpay',
    authMethods: ['API Key'],
    fieldsByAuth: {
      'API Key': [
        { key: 'key_id', label: 'Key ID', target: 'Api_Key', required: true },
        { key: 'key_secret', label: 'Key Secret', target: 'Api_Secret', required: true, secret: true },
        { key: 'webhook_secret', label: 'Webhook Secret', target: 'Verify_Token', secret: true },
      ],
    },
    supportedEvents: ['payment.captured', 'payment.failed', 'subscription.charged', 'refund.processed'],
  },
  {
    key: 'stripe',
    label: 'Stripe',
    authMethods: ['API Key'],
    fieldsByAuth: {
      'API Key': [
        { key: 'publishable_key', label: 'Publishable Key', target: 'Api_Key', required: true },
        { key: 'secret_key', label: 'Secret Key', target: 'Api_Secret', required: true, secret: true },
        { key: 'webhook_secret', label: 'Webhook Secret', target: 'Verify_Token', secret: true },
      ],
    },
    supportedEvents: ['payment_intent.succeeded', 'invoice.paid', 'charge.refunded'],
  },
  {
    key: 'cashfree',
    label: 'Cashfree',
    authMethods: ['API Key'],
    fieldsByAuth: {
      'API Key': [
        { key: 'app_id', label: 'App ID', target: 'App_Id', required: true },
        { key: 'secret_key', label: 'Secret Key', target: 'Api_Secret', required: true, secret: true },
        { key: 'api_version', label: 'API Version', target: 'extra:api_version', placeholder: '2023-08-01' },
      ],
    },
    supportedEvents: ['PAYMENT_SUCCESS_WEBHOOK', 'PAYMENT_FAILED_WEBHOOK'],
  },
  {
    key: 'payu',
    label: 'PayU',
    authMethods: ['API Key'],
    fieldsByAuth: {
      'API Key': [
        { key: 'merchant_key', label: 'Merchant Key', target: 'Api_Key', required: true },
        { key: 'merchant_salt', label: 'Merchant Salt', target: 'Api_Secret', required: true, secret: true },
      ],
    },
    supportedEvents: ['payment.success', 'payment.failure'],
  },
  {
    key: 'paypal',
    label: 'PayPal',
    authMethods: ['OAuth 2.0'],
    fieldsByAuth: {
      'OAuth 2.0': [
        { key: 'client_id', label: 'Client ID', target: 'App_Id', required: true },
        { key: 'client_secret', label: 'Client Secret', target: 'Api_Secret', required: true, secret: true },
        { key: 'webhook_id', label: 'Webhook ID', target: 'Verify_Token' },
      ],
    },
    supportedEvents: ['PAYMENT.CAPTURE.COMPLETED', 'PAYMENT.CAPTURE.DENIED'],
  },
  {
    key: 'msg91',
    label: 'MSG91',
    authMethods: ['API Key'],
    fieldsByAuth: {
      'API Key': [
        { key: 'auth_key', label: 'Auth Key', target: 'Api_Key', required: true, secret: true },
        { key: 'sender_id', label: 'Sender ID', target: 'extra:sender_id', required: true },
        { key: 'template_id', label: 'DLT Template ID', target: 'extra:template_id' },
      ],
    },
    supportedEvents: ['sms.delivered', 'sms.failed'],
  },
  {
    key: 'twilio',
    label: 'Twilio',
    authMethods: ['Basic Authentication'],
    fieldsByAuth: {
      'Basic Authentication': [
        { key: 'account_sid', label: 'Account SID', target: 'App_Id', required: true },
        { key: 'auth_token', label: 'Auth Token', target: 'Api_Secret', required: true, secret: true },
        { key: 'sender_number', label: 'Sender Number', target: 'Phone_Instance_Id', required: true },
      ],
    },
    supportedEvents: ['queued', 'sent', 'delivered', 'failed'],
  },
  {
    key: 'textlocal',
    label: 'Textlocal',
    authMethods: ['API Key'],
    fieldsByAuth: {
      'API Key': [
        { key: 'api_key', label: 'API Key', target: 'Api_Key', required: true, secret: true },
        { key: 'sender_id', label: 'Sender ID', target: 'extra:sender_id', required: true },
      ],
    },
    supportedEvents: ['sms.delivered', 'sms.failed'],
  },
  {
    key: 'google',
    label: 'Google Workspace / Drive',
    authMethods: ['OAuth 2.0'],
    fieldsByAuth: { 'OAuth 2.0': OAUTH_FIELDS },
    supportedEvents: ['drive.file.updated', 'calendar.event.changed'],
  },
  {
    key: 'microsoft',
    label: 'Microsoft 365 / Teams',
    authMethods: ['OAuth 2.0'],
    fieldsByAuth: {
      'OAuth 2.0': [
        { key: 'tenant_id', label: 'Tenant ID', target: 'extra:tenant_id', required: true },
        ...OAUTH_FIELDS,
      ],
    },
    supportedEvents: ['teams.message.created', 'graph.subscription.renewed'],
  },
  {
    key: 'slack',
    label: 'Slack',
    authMethods: ['Access Token', 'OAuth 2.0'],
    fieldsByAuth: {
      'Access Token': [
        { key: 'bot_token', label: 'Bot Token', target: 'Access_Token', required: true, secret: true },
        { key: 'signing_secret', label: 'Signing Secret', target: 'Verify_Token', secret: true },
      ],
      'OAuth 2.0': OAUTH_FIELDS,
    },
    supportedEvents: ['app_mention', 'message.channels'],
  },
  {
    key: 's3',
    label: 'Amazon S3',
    authMethods: ['AWS Credentials'],
    fieldsByAuth: {
      'AWS Credentials': [
        { key: 'access_key_id', label: 'AWS Access Key ID', target: 'Api_Key', required: true },
        { key: 'secret_access_key', label: 'AWS Secret Access Key', target: 'Api_Secret', required: true, secret: true },
        { key: 'region', label: 'Region', target: 'extra:region', required: true },
        { key: 'bucket', label: 'Bucket Name', target: 'extra:bucket', required: true },
      ],
    },
    supportedEvents: ['s3:ObjectCreated:*', 's3:ObjectRemoved:*'],
  },
  {
    key: 'salesforce',
    label: 'Salesforce',
    authMethods: ['OAuth 2.0'],
    fieldsByAuth: { 'OAuth 2.0': OAUTH_FIELDS },
    supportedEvents: ['lead.created', 'opportunity.updated'],
  },
  {
    key: 'hubspot',
    label: 'HubSpot',
    authMethods: ['Access Token', 'OAuth 2.0'],
    fieldsByAuth: {
      'Access Token': [{ key: 'access_token', label: 'Private App Token', target: 'Access_Token', required: true, secret: true }],
      'OAuth 2.0': OAUTH_FIELDS,
    },
    supportedEvents: ['contact.creation', 'deal.propertyChange'],
  },
  {
    key: 'custom',
    label: 'Custom API',
    authMethods: ['API Key', 'Bearer Token', 'Basic Authentication', 'OAuth 2.0'],
    fieldsByAuth: {
      'API Key': [
        { key: 'api_key', label: 'API Key', target: 'Api_Key', required: true, secret: true },
        { key: 'header_name', label: 'Header Name', target: 'extra:header_name', placeholder: 'X-API-Key' },
      ],
      'Bearer Token': [
        { key: 'bearer_token', label: 'Bearer Token', target: 'Access_Token', required: true, secret: true },
      ],
      'Basic Authentication': [
        { key: 'username', label: 'Username', target: 'App_Id', required: true },
        { key: 'password', label: 'Password', target: 'Api_Secret', required: true, secret: true },
      ],
      'OAuth 2.0': OAUTH_FIELDS,
    },
    supportedEvents: ['record.created', 'record.updated', 'record.deleted'],
  },
];

export function resolveProviderSchema(providerName?: string | null, providerCode?: string | null, protocol?: string) {
  const byKey = (key: string) => PROVIDER_CREDENTIAL_SCHEMAS.find((schema) => schema.key === key);
  const identifiers = [providerCode, providerName].map((value) =>
    (value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(),
  );
  for (const id of identifiers) {
    if (/^custom ?api\b/.test(id)) return byKey('custom');
    const match = PROVIDER_CREDENTIAL_SCHEMAS.find(({ key }) =>
      key !== 'custom' && key !== 'smtp' &&
      (id.split(' ').includes(key) || id.replaceAll(' ', '').startsWith(key) && key.length > 3),
    );
    if (match) return match;
  }
  if (protocol?.toUpperCase() === 'SMTP' || identifiers.some(id => /\bsmtp\b|^email$/.test(id))) return byKey('smtp');
  if (identifiers.includes('custom')) return byKey('custom');
}

export function credentialCategory(key: string) {
  if (['smtp', 'gmail', 'godaddy', 'outlook', 'zoho', 'sendgrid', 'mailgun', 'ses'].includes(key)) return 'Email';
  if (['razorpay', 'stripe', 'cashfree', 'payu', 'paypal'].includes(key)) return 'Payment Gateway';
  if (['msg91', 'twilio', 'textlocal'].includes(key)) return 'SMS';
  if (['linkedin', 'instagram', 'facebook'].includes(key)) return 'Social Media';
  if (['whatsapp', 'slack'].includes(key)) return 'Messaging';
  if (['salesforce', 'hubspot'].includes(key)) return 'CRM';
  if (['google', 'microsoft'].includes(key)) return 'Productivity';
  return key === 's3' ? 'Storage' : 'Custom API';
}
