import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type CmsEmailConfig,
  useCreateFoyertechEmailConfigMutation,
  useDeleteFoyertechEmailConfigMutation,
  useGetFoyertechEmailConfigsQuery,
  useGetFoyertechEmailSettingsQuery,
  useTestFoyertechEmailConfigMutation,
  useUpdateFoyertechEmailConfigMutation,
  useUpdateFoyertechEmailSettingsMutation,
} from '@/service/api/foyertechCmsApi';
import { FoyertechEmailHub } from '../FoyertechEmailHub';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/service/api/foyertechCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/foyertechCmsApi')>();
  return {
    ...actual,
    useGetFoyertechEmailSettingsQuery: vi.fn(),
    useUpdateFoyertechEmailSettingsMutation: vi.fn(),
    useGetFoyertechEmailConfigsQuery: vi.fn(),
    useCreateFoyertechEmailConfigMutation: vi.fn(),
    useUpdateFoyertechEmailConfigMutation: vi.fn(),
    useDeleteFoyertechEmailConfigMutation: vi.fn(),
    useTestFoyertechEmailConfigMutation: vi.fn(),
  };
});

const SAMPLE_SETTINGS = {
  id: 1,
  enabled: true,
  recipient_emails: ['info@foyertech.com', 'karthik@foyertech.com'],
  notify_contact: true,
  send_visitor_confirmation: false,
  updated_by: 1,
  created_at: '2026-12-10T08:00:00Z',
  updated_at: '2026-12-10T09:00:00Z',
};

const DEFAULT_CONFIG: CmsEmailConfig = {
  id: 1,
  name: 'Foyer Default',
  purpose: 'default',
  is_active: true,
  is_default: true,
  host: 'smtp.foyertech.com',
  port: 465,
  secure: true,
  user: 'noreply@foyertech.com',
  has_password: true,
  from_name: 'Foyertech',
  from_email: 'noreply@foyertech.com',
  reply_to: 'support@foyertech.com',
  created_at: '2026-12-01T08:00:00Z',
  updated_at: '2026-12-01T08:00:00Z',
};

