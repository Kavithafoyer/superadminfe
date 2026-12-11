// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RecordEditor, SettingsPanel } from './KnowledgeBaseEditors';
import { KnowledgeBaseScreen } from './KnowledgeBaseScreen';

const { save, saveSettings, workflow, review, dispatch, listRequests, settings, database } = vi.hoisted(() => ({
  save: vi.fn(), workflow: vi.fn(), settings: { FAQ_Approval_Required: true, Enable_Related_Articles: false },
  saveSettings: vi.fn(),
  review: vi.fn(), dispatch: vi.fn(),
  listRequests: vi.fn(),
  database: {
    records: undefined as (Record<string, unknown> & { resource: string; id: number })[] | undefined,
    categoryTree: [] as unknown[],
  },
}));

vi.mock('@/service/api/knowledgeBaseApi', () => ({
  knowledgeBaseApi: { util: { invalidateTags: (tags: string[]) => ({ type: 'invalidate', tags }) } },
  KB_PAGE_SIZE: 10,
  KB_VISIBILITIES: ['Internal', 'Selected Tenants', 'Product Customers'],
  useKbDetailQuery: (args: { id?: number; resource?: string }) => ({
    currentData: database.records ? database.records.find((record) => record.id === args.id && record.resource === args.resource) : args.id === 3 ? {
      id: 3, Article_Id: 'FAQ-3', Article_Title: 'How do I sign in?', Article_Content: 'Use the portal.',
      Content_Kind: 'faq', Status: 'Draft', Current_Version: 9,
    } : undefined,
  }),
  useKbListQuery: (args: { resource?: string; params?: { Content_Kind?: string; Article?: number } }) => {
    listRequests(args);
    const results = database.records?.filter((record) => record.resource === args.resource
      && (!args.params?.Content_Kind || record.Content_Kind === args.params.Content_Kind)
      && (!args.params?.Article || record.Article === args.params.Article))
      ?? (args.resource === 'Category'
      ? [{ id: 1, Category_Name: 'Setup', Category_Code: 'SETUP', Status: 'Active', Products: [7] }]
        : args.resource === 'ContentType' ? [{ id: 2, ContentType_Name: 'Guide' }] : []);
    return { currentData: { results, count: results.length } };
  },
  useKbSaveRecordMutation: () => [save, {}],
  useKbSettingsQuery: () => ({ currentData: settings }),
  useKbUpdateSettingsMutation: () => [saveSettings, {}],
  useKbCategoryTreeQuery: () => ({ currentData: database.categoryTree }),
  useKbCompareQuery: () => ({}),
  useKbDeleteRecordMutation: () => [vi.fn(), {}],
  useKbReorderFaqsMutation: () => [vi.fn(), {}],
  useKbWorkflowMutation: () => [workflow, {}],
  useKbLookupsQuery: () => ({
    currentData: {
      articleStatuses: ['Draft', 'Pending Approval', 'Approved', 'Published', 'Archived'],
      visibilities: ['Internal', 'Selected Tenants', 'Product Customers'],
      contentKinds: [{ label: 'Article', value: 'article' }, { label: 'FAQ', value: 'faq' }],
    },
  }),
}));

vi.mock('@/service/api/superAdminService', () => ({
  useGetStatusLookupQuery: () => ({
    currentData: [{ label: 'Active', value: 'Active' }, { label: 'Inactive', value: 'Inactive' }],
  }),
}));

vi.mock('react-redux', () => ({ useDispatch: () => dispatch }));
vi.mock('@/service/api/notificationsApi', () => ({
  useGetApprovalInboxQuery: () => ({
    currentData: [{
      id: 10, object_id: 11, status: 'PENDING', current_step: 1,
      extra_data: { article_id: 3, article_title: 'How do I sign in?' },
    }],
  }),
  useSubmitApprovalActionMutation: () => [review, {}],
}));

