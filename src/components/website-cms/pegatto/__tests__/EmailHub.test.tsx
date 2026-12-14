import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type PegattoEmailConfig,
  type PegattoEmailSettings,
  useCreatePegattoEmailConfigMutation,
  useDeletePegattoEmailConfigMutation,
  useGetPegattoEmailConfigsQuery,
  useGetPegattoEmailSettingsQuery,
  useTestPegattoEmailConfigMutation,
  useUpdatePegattoEmailConfigMutation,
  useUpdatePegattoEmailSettingsMutation,
} from '@/service/api/pegattoCmsApi';
import { PegattoEmailHub } from '../email/PegattoEmailHub';
import { NotificationSettingsTab } from '../email/NotificationSettingsTab';
import { PegattoEmailConfigsTab } from '../email/PegattoEmailConfigsTab';
import { PegattoTestEmailDialog } from '../email/PegattoTestEmailDialog';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/website-cms/pegatto/email',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock('@/service/api/pegattoCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/pegattoCmsApi')>();
  return {
    ...actual,
    useGetPegattoEmailSettingsQuery: vi.fn(),
    useUpdatePegattoEmailSettingsMutation: vi.fn(),
    useGetPegattoEmailConfigsQuery: vi.fn(),
    useCreatePegattoEmailConfigMutation: vi.fn(),
    useUpdatePegattoEmailConfigMutation: vi.fn(),
    useDeletePegattoEmailConfigMutation: vi.fn(),
    useTestPegattoEmailConfigMutation: vi.fn(),
  };
});

const SAMPLE_SETTINGS: PegattoEmailSettings = {
  id: 1,
  enabled: true,
  recipient_emails: ['ops@pegatto.com', 'sales@pegatto.com'],
  notify_contact: true,
  notify_product_enquiry: true,
  notify_assessment_submission: true,
  notify_assessment_demo: false,
  notify_newsletter: false,
  notify_comments: true,
  updated_by: 1,
  created_at: '2026-12-09T09:00:00Z',
  updated_at: '2026-12-09T10:00:00Z',
};

const SAMPLE_CONFIGS: PegattoEmailConfig[] = [
  {
    id: 10,
    name: 'Pegatto Primary SMTP',
    purpose: 'default',
    is_active: true,
    is_default: true,
    host: 'smtp.pegatto.com',
    port: 587,
    secure: true,
    user: 'apikey',
    has_password: true,
    from_name: 'Pegatto Alerts',
    from_email: 'alerts@pegatto.com',
    reply_to: 'support@pegatto.com',
    created_by: 1,
    updated_by: 1,
    created_at: '2026-12-09T08:00:00Z',
    updated_at: '2026-12-09T09:00:00Z',
  },
  {
    id: 11,
    name: 'Newsletter Relay',
    purpose: 'newsletters',
    is_active: false,
    is_default: false,
    host: 'mail.pegatto.com',
    port: 465,
    secure: false,
    user: 'newsletter',
    has_password: false,
    from_name: '',
    from_email: 'digest@pegatto.com',
    reply_to: '',
    created_by: 1,
    updated_by: 1,
    created_at: '2026-12-09T08:30:00Z',
    updated_at: '2026-12-09T09:30:00Z',
  },
];

