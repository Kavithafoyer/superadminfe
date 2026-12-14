import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AssignmentRulesScreen } from './AssignmentRulesScreen';
import {
  useCreateAssignmentRuleMutation,
  useDeleteAssignmentRuleMutation,
  useGetAssignmentRulesWithoutPaginationQuery,
  useLazyExportAssignmentRulesQuery,
  useResolveAssignmentRuleMutation,
  useUpdateAssignmentRuleMutation,
} from '@/service/api/assignmentRulesApi';

vi.mock('@/service/api/assignmentRulesApi', () => ({
  useGetAssignmentRulesWithoutPaginationQuery: vi.fn(),
  useCreateAssignmentRuleMutation: vi.fn(),
  useUpdateAssignmentRuleMutation: vi.fn(),
  useDeleteAssignmentRuleMutation: vi.fn(),
  useResolveAssignmentRuleMutation: vi.fn(),
  useLazyExportAssignmentRulesQuery: vi.fn(),
}));

const createSpy = vi.fn();
const updateSpy = vi.fn();
const deleteSpy = vi.fn();
const resolveSpy = vi.fn();
const exportSpy = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  createSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 501, Rule_Name: 'Procurement Approval Routing' }) });
  updateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 501 }) });
  deleteSpy.mockReturnValue({ unwrap: () => Promise.resolve({ status: true }) });
  resolveSpy.mockReturnValue({ unwrap: () => Promise.resolve({ assignee_id: 7 }) });
  exportSpy.mockReturnValue({ unwrap: () => Promise.resolve([]) });

  vi.mocked(useGetAssignmentRulesWithoutPaginationQuery).mockReturnValue({
    data: [
      {
        id: 501,
        Organization_Id: 1,
        Rule_Name: 'Existing Assignment Rule',
        Rule_Code: 'ASR_EXIST',
        Applies_To: 'Purchase Request',
        Assignment_Type: 'Round Robin',
        Criteria: [{ field: 'Category', operator: 'Equals', value: 'IT Assets' }],
        Criteria_Summary: 'Category = IT Assets',
        Assign_To_Team: 'IT Procurement Approvers',
        Assignee_Users: [7, 8],
        Fallback_Assignee_Role: 'Department Head',
        Fallback_User: 7,
        Priority: 1,
        Enable_Reassignment: true,
        Consider_User_Workload: true,
        Skip_Inactive_Users: true,
        Notify_Assignee: true,
        Status: 'Active',
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useCreateAssignmentRuleMutation).mockReturnValue([createSpy, { isLoading: false }] as any);
  vi.mocked(useUpdateAssignmentRuleMutation).mockReturnValue([updateSpy, { isLoading: false }] as any);
  vi.mocked(useDeleteAssignmentRuleMutation).mockReturnValue([deleteSpy, { isLoading: false }] as any);
  vi.mocked(useResolveAssignmentRuleMutation).mockReturnValue([resolveSpy, { isLoading: false }] as any);
  vi.mocked(useLazyExportAssignmentRulesQuery).mockReturnValue([exportSpy, { isFetching: false }] as any);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('integrates AssignmentRuleCRUD and AssignmentRuleResolve on /settings-master/assignment-rules', async () => {
  render(<AssignmentRulesScreen />);

  // Click Add Rule -> no Untitled rule row
  fireEvent.click(screen.getByRole('button', { name: 'Add Rule' }));
  expect(screen.queryByText('Untitled rule')).toBeNull();

  // Create Assignment Rule (POST)
  fireEvent.change(screen.getByPlaceholderText('Procurement Approval Routing'), {
    target: { value: 'Procurement Approval Routing' },
  });
  fireEvent.change(screen.getByPlaceholderText('ASR_PROC_IT'), {
    target: { value: 'ASR_PROC_IT' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Create Assignment Rule' }));

  await waitFor(() =>
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        Organization_Id: 1,
        Rule_Name: 'Procurement Approval Routing',
        Rule_Code: 'ASR_PROC_IT',
        Applies_To: 'Purchase Request',
        Assignment_Type: 'Round Robin',
        Assign_To_Team: 'IT Procurement Approvers',
        Assignee_Users: [1],
        Fallback_Assignee_Role: 'Department Head',
        Fallback_User: 1,
        Status: 'Active',
      }),
    ),
  );

  // Select existing API rule -> Update, Resolve, Delete
  fireEvent.click(screen.getByRole('button', { name: 'Edit Existing Assignment Rule' }));

  fireEvent.click(screen.getByRole('button', { name: 'Update Rule (API)' }));
  await waitFor(() => expect(updateSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 501 })));

  fireEvent.click(screen.getByRole('button', { name: 'Preview Resolve' }));
  await waitFor(() =>
    expect(resolveSpy).toHaveBeenCalledWith({
      Organization_Id: 1,
      Applies_To: 'Purchase Request',
      Context_Data: { Category: 'IT Assets' },
    }),
  );

  fireEvent.click(screen.getByRole('button', { name: 'Delete Existing Assignment Rule' }));
  await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith(501));
});