vi.mock('@/service/api/leadsApi', () => ({
  useGetLeadProductDropdownQuery: () => ({ currentData: [{ id: '7', label: 'Portal' }] }),
  useGetLeadOwnersDropdownQuery: () => ({ currentData: [{ id: 12, label: 'QA Administrator' }] }),
}));

const props = { resource: 'Article' as const, parent: 1, close: vi.fn(), saved: vi.fn() };

beforeEach(() => {
  database.records = undefined;
  database.categoryTree = [];
  settings.FAQ_Approval_Required = true;
  settings.Enable_Related_Articles = false;
  save.mockReset();
  save.mockImplementation(() => ({ unwrap: async () => ({ id: 3 }) }));
  workflow.mockReset();
  workflow.mockImplementation(() => ({ unwrap: async () => ({ id: 3 }) }));
  dispatch.mockClear();
  listRequests.mockClear();
  review.mockReset();
  review.mockImplementation(() => ({ unwrap: async () => ({ id: 10 }) }));
});
afterEach(cleanup);

it('paginates Approval History and loads its content dropdown without pagination', () => {
  database.records = Array.from({ length: 11 }, (_, index) => ({
    resource: 'Approval', id: index + 1, Approval_Id: `Approval ${index + 1}`, Status: 'Approved',
  }));
  render(<KnowledgeBaseScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Approvals', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Approval History' }));
  expect(listRequests).toHaveBeenCalledWith(expect.objectContaining({
    resource: 'Article', mode: 'all', params: undefined,
  }));
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(listRequests).toHaveBeenCalledWith(expect.objectContaining({
    resource: 'Approval', mode: 'list', params: expect.objectContaining({ page: 2 }),
  }));
  expect(screen.queryByRole('button', { name: 'Show All History' })).toBeNull();
});

it('opens version history from the main navigation without creating versions there', () => {
  render(<KnowledgeBaseScreen />);
  const navigation = within(screen.getByRole('navigation', { name: 'Knowledge Base sections' }));
  fireEvent.click(navigation.getByRole('button', { name: 'Versions' }));
  expect(screen.queryByRole('button', { name: 'Create Version' })).toBeNull();
});

it('shows sidebar counts only on categories with children', () => {
  database.categoryTree = [{
    id: 1, Category_Name: 'Parent', Article_Count: 4, Children: [
      { id: 2, Category_Name: 'Child', Article_Count: 3, Children: [] },
    ],
  }];
  render(<KnowledgeBaseScreen />);
  expect(within(screen.getByRole('button', { name: /Parent.*1 child category/ })).getByText('(1)')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Child', exact: true })).toBeTruthy();
  expect(screen.queryByText('(0)')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Collapse category' }));
  expect(screen.queryByRole('button', { name: 'Child', exact: true })).toBeNull();
  expect(screen.queryByRole('columnheader', { name: 'Order' })).toBeNull();
});

it('submits visibility, approval, and attachment settings together', async () => {
  saveSettings.mockImplementation(() => ({ unwrap: async () => ({}) }));
  render(<SettingsPanel />);
  fireEvent.click(screen.getByLabelText('Require approval for FAQs'));
  fireEvent.change(screen.getByLabelText('Default visibility'), { target: { value: 'Internal' } });
  fireEvent.change(screen.getByLabelText('Maximum attachment size in MB'), { target: { value: '10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Settings' }));
  await waitFor(() => expect(saveSettings).toHaveBeenCalledWith(expect.objectContaining({
    FAQ_Approval_Required: false,
    Default_Visibility: 'Internal',
    Max_Attachment_Size_MB: 10,
  })));
});

function fillArticle() {
  fireEvent.change(screen.getByLabelText('Version'), { target: { value: '2.5' } });
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Get started' } });
  fireEvent.change(screen.getByLabelText('Content type'), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText('Article content'), { target: { value: 'Follow these steps.' } });
}

it('prefills the article category products and keeps them after re-rendering', async () => {
  const view = render(<RecordEditor {...props} />);
  fillArticle();
  fireEvent.change(screen.getByLabelText('Visibility'), { target: { value: 'Product Customers' } });
  fireEvent.click(screen.getByRole('button', { name: 'Products' }));
  expect(screen.getByRole('button', { name: 'Portal', pressed: true })).toBeTruthy();
  view.rerender(<RecordEditor {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
    body: expect.objectContaining({ Products: [7], Visibility: 'Product Customers' }),
  })));
});

