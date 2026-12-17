import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import {
  type CmsEmailConfig,
  useCreateFoyertechEmailConfigMutation,
  useDeleteFoyertechEmailConfigMutation,
  useGetFoyertechEmailConfigsQuery,
  useTestFoyertechEmailConfigMutation,
  useUpdateFoyertechEmailConfigMutation,
} from '@/service/api/foyertechCmsApi';
import { EmailConfigsScreen } from '../EmailConfigsScreen';

vi.mock('@/service/api/foyertechCmsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/service/api/foyertechCmsApi')>();
  return {
    ...actual,
    useGetFoyertechEmailConfigsQuery: vi.fn(),
    useCreateFoyertechEmailConfigMutation: vi.fn(),
    useUpdateFoyertechEmailConfigMutation: vi.fn(),
    useDeleteFoyertechEmailConfigMutation: vi.fn(),
    useTestFoyertechEmailConfigMutation: vi.fn(),
  };
});

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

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

const CAREERS_CONFIG: CmsEmailConfig = {
  id: 2,
  name: 'Careers SMTP',
  purpose: 'careers',
  is_active: false,
  is_default: false,
  host: 'mail.careers.foyertech.com',
  port: 587,
  secure: false,
  user: 'careers@foyertech.com',
  has_password: false,
  from_name: 'Foyertech Careers',
  from_email: 'careers@foyertech.com',
  reply_to: '',
  created_at: '2026-12-02T09:00:00Z',
  updated_at: '2026-12-02T09:00:00Z',
};

function makeEmailConfigsQueryResult(
  configs: CmsEmailConfig[] = [DEFAULT_CONFIG, CAREERS_CONFIG],
  overrides: Partial<{
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: ReturnType<typeof vi.fn>;
  }> = {},
) {
  return {
    data: overrides.isLoading || overrides.isError ? undefined : configs,
    isLoading: overrides.isLoading ?? false,
    isError: overrides.isError ?? false,
    error: overrides.error,
    refetch: overrides.refetch ?? vi.fn(),
  };
}

