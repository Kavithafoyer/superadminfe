import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ApprovalRulesScreen } from './ApprovalRulesScreen';
import {
  useActivateApprovalRuleMutation,
  useBulkSaveApprovalLevelsMutation,
  useCreateApprovalRuleMutation,
  useDeactivateApprovalRuleMutation,
  useGetApprovalLevelsWithoutPaginationQuery,
  useGetApprovalRulesWithoutPaginationQuery,
  useLazyExportApprovalLevelsQuery,
  useLazyExportApprovalRulesQuery,
} from '@/service/api/approvalRulesApi';

vi.mock('@/service/api/approvalRulesApi', () => ({
  useGetApprovalRulesWithoutPaginationQuery: vi.fn(),
  useGetApprovalLevelsWithoutPaginationQuery: vi.fn(),
  useCreateApprovalRuleMutation: vi.fn(),
  useBulkSaveApprovalLevelsMutation: vi.fn(),
  useActivateApprovalRuleMutation: vi.fn(),
  useDeactivateApprovalRuleMutation: vi.fn(),
  useLazyExportApprovalRulesQuery: vi.fn(),
  useLazyExportApprovalLevelsQuery: vi.fn(),
}));

const createSpy = vi.fn();
const bulkSaveSpy = vi.fn();
const activateSpy = vi.fn();
const deactivateSpy = vi.fn();
const exportRulesSpy = vi.fn();
const exportLevelsSpy = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  createSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 601, Rule_Name: 'Purchase Approval - IT' }) });
  bulkSaveSpy.mockReturnValue({ unwrap: () => Promise.resolve([{ id: 701 }]) });
  activateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 601, Status: 'Active' }) });
  deactivateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 601, Status: 'Inactive' }) });
  exportRulesSpy.mockReturnValue({ unwrap: () => Promise.resolve([]) });
  exportLevelsSpy.mockReturnValue({ unwrap: () => Promise.resolve([]) });

  vi.mocked(useGetApprovalRulesWithoutPaginationQuery).mockReturnValue({
    data: [
      {
        id: 601,
        Organization_Id: 1,
        Rule_Name: 'Existing Approval Rule',
        Rule_Code: 'PUR_IT_1L',
        Applicable_Module: 'Procurement',
        Transaction_Type: 'Purchase Request',
        Description: 'IT purchases above 1,00,000.',
        Approval_Type: 'Sequential',
        Conditions: [{ field: 'Amount', operator: 'Greater Than', value: 100000, logical_operator: 'AND' }],
        Priority: 1,
        Status: 'Draft',
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetApprovalLevelsWithoutPaginationQuery).mockReturnValue({
    data: [
      {
        id: 701,
        ApprovalRule_Id: 601,
        Level_Name: 'Level 1 - Department Manager',
        Level_No: 1,
        Approver_Type: 'Role Based',
        Approver_Role: 'Department Manager',
        Can_Delegate: true,
        Can_Reject: true,
        Can_Request_Changes: true,
        Approval_Timeout: 24,
        Timeout_Unit: 'Hours',
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useCreateApprovalRuleMutation).mockReturnValue([createSpy, { isLoading: false }] as any);
  vi.mocked(useBulkSaveApprovalLevelsMutation).mockReturnValue([bulkSaveSpy, { isLoading: false }] as any);
  vi.mocked(useActivateApprovalRuleMutation).mockReturnValue([activateSpy, { isLoading: false }] as any);
  vi.mocked(useDeactivateApprovalRuleMutation).mockReturnValue([deactivateSpy, { isLoading: false }] as any);
  vi.mocked(useLazyExportApprovalRulesQuery).mockReturnValue([exportRulesSpy, { isFetching: false }] as any);
  vi.mocked(useLazyExportApprovalLevelsQuery).mockReturnValue([exportLevelsSpy, { isFetching: false }] as any);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('integrates ApprovalRuleCRUD, ApprovalLevelBulkSave, Activate and Deactivate on /settings-master/approval-rules', async () => {
  render(<ApprovalRulesScreen />);

  // Click Add Rule -> no Untitled rule row
  fireEvent.click(screen.getByRole('button', { name: 'Add Rule' }));
  expect(screen.queryByText('Untitled rule')).toBeNull();

  // Create Draft Rule (POST)
  fireEvent.change(screen.getByPlaceholderText('Purchase Approval - IT'), {
    target: { value: 'Purchase Approval - IT' },
  });
  fireEvent.change(screen.getByPlaceholderText('PUR_IT_1L'), {
    target: { value: 'PUR_IT_1L' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Create Draft Rule (API)' }));

  await waitFor(() =>
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        Organization_Id: 1,
        Rule_Name: 'Purchase Approval - IT',
        Rule_Code: 'PUR_IT_1L',
        Applicable_Module: 'Procurement',
        Transaction_Type: 'Purchase Request',
        Approval_Type: 'Sequential',
        Status: 'Draft',
      }),
    ),
  );

  // Select existing API rule -> Save Levels, Activate, Deactivate
  fireEvent.click(screen.getByRole('button', { name: 'Edit Existing Approval Rule' }));

  fireEvent.click(screen.getByRole('button', { name: 'Save Levels (API)' }));
  await waitFor(() =>
    expect(bulkSaveSpy).toHaveBeenCalledWith({
      ApprovalRule_Id: 601,
      levels: [
        expect.objectContaining({
          Level_No: 1,
          Approver_Type: 'Role Based',
          Approver_Role: 'Department Manager',
          Approval_Timeout: 24,
          Timeout_Unit: 'Hours',
        }),
      ],
    }),
  );

  fireEvent.click(screen.getByRole('button', { name: 'Activate / Publish' }));
  await waitFor(() => expect(activateSpy).toHaveBeenCalledWith({ id: 601 }));

  fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
  await waitFor(() => expect(deactivateSpy).toHaveBeenCalledWith({ id: 601 }));
});
