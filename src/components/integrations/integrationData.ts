export type GatewayMode = 'test' | 'live';

export interface PaymentGatewayItem {
  id: string;
  name: string;
  subtitle: string;
  brandKey: string;
  enabled: boolean;
  displayName: string;
  gatewayType: string;
  keyId: string;
  keySecret: string;
  mode: GatewayMode;
  supportedCurrency: string;
  description: string;
  enableForSubscriptions: boolean;
  enableForAddons: boolean;
  enableForInvoices: boolean;
  webhookSecret: string;
  webhookUrl: string;
  supportedMethods: string[];
  autoCapture: boolean;
  retryFailedPayments: boolean;
  timeoutSeconds: number;
}

export interface GatewayTransaction {
  id: string;
  gateway: string;
  tenant: string;
  amount: string;
  method: string;
  status: 'Captured' | 'Pending' | 'Failed';
  timestamp: string;
}

export interface WebhookEvent {
  id: string;
  source: string;
  event: string;
  endpoint: string;
  status: 'Delivered' | 'Retrying' | 'Failed';
  lastAttempt: string;
}

export interface IntegrationLogItem {
  id: string;
  timestamp: string;
  source: string;
  action: string;
  status: 'Success' | 'Warning' | 'Error';
  latencyMs: number;
  message: string;
}

export interface ThirdPartyConnectorItem {
  id: string;
  name: string;
  subtitle: string;
  brandKey: string;
  category: 'Productivity' | 'Collaboration' | 'Communication' | 'HR / Attendance' | 'Marketing';
  enabled: boolean;
  displayName: string;
  clientId: string;
  clientSecret: string;
  adminEmail: string;
  redirectUri: string;
  availableModules: string[];
  selectedModules: string[];
  scopes: string[];
  syncFrequency: 'Real-time' | 'Every 15 mins' | 'Hourly' | 'Daily';
  autoRetry: boolean;
}

export interface RegistryIntegrationItem {
  id: string;
  name: string;
  subtitle: string;
  brandKey: string;
  category: 'Communication' | 'Social Media' | 'Collaboration' | 'HR / Attendance' | 'AI / Voice';
  protocol: 'REST API' | 'SMTP' | 'GraphQL' | 'Webhook';
  status: 'Connected' | 'Disconnected';
  lastSync: string;
  version: string;
  appId: string;
  phoneNumberId: string;
  accessToken: string;
  webhookUrl: string;
  verifyToken: string;
  syncMessagesToTickets: boolean;
  autoCreateTicket: boolean;
  sendUpdatesViaChannel: boolean;
  requestsToday: number;
  errorRate: string;
  avgLatencyMs: number;
}