describe('EmailConfigsScreen', () => {
  const createMock = vi.fn();
  const updateMock = vi.fn();
  const deleteMock = vi.fn();
  const testEmailMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useGetFoyertechEmailConfigsQuery).mockReturnValue(
      makeEmailConfigsQueryResult() as unknown as ReturnType<
        typeof useGetFoyertechEmailConfigsQuery
      >,
    );

    createMock.mockReset();
    updateMock.mockReset();
    deleteMock.mockReset();
    testEmailMock.mockReset();

    vi.mocked(useCreateFoyertechEmailConfigMutation).mockReturnValue([
      createMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useCreateFoyertechEmailConfigMutation
      >[1],
    ] as unknown as ReturnType<typeof useCreateFoyertechEmailConfigMutation>);

    vi.mocked(useUpdateFoyertechEmailConfigMutation).mockReturnValue([
      updateMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useUpdateFoyertechEmailConfigMutation
      >[1],
    ] as unknown as ReturnType<typeof useUpdateFoyertechEmailConfigMutation>);

    vi.mocked(useDeleteFoyertechEmailConfigMutation).mockReturnValue([
      deleteMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useDeleteFoyertechEmailConfigMutation
      >[1],
    ] as unknown as ReturnType<typeof useDeleteFoyertechEmailConfigMutation>);

    vi.mocked(useTestFoyertechEmailConfigMutation).mockReturnValue([
      testEmailMock,
      { isLoading: false } as unknown as ReturnType<
        typeof useTestFoyertechEmailConfigMutation
      >[1],
    ] as unknown as ReturnType<typeof useTestFoyertechEmailConfigMutation>);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders Foyer Default with Default, SSL, Active, and Encrypted ✓ badges alongside inactive profile', () => {
    render(<EmailConfigsScreen />);

    expect(screen.getByRole('heading', { name: 'Email Configs' })).toBeTruthy();
    expect(screen.getByText('Foyer Default')).toBeTruthy();
    expect(screen.getByText('Default')).toBeTruthy();
    expect(screen.getByText('Encrypted ✓')).toBeTruthy();
    expect(screen.getByText('SSL')).toBeTruthy();
    expect(screen.getByText('smtp.foyertech.com:465')).toBeTruthy();
    expect(screen.getByText('Active')).toBeTruthy();

    expect(screen.getByText('Careers SMTP')).toBeTruthy();
    expect(screen.getByText('Not set')).toBeTruthy();
    expect(screen.getByText('Inactive')).toBeTruthy();
    expect(screen.getByText('mail.careers.foyertech.com:587')).toBeTruthy();
  });

  it('editing host without typing a password invokes updateEmailConfig WITHOUT a password key in body', async () => {
    updateMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        ...DEFAULT_CONFIG,
        host: 'smtp-eu.foyertech.com',
      }),
    });

    render(<EmailConfigsScreen />);

    const editButtons = screen.getAllByRole('button', { name: /^Edit$/i });
    fireEvent.click(editButtons[0]);

    const hostInput = screen.getByLabelText(/SMTP Host/i) as HTMLInputElement;
    expect(hostInput.value).toBe('smtp.foyertech.com');

    const passwordInput = screen.getByLabelText(/Password/i) as HTMLInputElement;
    expect(passwordInput.placeholder).toBe('Leave blank to keep existing password');
    expect(passwordInput.value).toBe('');

    fireEvent.change(hostInput, { target: { value: 'smtp-eu.foyertech.com' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    expect(updateMock).toHaveBeenCalledTimes(1);
    const callArg = updateMock.mock.calls[0][0];
    expect(callArg.id).toBe(1);
    expect(callArg.body.host).toBe('smtp-eu.foyertech.com');
    expect('password' in callArg.body).toBe(false);
    expect(toast.success).toHaveBeenCalled();
  });

  it('editing with a new password includes password in PATCH body', async () => {
    updateMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(DEFAULT_CONFIG),
    });

    render(<EmailConfigsScreen />);

    const editButtons = screen.getAllByRole('button', { name: /^Edit$/i });
    fireEvent.click(editButtons[0]);

    const passwordInput = screen.getByLabelText(/Password/i) as HTMLInputElement;
    fireEvent.change(passwordInput, { target: { value: 'rotated-secret-123' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    });

    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(updateMock.mock.calls[0][0].body.password).toBe('rotated-secret-123');
  });

  it('submitting TestEmailDialog calls testEmailConfig({ id: 1, to: "ops@foyertech.com" }) and shows success feedback', async () => {
    testEmailMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ ok: true, error: null }),
    });

    render(<EmailConfigsScreen />);

    const testButtons = screen.getAllByRole('button', { name: /Test Email/i });
    fireEvent.click(testButtons[0]);

    const toInput = screen.getByLabelText(/Recipient Email/i) as HTMLInputElement;
    fireEvent.change(toInput, { target: { value: '  ops@foyertech.com  ' } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Send Test Email/i }));
    });

    expect(testEmailMock).toHaveBeenCalledTimes(1);
    expect(testEmailMock).toHaveBeenCalledWith({
      id: 1,
      to: 'ops@foyertech.com',
    });

    await waitFor(() => {
      expect(screen.getByText(/sent successfully/i)).toBeTruthy();
    });
    expect(toast.success).toHaveBeenCalled();
  });

  it('shows inline error banner and toast.error when testEmailConfig returns ok: false', async () => {
    testEmailMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ ok: false, error: 'SMTP auth failed' }),
    });

    render(<EmailConfigsScreen />);

    const testButtons = screen.getAllByRole('button', { name: /Test Email/i });
    fireEvent.click(testButtons[0]);

    fireEvent.change(screen.getByLabelText(/Recipient Email/i), {
      target: { value: 'ops@foyertech.com' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Send Test Email/i }));
    });

    await waitFor(() => {
      expect(screen.getByText('SMTP auth failed')).toBeTruthy();
    });
    expect(toast.error).toHaveBeenCalledWith('SMTP auth failed');
  });

  it('creates a new SMTP profile via + Add SMTP Profile drawer and deletes via ConfirmDeleteDialog', async () => {
    createMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        ...CAREERS_CONFIG,
        id: 3,
        name: 'Newsletter Relay',
      }),
    });
    deleteMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(undefined),
    });

    render(<EmailConfigsScreen />);

    // Create flow
    fireEvent.click(screen.getByRole('button', { name: /Add SMTP Profile/i }));
    fireEvent.change(screen.getByLabelText(/Profile Name/i), {
      target: { value: 'Newsletter Relay' },
    });
    fireEvent.change(screen.getByLabelText(/SMTP Host/i), {
      target: { value: 'smtp.sendgrid.net' },
    });
    fireEvent.change(screen.getByLabelText(/From Email/i), {
      target: { value: 'news@foyertech.com' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Create Profile/i }));
    });

    expect(createMock).toHaveBeenCalledTimes(1);
    const createdBody = createMock.mock.calls[0][0];
    expect(createdBody).toEqual(
      expect.objectContaining({
        name: 'Newsletter Relay',
        purpose: 'default',
        host: 'smtp.sendgrid.net',
        port: 587,
        from_email: 'news@foyertech.com',
      }),
    );
    expect('password' in createdBody).toBe(false);

    // Delete flow
    const deleteButtons = screen.getAllByRole('button', { name: /^Delete$/i });
    fireEvent.click(deleteButtons[0]);

    // Confirm inside ConfirmDeleteDialog (last Delete button in DOM is the modal confirm button)
    const confirmDeleteButtons = screen.getAllByRole('button', { name: /^Delete$/i });
    await act(async () => {
      fireEvent.click(confirmDeleteButtons[confirmDeleteButtons.length - 1]);
    });

    expect(deleteMock).toHaveBeenCalledWith(1);
    expect(toast.success).toHaveBeenCalled();
  });

  it('renders loading skeletons and error state with Retry calling refetch', () => {
    vi.mocked(useGetFoyertechEmailConfigsQuery).mockReturnValue(
      makeEmailConfigsQueryResult([], { isLoading: true }) as unknown as ReturnType<
        typeof useGetFoyertechEmailConfigsQuery
      >,
    );

    const { container, rerender } = render(<EmailConfigsScreen />);
    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);

    const refetchMock = vi.fn();
    vi.mocked(useGetFoyertechEmailConfigsQuery).mockReturnValue(
      makeEmailConfigsQueryResult([], {
        isError: true,
        error: { status: 500, data: { detail: 'SMTP table unreachable' } },
        refetch: refetchMock,
      }) as unknown as ReturnType<typeof useGetFoyertechEmailConfigsQuery>,
    );

    rerender(<EmailConfigsScreen />);
    expect(screen.getByText(/SMTP table unreachable/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
  });
});