it('prefills the mapped products when a category is selected in a FAQ', async () => {
  settings.Enable_Related_Articles = true;
  render(<RecordEditor {...props} kind="faq" parent={undefined} />);
  expect((screen.getByLabelText('Version') as HTMLInputElement).value).toBe('');
  fireEvent.change(screen.getByLabelText('Version'), { target: { value: '3.0' } });
  expect(screen.queryByLabelText(/Tenant IDs/)).toBeNull();
  expect(screen.queryByText('Related articles')).toBeNull();
  expect(screen.queryByRole('option', { name: 'Selected Tenants' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'How do I sign in?' } });
  fireEvent.change(screen.getByLabelText('Answer'), { target: { value: 'Use the portal.' } });
  fireEvent.change(screen.getByLabelText('Content type'), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: '1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
    body: expect.objectContaining({ Content_Kind: 'faq', Category: 1, Products: [7], version: '3.0' }),
  })));
});

it.each([undefined, 1])('inherits products when creating a child category with initial parent %s', async (parent) => {
  render(<RecordEditor {...props} resource="Category" parent={parent} />);
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Child setup' } });
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'CHILD-SETUP' } });
  if (parent === undefined) {
    fireEvent.change(screen.getByLabelText('Parent category'), { target: { value: '1' } });
  }
  expect(screen.queryByRole('button', { name: 'Products' })).toBeNull();
  expect(screen.getByText('Inherited products')).toBeTruthy();
  expect(screen.getByText('Portal')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
    resource: 'Category', body: expect.objectContaining({ Parent_Category: 1, Products: [7] }),
  })));
});

it('hides tenant and related article fields when creating an article', async () => {
  settings.Enable_Related_Articles = true;
  render(<RecordEditor {...props} />);
  expect((screen.getByLabelText('Version') as HTMLInputElement).value).toBe('');
  expect(screen.queryByLabelText(/Tenant IDs/)).toBeNull();
  expect(screen.queryByText('Related articles')).toBeNull();
  expect(screen.queryByLabelText('Display order')).toBeNull();
  expect(screen.queryByRole('option', { name: 'Selected Tenants' })).toBeNull();
  fillArticle();
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
    body: expect.objectContaining({ Tenants: [], Visibility: 'Internal', version: '2.5' }),
  })));
  expect(save.mock.calls[0][0].body).not.toHaveProperty('Related_Articles');
});

it.each([
  ['Category', 'Category_Icon'],
  ['ContentType', 'ContentType_Icon'],
] as const)('selects an icon and saves its key for %s', async (resource, field) => {
  render(<RecordEditor {...props} resource={resource} />);
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Support guides' } });
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'SUPPORT' } });
  fireEvent.click(screen.getByRole('button', { name: 'Choose icon' }));
  fireEvent.change(await screen.findByRole('searchbox', { name: 'Search icons' }), { target: { value: 'support' } });
  fireEvent.click(screen.getByRole('button', { name: 'Support', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
    resource, body: expect.objectContaining({ [field]: 'headphones' }),
  })));
});