export const INITIAL_PAYMENT_GATEWAYS: PaymentGatewayItem[] = [
  {
    id: 'gw-razorpay',
    name: 'Razorpay',
    subtitle: 'Cards, UPI, NetBanking, Wallets',
    brandKey: 'razorpay',
    enabled: true,
    displayName: 'Razorpay',
    gatewayType: 'Razorpay',
    keyId: 'rzp_test_XXXXXXXXXXXXXX',
    keySecret: 'rzp_secret_9821736455123456',
    mode: 'test',
    supportedCurrency: 'INR (₹)',
    description: 'Accept payments via Razorpay - Cards, UPI, NetBanking and Wallets.',
    enableForSubscriptions: true,
    enableForAddons: true,
    enableForInvoices: true,
    webhookSecret: 'whsec_rzp_live_847291038',
    webhookUrl: 'https://app.pegatto.in/api/webhooks/razorpay',
    supportedMethods: ['Cards', 'UPI', 'NetBanking', 'Wallets'],
    autoCapture: true,
    retryFailedPayments: true,
    timeoutSeconds: 30,
  },
  {
    id: 'gw-cashfree',
    name: 'Cashfree Payments',
    subtitle: 'UPI, Cards, NetBanking, Wallets',
    brandKey: 'cashfree',
    enabled: true,
    displayName: 'Cashfree Payments',
    gatewayType: 'Cashfree',
    keyId: 'cf_test_44918273645',
    keySecret: 'cf_secret_77382910475612',
    mode: 'test',
    supportedCurrency: 'INR (₹)',
    description: 'Accept instant UPI, Card and NetBanking settlements via Cashfree.',
    enableForSubscriptions: true,
    enableForAddons: true,
    enableForInvoices: false,
    webhookSecret: 'whsec_cf_928374651',
    webhookUrl: 'https://app.pegatto.in/api/webhooks/cashfree',
    supportedMethods: ['UPI', 'Cards', 'NetBanking', 'Wallets'],
    autoCapture: true,
    retryFailedPayments: false,
    timeoutSeconds: 30,
  },
  {
    id: 'gw-payu',
    name: 'PayU',
    subtitle: 'Cards, UPI, NetBanking, EMI',
    brandKey: 'payu',
    enabled: false,
    displayName: 'PayU',
    gatewayType: 'PayU',
    keyId: 'payu_merchant_882190',
    keySecret: 'payu_salt_11928374655',
    mode: 'test',
    supportedCurrency: 'INR (₹)',
    description: 'Enterprise payment processing with EMI and NetBanking support.',
    enableForSubscriptions: true,
    enableForAddons: false,
    enableForInvoices: true,
    webhookSecret: 'whsec_payu_55443322',
    webhookUrl: 'https://app.pegatto.in/api/webhooks/payu',
    supportedMethods: ['Cards', 'UPI', 'NetBanking', 'EMI'],
    autoCapture: true,
    retryFailedPayments: true,
    timeoutSeconds: 45,
  },
  {
    id: 'gw-stripe',
    name: 'Stripe',
    subtitle: 'International Cards, UPI (select regions)',
    brandKey: 'stripe',
    enabled: false,
    displayName: 'Stripe',
    gatewayType: 'Stripe',
    keyId: 'pk_test_51NxYz0019283746',
    keySecret: 'sk_test_51NxYz991122334455',
    mode: 'test',
    supportedCurrency: 'USD ($)',
    description: 'Global subscription billing and international card acceptance.',
    enableForSubscriptions: true,
    enableForAddons: true,
    enableForInvoices: true,
    webhookSecret: 'whsec_stripe_192837465',
    webhookUrl: 'https://app.pegatto.in/api/webhooks/stripe',
    supportedMethods: ['Cards', 'Apple Pay', 'Google Pay', 'ACH'],
    autoCapture: true,
    retryFailedPayments: true,
    timeoutSeconds: 30,
  },
  {
    id: 'gw-paypal',
    name: 'PayPal',
    subtitle: 'International Payments',
    brandKey: 'paypal',
    enabled: false,
    displayName: 'PayPal',
    gatewayType: 'PayPal',
    keyId: 'paypal_client_AbCdEf123456',
    keySecret: 'paypal_secret_ZyXwVu987654',
    mode: 'test',
    supportedCurrency: 'USD ($)',
    description: 'Cross-border checkout and wallet payments via PayPal.',
    enableForSubscriptions: false,
    enableForAddons: true,
    enableForInvoices: true,
    webhookSecret: 'whsec_paypal_66778899',
    webhookUrl: 'https://app.pegatto.in/api/webhooks/paypal',
    supportedMethods: ['PayPal Wallet', 'International Cards'],
    autoCapture: false,
    retryFailedPayments: false,
    timeoutSeconds: 45,
  },
];

export const INITIAL_GATEWAY_TRANSACTIONS: GatewayTransaction[] = [
  {
    id: 'TXN-98421',
    gateway: 'Razorpay',
    tenant: 'Foyer Technology Pvt. Ltd.',
    amount: '₹24,999.00',
    method: 'UPI',
    status: 'Captured',
    timestamp: '07 Dec 2026, 02:14 PM',
  },
  {
    id: 'TXN-98420',
    gateway: 'Cashfree Payments',
    tenant: 'Aana Solutions',
    amount: '₹12,500.00',
    method: 'Corporate Card',
    status: 'Captured',
    timestamp: '07 Dec 2026, 01:05 PM',
  },
  {
    id: 'TXN-98419',
    gateway: 'Razorpay',
    tenant: 'NOVAC Technologies',
    amount: '₹49,000.00',
    method: 'NetBanking',
    status: 'Pending',
    timestamp: '07 Dec 2026, 11:42 AM',
  },
  {
    id: 'TXN-98418',
    gateway: 'Cashfree Payments',
    tenant: 'Vyabi Solutions',
    amount: '₹4,999.00',
    method: 'UPI',
    status: 'Failed',
    timestamp: '06 Dec 2026, 06:30 PM',
  },
];

export const INITIAL_GATEWAY_WEBHOOKS: WebhookEvent[] = [
  {
    id: 'WH-401',
    source: 'Razorpay',
    event: 'payment.captured',
    endpoint: 'https://app.pegatto.in/api/webhooks/razorpay',
    status: 'Delivered',
    lastAttempt: '07 Dec 2026, 02:14 PM',
  },
  {
    id: 'WH-402',
    source: 'Cashfree Payments',
    event: 'subscription.charged',
    endpoint: 'https://app.pegatto.in/api/webhooks/cashfree',
    status: 'Delivered',
    lastAttempt: '07 Dec 2026, 01:05 PM',
  },
  {
    id: 'WH-403',
    source: 'Razorpay',
    event: 'invoice.paid',
    endpoint: 'https://app.pegatto.in/api/webhooks/razorpay',
    status: 'Retrying',
    lastAttempt: '07 Dec 2026, 11:45 AM',
  },
];

