import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { baseApi } from '@/service/baseApi';
import { SendCampaignEmail } from './SendCampaignEmail';
import { SendCampaignWhatsApp } from './SendCampaignWhatsApp';
import { CampaignManagementScreen } from './CampaignManagementScreen';
import { PartnerRecruitmentCampaignsScreen } from './PartnerRecruitmentCampaignsScreen';
import { CampaignTemplatesPanel, TemplateSidePanel, TemplatePreviewCard, renderTemplateWithSample } from './CampaignTemplatesPanel';
import { preset, renderDesign } from './partnerEmailDesign';

function createTestStore() {
  return configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
}

function mockFetch(overrides: Record<string, unknown> = {}, submissions: unknown[] = []) {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://qa.invalid');
  localStorage.setItem('tenant', 'demo');
  vi.stubGlobal('Request', class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, { ...init, signal: undefined });
    }
  });

  const lookups = [
    { Lookupname: 'Campaign Status', Values: ['Draft', 'Scheduled', 'Running', 'Completed'], Is_Deleted: false },
    { Lookupname: 'Campaign Channel', Values: ['email', 'whatsapp'], Is_Deleted: false },
    { Lookupname: 'Campaign Objective', Values: ['Lead Generation'], Is_Deleted: false },
    { Lookupname: 'Campaign Target Audience', Values: ['Leads'], Is_Deleted: false },
    { Lookupname: 'Partner Recruitment Status', Values: ['Planned', 'Running', 'Completed'], Is_Deleted: false },
    { Lookupname: 'Partner Recruitment Channel', Values: ['mail', 'whatsapp'], Is_Deleted: false },
    { Lookupname: 'Template Channel', Values: ['Email', 'WhatsApp', 'Instagram', 'Facebook', 'LinkedIn', 'YouTube'], Is_Deleted: false },
    { Lookupname: 'Template Category', Values: ['Promotional', 'Onboarding'], Is_Deleted: false },
    { Lookupname: 'Template Status', Values: ['Active', 'Inactive'], Is_Deleted: false },
  ];

  const defaults: Record<string, unknown> = {
    Userlookuplist: lookups,
    LeadProductDropdown: [{ id: 1, label: 'Pegatto CRM' }],
    CampaignKPI: {
      total_campaigns: 3, running_campaigns: 1, scheduled_campaigns: 1,
      completed_campaigns: 1, total_target_leads: 250,
    },
    CampaignListWithoutPagination: [],
    CampaignListwithPagination: {
      count: 2,
      results: [
        {
          id: 10, Campaign_ID: 'CMP-010', Campaign_Name: 'Editable Campaign',
          Product: 'Pegatto CRM', Product_Id: 1, Objective: 'Lead Generation',
          Target_Audience: 'Leads', Start_Date: '2020-01-01', End_Date: '2099-12-31',
          Budget: '10000', Target_Leads: 100, Channels: ['email'],
          Status: 'Running', Campaign_Notes: 'Notes', Mail_Sent: false,
        },
        {
          id: 11, Campaign_ID: 'CMP-011', Campaign_Name: 'Locked Campaign',
          Product: 'Pegatto CRM', Product_Id: 1, Objective: 'Lead Generation',
          Target_Audience: 'Leads', Start_Date: '2020-01-01', End_Date: '2099-12-31',
          Budget: '5000', Target_Leads: 50, Channels: ['email'],
          Status: 'Running', Campaign_Notes: 'Locked notes', Mail_Sent: true,
        },
      ],
    },
    CampaignCRUD: {
      id: 10, Campaign_ID: 'CMP-010', Campaign_Name: 'Editable Campaign',
      Product: 'Pegatto CRM', Product_Id: 1, Objective: 'Lead Generation',
      Target_Audience: 'Leads', Start_Date: '2020-01-01', End_Date: '2099-12-31',
      Budget: '10000', Target_Leads: 100, Channels: ['email'],
      Status: 'Running', Campaign_Notes: 'Notes', Mail_Sent: false, template_mappings: {},
    },
    CampaignRegistrations: {
      count: 1,
      stats: { total: 1, qualified: 0, converted: 0, rejected: 0 },
      results: [
        {
          id: 101, name: 'Aarav', company: 'Acme', email: 'aarav@acme.com', phone: '9999999999',
          city: 'Chennai', campaign: 'Editable Campaign', code: 'CMP-010', product: 'Pegatto CRM',
          created: '2026-12-20T10:00:00Z', status: 'New', lead_id: 501,
          owner: null, assigned_to: null, remarks: '', notes: 'Interested',
        },
      ],
    },
    PartnerRecruitmentCampaignKPI: {
      kpis: { total_reach: 500, total_signups: 2, total_qualified: 0, total_onboarded: 0, total_certified: 0 },
      regions: ['Global'],
      funnel: [], by_region: [], trend: [],
    },
    PartnerRecruitmentCampaignListwithPagination: {
      count: 2,
      status_counts: { All: 2, Running: 1, Planned: 1, Completed: 0 },
      results: [
        {
          id: 20, Recruitment_Campaign_ID: 'PRC-020', Campaign_Name: 'Partner Drive Open',
          Target_Region: 'Global', Channels: ['mail'], Period_Label: 'Q4',
          Start_Date: '2020-01-01', End_Date: '2099-12-31', Status: 'Running',
          Tracking_Mode: 'Live', Reach: 200, Signups: 2, Qualified: 0, Onboarded: 0, Certified: 0,
          Conversion: 0, Mail_Sent: false,
        },
        {
          id: 21, Recruitment_Campaign_ID: 'PRC-021', Campaign_Name: 'Partner Drive Locked',
          Target_Region: 'APAC', Channels: ['mail'], Period_Label: 'Q4',
          Start_Date: '2020-01-01', End_Date: '2099-12-31', Status: 'Planned',
          Tracking_Mode: 'Live', Reach: 100, Signups: 0, Qualified: 0, Onboarded: 0, Certified: 0,
          Conversion: 0, Mail_Sent: true,
        },
      ],
    },
    PartnerRecruitmentCampaignCRUD: {
      id: 20, Recruitment_Campaign_ID: 'PRC-020', Campaign_Name: 'Partner Drive Open',
      Target_Region: 'Global', Channels: ['mail'], Period_Label: 'Q4',
      Start_Date: '2020-01-01', End_Date: '2099-12-31', Status: 'Running',
      Tracking_Mode: 'Live', Reach: 200, Signups: 2, Qualified: 0, Onboarded: 0, Certified: 0,
      Conversion: 0, Mail_Sent: false, template_mappings: {},
    },
    PartnerRecruitmentCampaignApplicants: { count: 0, results: [] },
    PartnerRecruitmentCampaignLeads: {
      count: 1,
      results: [
        {
          id: 301, campaign: 'Partner Drive Open', name: 'Shajitha', company: 'Foyer Tech',
          email: 'shajitha@foyer.com', phone: '9876543210', city: 'Chennai',
          created: '2026-12-16T04:43:01Z', status: 'SUBMITTED', remarks: '', owner: null, application_id: 20,
        },
      ],
    },
    CommunicationTemplateListwithPagination: { count: 0, results: [] },
    CommunicationTemplatelistwithoutpaginaton: [],
    ...overrides,
  };

  const calls: string[] = [];
  vi.stubGlobal('fetch', async (request: Request) => {
    const url = new URL(request.url);
    calls.push(url.pathname + url.search);
    const route = url.pathname.split('/').filter(Boolean).pop()!;
    if (route === 'CommunicationTemplateCRUD' && ['POST', 'PATCH'].includes(request.method)) {
      const template = await request.json();
      submissions.push(template);
      if (request.method === 'POST' && template.Template_Name) {
        const saved = { ...template, id: 501, Template_Id: 'TPL-501' };
        defaults.CommunicationTemplateListwithPagination = { count: 1, results: [saved] };
        defaults.CommunicationTemplatelistwithoutpaginaton = [saved];
        return Response.json(saved);
      }
    }
    if (route === 'partner-template-test') {
      submissions.push(await request.json());
      return Response.json({ sent: true });
    }
    if (route.endsWith('SendMail') && request.method === 'POST') {
      const payload = await request.json();
      submissions.push(payload);
      const count = Object.keys(payload.recipient_contexts).length;
      return Response.json({ sent_count: count, failed_count: 0, failed: [] });
    }
    const body = defaults[route] ?? [];
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  });
  return calls;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.clear();
  sessionStorage.clear();
});

