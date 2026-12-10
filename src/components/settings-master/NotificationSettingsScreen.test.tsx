import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NotificationSettingsScreen } from './NotificationSettingsScreen';
import {
  useCreateNotificationConditionMutation,
  useCreateNotificationEventMutation,
  useCreateNotificationRecipientMutation,
  useCreateNotificationTemplateMutation,
  useCreateNotificationWorkflowMutation,
  useGetNotificationEventsQuery,
  useGetNotificationFeedQuery,
  useGetNotificationTemplatesQuery,
  useGetNotificationWorkflowsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '@/service/api/notificationsApi';
import { useGetCRMUsersListQuery } from '@/service/api/superAdminService';

vi.mock('@/service/api/notificationsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/notificationsApi')>();
  return {
    ...actual,
    useGetNotificationEventsQuery: vi.fn(),
    useCreateNotificationEventMutation: vi.fn(),
    useGetNotificationWorkflowsQuery: vi.fn(),
    useCreateNotificationWorkflowMutation: vi.fn(),
    useCreateNotificationConditionMutation: vi.fn(),
    useCreateNotificationRecipientMutation: vi.fn(),
    useCreateNotificationTemplateMutation: vi.fn(),
    useGetNotificationTemplatesQuery: vi.fn(),
    useGetNotificationFeedQuery: vi.fn(),
    useMarkNotificationReadMutation: vi.fn(),
    useMarkAllNotificationsReadMutation: vi.fn(),
  };
});

vi.mock('@/service/api/superAdminService', () => ({
  useGetCRMUsersListQuery: vi.fn(),
}));