export const INITIAL_CONNECTORS: ThirdPartyConnectorItem[] = [
  {
    id: 'conn-google',
    name: 'Google Workspace',
    subtitle: 'Gmail, Calendar, Drive, Meet',
    brandKey: 'google',
    category: 'Productivity',
    enabled: true,
    displayName: 'Google Workspace',
    clientId: 'XXXXXXXXXXXX.apps.googleusercontent.com',
    clientSecret: 'GOCSPX-9876543210abcdefghijklm',
    adminEmail: 'admin@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/google/callback',
    availableModules: ['Email (Gmail)', 'Calendar', 'Drive', 'Contacts', 'Meet'],
    selectedModules: ['Email (Gmail)', 'Calendar', 'Drive'],
    scopes: ['https://www.googleapis.com/auth/gmail.send', 'https://www.googleapis.com/auth/calendar.events', 'https://www.googleapis.com/auth/drive.readonly'],
    syncFrequency: 'Every 15 mins',
    autoRetry: true,
  },
  {
    id: 'conn-ms365',
    name: 'Microsoft 365',
    subtitle: 'Outlook, Calendar, OneDrive',
    brandKey: 'microsoft',
    category: 'Productivity',
    enabled: true,
    displayName: 'Microsoft 365',
    clientId: 'ms365-client-9a8b7c6d-1234',
    clientSecret: 'ms365_secret_554433221100',
    adminEmail: 'it-admin@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/microsoft/callback',
    availableModules: ['Outlook Mail', 'Calendar', 'OneDrive', 'Teams'],
    selectedModules: ['Outlook Mail', 'Calendar', 'OneDrive'],
    scopes: ['Mail.ReadWrite', 'Calendars.ReadWrite', 'Files.Read.All'],
    syncFrequency: 'Every 15 mins',
    autoRetry: true,
  },
  {
    id: 'conn-slack',
    name: 'Slack',
    subtitle: 'Team messaging & alerts',
    brandKey: 'slack',
    category: 'Collaboration',
    enabled: true,
    displayName: 'Slack',
    clientId: 'slack-29103847561.99283746',
    clientSecret: 'xoxb-slack-secret-token-88291',
    adminEmail: 'ops@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/slack/callback',
    availableModules: ['Channel Alerts', 'Ticket Notifications', 'Direct Messages'],
    selectedModules: ['Channel Alerts', 'Ticket Notifications'],
    scopes: ['chat:write', 'channels:read', 'incoming-webhook'],
    syncFrequency: 'Real-time',
    autoRetry: true,
  },
  {
    id: 'conn-zoom',
    name: 'Zoom',
    subtitle: 'Online meetings & webinars',
    brandKey: 'zoom',
    category: 'Communication',
    enabled: true,
    displayName: 'Zoom',
    clientId: 'zoom_oauth_773829104',
    clientSecret: 'zoom_secret_112233445566',
    adminEmail: 'meetings@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/zoom/callback',
    availableModules: ['Meetings', 'Webinars', 'Cloud Recordings'],
    selectedModules: ['Meetings', 'Cloud Recordings'],
    scopes: ['meeting:write', 'recording:read'],
    syncFrequency: 'Real-time',
    autoRetry: true,
  },
  {
    id: 'conn-zkteco',
    name: 'ZKTeco (Attendance)',
    subtitle: 'Biometric attendance sync',
    brandKey: 'zkteco',
    category: 'HR / Attendance',
    enabled: true,
    displayName: 'ZKTeco (Attendance)',
    clientId: 'zk_bio_device_pool_01',
    clientSecret: 'zk_api_key_9988776655',
    adminEmail: 'hr@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/zkteco/callback',
    availableModules: ['Punch Logs', 'Shift Sync', 'Device Health'],
    selectedModules: ['Punch Logs', 'Device Health'],
    scopes: ['attendance:read', 'devices:status'],
    syncFrequency: 'Every 15 mins',
    autoRetry: true,
  },
  {
    id: 'conn-linkedin',
    name: 'LinkedIn',
    subtitle: 'Lead capture & campaigns',
    brandKey: 'linkedin',
    category: 'Marketing',
    enabled: true,
    displayName: 'LinkedIn',
    clientId: 'li_app_8819203948',
    clientSecret: 'li_secret_5566778899',
    adminEmail: 'marketing@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/linkedin/callback',
    availableModules: ['Lead Gen Forms', 'Campaign Metrics', 'Page Posts'],
    selectedModules: ['Lead Gen Forms', 'Campaign Metrics'],
    scopes: ['r_ads_leadgen_automation', 'r_organization_social'],
    syncFrequency: 'Hourly',
    autoRetry: true,
  },
  {
    id: 'conn-facebook',
    name: 'Facebook',
    subtitle: 'Lead capture & messaging',
    brandKey: 'facebook',
    category: 'Marketing',
    enabled: true,
    displayName: 'Facebook',
    clientId: 'fb_app_1029384756',
    clientSecret: 'fb_secret_0918273645',
    adminEmail: 'marketing@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/facebook/callback',
    availableModules: ['Lead Ads', 'Messenger', 'Page Insights'],
    selectedModules: ['Lead Ads', 'Messenger'],
    scopes: ['leads_retrieval', 'pages_messaging'],
    syncFrequency: 'Real-time',
    autoRetry: true,
  },
  {
    id: 'conn-instagram',
    name: 'Instagram',
    subtitle: 'Lead capture & messaging',
    brandKey: 'instagram',
    category: 'Marketing',
    enabled: true,
    displayName: 'Instagram',
    clientId: 'ig_app_5544667788',
    clientSecret: 'ig_secret_9900112233',
    adminEmail: 'social@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/instagram/callback',
    availableModules: ['Direct Messages', 'Comment Triggers', 'Insights'],
    selectedModules: ['Direct Messages', 'Insights'],
    scopes: ['instagram_manage_messages', 'instagram_basic'],
    syncFrequency: 'Real-time',
    autoRetry: true,
  },
  {
    id: 'conn-whatsapp',
    name: 'WhatsApp (Cloud API)',
    subtitle: 'Notifications, alerts & campaigns',
    brandKey: 'whatsapp',
    category: 'Communication',
    enabled: true,
    displayName: 'WhatsApp (Cloud API)',
    clientId: 'wa_cloud_4455667788',
    clientSecret: 'wa_token_abcdef123456',
    adminEmail: 'support@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/whatsapp/callback',
    availableModules: ['Template Messages', 'Session Replies', 'Media Delivery'],
    selectedModules: ['Template Messages', 'Session Replies'],
    scopes: ['whatsapp_business_messaging', 'whatsapp_business_management'],
    syncFrequency: 'Real-time',
    autoRetry: true,
  },
  {
    id: 'conn-twilio',
    name: 'Twilio (SMS)',
    subtitle: 'Transactional & promotional SMS',
    brandKey: 'twilio',
    category: 'Communication',
    enabled: false,
    displayName: 'Twilio (SMS)',
    clientId: 'AC992837465102938475',
    clientSecret: 'twilio_auth_7766554433',
    adminEmail: 'ops@foyertech.com',
    redirectUri: 'https://app.pegatto.in/integrations/twilio/callback',
    availableModules: ['OTP SMS', 'Promotional SMS', 'Delivery Receipts'],
    selectedModules: ['OTP SMS'],
    scopes: ['sms:send', 'webhooks:receive'],
    syncFrequency: 'Real-time',
    autoRetry: false,
  },
];