describe('Campaign Management & Partner Recruitment Unit Tests', () => {
  test('CampaignManagementScreen renders 3 tabs, View panel, Mail_Sent edit lock, and Templates isolation', async () => {
    const calls = mockFetch();
    render(<Provider store={createTestStore()}><CampaignManagementScreen /></Provider>);

    expect(screen.getByRole('button', { name: 'Campaigns' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Campaign Leads' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Templates' })).toBeTruthy();

    await waitFor(() => expect(screen.getByText('Editable Campaign')).toBeTruthy());
    expect(screen.getByText('Locked Campaign')).toBeTruthy();

    const editButtons = screen.getAllByRole('button', { name: 'Edit campaign' });
    expect((editButtons[0] as HTMLButtonElement).disabled).toBe(false);
    expect((editButtons[1] as HTMLButtonElement).disabled).toBe(true);

    // Click View on first campaign -> opens read-only Campaign Details panel
    fireEvent.click(screen.getAllByRole('button', { name: 'View campaign' })[0]);
    await waitFor(() => expect(screen.getByText('Campaign Details')).toBeTruthy());
    expect(screen.getByText('ID: CMP-010')).toBeTruthy();

    // Click Mail on first campaign -> opens the recipient workflow
    fireEvent.click(screen.getAllByRole('button', { name: 'Send campaign email' })[0]);
    await screen.findByLabelText('Search recipients or enter email');
    expect(screen.getByRole('complementary', { name: 'Send Campaign Email' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'View campaign' }).length).toBeGreaterThan(0);
    expect(screen.queryByLabelText('Import recipient file')).toBeNull();
    expect(screen.getByRole('button', { name: 'Send Mail' })).toBeTruthy();
    expect(screen.getByLabelText('Email template')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    click('Cancel');

    // Switch to Templates tab -> requests module=campaign
    fireEvent.click(screen.getByRole('button', { name: 'Templates' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Create Template/i })).toBeTruthy());
    expect(calls.some((c) => c.includes('CommunicationTemplateListwithPagination') && c.includes('module=campaign'))).toBe(true);

    // Switch to Campaign Leads tab -> opens inline Review side panel
    fireEvent.click(screen.getByRole('button', { name: 'Campaign Leads' }));
    await waitFor(() => expect(screen.getByText('Aarav')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(screen.getByText('Review Registration')).toBeTruthy();
  });

  test('PartnerRecruitmentCampaignsScreen renders 3 tabs, View panel, Mail_Sent edit lock, and inline Application Review', async () => {
    const calls = mockFetch();
    render(<Provider store={createTestStore()}><PartnerRecruitmentCampaignsScreen /></Provider>);

    expect(screen.getByRole('button', { name: 'Campaigns' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Campaign Applications' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Templates' })).toBeTruthy();

    await waitFor(() => expect(screen.getByText('Partner Drive Open')).toBeTruthy());
    expect(screen.getByText('Partner Drive Locked')).toBeTruthy();

    const editButtons = screen.getAllByRole('button', { name: 'Edit campaign' });
    expect((editButtons[0] as HTMLButtonElement).disabled).toBe(false);
    expect((editButtons[1] as HTMLButtonElement).disabled).toBe(true);

    // Click View -> opens structured Campaign Details
    fireEvent.click(screen.getAllByRole('button', { name: 'View campaign' })[0]);
    await waitFor(() => expect(screen.getByText('ID: PRC-020')).toBeTruthy());

    // Click Mail -> opens the recipient workflow
    fireEvent.click(screen.getAllByRole('button', { name: 'Send campaign email' })[0]);
    await screen.findByLabelText('Search recipients or enter email');
    expect(screen.getByRole('complementary', { name: 'Send Campaign Email' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'View campaign' }).length).toBeGreaterThan(0);
    expect(screen.queryByLabelText('Import recipient file')).toBeNull();
    expect(screen.getByRole('button', { name: 'Send Mail' })).toBeTruthy();
    expect(screen.getByLabelText('Email template')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    click('Cancel');

    // Switch to Templates tab -> requests module=partner_recruitment
    fireEvent.click(screen.getByRole('button', { name: 'Templates' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Create Template/i })).toBeTruthy());
    expect(calls.some((c) => c.includes('CommunicationTemplateListwithPagination') && c.includes('module=partner_recruitment'))).toBe(true);

    // Switch to Campaign Applications tab -> opens inline Review Application side panel
    fireEvent.click(screen.getByRole('button', { name: 'Campaign Applications' }));
    await waitFor(() => expect(screen.getByText('Shajitha')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(screen.getByText('Review Application')).toBeTruthy();
  });

  test('TemplatePreviewCard renders uploaded images and substitutes dynamic variables', () => {
    const rendered = renderTemplateWithSample('Hi {{name}} from {{company_name}} ({{partner_name}})');
    expect(rendered).toBe('Hi Aarav Sharma from Acme Technologies (Apex Cloud Partners)');

    render(
      <TemplatePreviewCard
        template={{
          Template_Name: 'WhatsApp Promo',
          Channel: 'WhatsApp',
          Body_Template: 'Join {{campaign_name}} at {{register_url}}',
          CTA_Label: 'Register Now',
          Media_Attachments: [{ name: 'poster.png', url: 'data:image/png;base64,iVBORw0KGgo=' }],
          Channel_Metadata: { header_text: 'Hello {{name}}' },
        }}
      />
    );
    const img = screen.getByAltText('poster.png') as HTMLImageElement;
    expect(img.src).toContain('data:image/png;base64');
    expect(screen.getByText('Hello Aarav Sharma')).toBeTruthy();
  });
});


const change = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

test.each(['campaign', 'partner_recruitment'] as const)('creates an isolated %s template', async module => {
  const posts: unknown[] = [];
  const calls = mockFetch({}, posts);
  render(<Provider store={createTestStore()}>
    <TemplateSidePanel module={module} mode="create" onClose={vi.fn()} />
  </Provider>);
  await screen.findByText('Visual Template Builder');
  expect(screen.queryByRole('button', { name: 'Test email' })).toBeNull();
  for (const field of ['Template name','Email subject','Channel']) {
    expect(screen.getByLabelText(field).getAttribute('aria-required')).toBe('true');
  }
  expect(calls.some(path => path.includes('CommunicationTemplatelistwithoutpaginaton') && path.includes('module=' + module))).toBe(true);
  const channelSelect = screen.getByLabelText('Channel') as HTMLSelectElement;
  expect(Array.from(channelSelect.options).map(o => o.value)).not.toContain('WhatsApp');
  change(channelSelect, 'LinkedIn');
  click('Start from scratch');
  change(screen.getByLabelText('Template name'), 'Invite');
  change(screen.getByPlaceholderText('Write your template message'), 'Welcome [Recipient name]');
  change(screen.getByPlaceholderText('e.g. Become a Pegatto Partner'), 'Hi Partner');
  click('Review message');
  click('Mobile');
  click('Save Template');
  await waitFor(() => expect(posts).toHaveLength(1));
  expect(posts[0]).toMatchObject({ Module: module, Channel: 'LinkedIn', Subject: null, Body_Template: 'Welcome {{name}}',
    Channel_Metadata: { headline: 'Hi Partner' }, Dynamic_Variables: expect.arrayContaining(['{{name}}']) });
});

test('copies an API email, reviews it and reopens the saved content visually', async () => {
  const posts: any[] = [];
  const email = { id: 4, Module: 'campaign', Template_Name: 'Open day', Status: 'Active', Channel: 'Email',
    Subject: 'Hello {{name}}', Body_Template: 'Welcome {{name}}', Category: 'Promotional' };
  mockFetch({ CommunicationTemplatelistwithoutpaginaton: [email,
    { ...email, id: 5, Template_Name: 'Wrong module', Module: 'partner_recruitment' }] }, posts);
  const store = createTestStore();
  const view = render(<Provider store={store}>
    <TemplateSidePanel module="campaign" mode="create" onClose={vi.fn()} />
  </Provider>);
  click(await screen.findByText('Use Predefined Template') ? 'Use Predefined Template' : 'Use Predefined Template');
  await screen.findByText('Open day');
  expect(screen.queryByText('Wrong module')).toBeNull();
  fireEvent.click(screen.getAllByRole('button', { name: 'Use template' }).at(-1)!);
  change(await screen.findByLabelText('Template name'), 'New invite');
  click('Add Button');
  expect((screen.getByLabelText('Button text') as HTMLInputElement).value).toBe('');
  expect((screen.getByLabelText('Button destination') as HTMLInputElement).value).toBe('');
  click('Use campaign registration link');
  expect((screen.getByLabelText('Button destination') as HTMLInputElement).value).toBe('{{register_url}}');
  change(screen.getByLabelText('Button text'), 'Join us');
  change(screen.getByLabelText('Button destination'), 'invalid');
  click('Save template');
  expect(screen.getByRole('alert').textContent).toContain('website address');
  change(screen.getByLabelText('Button destination'), 'https://example.org/join');
  click('Preview');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('Welcome Aarav Sharma');
  click('Save template');
  await waitFor(() => expect(posts).toHaveLength(1));
  expect(posts[0].Body_Template).toContain('href="https://example.org/join"');
  expect(posts[0].Body_Template).toContain('Welcome {{name}}');
  expect(posts[0].id).toBeUndefined();
  view.unmount();
  render(<Provider store={store}>
    <TemplateSidePanel module="campaign" mode="edit" template={{...posts[0], id: 8}} onClose={vi.fn()} />
  </Provider>);
  await screen.findByDisplayValue('New invite');
  expect(screen.getByDisplayValue('Welcome [Recipient name]')).toBeTruthy();
  expect(screen.getByDisplayValue('Join us')).toBeTruthy();
});

test('starts a blank email and requires a message', async () => {
  mockFetch();
  render(<Provider store={createTestStore()}><TemplateSidePanel module="campaign" mode="create" onClose={vi.fn()} /></Provider>);
  click(await screen.findByText('Use Predefined Template') ? 'Use Predefined Template' : 'Use Predefined Template');
  click('Start from scratch');
  change(screen.getByLabelText('Template name'), 'Blank');
  change(screen.getByLabelText('Email subject'), 'Subject');
  click('Save template');
  expect(screen.getByRole('alert').textContent).toContain('Add a block');
});

test('edits an older email without dropping its layout or asking for code', async () => {
  const posts: any[] = [];
  mockFetch({}, posts);
  const template = {
    id: 22, Module: 'campaign', Template_Name: 'Legacy', Status: 'Active', Channel: 'Email',
    Subject: 'Hello', Category: 'Promotional',
    Body_Template: '<table><tr><td style="color:red">Dear {{name}}</td></tr></table>',
  } as import('@/service/api/campaignApi').CampaignTemplate;
  render(<Provider store={createTestStore()}>
    <TemplateSidePanel module="campaign" mode="edit" template={template} onClose={vi.fn()} />
  </Provider>);
  fireEvent.click(await screen.findByText('Edit existing text'));
  change(await screen.findByDisplayValue('Dear [Recipient name]'), 'Hello [Recipient name] & team');
  click('Save template');
  await waitFor(() => expect(posts).toHaveLength(1));
  expect(posts[0].id).toBe(22);
  expect(posts[0].Body_Template).toContain('<td style="color:red">Hello {{name}} &amp; team</td>');
});

test('uses lookup defaults and guards a draft when leaving the templates tab', async () => {
  mockFetch({ Userlookuplist: [
    { Lookupname: 'Template Channel', Values: ['Email', 'WhatsApp', 'LinkedIn'], Defaultvalue: 'LinkedIn' },
    { Lookupname: 'Template Category', Values: ['General', 'Updates'], Defaultvalue: 'Updates' },
    { Lookupname: 'Template Status', Values: ['Active', 'Inactive'], Defaultvalue: 'Inactive' },
  ] });
  vi.stubGlobal('confirm', vi.fn(() => false));
  render(<Provider store={createTestStore()}><CampaignManagementScreen /></Provider>);
  click('Templates');
  click('Create Template');
  await screen.findByText('Start from scratch');
  const chSelect = screen.getByLabelText('Channel') as HTMLSelectElement;
  expect(Array.from(chSelect.options).map(o => o.value)).not.toContain('WhatsApp');
  expect(screen.getByDisplayValue('LinkedIn')).toBeTruthy();
  click('Start from scratch');
  expect(screen.getByDisplayValue('Inactive')).toBeTruthy();
  change(screen.getByLabelText('Template name'), 'Draft name');
  click('Campaigns');
  await screen.findByText('Discard your unsaved template changes?');
  click('Cancel');
  expect(screen.getByDisplayValue('Draft name')).toBeTruthy();
});

function openMail(partner: boolean, extra: Record<string, unknown> = {}) {
  const posts: any[] = [];
  const campaign = {
    id: 20, Campaign_Name: 'Demo', Status: 'Running', Start_Date: null, End_Date: null,
    template_mappings: { Email: 55 }, Channels: ['Email'],
    ...(partner ? { Recruitment_Campaign_ID: 'R20', Tracking_Mode: 'Live' } : { Campaign_ID: 'C20', Target_Audience: 'Leads' }),
  };
  const directory = [{ id: 8, email: 'Ava@acme.com', name: 'Ava' }];
  mockFetch({
    CampaignCRUD: campaign, PartnerRecruitmentCampaignCRUD: campaign,
    CampaignDirectory: directory, PartnerRecruitmentCampaignSendMail: directory,
    CommunicationTemplatelistwithoutpaginaton: [{
      id: 55, Module: partner ? 'partner_recruitment' : 'campaign', Template_Name: 'Invitation', Status: 'Active',
      Channel: 'Email', Subject: 'Welcome {{name}}', Body_Template: 'Hello {{name}}',
      Media_Attachments: [{ name: 'Information', url: 'https://acme.com/about' }],
    }], ...extra,
  }, posts);
  render(<Provider store={createTestStore()}><SendCampaignEmail campaign={campaign as any} close={vi.fn()} /></Provider>);
  return posts;
}

test.each([false, true])('confirms deduplicated mail and sends the reviewed HTML, partner=%s', async partner => {
  const posts = openMail(partner);
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  expect(screen.getByRole('button', { name: 'Directory' }).getAttribute('aria-expanded')).toBe('false');
  change(screen.getByLabelText('Search recipients or enter email'), 'ava@acme.com');
  click('Add');
  await screen.findByDisplayValue('Welcome [Recipient name]');
  click('Preview');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('Hello Ava');
  change(screen.getByLabelText('Subject'), 'Changed [Recipient name]');
  click('Send Mail');
  expect(posts).toHaveLength(0);
  click('Send to 1 recipient');
  await screen.findByText(/Sent 1/);
  expect(posts).toHaveLength(1);
  expect(posts[0].subject).toBe('Changed {{name}}');
  expect(posts[0].body).not.toContain('Register Now');
  expect(posts[0].body).not.toContain('{{register_url}}');
  expect(posts[0].body).toContain('https://acme.com/about');
  expect(posts[0].recipient_contexts['ava@acme.com'].name).toBe('Ava');
  expect(posts[0]).toMatchObject(partner ? { partners: [{ id: 8, email: 'ava@acme.com' }], manual_emails: [] }
    : { lead_ids: [8], recipients: [], preview_emails: ['ava@acme.com'] });
});

test('missing assigned template requires a deliberate choice', async () => {
  openMail(false, { CommunicationTemplatelistwithoutpaginaton: [] });
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  expect(screen.getByRole('button', { name: 'Directory' }).getAttribute('aria-expanded')).toBe('false');
  await screen.findByText(/assigned template is unavailable/);
  expect((screen.getByText('Send Mail') as HTMLButtonElement).disabled).toBe(true);
});

test('blocks unsupported attachment delivery and unavailable personalization', async () => {
  openMail(false, { CommunicationTemplatelistwithoutpaginaton: [{
    id: 55, Module: 'campaign', Channel: 'Email', Status: 'Active', Subject: 'Hi {{company_name}}',
    Body_Template: 'Hello', Media_Attachments: [{ name: 'File', url: 'data:application/pdf;base64,QQ==' }],
  }] });
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  expect(screen.getByRole('button', { name: 'Directory' }).getAttribute('aria-expanded')).toBe('false');
  await screen.findByText(/Remove unsupported files/);
  click('Remove');
  expect(screen.getByText(/Replace unavailable details/)).toBeTruthy();
  expect((screen.getByText('Send Mail') as HTMLButtonElement).disabled).toBe(true);
});

test('scheduled campaigns cannot send immediately', async () => {
  const posts = openMail(false, { CampaignCRUD: {
    id: 20, Campaign_ID: 'C20', Campaign_Name: 'Scheduled', Status: 'Scheduled', Channels: ['Email'],
  } });
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  expect(screen.getByRole('button', { name: 'Directory' }).getAttribute('aria-expanded')).toBe('false');
  expect(screen.getByText(/Only running campaigns/)).toBeTruthy();
  expect((screen.getByText('Send Mail') as HTMLButtonElement).disabled).toBe(true);
  expect(posts).toHaveLength(0);
});

test.each([false, true])('combines Word, manual and directory addresses without leaving the panel, partner=%s', async partner => {
  const { zipSync, strToU8 } = await import('fflate');
  const posts = openMail(partner);
  fireEvent.click(await screen.findByRole('button', { name: 'Choose File' }));
  const bytes = zipSync({ 'word/document.xml': strToU8(
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
    '<w:p><w:r><w:t>Maya maya@acme.com</w:t></w:r></w:p></w:body></w:document>'
  ) });
  const file = new File(['fixture'], 'contacts.docx');
  Object.defineProperty(file, 'arrayBuffer', { value: async () => bytes.buffer });
  fireEvent.change(screen.getByLabelText('Import recipient file'), { target: { files: [file] } });
  fireEvent.click(await screen.findByLabelText('Select all imported addresses'));
  expect(screen.getByText('Selected Recipients (0)')).toBeTruthy();
  click('Add selected (1)');
  await screen.findByRole('button', { name: 'Remove maya@acme.com' });
  expect(screen.queryByLabelText('Import recipient file')).toBeNull();
  change(screen.getByLabelText('Search recipients or enter email'), 'MAYA@acme.com, lina@acme.com');
  click('Add');
  expect(screen.getByText(/1 duplicate skipped/)).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  expect(screen.getByRole('button', { name: 'Directory' }).getAttribute('aria-expanded')).toBe('false');
  expect(screen.getByText('Selected Recipients (3)')).toBeTruthy();
  click('Send Mail');
  expect(posts).toHaveLength(0);
  click('Send to 3 recipients');
  await screen.findByText(/Sent 3/);
  expect(posts).toHaveLength(1);
  expect(partner ? posts[0].manual_emails : posts[0].recipients).toEqual(['maya@acme.com', 'lina@acme.com']);
  expect(posts[0].recipient_contexts['maya@acme.com'].name).toBe('Maya');
  expect(partner ? posts[0].partners[0].id : posts[0].lead_ids[0]).toBe(8);
});

test('unified input validates Enter, searches contacts, prevents duplicates and removes recipients', async () => {
  const posts = openMail(false);
  const input = await screen.findByLabelText('Search recipients or enter email');
  const enter = () => fireEvent.keyDown(input, { key: 'Enter' });
  change(input, 'bad@@acme.com');
  enter();
  expect(screen.getByRole('alert').textContent).toMatch(/invalid email/i);
  expect(screen.getByText('Selected Recipients (0)')).toBeTruthy();
  change(input, 'Sam@acme.com');
  enter();
  expect(screen.getByText('Selected Recipients (1)')).toBeTruthy();
  change(input, 'sam@acme.com');
  click('Add');
  expect(screen.getByText(/duplicate skipped/)).toBeTruthy();
  change(input, 'ava');
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  expect(screen.getByText('Selected Recipients (2)')).toBeTruthy();
  click('Remove sam@acme.com');
  expect(screen.getByText('Selected Recipients (1)')).toBeTruthy();
  click('Clear All');
  expect(screen.getByText('Selected Recipients (0)')).toBeTruthy();
  expect((screen.getByRole('button', { name: 'Send Mail' }) as HTMLButtonElement).disabled).toBe(true);
  expect(posts).toHaveLength(0);
});

test.each(['csv', 'xlsx'] as const)('reviews %s rows and preserves previously selected recipients', async extension => {
  const XLSX = await import('xlsx');
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([
    ['Name', 'Email'], ['Ava', 'AVA@acme.com'], ['Sam', 'sam@acme.com'], ['Bad', 'broken@'],
  ]), 'Contacts');
  const bytes = XLSX.write(book, { type: 'array', bookType: extension });
  const file = new File([bytes], 'contacts.' + extension);
  Object.defineProperty(file, 'arrayBuffer', { value: async () => bytes });
  openMail(false);
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  click('Directory');
  click('Choose File');
  expect(screen.getByRole('button', { name: 'Directory' }).getAttribute('aria-expanded')).toBe('false');
  click('Directory');
  expect(screen.queryByLabelText('Import recipient file')).toBeNull();
  click('Choose File');
  fireEvent.change(screen.getByLabelText('Import recipient file'), { target: { files: [file] } });
  await screen.findByText('1 eligible / 1 duplicate / 1 invalid or missing / 0 selected');
  expect(screen.getByText('Sam')).toBeTruthy();
  expect(screen.getByText('Selected Recipients (1)')).toBeTruthy();
  expect((screen.getByText('Send Mail') as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByLabelText('Select all imported addresses'));
  click('Add selected (1)');
  await screen.findByText('Selected Recipients (2)');
  expect(screen.getByRole('button', { name: 'Choose File' }).getAttribute('aria-expanded')).toBe('false');
  expect(screen.getByRole('button', { name: 'Remove ava@acme.com' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Remove sam@acme.com' })).toBeTruthy();
  expect(screen.getByText(/1 duplicate skipped/).textContent).toContain('1 invalid');
});

test.each([true, false])('directory checkboxes support multiple contacts across searches, partner=%s', async partner => {
  const directory = [
    { id: 8, name: 'Ava', email: 'ava@acme.com' },
    { id: 9, name: 'Ben', email: 'ben@acme.com' },
    { id: 10, name: 'Cam', email: 'cam@acme.com' },
    { id: 11, name: 'Missing', email: '' },
  ];
  const posts = openMail(partner, { CampaignDirectory: directory, PartnerRecruitmentCampaignSendMail: directory });
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('checkbox', { name: /Ava/ }));
  const input = screen.getByLabelText('Search recipients or enter email');
  change(input, 'Ben');
  fireEvent.click(screen.getByRole('checkbox', { name: /Ben/ }));
  expect(screen.getByText('Selected Recipients (2)')).toBeTruthy();
  change(input, '');
  fireEvent.click(screen.getByRole('checkbox', { name: /Select all/ }));
  expect(screen.getByText('Selected Recipients (3)')).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox', { name: /Cam/ }));
  click('Done');
  expect(screen.queryByRole('checkbox', { name: /Ben/ })).toBeNull();
  expect(screen.getByText('Selected Recipients (2)')).toBeTruthy();
  click('Send Mail');
  click('Send to 2 recipients');
  await screen.findByText(/Sent 2/);
  expect(partner ? posts[0].partners.map((p: { id: number }) => p.id) : posts[0].lead_ids).toEqual([8, 9]);
});

test.each(['campaign', 'partner_recruitment'] as const)('uses the saved template in the %s send panel', async module => {
  const posts: Record<string, unknown>[] = [];
  const partner = module === 'partner_recruitment';
  const Screen = partner ? PartnerRecruitmentCampaignsScreen : CampaignManagementScreen;
  const calls = mockFetch({
    PartnerRecruitmentCampaignKPI: { kpis: {}, regions: [], funnel: [], by_region: [], trend: [] },
    CommunicationTemplatelistwithoutpaginaton: [{
      id: 11, Module: module, Channel: 'Email', Template_Name: 'Starter', Status: 'Active',
      Category: 'Promotional', Subject: 'Invitation', Body_Template: 'Welcome {{name}}',
    }],
  }, posts);
  render(<Provider store={createTestStore()}><Screen /></Provider>);
  click('Templates');
  click('Create Template');
  fireEvent.click(await screen.findByText('Use Predefined Template'));
  await screen.findByText('Starter');
  const gallery = screen.getByRole('region', { name: 'Predefined templates' });
  expect(gallery.classList.contains('overflow-y-auto')).toBe(true);
  const samples = screen.getAllByTitle('Design sample');
  expect(samples).toHaveLength(3);
  for (const frame of samples) {
    expect(frame.tabIndex).toBe(0);
    expect(frame.classList.contains('pointer-events-none')).toBe(false);
    expect(frame.getAttribute('sandbox')).toBe('');
  }
  fireEvent.click(screen.getAllByRole('button', { name: 'Use template' }).at(-1)!);
  change(screen.getByLabelText('Template name'), 'QA invite');
  change(screen.getByLabelText('Email subject'), 'Hello [Recipient name]');
  click('Add Button');
  change(screen.getByLabelText('Button text'), 'Join');
  change(screen.getByLabelText('Button destination'), 'https://acme.com/join');
  click('Save template');
  await screen.findByRole('button', { name: 'Edit template' });
  expect(screen.getByText('QA invite')).toBeTruthy();
  expect(posts[0].Module).toBe(module);
  click('Create Template');
  expect((await screen.findByLabelText('Template name') as HTMLInputElement).value).toBe('');
  expect((screen.getByLabelText('Email subject') as HTMLInputElement).value).toBe('');
  expect(screen.getByText('Choose a block to start your email.')).toBeTruthy();
  click('Cancel');
  click('Campaigns');
  const buttons = await screen.findAllByRole('button', { name: 'Send campaign email' });
  fireEvent.click(buttons[0]);
  await screen.findByRole('option', { name: 'QA invite' });
  change(screen.getByLabelText('Email template'), '501');
  await screen.findByDisplayValue('Hello [Recipient name]');
  const input = screen.getByLabelText('Search recipients or enter email');
  change(input, 'alex@acme.com');
  fireEvent.keyDown(input, { key: 'Enter' });
  click('Preview');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('https://acme.com/join');
  click('Send Mail');
  fireEvent.click(screen.getByRole('alertdialog').querySelector('button')!);
  expect(posts).toHaveLength(1);
  click('Send Mail');
  click('Send to 1 recipient');
  await screen.findByText(/Sent 1/);
  expect(posts).toHaveLength(2);
  expect(posts[1].body).toBe(posts[0].Body_Template);
  expect(posts[1].subject).toBe(posts[0].Subject);
  expect(posts[1][partner ? 'manual_emails' : 'recipients']).toEqual(['alex@acme.com']);
  expect(calls.some(path => path.endsWith(partner ? '/PartnerRecruitmentCampaignSendMail/' : '/CampaignSendMail/'))).toBe(true);
});

function mountPartnerBuilder() {
  return render(<Provider store={createTestStore()}>
    <TemplateSidePanel module="partner_recruitment" mode="create" onClose={vi.fn()} />
  </Provider>);
}

test('recovers inline edits, supports undo and saves a structured draft', async () => {
  const posts: unknown[] = [];
  mockFetch({},posts);
  const editor = mountPartnerBuilder();
  change(await screen.findByLabelText('Template name'), 'Recover me');
  click('Add Heading');
  change(screen.getByLabelText('Heading inline text'), 'First draft');
  click('Add block');
  click('Add Spacer');
  click('Duplicate block');
  click('Move up');
  click('Delete block');
  click('Undo');
  expect(screen.getAllByRole('group',{ name:/Spacer block/ })).toHaveLength(2);
  click('Redo');
  await screen.findByText('Autosaved in this tab');
  editor.unmount();
  mountPartnerBuilder();
  fireEvent.click(await screen.findByText('Restore'));
  expect(screen.getByDisplayValue('First draft')).toBeTruthy();
  expect(screen.getAllByRole('group',{ name:/Spacer block/ })).toHaveLength(1);
  click('Save draft');
  await waitFor(() => expect(posts[0]).toMatchObject({ Status:'Draft', Template_Name:'Recover me',
    Body_Template: expect.stringContaining('First draft'),
    Channel_Metadata:{ visual_email_v1:expect.stringContaining('First draft') },
  }));
});

test('keeps custom layouts intact and hides source until Advanced is explicitly chosen', async () => {
  const posts: unknown[] = [];
  mockFetch({},posts);
  mountPartnerBuilder();
  await screen.findByText('Visual Template Builder');
  const html = '<table><tr><td>Custom</td></tr></table>';
  fireEvent.change(screen.getByLabelText('Import HTML'), { target:{ files:[{ size:html.length, text:async () => html }] } });
  await screen.findByText(/layout is preserved/);
  expect(screen.queryByDisplayValue(html)).toBeNull();
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toBe(html);
  click('Custom HTML (Advanced)');
  expect(screen.getByDisplayValue(html)).toBeTruthy();
  change(screen.getByLabelText('Template name'),'Imported');
  change(screen.getByLabelText('Email subject'), 'Imported subject');
  click('Save template');
  await waitFor(() => expect(posts[0]).toMatchObject({ Body_Template:html }));
  expect(posts[0]).not.toHaveProperty('Channel_Metadata.visual_email_v1');
});

test('test delivery uses sample values and a separate API from campaign delivery', async () => {
  const posts: unknown[] = [];
  const calls = mockFetch({},posts);
  render(<Provider store={createTestStore()}>
    <TemplateSidePanel module="partner_recruitment" mode="edit" onClose={vi.fn()} template={{
      id: 23, Module: 'partner_recruitment', Channel: 'Email', Status: 'Active',
      Template_Name: 'Existing invitation', Subject: 'Invitation', Body_Template: 'Hello {{name}}',
    } as import('@/service/api/campaignApi').CampaignTemplate} />
  </Provider>);
  fireEvent.click(await screen.findByText('Test email'));
  change(screen.getByLabelText('Test email address'),'qa@example.org');
  click('Send test email');
  await waitFor(() => expect(posts[0]).toMatchObject({ tenant:'demo', to:'qa@example.org', html:expect.stringContaining('Aarav Sharma') }));
  expect(calls).toContain('/api/partner-template-test');
  expect(calls.some(path => path.includes('CampaignSendMail'))).toBe(false);
});

test('send mail panel preserves separate HTML sections during text edits', async () => {
  const html = '<div><p>PARTNER PROGRAMME</p><h1>Let us grow</h1><p>First body line {{name}}</p><p>Second body line</p><a href="https://acme.com">Register</a><p>Footer team</p></div>';
  openMail(true, {
    CommunicationTemplatelistwithoutpaginaton: [{
      id: 55, Module: 'partner_recruitment', Template_Name: 'Invitation', Status: 'Active',
      Channel: 'Email', Subject: 'Welcome {{name}}', Body_Template: html,
    }],
  });
  const body = await screen.findByLabelText('Body');
  expect((body as HTMLTextAreaElement).value).toBe('First body line [Recipient name]\n\nSecond body line');
  expect(screen.queryByLabelText('Heading')).toBeNull();
  expect(screen.queryByLabelText('Button text')).toBeNull();
  change(body, 'Updated single body\n<b>Plain text</b>\n\nSecond body line');
  click('Preview');
  expect(document.querySelector('#campaign-email-preview iframe')?.getAttribute('srcdoc')).toContain('Let us grow');
  const htmlPreview = document.querySelector('#campaign-email-preview iframe')?.getAttribute('srcdoc');
  expect(htmlPreview).toContain('Updated single body<br>&lt;b&gt;Plain text&lt;/b&gt;');
  expect(htmlPreview).not.toContain('Discard this');
  expect(htmlPreview).toContain('Second body line');
  expect(htmlPreview).toContain('Register');
  expect(htmlPreview).toContain('Footer team');
});

test('recruitment mail allows text edits and locks design', async () => {
  const visual = preset(0);
  openMail(true, {
    CommunicationTemplatelistwithoutpaginaton: [{
      id: 55, Module: 'partner_recruitment', Template_Name: 'Visual invite', Status: 'Active',
      Channel: 'Email', Subject: 'Welcome {{name}}', Body_Template: renderDesign(visual),
      Channel_Metadata: { visual_email_v1: JSON.stringify(visual) },
    }],
  });
  expect(screen.queryByLabelText('Button text')).toBeNull();
  change(await screen.findByLabelText('Body'), 'Updated Body');
  expect(screen.queryByText('Edit Design')).toBeNull();
  expect(screen.queryByText('Edit HTML')).toBeNull();
  expect(screen.queryByLabelText('Button destination')).toBeNull();
  click('Preview');
  expect(document.querySelector('#campaign-email-preview iframe')?.getAttribute('srcdoc')).toContain('Updated Body');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('campaign-register?recruitment=R20');
});

test('campaign mail allows text edits and locks design', async () => {
  const visual = preset(0, 'campaign');
  openMail(false, {
    CommunicationTemplatelistwithoutpaginaton: [{
      id: 55, Module: 'campaign', Template_Name: 'Visual Campaign', Status: 'Active',
      Channel: 'Email', Subject: 'Welcome {{name}}', Body_Template: renderDesign(visual),
      Channel_Metadata: { visual_email_v1: JSON.stringify(visual) },
    }],
  });
  expect(screen.queryByLabelText('Button text')).toBeNull();
  change(await screen.findByLabelText('Body'), 'Campaign Edited');
  expect(screen.queryByText('Edit Design')).toBeNull();
  expect(screen.queryByText('Edit HTML')).toBeNull();
  expect(screen.queryByLabelText('Button destination')).toBeNull();
  click('Preview');
  expect(document.querySelector('#campaign-email-preview iframe')?.getAttribute('srcdoc')).toContain('Campaign Edited');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('campaign-register?campaign=C20');
});

test.each([false, true])('resolves imported template links before sending, partner=%s', async partner => {
  const posts = openMail(partner, { CommunicationTemplatelistwithoutpaginaton: [{
    id: 55, Module: partner ? 'partner_recruitment' : 'campaign', Channel: 'Email', Status: 'Active',
    Template_Name: 'Imported', Subject: 'Support {{support_email}}',
    Body_Template: '<p>Hello {{name}}</p><a href="{{action_url}}">Join</a><a href="{{website_url}}">Site</a><a href="{{linkedin_url}}">LinkedIn</a><a href="mailto:{{support_email}}">Help</a><a href="{{unsubscribe_url}}">Unsubscribe</a>',
    Channel_Metadata: { website_url: 'https://acme.com', linkedin_url: 'https://linkedin.com/company/acme',
      support_email: 'support@acme.com', unsubscribe_url: 'https://acme.com/opt-out' },
  }] });
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  await screen.findByDisplayValue('Support {{support_email}}');
  click('Preview');
  const preview = screen.getByTitle('Email preview').getAttribute('srcdoc');
  expect(preview).toContain(partner ? 'recruitment=R20' : 'campaign=C20');
  expect(preview).toContain('https://acme.com/opt-out');
  click('Send Mail');
  click('Send to 1 recipient');
  await screen.findByText(/Sent 1/);
  expect(posts[0].subject).toBe('Support support@acme.com');
  expect(posts[0].body).toContain('mailto:support@acme.com');
  expect(posts[0].body).toContain('{{register_url}}');
  expect(posts[0].body).toContain('https://linkedin.com/company/acme');
  expect(posts[0].body).toContain('href="https://acme.com"');
  expect(posts[0].body).toContain('https://acme.com/opt-out');
});

test('does not send with an invalid unsubscribe destination', async () => {
  openMail(false, { CommunicationTemplatelistwithoutpaginaton: [{
    id: 55, Module: 'campaign', Channel: 'Email', Status: 'Active', Template_Name: 'Imported',
    Subject: 'Hello', Body_Template: '<p>Message</p><a href="{{unsubscribe_url}}">Unsubscribe</a>',
    Channel_Metadata: { unsubscribe_url: 'javascript:bad' },
  }] });
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  await screen.findByText(/Complete Template links below/);
  expect((screen.getByText('Send Mail') as HTMLButtonElement).disabled).toBe(true);
});

test.each([false, true])('adds a named button to this email only, partner=%s', async partner => {
  const posts = openMail(partner);
  fireEvent.click(await screen.findByRole('button', { name: 'Directory' }));
  fireEvent.click(await screen.findByRole('button', { name: /Ava/ }));
  await screen.findByDisplayValue('Welcome [Recipient name]');
  change(screen.getByLabelText('Button name'), 'Plans & pricing');
  change(screen.getByLabelText('Button URL'), 'javascript:bad');
  expect((screen.getByText('Add button') as HTMLButtonElement).disabled).toBe(true);
  change(screen.getByLabelText('Button URL'), 'https://acme.com/pricing?a=1&b=2');
  click('Add button');
  click('Preview');
  const preview = screen.getByTitle('Email preview').getAttribute('srcdoc');
  expect(preview).toContain('>Plans &amp; pricing</a>');
  expect(preview).toContain('href="https://acme.com/pricing?a=1&amp;b=2"');
  click('Send Mail');
  click('Send to 1 recipient');
  await screen.findByText(/Sent 1/);
  expect(posts).toHaveLength(1);
  expect(posts[0].body).toContain('>Plans &amp; pricing</a>');
  expect(posts[0].body).toContain('https://acme.com/about');
  expect(posts[0].body).toContain('background-color:#6222cc');
});

test.each([false, true])('resolve missing details in the current draft and send, partner=%s', async partner => {
  const posts = openMail(partner, { CommunicationTemplatelistwithoutpaginaton: [{
    id: 55, Module: partner ? 'partner_recruitment' : 'campaign', Channel: 'Email', Status: 'Active',
    Template_Name: 'Imported', Subject: 'Hello {{name}}',
    Body_Template: '<p>Hello {{name}}</p><a href="{{action_url}}">Join</a><a href="{{website_url}}">Site</a><a href="{{linkedin_url}}">LinkedIn</a><a href="mailto:{{support_email}}">Help</a><a href="{{unsubscribe_url}}">Unsubscribe</a>',
  }] });
  await screen.findByLabelText('Unsubscribe URL');
  await screen.findByText(/Choose a recipient from Directory/);
  change(screen.getByLabelText('Search recipients or enter email'), 'demo@acme.com');
  await screen.findByText(/Click Add or press Enter to confirm/);
  click('Add');
  await screen.findByText(/Complete Template links below/);
  change(screen.getByLabelText('Website URL'), 'https://acme.com');
  change(screen.getByLabelText('LinkedIn URL'), 'https://linkedin.com/company/acme');
  change(screen.getByLabelText('Support email'), 'help@acme.com');
  expect((screen.getByText('Send Mail') as HTMLButtonElement).disabled).toBe(true);
  change(screen.getByLabelText('Unsubscribe URL'), 'https://acme.com/preferences');
  click('Send Mail');
  click('Send to 1 recipient');
  await screen.findByText(/Sent 1/);
  expect(posts).toHaveLength(1);
  expect(posts[0].body).toContain('https://acme.com/preferences');
  expect(posts[0].body).toContain('mailto:help@acme.com');
});

test.each([false,true])('personalizes a pasted recipient list from campaign details, partner=%s', async partner => {
  const directory = [
    { id: 8, name: 'Ava Patel', email: 'Ava@acme.com', company_name: 'Acme' },
    { id: 9, name: 'Ben Smith', email: 'ben@beta.com', company_name: 'Beta' },
  ];
  const detail = { id:20, Campaign_Name:'Winter event', Start_Date:'2020-01-01', End_Date:'2099-12-31',
    Status:'Running', Channels:['Email'], template_mappings:{Email:55},
    ...(partner ? {Recruitment_Campaign_ID:'R20',Tracking_Mode:'Live',Period_Label:'Winter season'} :
      {Campaign_ID:'C20', Target_Audience:'Leads'}) };
  const posts = openMail(partner, { CampaignCRUD:detail, PartnerRecruitmentCampaignCRUD:detail,
    CampaignDirectory:directory, PartnerRecruitmentCampaignSendMail:directory,
    CommunicationTemplatelistwithoutpaginaton:[{
      id:55,Module:partner ? 'partner_recruitment' : 'campaign', Channel:'Email',Status:'Active',Template_Name:'Event',
      Subject:'{{campaign_name}} for {{name}}', Body_Template:'Hello {{name}} at {{company_name}}. {{campaign_period}} {{email}}',
    }] });
  const input = await screen.findByLabelText('Search recipients or enter email');
  change(input, 'AVA@acme.com, ben@beta.com');
  click('Add');
  await screen.findByText('Ava Patel');
  await screen.findByText('Ben Smith');
  await screen.findByDisplayValue('[Campaign name] for [Recipient name]');
  click('Preview');
  await screen.findByText('Winter event for Ava Patel');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('Hello Ava Patel at Acme');
  change(screen.getByLabelText('Preview for'), 'ben@beta.com');
  const html = screen.getByTitle('Email preview').getAttribute('srcdoc');
  expect(html).toContain('Hello Ben Smith at Beta');
  expect(html).toContain(partner ? 'Winter season' : '2020-01-01 to 2099-12-31');
  click('Send Mail');
  click('Send to 2 recipients');
  await screen.findByText(/Sent 2/);
  expect(posts[0].recipient_contexts['ava@acme.com'].name).toBe('Ava Patel');
  expect(posts[0].recipient_contexts['ben@beta.com'].name).toBe('Ben Smith');
});

test.each([false,true])('reviews duplicates, invalid addresses and exclusions before adding, partner=%s', async partner => {
  const posts = openMail(partner);
  fireEvent.click(await screen.findByRole('button', { name: 'Choose File' }));
  const text = 'ada@acme.com ADA@acme.com bad@@acme.com sam@example.com ben@acme.com';
  const file = new File([text], 'review.txt');
  Object.defineProperty(file, 'arrayBuffer', { value: async () => new TextEncoder().encode(text).buffer });
  const upload = () => fireEvent.change(screen.getByLabelText('Import recipient file'), { target: { files: [file] } });
  upload();
  await screen.findByText('2 eligible / 1 duplicate / 2 invalid or missing / 0 selected');
  expect(screen.getByText(/duplicate in file/)).toBeTruthy();
  expect(screen.getByText(/Invalid email format/)).toBeTruthy();
  expect(screen.getByText(/Dummy or disposable domain/)).toBeTruthy();
  click('Remove file');
  expect(screen.getByText('Selected Recipients (0)')).toBeTruthy();
  upload();
  fireEvent.click(await screen.findByLabelText('Select all imported addresses'));
  fireEvent.click(screen.getByRole('checkbox', { name:/ben@acme.com/ }));
  click('Add selected (1)');
  expect(screen.getByRole('button', {name:'Remove ada@acme.com'})).toBeTruthy();
  expect(screen.getByText('Selected Recipients (1)')).toBeTruthy();
  expect(posts).toHaveLength(0);
});

test.each([false, true])('uses reviewed file names over directory names and falls back for blanks, partner=%s', async partner => {
  const contacts = [{id: 8, name:'Ava', email:'ava@acme.com'}, {id:9, name:'Ben', email:'ben@acme.com'}];
  const posts = openMail(partner, { CampaignDirectory: contacts, PartnerRecruitmentCampaignSendMail: contacts });
  fireEvent.click(await screen.findByRole('button', { name: 'Choose File' }));
  const text = 'Company,First Name,Last Name,Email\nAcme,Ava,Patel,AVA@acme.com\nAcme,,,ben@acme.com';
  const file = new File([text], 'names.csv');
  Object.defineProperty(file, 'arrayBuffer', { value: async () => new TextEncoder().encode(text).buffer });
  fireEvent.change(screen.getByLabelText('Import recipient file'), { target: { files: [file] } });
  await screen.findByText('Ava Patel');
  expect(screen.getByText('Name not detected')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Select all imported addresses'));
  click('Add selected (2)');
  await screen.findByText('Ben');
  click('Preview');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('Hello Ava Patel');
  change(screen.getByLabelText('Preview for'), 'ben@acme.com');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('Hello Ben');
  click('Send Mail');
  click('Send to 2 recipients');
  await screen.findByText(/Sent 2/);
  expect(posts[0].recipient_contexts['ava@acme.com'].imported_name).toBe('Ava Patel');
  expect(posts[0].recipient_contexts['ben@acme.com'].name).toBe('Ben');
  expect(posts[0].recipient_contexts['ben@acme.com'].imported_name).toBeUndefined();
});

test.each(['xlsx', 'xls'] as const)('detects Excel names and supports a custom name column in %s', async extension => {
  const XLSX = await import('xlsx');
  const book = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    ['Campaign contacts'], ['Serial', 'Name', 'Preferred greeting', 'Email ID'],
    ['1', 'Anita Rao', 'Anita', 'anita@acme.com'],
    ['2', '', 'A. Rao', 'arao@acme.com'],
    ['3', '', 'Vijay', 'vijay@acme.com'],
  ]);
  sheet['!merges'] = [XLSX.utils.decode_range('B3:B4')];
  XLSX.utils.book_append_sheet(book, sheet, 'Contacts');
  const bytes = XLSX.write(book, { type: 'array', bookType: extension });
  const file = new File([bytes], 'contacts.' + extension);
  Object.defineProperty(file, 'arrayBuffer', { value: async () => bytes });
  openMail(false);
  fireEvent.click(await screen.findByRole('button', { name: 'Choose File' }));
  fireEvent.change(screen.getByLabelText('Import recipient file'), { target: { files: [file] } });
  await screen.findByText('Automatic (Name)');
  expect(screen.getAllByText('Anita Rao')).toHaveLength(2);
  expect(screen.getByText('Name not detected')).toBeTruthy();
  change(screen.getByLabelText('Name column'), 'Preferred greeting');
  expect(screen.getByText('Vijay')).toBeTruthy();
  expect(screen.queryByText('Name not detected')).toBeNull();
  fireEvent.click(screen.getByRole('checkbox', { name: /vijay@acme.com/ }));
  click('Add selected (1)');
  click('Preview');
  expect(screen.getByTitle('Email preview').getAttribute('srcdoc')).toContain('Hello Vijay');
});

test.each([false, true])('updates an already selected email from a named file without duplicating it, partner=%s', async partner => {
  const posts = openMail(partner);
  const entry = await screen.findByLabelText('Search recipients or enter email');
  change(entry, 'rita@acme.com');
  click('Add');
  await screen.findByDisplayValue('Welcome [Recipient name]');
  click('Preview');
  const preview = () => screen.getByTitle('Email preview').getAttribute('srcdoc');
  expect(preview()).toContain('Hello rita@acme.com');
  expect(preview()).not.toContain('Hello there');
  click('Choose File');
  const text = 'Name,Email\nRita Shah,RITA@acme.com';
  const file = new File([text], 'contacts.csv');
  Object.defineProperty(file, 'arrayBuffer', { value: async () => new TextEncoder().encode(text).buffer });
  fireEvent.change(screen.getByLabelText('Import recipient file'), {target:{files:[file]}});
  await screen.findByText('Update name only');
  fireEvent.click(screen.getByLabelText('Select all imported addresses'));
  click('Add selected (1)');
  expect(screen.getByText('Selected Recipients (1)')).toBeTruthy();
  expect(preview()).toContain('Hello Rita Shah');
  expect(screen.getByText('Welcome Rita Shah')).toBeTruthy();
  change(screen.getByLabelText('Recipient name'), 'Rita');
  expect(preview()).toContain('Hello Rita<');
  click('Send Mail');
  click('Send to 1 recipient');
  await screen.findByText(/Sent 1/);
  expect(posts[0].recipient_contexts['rita@acme.com'].name).toBe('Rita');
});

test.each(['campaign','partner_recruitment'] as const)('filters %s drafts and resaves in place', async module => {
  const posts: any[] = [];
  const calls = mockFetch({ CommunicationTemplateListwithPagination: { count:1, results:[{
    id:51, Module:module, Template_Name:'Unfinished invitation', Status:'Draft', Channel:'Email',
    Subject:'', Body_Template:'Draft message', Channel_Metadata:{}, Media_Attachments:[],
  }] } }, posts);
  render(<Provider store={createTestStore()}><CampaignTemplatesPanel module={module} /></Provider>);
  await screen.findByText('Unfinished invitation');
  expect(screen.queryByRole('button', {name:'Activate template'})).toBeNull();
  change(screen.getByLabelText('Filter by status'), 'Draft');
  await waitFor(() => expect(calls.some(path => path.includes('status=Draft'))).toBe(true));
  click('Edit template');
  await screen.findByDisplayValue('Unfinished invitation');
  click('Save draft');
  await waitFor(() => expect(posts[0]).toMatchObject({id:51, Status:'Draft', Template_Name:'Unfinished invitation'}));
  expect(posts[0].Channel_Metadata.email_draft).toBeUndefined();
});

test.each(['campaign','partner_recruitment'] as const)('Back returns to %s templates and guards unsaved changes', async module => {
  mockFetch();
  render(<Provider store={createTestStore()}><CampaignTemplatesPanel module={module} /></Provider>);
  click('Create Template');
  fireEvent.click(await screen.findByRole('button', {name:'Back'}));
  await screen.findByRole('button', {name:'Create Template'});
  click('Create Template');
  change(await screen.findByLabelText('Template name'), 'Work in progress');
  click('Back');
  await screen.findByText('Discard your unsaved template changes?');
  click('Cancel');
  expect(screen.getByDisplayValue('Work in progress')).toBeTruthy();
  click('Back');
  click('Discard');
  await screen.findByRole('button', {name:'Create Template'});
});

test('SendCampaignWhatsApp sends WhatsApp message without inline configuration UI', async () => {
  const posts: unknown[] = [];
  const calls = mockFetch({
    WhatsAppConfig: { phone_number_id: '1334768803044747', graph_api_version: 'v27.0', token_masked: 'EAASjO...wZDZD', has_token: true, status: 'Connected', configured: true },
    CampaignSendWhatsApp: { sent_count: 1, failed_count: 0, failed: [], register_url: 'https://qa.invalid/campaign-register?campaign=C20' },
  }, posts);
  const campaign = { id: 20, Campaign_ID: 'C20', Campaign_Name: 'Demo', Status: 'Running', Channels: ['whatsapp'], Target_Audience: 'Leads' };
  render(<Provider store={createTestStore()}><SendCampaignWhatsApp campaign={campaign as any} close={vi.fn()} /></Provider>);
  expect(screen.queryByRole('button', { name: 'Settings' })).toBeNull();
  expect(screen.queryByText(/Manage in Integration Management/)).toBeNull();
  change(screen.getByPlaceholderText(/Enter phone with country code/), '+919876543210');
  click('Add');
  change(screen.getByPlaceholderText(/Write your WhatsApp message/), 'Hello {{name}}');
  click('Send WhatsApp');
  click('Send now');
  await waitFor(() => expect(calls.some(c => c.includes('CampaignSendWhatsApp'))).toBe(true));
});
