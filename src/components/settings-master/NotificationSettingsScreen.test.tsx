import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NotificationSettingsScreen } from './NotificationSettingsScreen';
import {
  useCreateNotificationEventMutation,
  useDeleteNotificationTemplateMutation,
  useGetNotificationEventsPageQuery,
  useGetNotificationEventsQuery,
  useGetNotificationEventsWithoutPaginationQuery,
  useGetNotificationRecipientGroupsQuery,
  useGetNotificationRecipientRolesQuery,
  useGetNotificationRecipientUsersQuery,
  useGetNotificationTemplatesPageQuery,
  useGetNotificationTemplatesQuery,
  useGetNotificationWorkflowsQuery,
  useSaveNotificationWorkflowMutation,
  useUpdateNotificationTemplateMutation,
} from '@/service/api/notificationsApi';

vi.mock('@/service/api/notificationsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/notificationsApi')>();
  return {
    ...actual,
    useGetNotificationEventsQuery: vi.fn(),
    useGetNotificationEventsPageQuery: vi.fn(),
    useGetNotificationEventsWithoutPaginationQuery: vi.fn(),
    useGetNotificationRecipientUsersQuery: vi.fn(),
    useGetNotificationRecipientRolesQuery: vi.fn(),
    useGetNotificationRecipientGroupsQuery: vi.fn(),
    useCreateNotificationEventMutation: vi.fn(),
    useUpdateNotificationEventMutation: () => [vi.fn(), { isLoading: false }],
    useDeleteNotificationEventMutation: () => [vi.fn(), { isLoading: false }],
    useGetNotificationWorkflowsQuery: vi.fn(),
    useGetNotificationTemplatesQuery: vi.fn(),
    useGetNotificationTemplatesPageQuery: vi.fn(),
    useSaveNotificationWorkflowMutation: vi.fn(),
    useUpdateNotificationTemplateMutation: vi.fn(),
    useDeleteNotificationTemplateMutation: vi.fn(),
  };
});