export const INITIAL_REGISTRY_INTEGRATIONS: RegistryIntegrationItem[] = [
  {
    id: 'reg-whatsapp',
    name: 'WhatsApp Cloud API',
    subtitle: 'Send/receive WhatsApp messages, notifications and updates',
    brandKey: 'whatsapp',
    category: 'Communication',
    protocol: 'REST API',
    status: 'Connected',
    lastSync: '01 Dec 2026 10:24 AM',
    version: 'v17.0',
    appId: '********4567',
    phoneNumberId: '********3344',
    accessToken: 'EAAGm0PX4ZCpsBAJ9ZCkZAm...9981',
    webhookUrl: 'https://app.pegatto.in/api/integrations/whatsapp/webhook',
    verifyToken: '********3210',
    syncMessagesToTickets: true,
    autoCreateTicket: true,
    sendUpdatesViaChannel: true,
    requestsToday: 14820,
    errorRate: '0.12%',
    avgLatencyMs: 142,
  },
  {
    id: 'reg-smtp',
    name: 'SMTP (GoDaddy)',
    subtitle: 'Send transactional and campaign emails',
    brandKey: 'smtp',
    category: 'Communication',
    protocol: 'SMTP',
    status: 'Connected',
    lastSync: '01 Dec 2026 09:50 AM',
    version: 'TLS 1.3',
    appId: 'smtpout.secureserver.net',
    phoneNumberId: 'Port 465 (SSL)',
    accessToken: 'smtp_pass_8829103948',
    webhookUrl: 'https://app.pegatto.in/api/integrations/smtp/bounce',
    verifyToken: '********9012',
    syncMessagesToTickets: true,
    autoCreateTicket: false,
    sendUpdatesViaChannel: true,
    requestsToday: 8340,
    errorRate: '0.05%',
    avgLatencyMs: 210,
  },
  {
    id: 'reg-linkedin',
    name: 'LinkedIn Graph API',
    subtitle: 'Capture leads and sync engagements',
    brandKey: 'linkedin',
    category: 'Social Media',
    protocol: 'REST API',
    status: 'Connected',
    lastSync: '30 Nov 2026 07:12 PM',
    version: 'v2024.11',
    appId: '********8819',
    phoneNumberId: 'org_9928371',
    accessToken: 'AQV8819203948_linkedin_token',
    webhookUrl: 'https://app.pegatto.in/api/integrations/linkedin/webhook',
    verifyToken: '********4411',
    syncMessagesToTickets: false,
    autoCreateTicket: true,
    sendUpdatesViaChannel: false,
    requestsToday: 2190,
    errorRate: '0.24%',
    avgLatencyMs: 265,
  },
  {
    id: 'reg-facebook',
    name: 'Facebook Graph API',
    subtitle: 'Leads, messages and campaign data',
    brandKey: 'facebook',
    category: 'Social Media',
    protocol: 'REST API',
    status: 'Connected',
    lastSync: '30 Nov 2026 06:55 PM',
    version: 'v19.0',
    appId: '********1029',
    phoneNumberId: 'page_5512009',
    accessToken: 'EAABsbCS1iHgBA_fb_token',
    webhookUrl: 'https://app.pegatto.in/api/integrations/facebook/webhook',
    verifyToken: '********7781',
    syncMessagesToTickets: true,
    autoCreateTicket: true,
    sendUpdatesViaChannel: true,
    requestsToday: 5610,
    errorRate: '0.18%',
    avgLatencyMs: 185,
  },
  {
    id: 'reg-instagram',
    name: 'Instagram Graph API',
    subtitle: 'Leads and direct message sync',
    brandKey: 'instagram',
    category: 'Social Media',
    protocol: 'REST API',
    status: 'Connected',
    lastSync: '30 Nov 2026 06:50 PM',
    version: 'v19.0',
    appId: '********5544',
    phoneNumberId: 'ig_acct_33190',
    accessToken: 'IGQVJ_instagram_access_token',
    webhookUrl: 'https://app.pegatto.in/api/integrations/instagram/webhook',
    verifyToken: '********6620',
    syncMessagesToTickets: true,
    autoCreateTicket: true,
    sendUpdatesViaChannel: true,
    requestsToday: 4120,
    errorRate: '0.15%',
    avgLatencyMs: 192,
  },
  {
    id: 'reg-slack',
    name: 'Slack',
    subtitle: 'Team alerts and ticket notifications',
    brandKey: 'slack',
    category: 'Collaboration',
    protocol: 'REST API',
    status: 'Connected',
    lastSync: '29 Nov 2026 05:40 PM',
    version: 'v2.0',
    appId: '********2910',
    phoneNumberId: 'T049182736',
    accessToken: 'xoxb-slack-bot-token-9981',
    webhookUrl: 'https://app.pegatto.in/api/integrations/slack/events',
    verifyToken: '********1109',
    syncMessagesToTickets: true,
    autoCreateTicket: false,
    sendUpdatesViaChannel: true,
    requestsToday: 6890,
    errorRate: '0.02%',
    avgLatencyMs: 98,
  },
  {
    id: 'reg-zkteco',
    name: 'ZKTeco (Attendance)',
    subtitle: 'Sync attendance from biometric devices',
    brandKey: 'zkteco',
    category: 'HR / Attendance',
    protocol: 'REST API',
    status: 'Connected',
    lastSync: '29 Nov 2026 03:15 PM',
    version: 'v4.2',
    appId: '********7712',
    phoneNumberId: 'pool_south_01',
    accessToken: 'zk_bio_token_55443322',
    webhookUrl: 'https://app.pegatto.in/api/integrations/zkteco/push',
    verifyToken: '********8890',
    syncMessagesToTickets: false,
    autoCreateTicket: false,
    sendUpdatesViaChannel: false,
    requestsToday: 12450,
    errorRate: '0.31%',
    avgLatencyMs: 310,
  },
  {
    id: 'reg-elevenlabs',
    name: 'ElevenLabs (Voice)',
    subtitle: 'AI voice generation for calling agent',
    brandKey: 'elevenlabs',
    category: 'AI / Voice',
    protocol: 'REST API',
    status: 'Connected',
    lastSync: '28 Nov 2026 11:20 AM',
    version: 'v1.0',
    appId: '********9941',
    phoneNumberId: 'voice_pegatto_en',
    accessToken: 'xi_api_key_elevenlabs_4412',
    webhookUrl: 'https://app.pegatto.in/api/integrations/elevenlabs/callback',
    verifyToken: '********5533',
    syncMessagesToTickets: false,
    autoCreateTicket: false,
    sendUpdatesViaChannel: true,
    requestsToday: 1940,
    errorRate: '0.09%',
    avgLatencyMs: 420,
  },
];