const createEventSpy = vi.fn();
const createWorkflowSpy = vi.fn();
const createConditionSpy = vi.fn();
const createRecipientSpy = vi.fn();
const createTemplateSpy = vi.fn();
const markReadSpy = vi.fn();
const markAllReadSpy = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  createEventSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 10 }) });
  createWorkflowSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 20 }) });
  createConditionSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 30 }) });
  createRecipientSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 40 }) });
  createTemplateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 50 }) });
  markReadSpy.mockReturnValue({ unwrap: () => Promise.resolve({ status: true }) });
  markAllReadSpy.mockReturnValue({ unwrap: () => Promise.resolve({ status: true }) });

  vi.mocked(useGetNotificationEventsQuery).mockReturnValue({
    data: [
      {
        id: 10,
        event_code: 'APPROVAL_INITIATED',
        event_name: 'Approval Request Initiated',
        app_name: 'sa_notifications',
        model_name: 'WorkflowInstance',
        is_active: true,
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetNotificationWorkflowsQuery).mockReturnValue({
    data: [
      {
        id: 20,
        event: 10,
        workflow_name: 'Approval Request Email & In-App Alert',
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
        subject: 'Approval Required: {{record_id}}',
        body_template: 'A workflow approval request {{record_id}} is waiting for your review.',
        html_enabled: true,
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetNotificationFeedQuery).mockReturnValue({
    data: {
      items: [
        {
          id: 99,
          title: 'Approval Required: REC-1',
          message: 'A workflow approval request REC-1 is waiting for your review.',
          is_read: false,
          created_at: '2026-12-10T10:00:00Z',
        },
      ],
      unreadCount: 1,
    },
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  } as any);

  vi.mocked(useGetCRMUsersListQuery).mockReturnValue({
    data: [{ id: 7, name: 'Dept Approver' }],
    isLoading: false,
  } as any);

  vi.mocked(useCreateNotificationEventMutation).mockReturnValue([createEventSpy, { isLoading: false }] as any);
  vi.mocked(useCreateNotificationWorkflowMutation).mockReturnValue([createWorkflowSpy, { isLoading: false }] as any);
  vi.mocked(useCreateNotificationConditionMutation).mockReturnValue([createConditionSpy, { isLoading: false }] as any);
  vi.mocked(useCreateNotificationRecipientMutation).mockReturnValue([createRecipientSpy, { isLoading: false }] as any);
  vi.mocked(useCreateNotificationTemplateMutation).mockReturnValue([createTemplateSpy, { isLoading: false }] as any);
  vi.mocked(useMarkNotificationReadMutation).mockReturnValue([markReadSpy, { isLoading: false }] as any);
  vi.mocked(useMarkAllNotificationsReadMutation).mockReturnValue([markAllReadSpy, { isLoading: false }] as any);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('creates events, workflows, conditions, recipients, templates and marks notifications read', async () => {
  render(<NotificationSettingsScreen />);

  // 1. Create NotificationEvent
  fireEvent.click(screen.getByRole('button', { name: 'Add Event' }));
  const eventDialog = within(await screen.findByRole('dialog'));
  fireEvent.change(eventDialog.getByPlaceholderText('APPROVAL_INITIATED'), { target: { value: 'APPROVAL_INITIATED' } });
  fireEvent.change(eventDialog.getByPlaceholderText('Approval Request Initiated'), { target: { value: 'Approval Request Initiated' } });
  fireEvent.click(eventDialog.getByRole('button', { name: 'Add Event' }));
  await waitFor(() =>
    expect(createEventSpy).toHaveBeenCalledWith({
      event_code: 'APPROVAL_INITIATED',
      event_name: 'Approval Request Initiated',
      app_name: 'sa_notifications',
      model_name: 'WorkflowInstance',
      is_active: true,
    }),
  );

  // 2. Create NotificationWorkflow
  fireEvent.click(screen.getByRole('button', { name: 'Add Workflow' }));
  const wfDialog = within(await screen.findByRole('dialog'));
  fireEvent.change(wfDialog.getByPlaceholderText('Approval Request Email & In-App Alert'), {
    target: { value: 'Approval Request Email & In-App Alert' },
  });
  fireEvent.click(wfDialog.getByRole('button', { name: 'Create Workflow' }));
  await waitFor(() =>
    expect(createWorkflowSpy).toHaveBeenCalledWith({
      event: 10,
      workflow_name: 'Approval Request Email & In-App Alert',
      workflow_type: 'NOTIFICATION',
      priority: 1,
      is_active: true,
    }),
  );

  // 3. Create NotificationCondition
  fireEvent.click(screen.getByRole('button', { name: 'Add Condition' }));
  const condDialog = within(await screen.findByRole('dialog'));
  fireEvent.click(condDialog.getByRole('button', { name: 'Add Condition' }));
  await waitFor(() =>
    expect(createConditionSpy).toHaveBeenCalledWith({
      workflow: 20,
      field_name: 'Amount',
      operator: '>',
      value: '100000',
      logical_operator: 'AND',
      display_order: 1,
    }),
  );

  // 4. Create NotificationRecipient
  fireEvent.click(screen.getByRole('button', { name: 'Add Recipient' }));
  const recDialog = within(await screen.findByRole('dialog'));
  fireEvent.click(recDialog.getByRole('button', { name: 'Add Recipient' }));
  await waitFor(() =>
    expect(createRecipientSpy).toHaveBeenCalledWith({
      workflow: 20,
      user: 7,
      recipient_type: 'TO',
      step_number: 1,
      is_active: true,
    }),
  );

  // 5. Create NotificationTemplate
  fireEvent.click(screen.getByRole('button', { name: 'Save Template to API' }));
  await waitFor(() =>
    expect(createTemplateSpy).toHaveBeenCalledWith({
      workflow: 20,
      subject: 'Approval Required: {{record_id}}',
      body_template: 'A workflow approval request {{record_id}} is waiting for your review.',
      html_enabled: true,
    }),
  );

  // 6. Mark single notification read & Mark all read
  fireEvent.click(screen.getByRole('button', { name: 'Mark Read' }));
  await waitFor(() => expect(markReadSpy).toHaveBeenCalledWith(99));

  fireEvent.click(screen.getByRole('button', { name: 'Mark All Read' }));
  await waitFor(() => expect(markAllReadSpy).toHaveBeenCalled());
});