it('creates a category, FAQ type and FAQ, then publishes and opens the saved version', async () => {
  const records: NonNullable<typeof database.records> = [];
  database.records = records;
  settings.FAQ_Approval_Required = false;
  save.mockImplementation(({ resource, id: recordId, body }: { resource: string; id?: number; body: Record<string, unknown> }) => ({
    unwrap: async () => {
      if (recordId) {
        const record = records.find((entry) => entry.resource === resource && entry.id === recordId);
        const version = records.find((entry) => entry.resource === 'Version' && entry.id === record?.Current_Version);
        if (!record || !version) throw new Error('Draft missing');
        Object.assign(version, body);
        return Object.assign(record, body);
      }
      const id = records.length + 1;
      const record = { resource, id, ...body };
      if (resource === 'Article') {
        Object.assign(record, { Article_Id: 'FAQ-3', Current_Version: 4, Status: 'Draft' });
        records.push({ ...record, resource: 'Version', id: 4, Article: id, Version_Number: body.version });
      }
      records.push(record);
      return record;
    },
  }));
  workflow.mockImplementation(({ id, Action, Version }: { id: number; Action: string; Version?: number }) => ({
    unwrap: async () => {
      const article = records.find((record) => record.id === id && record.resource === 'Article');
      if (!article) throw new Error('Article missing');
      if (Action === 'publish') article.Status = 'Published';
      else if (Action === 'restore') {
        const source = records.find((record) => record.resource === 'Version' && record.id === Version);
        if (!source) throw new Error('Source version missing');
        records.push({ ...source, id: 5, Version_Number: '1.1', Status: 'Draft' });
        article.Current_Version = 5;
        article.Status = 'Draft';
      } else throw new Error('Unexpected workflow request');
      return article;
    },
  }));

  render(<KnowledgeBaseScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Categories', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Create Category' }));
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'QA Support' } });
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'QA-SUPPORT' } });
  fireEvent.click(screen.getByRole('button', { name: 'Choose icon' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Support', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await screen.findByRole('button', { name: 'QA Support', exact: true });

  fireEvent.click(screen.getByRole('button', { name: 'Content Types', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Create Content Type' }));
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'QA FAQ' } });
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'QA-FAQ' } });
  fireEvent.change(screen.getByLabelText('Content kind'), { target: { value: 'faq' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await screen.findByRole('button', { name: 'QA FAQ', exact: true });

  fireEvent.click(screen.getByRole('button', { name: 'FAQs', exact: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Create FAQ' }));
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'How do I contact support?' } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: '1' } });
  fireEvent.change(screen.getByLabelText('Content type'), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText('Answer'), { target: { value: 'Open the support portal.' } });
  fireEvent.change(screen.getByLabelText('Version'), { target: { value: '1.0' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Publish' }));
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Publish' }));
  const detail = await screen.findByRole('region', { name: 'Article Details' });
  expect(within(detail).getByText('Published')).toBeTruthy();
  expect(within(detail).queryByRole('button', { name: 'Edit Draft' })).toBeNull();
  expect(within(detail).getByText('Version: 1.0')).toBeTruthy();
  expect(within(detail).getByText('QA FAQ')).toBeTruthy();
  expect(records.find((record) => record.resource === 'Article')).toMatchObject({ Category: 1, Content_Type: 2, Status: 'Published' });
  fireEvent.click(screen.getByRole('button', { name: 'Actions for How do I contact support?' }));
  expect((await screen.findByRole('menuitem', { name: 'Edit', exact: true })).getAttribute('aria-disabled')).toBe('true');
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Create Version' }));
  const editor = within(await screen.findByRole('region', { name: 'Create Version' }));
  expect((editor.getByLabelText('Answer') as HTMLTextAreaElement).value).toBe('');
  expect((editor.getByLabelText('Question') as HTMLInputElement).value).toBe('');
  expect((editor.getByLabelText('Category') as HTMLSelectElement).value).toBe('');
  expect((editor.getByLabelText('Content type') as HTMLSelectElement).value).toBe('');
  fireEvent.change(editor.getByLabelText('Question'), { target: { value: 'How can I reach support?' } });
  fireEvent.change(editor.getByLabelText('Category'), { target: { value: '1' } });
  fireEvent.change(editor.getByLabelText('Content type'), { target: { value: '2' } });
  fireEvent.change(editor.getByLabelText('Answer'), { target: { value: 'Open the support portal and select Contact Support.' } });
  expect(records.filter((record) => record.resource === 'Version')).toHaveLength(1);
  fireEvent.click(editor.getByRole('button', { name: 'Save Version' }));
  const savedDetail = within(await screen.findByRole('region', { name: 'Article Details' }));
  fireEvent.click(savedDetail.getByRole('button', { name: 'Version History' }));
  expect((screen.getByLabelText('Content kind') as HTMLSelectElement).value).toBe('faq');
  expect(await screen.findByRole('button', { name: '1.1', exact: true })).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: '1.0', exact: true }));
  expect(within(await screen.findByRole('region', { name: 'Version Details' })).getByText('Open the support portal.')).toBeTruthy();
  expect(records.find((record) => record.resource === 'Version' && record.Version_Number === '1.1')?.Article_Content)
    .toBe('Open the support portal and select Contact Support.');
  expect(records.find((record) => record.resource === 'Version' && record.Version_Number === '1.0')?.Article_Content)
    .toBe('Open the support portal.');
  expect(workflow).toHaveBeenLastCalledWith(expect.objectContaining({ Action: 'restore', Version: 4 }));
});