export const INITIAL_INTEGRATION_LOGS: IntegrationLogItem[] = [
  {
    id: 'LOG-101',
    timestamp: '07 Dec 2026, 02:18 PM',
    source: 'WhatsApp Cloud API',
    action: 'Webhook Verified & Message Synced',
    status: 'Success',
    latencyMs: 138,
    message: 'Inbound customer message mapped to ticket #TCK-4821.',
  },
  {
    id: 'LOG-102',
    timestamp: '07 Dec 2026, 01:45 PM',
    source: 'Razorpay',
    action: 'Payment Capture Callback',
    status: 'Success',
    latencyMs: 164,
    message: 'Subscription renewal captured for Foyer Technology Pvt. Ltd.',
  },
  {
    id: 'LOG-103',
    timestamp: '07 Dec 2026, 12:20 PM',
    source: 'Google Workspace',
    action: 'OAuth Token Refresh',
    status: 'Success',
    latencyMs: 215,
    message: 'Access token refreshed cleanly for Gmail and Calendar sync.',
  },
  {
    id: 'LOG-104',
    timestamp: '07 Dec 2026, 11:45 AM',
    source: 'Razorpay',
    action: 'Webhook Delivery Retry',
    status: 'Warning',
    latencyMs: 890,
    message: 'Temporary 502 from downstream listener; queued for retry #2.',
  },
  {
    id: 'LOG-105',
    timestamp: '06 Dec 2026, 06:30 PM',
    source: 'Twilio (SMS)',
    action: 'Connection Disabled',
    status: 'Error',
    latencyMs: 0,
    message: 'Connector is disabled by administrator; outbound SMS skipped.',
  },
];