describe('FoyertechEmailHub', () => {
  const updateSettingsMock = vi.fn();
  const refetchSettingsMock = vi.fn();
  const refetchConfigsMock = vi.fn();
  const createConfigMock = vi.fn();
  const updateConfigMock = vi.fn();
  const deleteConfigMock = vi.fn();
  const testConfigMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    if (typeof window !== 'undefined' && !window.PointerEvent) {
      window.PointerEvent = window.MouseEvent as typeof PointerEvent;
    }
    window.history.replaceState({}, '', '/website-cms/foyertech/email-configs');

    vi.mocked(useGetFoyertechEmailSettingsQuery).mockReturnValue({
      data: SAMPLE_SETTINGS,
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: refetchSettingsMock,
    } as never);

    vi.mocked(useUpdateFoyertechEmailSettingsMutation).mockReturnValue([
      updateSettingsMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useGetFoyertechEmailConfigsQuery).mockReturnValue({
      data: [DEFAULT_CONFIG],
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: refetchConfigsMock,
    } as never);

    vi.mocked(useCreateFoyertechEmailConfigMutation).mockReturnValue([
      createConfigMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useUpdateFoyertechEmailConfigMutation).mockReturnValue([
      updateConfigMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useDeleteFoyertechEmailConfigMutation).mockReturnValue([
      deleteConfigMock,
      { isLoading: false },
    ] as never);
    vi.mocked(useTestFoyertechEmailConfigMutation).mockReturnValue([
      testConfigMock,
      { isLoading: false },
    ] as never);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Notification Settings and SMTP Configs tabs with hydrated settings state', () => {
    render(<FoyertechEmailHub />);

    expect(screen.getByRole('heading', { name: 'Email & SMTP' })).toBeTruthy();

    const settingsTab = screen.getByRole('tab', { name: /notification settings/i });
    const configsTab = screen.getByRole('tab', { name: /smtp configs/i });
    expect(settingsTab.getAttribute('aria-selected')).toBe('true');
    expect(configsTab.getAttribute('aria-selected')).toBe('false');

    expect(screen.getByText('info@foyertech.com')).toBeTruthy();
    expect(screen.getByText('karthik@foyertech.com')).toBeTruthy();

    const enabledCheckbox = screen.getByRole('checkbox', {
      name: /enable automated email notifications/i,
    });
    const contactCheckbox = screen.getByRole('checkbox', {
      name: /admin alert on contact lead/i,
    });
    const confirmationCheckbox = screen.getByRole('checkbox', {
      name: /visitor confirmation email/i,
    });

    expect(enabledCheckbox.getAttribute('aria-checked')).toBe('true');
    expect(contactCheckbox.getAttribute('aria-checked')).toBe('true');
    expect(confirmationCheckbox.getAttribute('aria-checked')).toBe('false');
  });

  it('adds a valid recipient email, removes an existing one, toggles switches, and dispatches updateFoyertechEmailSettings on Save', async () => {
    updateSettingsMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        ...SAMPLE_SETTINGS,
        enabled: false,
        recipient_emails: ['info@foyertech.com', 'sales@foyertech.com'],
        notify_contact: false,
        send_visitor_confirmation: true,
        updated_at: '2026-12-10T10:00:00Z',
      }),
    });

    render(<FoyertechEmailHub />);

    // Remove karthik@foyertech.com
    fireEvent.click(screen.getByRole('button', { name: /remove karthik@foyertech\.com/i }));
    expect(screen.queryByText('karthik@foyertech.com')).toBeNull();

    // Add valid recipient email (trimmed & lowercased)
    const emailInput = screen.getByLabelText(/add recipient email/i);
    fireEvent.change(emailInput, { target: { value: '  Sales@Foyertech.com  ' } });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));

    expect(screen.getByText('sales@foyertech.com')).toBeTruthy();
    expect((emailInput as HTMLInputElement).value).toBe('');

    // Toggle all three checkboxes
    fireEvent.click(
      screen.getByRole('checkbox', { name: /enable automated email notifications/i }),
    );
    fireEvent.click(
      screen.getByRole('checkbox', { name: /admin alert on contact lead/i }),
    );
    fireEvent.click(
      screen.getByRole('checkbox', { name: /visitor confirmation email/i }),
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save settings/i }));
    });

    expect(updateSettingsMock).toHaveBeenCalledTimes(1);
    expect(updateSettingsMock).toHaveBeenCalledWith({
      enabled: false,
      recipient_emails: ['info@foyertech.com', 'sales@foyertech.com'],
      notify_contact: false,
      send_visitor_confirmation: true,
    });
    expect(toast.success).toHaveBeenCalledWith('Notification settings saved.');
  });

  it('rejects invalid email input with inline error and prevents duplicate emails', () => {
    render(<FoyertechEmailHub />);

    const emailInput = screen.getByLabelText(/add recipient email/i);

    // Invalid email shows inline error
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/valid email address/i);

    // Duplicate email (case-insensitive) is not added a second time
    fireEvent.change(emailInput, { target: { value: '  INFO@FOYERTECH.COM  ' } });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.getAllByText('info@foyertech.com')).toHaveLength(1);
  });

  it('switches to SMTP Configs tab and renders SMTP profiles table cleanly without duplicate page header', () => {
    render(<FoyertechEmailHub />);

    const configsTab = screen.getByRole('tab', { name: /smtp configs/i });
    fireEvent.click(configsTab);

    expect(configsTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Foyer Default')).toBeTruthy();
    expect(screen.getByText('smtp.foyertech.com:465')).toBeTruthy();
    expect(screen.getByRole('button', { name: /add smtp profile/i })).toBeTruthy();

    // Only the hub header should exist (no nested "Email Configs" CmsPageHeader)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole('heading', { name: 'Email Configs' })).toBeNull();
  });

  it('renders loading skeleton and error retry state on Notification Settings', () => {
    vi.mocked(useGetFoyertechEmailSettingsQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: undefined,
      refetch: refetchSettingsMock,
    } as never);

    const { container, rerender } = render(<FoyertechEmailHub />);
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);

    vi.mocked(useGetFoyertechEmailSettingsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 500, data: { detail: 'Email settings service down' } },
      refetch: refetchSettingsMock,
    } as never);

    rerender(<FoyertechEmailHub />);
    expect(screen.getByText(/email settings service down/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(refetchSettingsMock).toHaveBeenCalledTimes(1);
  });

  it('prevents removing the last remaining recipient, supports Enter key to add, and opens SMTP Configs via ?tab=configs', () => {
    const { unmount } = render(<FoyertechEmailHub />);

    // Remove karthik@foyertech.com -> leaves only info@foyertech.com
    fireEvent.click(screen.getByRole('button', { name: /remove karthik@foyertech\.com/i }));
    const lastRemoveBtn = screen.getByRole('button', { name: /remove info@foyertech\.com/i });
    expect((lastRemoveBtn as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/at least 1 recipient email is required\./i)).toBeTruthy();

    // Add via Enter key
    const emailInput = screen.getByLabelText(/add recipient email/i);
    fireEvent.change(emailInput, { target: { value: 'alerts@foyertech.com' } });
    fireEvent.keyDown(emailInput, { key: 'Enter', code: 'Enter' });
    expect(screen.getByText('alerts@foyertech.com')).toBeTruthy();
    expect((emailInput as HTMLInputElement).value).toBe('');

    unmount();

    window.history.replaceState({}, '', '/website-cms/foyertech/email-configs?tab=configs');
    render(<FoyertechEmailHub />);
    expect(screen.getByRole('tab', { name: /smtp configs/i }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByText('Foyer Default')).toBeTruthy();
  });

  it('displays 400 field errors inline and ignores field errors on 500', async () => {
    updateSettingsMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 500,
            data: {
              detail: 'Settings service unavailable',
              recipient_emails: ['Should not render inline on 500'],
            },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: {
              recipient_emails: ['Invalid recipient email address.'],
            },
          }),
      });

    render(<FoyertechEmailHub />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save settings/i }));
    });
    expect(screen.queryByText('Should not render inline on 500')).toBeNull();
    expect(toast.error).toHaveBeenCalledWith('Settings service unavailable');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save settings/i }));
    });
    expect(screen.getByText('Invalid recipient email address.')).toBeTruthy();
  });
});