it.each(['Approve', 'Reject'] as const)('lets a reviewer choose %s from the inbox', async (decision) => {
  render(<KnowledgeBaseScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Approvals', exact: true }));
  fireEvent.click(await screen.findByRole('button', { name: 'Actions for How do I sign in?' }));
  fireEvent.click(await screen.findByRole('menuitem', { name: decision, exact: true }));
  const dialog = within(await screen.findByRole('dialog'));
  const label = decision === 'Reject' ? 'Rejection reason' : 'Comments';
  if (decision === 'Reject') {
    fireEvent.change(dialog.getByLabelText(label), { target: { value: '   ' } });
    fireEvent.click(dialog.getByRole('button', { name: decision, exact: true }));
    expect((await dialog.findByRole('alert')).textContent).toContain('Enter a rejection reason.');
    expect(review).not.toHaveBeenCalled();
  }
  fireEvent.change(dialog.getByLabelText(label), { target: { value: 'QA review' } });
  fireEvent.click(dialog.getByRole('button', { name: decision, exact: true }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(review).toHaveBeenCalledWith({ request_id: 10, action: decision.toUpperCase(), comments: 'QA review' });
  expect(dispatch).toHaveBeenCalledWith({ type: 'invalidate', tags: ['KnowledgeBase'] });
});

it.each([
  [true, 'Submit for Approval', 'submit', 'Publish'],
  [false, 'Publish', 'publish', 'Submit for Approval'],
] as const)('offers the correct FAQ workflow when approval required is %s', async (required, label, action, unavailable) => {
  settings.FAQ_Approval_Required = required;
  render(<KnowledgeBaseScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'FAQs', exact: true }));
  fireEvent.click(screen.getAllByRole('button', { name: 'Create FAQ' })[0]);
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'How do I sign in?' } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: '1' } });
  fireEvent.change(screen.getByLabelText('Content type'), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText('Answer'), { target: { value: 'Use the portal.' } });
  fireEvent.change(screen.getByLabelText('Version'), { target: { value: '1.0' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  const nextAction = await screen.findByRole('button', { name: label, exact: true });
  expect(save).toHaveBeenCalledWith(expect.objectContaining({
    body: expect.objectContaining({ Content_Kind: 'faq', Article_Title: 'How do I sign in?', Article_Content: 'Use the portal.' }),
  }));
  expect(screen.queryByRole('button', { name: unavailable, exact: true })).toBeNull();
  fireEvent.click(nextAction);
  const dialog = await screen.findByRole('dialog');
  workflow.mockImplementationOnce(() => ({
    unwrap: async () => { throw { data: { detail: 'The request failed. Try again.' } }; },
  }));
  fireEvent.click(within(dialog).getByRole('button', { name: label, exact: true }));
  expect((await within(dialog).findByRole('alert')).textContent).toContain('The request failed. Try again.');
  fireEvent.click(within(dialog).getByRole('button', { name: label, exact: true }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(workflow).toHaveBeenCalledTimes(2);
  expect(workflow).toHaveBeenLastCalledWith(expect.objectContaining({ id: 3, Version: 9, Action: action }));
});