const createEventSpy = vi.fn();
const saveWorkflowSpy = vi.fn();
const updateTemplateSpy = vi.fn();
const deleteTemplateSpy = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  createEventSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 25 }) });
  saveWorkflowSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 20 }) });
  updateTemplateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 50 }) });
  deleteTemplateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ status: true }) });

  vi.mocked(useGetNotificationEventsQuery).mockReturnValue({
    data: [
      {
        id: 25,
        event_code: 'APPROVAL_INITIATED',
        event_name: 'Approval Request Initiated',
        app_name: 'sa_notifications',
        model_name: 'WorkflowInstance',
        is_active: true,
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetNotificationEventsPageQuery).mockReturnValue({
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 25,
          event_code: 'APPROVAL_INITIATED',
          event_name: 'Approval Request Initiated',
          app_name: 'sa_notifications',
          model_name: 'WorkflowInstance',
          is_active: true,
        },
      ],
    },
    isLoading: false,
    isFetching: false,
  } as any);

  vi.mocked(useGetNotificationEventsWithoutPaginationQuery).mockReturnValue({
    data: [
      {
        id: 25,
        event_code: 'APPROVAL_INITIATED',
        event_name: 'Approval Request Initiated',
        app_name: 'sa_notifications',
        model_name: 'WorkflowInstance',
        is_active: true,
      },
    ],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as any);

  vi.mocked(useGetNotificationRecipientUsersQuery).mockReturnValue({
    data: [{ id: 12, label: 'Alice Approver' }],
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  } as any);

  vi.mocked(useGetNotificationRecipientRolesQuery).mockReturnValue({
    data: [{ id: 3, label: 'Finance Manager' }],
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  } as any);

  vi.mocked(useGetNotificationRecipientGroupsQuery).mockReturnValue({
    data: [{ id: 7, label: 'Approvals Group' }],
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  } as any);

  vi.mocked(useGetNotificationWorkflowsQuery).mockReturnValue({
    data: [
      {
        id: 20,
        event: 25,
        workflow_name: 'Existing Alert',
        workflow_type: 'NOTIFICATION',
        priority: 1,
        is_active: true,
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetNotificationTemplatesQuery).mockReturnValue({
    data: [
      {
        id: 50,
        workflow: 20,
        subject: 'Approval Needed: {{request_code}}',
        body_template: '<p>Hello {{approver_name}}, please review {{request_code}}.</p>',
        html_enabled: true,
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetNotificationTemplatesPageQuery).mockReturnValue({
    data: {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 50,
          workflow: 20,
          subject: 'Approval Needed: {{request_code}}',
          body_template: '<p>Hello {{approver_name}}, please review {{request_code}}.</p>',
          html_enabled: true,
        },
      ],
    },
    isLoading: false,
    isFetching: false,
  } as any);

  vi.mocked(useCreateNotificationEventMutation).mockReturnValue([createEventSpy, { isLoading: false }] as any);
  vi.mocked(useSaveNotificationWorkflowMutation).mockReturnValue([saveWorkflowSpy, { isLoading: false }] as any);
  vi.mocked(useUpdateNotificationTemplateMutation).mockReturnValue([updateTemplateSpy, { isLoading: false }] as any);
  vi.mocked(useDeleteNotificationTemplateMutation).mockReturnValue([deleteTemplateSpy, { isLoading: false }] as any);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('creates event inline, uses NotificationWorkflowSave on create, edits via pencil, and confirms before delete', async () => {
  render(<NotificationSettingsScreen />);

  // 0. Create Event inline (no modal dialog)
  fireEvent.change(screen.getByPlaceholderText('APPROVAL_INITIATED'), {
    target: { value: 'APPROVAL_INITIATED' },
  });
  fireEvent.change(screen.getByPlaceholderText('Approval Request Initiated'), {
    target: { value: 'Approval Request Initiated' },
  });
  fireEvent.change(screen.getByPlaceholderText('sa_notifications'), {
    target: { value: 'sa_notifications' },
  });
  fireEvent.change(screen.getByPlaceholderText('WorkflowInstance'), {
    target: { value: 'WorkflowInstance' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Create Event' }));
  await waitFor(() =>
    expect(createEventSpy).toHaveBeenCalledWith({
      event_code: 'APPROVAL_INITIATED',
      event_name: 'Approval Request Initiated',
      app_name: 'sa_notifications',
      model_name: 'WorkflowInstance',
      is_active: true,
    }),
  );

  // 1. Add Template -> does not add empty row, opens Create mode and calls NotificationWorkflowSave
  fireEvent.click(screen.getByRole('button', { name: 'Add Template' }));
  expect(screen.queryByRole('button', { name: 'Cancel New' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Use Variables' })).toBeNull();
  expect(screen.queryByText('HTML Enabled')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Save & Publish' })).toBeNull();
  fireEvent.change(screen.getByPlaceholderText('Approval Request Email & In-App Alert'), {
    target: { value: 'Approval Request Email & In-App Alert' },
  });
  fireEvent.change(screen.getByLabelText('Select User'), { target: { value: '12' } });
  fireEvent.change(screen.getByRole('textbox', { name: /Subject/ }), {
    target: { value: 'Approval Needed: {{request_code}}' },
  });
  fireEvent.change(screen.getByRole('textbox', { name: /Message \(Template\)/ }), {
    target: { value: '<p>Hello {{approver_name}}, please review {{request_code}}.</p>' },
  });

  fireEvent.click(screen.getByRole('button', { name: 'Create Template' }));

  await waitFor(() =>
    expect(saveWorkflowSpy).toHaveBeenCalledWith({
      event: 25,
      workflow_name: 'Approval Request Email & In-App Alert',
      workflow_type: 'NOTIFICATION',
      priority: 1,
      stop_after_match: false,
      is_active: true,
      conditions: [],
      recipients: [
        {
          recipient_mode: 'User',
          user: 12,
          recipient_type: 'TO',
          step_number: 1,
          is_active: true,
        },
      ],
      subject: 'Approval Needed: {{request_code}}',
      body_template: '<p>Hello {{approver_name}}, please review {{request_code}}.</p>',
      html_enabled: true,
    }),
  );

  // 2. Edit via pencil icon -> Save Template calls updateNotificationTemplate
  fireEvent.click(screen.getByRole('button', { name: 'Edit Existing Alert' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save Template' }));
  await waitFor(() =>
    expect(updateTemplateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 50,
        subject: 'Approval Needed: {{request_code}}',
      }),
    ),
  );

  // 3. Delete via trash icon -> requires confirmation dialog
  fireEvent.click(screen.getByRole('button', { name: 'Delete Existing Alert' }));
  expect(deleteTemplateSpy).not.toHaveBeenCalled();
  const deleteDialog = within(await screen.findByRole('dialog'));
  fireEvent.click(deleteDialog.getByRole('button', { name: 'Confirm Delete' }));
  await waitFor(() => expect(deleteTemplateSpy).toHaveBeenCalledWith(50));
});