describe('Pegatto Email & SMTP Hub', () => {
  const updateSettingsMock = vi.fn();
  const createConfigMock = vi.fn();
  const updateConfigMock = vi.fn();
  const deleteConfigMock = vi.fn();
  const testConfigMock = vi.fn();
  const refetchSettingsMock = vi.fn();
  const refetchConfigsMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    if (typeof window !== 'undefined' && !window.PointerEvent) {
      window.PointerEvent = window.MouseEvent as typeof PointerEvent;
    }
    window.history.replaceState({}, '', '/website-cms/pegatto/email');

    vi.mocked(useGetPegattoEmailSettingsQuery).mockReturnValue({
      data: SAMPLE_SETTINGS,
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: refetchSettingsMock,
    } as never);

    vi.mocked(useUpdatePegattoEmailSettingsMutation).mockReturnValue([
      updateSettingsMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useGetPegattoEmailConfigsQuery).mockReturnValue({
      data: SAMPLE_CONFIGS,
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: refetchConfigsMock,
    } as never);

    vi.mocked(useCreatePegattoEmailConfigMutation).mockReturnValue([
      createConfigMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useUpdatePegattoEmailConfigMutation).mockReturnValue([
      updateConfigMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useDeletePegattoEmailConfigMutation).mockReturnValue([
      deleteConfigMock,
      { isLoading: false },
    ] as never);

    vi.mocked(useTestPegattoEmailConfigMutation).mockReturnValue([
      testConfigMock,
      { isLoading: false },
    ] as never);
  });

  afterEach(() => {
    cleanup();
  });

  it('PegattoEmailHub renders header and both tabs, and switches between Notification Settings and SMTP Configs', () => {
    render(<PegattoEmailHub />);

    expect(screen.getByRole('heading', { name: 'Email & SMTP' })).toBeTruthy();
    expect(screen.getByText('Website CMS')).toBeTruthy();
    expect(screen.getByText('Pegatto Website')).toBeTruthy();

    const settingsTab = screen.getByRole('tab', { name: /notification settings/i });
    const configsTab = screen.getByRole('tab', { name: /smtp configs/i });
    expect(settingsTab.getAttribute('aria-selected')).toBe('true');
    expect(configsTab.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByText(/enable automated email notifications/i)).toBeTruthy();

    fireEvent.click(configsTab);

    expect(configsTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Pegatto Primary SMTP')).toBeTruthy();
  });

  it('NotificationSettingsTab adds/dedupes recipient email chips, prevents removing the last remaining recipient, toggles channels, and PATCHes settings', async () => {
    updateSettingsMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_SETTINGS,
          enabled: false,
          recipient_emails: ['ops@pegatto.com', 'alerts@pegatto.com'],
          notify_assessment_demo: true,
        }),
    });

    render(<NotificationSettingsTab />);

    // Both initial recipients appear
    expect(screen.getByText('ops@pegatto.com')).toBeTruthy();
    expect(screen.getByText('sales@pegatto.com')).toBeTruthy();

    // Remove sales@pegatto.com -> leaves only ops@pegatto.com
    fireEvent.click(screen.getByRole('button', { name: /remove sales@pegatto\.com/i }));
    expect(screen.queryByText('sales@pegatto.com')).toBeNull();

    // Minimum 1 recipient invariant: cannot remove the last remaining recipient
    const lastRemoveBtn = screen.getByRole('button', { name: /remove ops@pegatto\.com/i });
    expect((lastRemoveBtn as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/at least 1 recipient email is required\./i)).toBeTruthy();

    // Invalid email rejected locally
    const emailInput = screen.getByLabelText(/add recipient email/i);
    fireEvent.change(emailInput, { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.getByText(/valid email address/i)).toBeTruthy();

    // Duplicate email (with uppercase/whitespace) is deduped cleanly
    fireEvent.change(emailInput, { target: { value: '  OPS@PEGATTO.COM  ' } });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.queryByText(/OPS@Pegatto\.COM/)).toBeNull();
    expect(screen.getAllByText('ops@pegatto.com')).toHaveLength(1);

    // Valid new email via Enter key adds lowercased/trimmed chip and clears input
    fireEvent.change(emailInput, { target: { value: '  Alerts@Pegatto.com ' } });
    fireEvent.keyDown(emailInput, { key: 'Enter', code: 'Enter' });
    expect(screen.getByText('alerts@pegatto.com')).toBeTruthy();
    expect((emailInput as HTMLInputElement).value).toBe('');

    // Toggle master switch and Hot Assessment Demo Requests channel
    fireEvent.click(
      screen.getByRole('checkbox', { name: /enable automated email notifications/i }),
    );
    fireEvent.click(
      screen.getByRole('checkbox', { name: /hot assessment demo requests/i }),
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save settings/i }));
    });

    expect(updateSettingsMock).toHaveBeenCalledTimes(1);
    expect(updateSettingsMock).toHaveBeenCalledWith({
      enabled: false,
      recipient_emails: ['ops@pegatto.com', 'alerts@pegatto.com'],
      notify_contact: true,
      notify_product_enquiry: true,
      notify_assessment_submission: true,
      notify_assessment_demo: true,
      notify_newsletter: false,
      notify_comments: true,
    });
    expect(toast.success).toHaveBeenCalledWith('Notification settings saved.');
  });

  it('NotificationSettingsTab maps status === 400 errors inline and ignores field errors on 500', async () => {
    updateSettingsMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 500,
            data: {
              detail: 'Server exploded',
              recipient_emails: ['Should not display inline on 500'],
            },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: {
              recipient_emails: ['recipient_emails must be a non-empty list.'],
            },
          }),
      });

    render(<NotificationSettingsTab />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save settings/i }));
    });
    expect(screen.queryByText('Should not display inline on 500')).toBeNull();
    expect(toast.error).toHaveBeenCalledWith('Server exploded');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save settings/i }));
    });
    expect(
      screen.getByText('recipient_emails must be a non-empty list.'),
    ).toBeTruthy();
  });

  it('NotificationSettingsTab normalizes and deduplicates legacy recipient_emails on hydration', () => {
    vi.mocked(useGetPegattoEmailSettingsQuery).mockReturnValue({
      data: {
        ...SAMPLE_SETTINGS,
        recipient_emails: ['  OPS@Pegatto.COM ', 'ops@pegatto.com', '   '],
      },
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: refetchSettingsMock,
    } as never);

    render(<NotificationSettingsTab />);

    expect(screen.queryByText(/OPS@Pegatto\.COM/)).toBeNull();
    expect(screen.getAllByText('ops@pegatto.com')).toHaveLength(1);

    const emailInput = screen.getByLabelText(/add recipient email/i);
    fireEvent.change(emailInput, { target: { value: 'Ops@pegatto.com' } });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.queryByText(/OPS@Pegatto\.COM/)).toBeNull();
    expect(screen.getAllByText('ops@pegatto.com')).toHaveLength(1);
  });

  it('PegattoEmailConfigsTab & Drawer create profile with password, omit blank password on Edit PATCH, map 400 errors, and delete via ConfirmDeleteDialog', async () => {
    createConfigMock.mockReturnValue({
      unwrap: () =>
        Promise.resolve({
          ...SAMPLE_CONFIGS[0],
          id: 99,
          name: 'Partners SMTP',
        }),
    });
    updateConfigMock
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: {
              host: ['Invalid SMTP host'],
              unknown_backend_key: ['Custom backend rejection'],
            },
          }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.resolve({
            ...SAMPLE_CONFIGS[0],
            name: 'Pegatto Primary Updated',
          }),
      });
    deleteConfigMock.mockReturnValue({
      unwrap: () => Promise.resolve(undefined),
    });

    render(<PegattoEmailConfigsTab />);

    // Table assertions
    expect(screen.getByText('Pegatto Primary SMTP')).toBeTruthy();
    expect(screen.getByText('Default')).toBeTruthy();
    expect(screen.getByText('smtp.pegatto.com:587')).toBeTruthy();
    expect(screen.getByText('TLS/SSL')).toBeTruthy();
    expect(screen.getByText('Pegatto Alerts <alerts@pegatto.com>')).toBeTruthy();
    expect(screen.getByText('Encrypted ✓')).toBeTruthy();
    expect(screen.getByText('Active')).toBeTruthy();

    // 1. Create new SMTP profile WITH password
    fireEvent.click(screen.getAllByRole('button', { name: /add smtp profile/i })[0]);
    const createSheet = await screen.findByRole('dialog');

    fireEvent.change(within(createSheet).getByLabelText(/profile name/i), {
      target: { value: 'Partners SMTP' },
    });
    fireEvent.change(within(createSheet).getByLabelText(/smtp host/i), {
      target: { value: 'smtp.partners.io' },
    });
    fireEvent.change(within(createSheet).getByLabelText(/^port/i), {
      target: { value: '587' },
    });
    fireEvent.change(within(createSheet).getByLabelText(/smtp username/i), {
      target: { value: 'partner_user' },
    });
    fireEvent.change(within(createSheet).getByLabelText(/^password$/i), {
      target: { value: 'super-secret-pass' },
    });
    fireEvent.change(within(createSheet).getByLabelText(/from email/i), {
      target: { value: 'partners@pegatto.com' },
    });

    await act(async () => {
      fireEvent.click(
        within(createSheet).getByRole('button', { name: /create profile/i }),
      );
    });

    expect(createConfigMock).toHaveBeenCalledTimes(1);
    expect(createConfigMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Partners SMTP',
        host: 'smtp.partners.io',
        port: 587,
        user: 'partner_user',
        password: 'super-secret-pass',
        from_email: 'partners@pegatto.com',
      }),
    );

    // 2. Edit existing profile with blank password -> password key MUST be omitted
    const editButtons = screen.getAllByRole('button', { name: /^edit$/i });
    fireEvent.click(editButtons[0]);
    const editSheet = await screen.findByRole('dialog');

    const pwdInput = within(editSheet).getByLabelText(/^password$/i) as HTMLInputElement;
    expect(pwdInput.value).toBe('');
    expect(pwdInput.placeholder).toMatch(/leave blank to keep existing password/i);

    fireEvent.change(within(editSheet).getByLabelText(/profile name/i), {
      target: { value: 'Pegatto Primary Updated' },
    });

    // First submit triggers 400 inline errors (including fallback unmapped key)
    await act(async () => {
      fireEvent.click(within(editSheet).getByRole('button', { name: /save changes/i }));
    });
    expect(within(editSheet).getByText('Invalid SMTP host')).toBeTruthy();
    expect(within(editSheet).getByText('Custom backend rejection')).toBeTruthy();

    // Second submit succeeds and strictly omits `password`
    await act(async () => {
      fireEvent.click(within(editSheet).getByRole('button', { name: /save changes/i }));
    });

    expect(updateConfigMock).toHaveBeenCalledTimes(2);
    const updateArg = updateConfigMock.mock.calls[1][0] as {
      id: number;
      body: Record<string, unknown>;
    };
    expect(updateArg.id).toBe(10);
    expect(updateArg.body.name).toBe('Pegatto Primary Updated');
    expect('password' in updateArg.body).toBe(false);

    // 3. Delete via ConfirmDeleteDialog
    const deleteButtons = screen.getAllByRole('button', { name: /^delete$/i });
    fireEvent.click(deleteButtons[1]);
    const alertDialog = await screen.findByRole('alertdialog');
    await act(async () => {
      fireEvent.click(within(alertDialog).getByRole('button', { name: /^delete$/i }));
    });

    expect(deleteConfigMock).toHaveBeenCalledWith(11);
  });

  it('PegattoTestEmailDialog shows success status + toast on { ok: true } and error alert + toast on failure', async () => {
    testConfigMock
      .mockReturnValueOnce({
        unwrap: () => Promise.resolve({ ok: true, error: null }),
      })
      .mockReturnValueOnce({
        unwrap: () => Promise.resolve({ ok: false, error: 'Relay rejected recipient' }),
      })
      .mockReturnValueOnce({
        unwrap: () =>
          Promise.reject({
            status: 400,
            data: { ok: false, error: 'SMTP authentication failed' },
          }),
      });

    const onOpenChange = vi.fn();
    render(
      <PegattoTestEmailDialog
        config={SAMPLE_CONFIGS[0]}
        open={true}
        onOpenChange={onOpenChange}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const toInput = within(dialog).getByLabelText(/recipient email/i);
    fireEvent.change(toInput, { target: { value: 'qa@pegatto.com' } });

    // Success response
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: /send test email/i }));
    });
    expect(testConfigMock).toHaveBeenCalledWith({ id: 10, to: 'qa@pegatto.com' });
    const statusBox = within(dialog).getByRole('status');
    expect(statusBox.textContent).toMatch(/test email sent successfully to qa@pegatto\.com/i);
    expect(toast.success).toHaveBeenCalledWith(
      'Test email sent successfully to qa@pegatto.com.',
    );

    // Soft failure { ok: false, error }
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: /send test email/i }));
    });
    expect(within(dialog).getByRole('alert').textContent).toContain(
      'Relay rejected recipient',
    );
    expect(toast.error).toHaveBeenCalledWith('Relay rejected recipient');

    // 400 exception { ok: false, error }
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: /send test email/i }));
    });
    expect(within(dialog).getByRole('alert').textContent).toContain(
      'SMTP authentication failed',
    );
    expect(toast.error).toHaveBeenCalledWith('SMTP authentication failed');
  });

  it('PegattoEmailHub respects ?tab=configs and renders error/retry and empty states cleanly', () => {
    window.history.replaceState({}, '', '/website-cms/pegatto/email?tab=configs');

    vi.mocked(useGetPegattoEmailConfigsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 500, data: { detail: 'SMTP service unavailable' } },
      refetch: refetchConfigsMock,
    } as never);

    const { rerender } = render(<PegattoEmailHub />);

    const configsTab = screen.getByRole('tab', { name: /smtp configs/i });
    expect(configsTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Unable to load SMTP configs')).toBeTruthy();
    expect(screen.getByText('SMTP service unavailable')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(refetchConfigsMock).toHaveBeenCalledTimes(1);

    vi.mocked(useGetPegattoEmailConfigsQuery).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      error: undefined,
      refetch: refetchConfigsMock,
    } as never);

    rerender(<PegattoEmailHub />);
    expect(screen.getByText('No SMTP profiles configured')).toBeTruthy();
  });
});
