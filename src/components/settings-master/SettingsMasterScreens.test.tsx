import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { OrganizationSettingsScreen } from './OrganizationSettingsScreen';
import { TaskDefaultsScreen } from './TaskDefaultsScreen';
import { NotificationSettingsScreen } from './NotificationSettingsScreen';
import { SettingsTenantProvider, TENANTS } from './SettingsTenant';

vi.mock('@/service/api/notificationsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/notificationsApi')>();
  return {
    ...actual,
    useGetNotificationEventsQuery: () => ({ data: [], isLoading: false }),
    useCreateNotificationEventMutation: () => [vi.fn(), { isLoading: false }],
    useGetNotificationWorkflowsQuery: () => ({ data: [], isLoading: false }),
    useCreateNotificationWorkflowMutation: () => [vi.fn(), { isLoading: false }],
    useCreateNotificationConditionMutation: () => [vi.fn(), { isLoading: false }],
    useCreateNotificationRecipientMutation: () => [vi.fn(), { isLoading: false }],
    useCreateNotificationTemplateMutation: () => [vi.fn(), { isLoading: false }],
    useGetNotificationFeedQuery: () => ({
      data: { items: [], unreadCount: 0 },
      isLoading: false,
      isFetching: false,
      refetch: vi.fn(),
    }),
    useMarkNotificationReadMutation: () => [vi.fn(), { isLoading: false }],
    useMarkAllNotificationsReadMutation: () => [vi.fn(), { isLoading: false }],
  };
});

vi.mock('@/service/api/superAdminService', () => ({
  useGetCRMUsersListQuery: () => ({ data: [], isLoading: false }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

it('restores organization drafts per tenant and keeps the communication address linked', () => {
  render(<SettingsTenantProvider><OrganizationSettingsScreen /></SettingsTenantProvider>);
  const alias = () => screen.getByRole<HTMLInputElement>('textbox', { name: /Short Name/ });
  fireEvent.change(alias(), { target: { value: 'Updated alias' } });
  fireEvent.change(screen.getByLabelText('Registered address'), { target: { value: 'Updated address' } });
  expect(screen.getByLabelText<HTMLTextAreaElement>('Communication address').value).toBe('Updated address');
  fireEvent.click(screen.getByText('Save as Draft'));
  fireEvent.change(screen.getByLabelText('Select Tenant'), { target: { value: TENANTS[1] } });
  expect(alias().value).toBe(TENANTS[1]);
  fireEvent.change(screen.getByLabelText('Select Tenant'), { target: { value: TENANTS[0] } });
  expect(alias().value).toBe('Updated alias');
  fireEvent.change(alias(), { target: { value: 'Unsaved' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(alias().value).toBe('Updated alias');
});

it('edits an existing task type and restores the published record on revisit', async () => {
  const view = render(<TaskDefaultsScreen />);
  expect(screen.getByRole('link', { name: 'Notifications' }).getAttribute('href')).toBe('/settings-master/notifications');
  fireEvent.click(screen.getByRole('button', { name: 'Edit Approval Task' }));
  const dialog = within(await screen.findByRole('dialog'));
  fireEvent.change(dialog.getByDisplayValue('Approval Task'), { target: { value: 'Contract approval' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Apply Changes' }));
  fireEvent.click(screen.getByText('Save & Publish'));
  view.unmount();
  render(<TaskDefaultsScreen />);
  expect(screen.getByRole('cell', { name: 'Contract approval' })).toBeTruthy();
  expect(screen.queryByRole('cell', { name: 'Approval Task' })).toBeNull();
});

it('filters notification templates and preserves draft edits separately from publication', () => {
  render(<NotificationSettingsScreen />);
  fireEvent.change(screen.getByRole('combobox', { name: 'Filter by Status' }), { target: { value: 'Draft' } });
  expect(screen.getByRole('cell', { name: 'SLA Breach Alert' })).toBeTruthy();
  expect(screen.queryByRole('cell', { name: 'Lead Created Notification' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Edit SLA Breach Alert' }));
  const subject = screen.getByRole<HTMLInputElement>('textbox', { name: /Subject/ });
  fireEvent.change(subject, { target: { value: 'Published subject' } });
  fireEvent.click(screen.getByText('Save & Publish'));
  fireEvent.change(subject, { target: { value: 'Draft subject' } });
  fireEvent.click(screen.getByText('Save as Draft'));
  const stored = JSON.parse(localStorage.getItem(`settings-master:v1:${TENANTS[0]}:notifications`)!);
  expect(stored.published.templates[3].subject).toBe('Published subject');
  expect(stored.draft.templates[3].subject).toBe('Draft subject');
});