export type SmsMessageType = 'Transactional' | 'Promotional' | 'OTP';

export interface SmsProviderItem {
  id: string;
  name: string;
  subtitle: string;
  brandKey: string;
  enabled: boolean;
  displayName: string;
  provider: string;
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  supportedTypes: SmsMessageType[];
  defaultType: SmsMessageType;
  senderId: string;
  dltEntityId: string;
  dailyLimit: number;
  ratePerMinute: number;
  enableDeliveryReports: boolean;
}

export interface WhatsAppMessageItem {
  id: string;
  to: string;
  message: string;
  type: 'Notification' | 'Service' | 'Campaign';
  status: 'Delivered' | 'Read' | 'Sent';
  sentOn: string;
}

export interface EmailMessageItem {
  id: string;
  to: string;
  subject: string;
  type: 'Campaign' | 'Notification' | 'Transactional';
  status: 'Delivered' | 'Opened' | 'Sent';
  sentOn: string;
}

export interface CommTemplateItem {
  id: string;
  name: string;
  channel: 'WhatsApp' | 'Email';
  category: 'Support' | 'Marketing' | 'Service' | 'Finance';
  status: 'Active' | 'Draft';
  content: string;
}

export interface CommCampaignItem {
  id: string;
  name: string;
  channel: 'Email' | 'WhatsApp';
  audience: number;
  scheduledOrSentOn: string;
  status: 'Completed' | 'Scheduled' | 'Draft';
}

export interface ApiKeyScopeGroup {
  module: string;
  permissions: string[];
}

export interface ApiKeyItem {
  id: string;
  name: string;
  maskedKey: string;
  fullKey: string;
  description: string;
  environment: 'Production (Live)' | 'Sandbox (Test)';
  expiration: string;
  expiresOn: string;
  lastUsed: string;
  rateLimitPerHour: number;
  allowedIp: string;
  scopes: Record<string, string[]>;
  calls30Days: number;
}

export interface ApiWebhookEndpointItem {
  id: string;
  name: string;
  url: string;
  events: string[];
  status: 'Active' | 'Paused';
  secret: string;
  lastTriggered: string;
}

export const INITIAL_SMS_PROVIDERS: SmsProviderItem[] = [
  {
    id: 'sms-msg91',
    name: 'MSG91',
    subtitle: 'Transactional, Promotional, OTP',
    brandKey: 'msg91',
    enabled: true,
    displayName: 'MSG91',
    provider: 'MSG91',
    apiKey: 'XXXXXXXXXXXXXXXX',
    apiSecret: 'msg91_auth_991827364551234',
    baseUrl: 'https://api.msg91.com/api/v5/',
    supportedTypes: ['Transactional', 'Promotional', 'OTP'],
    defaultType: 'Transactional',
    senderId: 'PEGATO',
    dltEntityId: '110192837465001',
    dailyLimit: 50000,
    ratePerMinute: 600,
    enableDeliveryReports: true,
  },
  {
    id: 'sms-textlocal',
    name: 'Textlocal',
    subtitle: 'Transactional, Promotional',
    brandKey: 'textlocal',
    enabled: true,
    displayName: 'Textlocal',
    provider: 'Textlocal',
    apiKey: 'tl_key_8819203948',
    apiSecret: 'tl_secret_5544332211',
    baseUrl: 'https://api.textlocal.in/send/',
    supportedTypes: ['Transactional', 'Promotional'],
    defaultType: 'Transactional',
    senderId: 'TXTLCL',
    dltEntityId: '110192837465002',
    dailyLimit: 25000,
    ratePerMinute: 300,
    enableDeliveryReports: true,
  },
  {
    id: 'sms-twilio',
    name: 'Twilio',
    subtitle: 'Global SMS, OTP, Notifications',
    brandKey: 'twilio',
    enabled: false,
    displayName: 'Twilio',
    provider: 'Twilio',
    apiKey: 'AC992837465102938475',
    apiSecret: 'tw_auth_token_77665544',
    baseUrl: 'https://api.twilio.com/2010-04-01/',
    supportedTypes: ['Transactional', 'OTP'],
    defaultType: 'OTP',
    senderId: '+14155552671',
    dltEntityId: 'N/A (Global)',
    dailyLimit: 30000,
    ratePerMinute: 450,
    enableDeliveryReports: true,
  },
  {
    id: 'sms-routemobile',
    name: 'Route Mobile',
    subtitle: 'Transactional, Promotional, OTP',
    brandKey: 'routemobile',
    enabled: true,
    displayName: 'Route Mobile',
    provider: 'Route Mobile',
    apiKey: 'rm_api_773829104',
    apiSecret: 'rm_secret_1122334455',
    baseUrl: 'https://api.rmlconnect.net/bulksms/',
    supportedTypes: ['Transactional', 'Promotional', 'OTP'],
    defaultType: 'Transactional',
    senderId: 'PEGTTO',
    dltEntityId: '110192837465003',
    dailyLimit: 75000,
    ratePerMinute: 900,
    enableDeliveryReports: true,
  },
];

export const INITIAL_WHATSAPP_MESSAGES: WhatsAppMessageItem[] = [
  {
    id: 'wa-1',
    to: '+91 94440 12345',
    message: 'Your ticket #T-1042 is resolved.',
    type: 'Notification',
    status: 'Delivered',
    sentOn: '01 Dec 2026 10:14 AM',
  },
  {
    id: 'wa-2',
    to: '+91 98845 67890',
    message: 'New update on your request.',
    type: 'Notification',
    status: 'Delivered',
    sentOn: '01 Dec 2026 09:40 AM',
  },
  {
    id: 'wa-3',
    to: '+91 90032 11223',
    message: 'Please share the required details.',
    type: 'Service',
    status: 'Read',
    sentOn: '30 Nov 2026 05:22 PM',
  },
];

export const INITIAL_EMAIL_MESSAGES: EmailMessageItem[] = [
  {
    id: 'em-1',
    to: 'principal@abcschool.in',
    subject: 'Pegatto Education - Demo Invite',
    type: 'Campaign',
    status: 'Delivered',
    sentOn: '01 Dec 2026 11:04 AM',
  },
  {
    id: 'em-2',
    to: 'hr@xyzit.com',
    subject: 'Pegatto People - Product Overview',
    type: 'Campaign',
    status: 'Opened',
    sentOn: '30 Nov 2026 04:18 PM',
  },
  {
    id: 'em-3',
    to: 'support@client.com',
    subject: 'Ticket #T-1039 - Update',
    type: 'Notification',
    status: 'Delivered',
    sentOn: '30 Nov 2026 11:27 AM',
  },
];

export const INITIAL_COMM_TEMPLATES: CommTemplateItem[] = [
  {
    id: 'tpl-1',
    name: 'Ticket Resolved',
    channel: 'WhatsApp',
    category: 'Support',
    status: 'Active',
    content: 'Hi {{1}}, your support ticket {{2}} has been resolved.',
  },
  {
    id: 'tpl-2',
    name: 'Ticket Update',
    channel: 'WhatsApp',
    category: 'Support',
    status: 'Active',
    content: 'Hello {{1}}, there is a new update on ticket {{2}}.',
  },
  {
    id: 'tpl-3',
    name: 'Demo Invitation',
    channel: 'Email',
    category: 'Marketing',
    status: 'Active',
    content: 'Join us for a live walkthrough of Pegatto.',
  },
  {
    id: 'tpl-4',
    name: 'Product Update',
    channel: 'Email',
    category: 'Service',
    status: 'Active',
    content: 'Discover the latest features released in Pegatto this month.',
  },
  {
    id: 'tpl-5',
    name: 'Payment Reminder',
    channel: 'WhatsApp',
    category: 'Finance',
    status: 'Active',
    content: 'Friendly reminder: Invoice {{1}} is due on {{2}}.',
  },
];

export const INITIAL_COMM_CAMPAIGNS: CommCampaignItem[] = [
  {
    id: 'cmp-1',
    name: 'Education Demo Drive',
    channel: 'Email',
    audience: 1250,
    scheduledOrSentOn: '01 Dec 2026 09:00 AM',
    status: 'Completed',
  },
  {
    id: 'cmp-2',
    name: 'IT Product Update',
    channel: 'WhatsApp',
    audience: 450,
    scheduledOrSentOn: '30 Nov 2026 03:00 PM',
    status: 'Completed',
  },
  {
    id: 'cmp-3',
    name: 'HRMS Launch',
    channel: 'Email',
    audience: 2300,
    scheduledOrSentOn: '28 Nov 2026 10:00 AM',
    status: 'Completed',
  },
  {
    id: 'cmp-4',
    name: 'Renewal Reminder',
    channel: 'WhatsApp',
    audience: 320,
    scheduledOrSentOn: '27 Nov 2026 04:30 PM',
    status: 'Completed',
  },
];

export const API_SCOPE_MODULES: ApiKeyScopeGroup[] = [
  { module: 'Leads', permissions: ['Read', 'Write', 'Delete'] },
  { module: 'Students', permissions: ['Read', 'Write', 'Delete'] },
  { module: 'Fees & Payments', permissions: ['Read', 'Write', 'Refund'] },
  { module: 'Attendance', permissions: ['Read', 'Write'] },
  { module: 'Reports & Analytics', permissions: ['Read', 'Write'] },
];

export const INITIAL_API_KEYS: ApiKeyItem[] = [
  {
    id: 'key-1',
    name: 'CRM Integration',
    maskedKey: 'pk_live_••••••••8f3d',
    fullKey: 'pk_live_982173645512348f3d',
    description: 'API key for CRM system integration.',
    environment: 'Production (Live)',
    expiration: 'Never',
    expiresOn: '—',
    lastUsed: '07 Dec 2026, 02:10 PM',
    rateLimitPerHour: 10000,
    allowedIp: '103.21.244.0/24',
    scopes: {
      Leads: ['Read', 'Write'],
      Students: ['Read'],
      'Fees & Payments': ['Read'],
      Attendance: ['Read'],
      'Reports & Analytics': ['Read'],
    },
    calls30Days: 48210,
  },
  {
    id: 'key-2',
    name: 'Mobile App API',
    maskedKey: 'pk_live_••••••••4ac2',
    fullKey: 'pk_live_449182736454ac2',
    description: 'Primary mobile app authentication and sync key.',
    environment: 'Production (Live)',
    expiration: '12 Months (28 Nov 2027)',
    expiresOn: '28 Nov 2027',
    lastUsed: '07 Dec 2026, 01:55 PM',
    rateLimitPerHour: 25000,
    allowedIp: '',
    scopes: {
      Leads: ['Read', 'Write'],
      Students: ['Read', 'Write'],
      'Fees & Payments': ['Read', 'Write'],
      Attendance: ['Read', 'Write'],
      'Reports & Analytics': ['Read'],
    },
    calls30Days: 41900,
  },
  {
    id: 'key-3',
    name: 'Partner Portal',
    maskedKey: 'pk_test_••••••••9d21',
    fullKey: 'pk_test_7738291049d21',
    description: 'Sandbox key for partner portal testing.',
    environment: 'Sandbox (Test)',
    expiration: 'Never',
    expiresOn: '—',
    lastUsed: '06 Dec 2026, 05:20 PM',
    rateLimitPerHour: 5000,
    allowedIp: '192.168.1.1',
    scopes: {
      Leads: ['Read'],
      'Reports & Analytics': ['Read'],
    },
    calls30Days: 9120,
  },
  {
    id: 'key-4',
    name: 'Analytics Service',
    maskedKey: 'pk_test_••••••••7e90',
    fullKey: 'pk_test_11223344557e90',
    description: 'Read-only key for BI warehouse exports.',
    environment: 'Sandbox (Test)',
    expiration: '6 Months (10 Feb 2027)',
    expiresOn: '10 Feb 2027',
    lastUsed: '06 Dec 2026, 11:10 AM',
    rateLimitPerHour: 15000,
    allowedIp: '',
    scopes: {
      'Reports & Analytics': ['Read', 'Write'],
    },
    calls30Days: 14850,
  },
  {
    id: 'key-5',
    name: 'Payment Sync',
    maskedKey: 'pk_live_••••••••c1b2',
    fullKey: 'pk_live_5566778899c1b2',
    description: 'Reconciliation key for payment settlements.',
    environment: 'Production (Live)',
    expiration: 'Never',
    expiresOn: '—',
    lastUsed: '07 Dec 2026, 12:30 PM',
    rateLimitPerHour: 10000,
    allowedIp: '103.21.244.10',
    scopes: {
      'Fees & Payments': ['Read', 'Write', 'Refund'],
      'Reports & Analytics': ['Read'],
    },
    calls30Days: 10500,
  },
];

export const INITIAL_API_WEBHOOKS: ApiWebhookEndpointItem[] = [
  {
    id: 'awh-1',
    name: 'CRM Lead Sync',
    url: 'https://crm.foyertech.com/hooks/pegatto-leads',
    events: ['lead.created', 'lead.updated'],
    status: 'Active',
    secret: 'whsec_crm_99182736',
    lastTriggered: '07 Dec 2026, 02:15 PM',
  },
  {
    id: 'awh-2',
    name: 'Billing Settlement Hook',
    url: 'https://erp.foyertech.com/api/pegatto/settlements',
    events: ['payment.captured', 'invoice.paid', 'refund.processed'],
    status: 'Active',
    secret: 'whsec_erp_44556677',
    lastTriggered: '07 Dec 2026, 01:02 PM',
  },
];
