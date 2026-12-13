import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TaskDefaultsScreen } from './TaskDefaultsScreen';
import {
  useCreateAutoTaskRuleMutation,
  useCreateTaskDefaultMutation,
  useDeleteTaskDefaultMutation,
  useGetAutoTaskRulesWithoutPaginationQuery,
  useGetTaskDefaultsWithoutPaginationQuery,
  useLazyExportAutoTaskRulesQuery,
  useLazyExportTaskDefaultsQuery,
  useUpdateTaskDefaultMutation,
} from '@/service/api/taskDefaultsApi';
import { useGetSLAPoliciesWithoutPaginationQuery } from '@/service/api/slaEscalationsApi';

vi.mock('@/service/api/taskDefaultsApi', () => ({
  useGetTaskDefaultsWithoutPaginationQuery: vi.fn(),
  useGetAutoTaskRulesWithoutPaginationQuery: vi.fn(),
  useCreateTaskDefaultMutation: vi.fn(),
  useUpdateTaskDefaultMutation: vi.fn(),
  useDeleteTaskDefaultMutation: vi.fn(),
  useCreateAutoTaskRuleMutation: vi.fn(),
  useLazyExportTaskDefaultsQuery: vi.fn(),
  useLazyExportAutoTaskRulesQuery: vi.fn(),
}));

vi.mock('@/service/api/slaEscalationsApi', () => ({
  useGetSLAPoliciesWithoutPaginationQuery: vi.fn(),
}));

const createTaskSpy = vi.fn();
const updateTaskSpy = vi.fn();
const deleteTaskSpy = vi.fn();
const createRuleSpy = vi.fn();
const exportTasksSpy = vi.fn();
const exportRulesSpy = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  createTaskSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 301 }) });
  updateTaskSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 301 }) });
  deleteTaskSpy.mockReturnValue({ unwrap: () => Promise.resolve({ status: true }) });
  createRuleSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 401 }) });
  exportTasksSpy.mockReturnValue({ unwrap: () => Promise.resolve([]) });
  exportRulesSpy.mockReturnValue({ unwrap: () => Promise.resolve([]) });

  vi.mocked(useGetTaskDefaultsWithoutPaginationQuery).mockReturnValue({
    data: [
      {
        id: 301,
        Organization_Id: 1,
        Task_Type: 'Approval Task',
        Task_Code: 'TASK_APPR',
        Module: 'Workflow',
        Default_Owner_Type: 'Role Based',
        Default_Owner_Role: 'Approver (Role)',
        Default_Priority: 'High',
        Default_Due_In: 3,
        Due_Unit: 'Days',
        SLA_Enabled: true,
        SLA_Policy_Id: 101,
        Default_Status_Flow: ['To Do', 'In Progress', 'Review', 'Completed'],
        Auto_Assign_On_Creation: true,
        Allow_Task_Reassignment: true,
        Time_Tracking: true,
        Default_Reminder_Value: 1,
        Default_Reminder_Unit: 'Days',
        Auto_Close_Task: true,
        Completion_Criteria: 'All Subtasks Completed',
        Allow_Reopen: true,
        Status: 'Active',
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetAutoTaskRulesWithoutPaginationQuery).mockReturnValue({
    data: [
      {
        id: 401,
        Organization_Id: 1,
        Rule_Name: 'Existing Auto Rule',
        Rule_Code: 'ATR_EXIST',
        Module: 'Procurement',
        Trigger_Event: 'Approval Initiated',
        Conditions: [{ field: 'Amount', operator: 'Greater Than', value: 100000 }],
        TaskDefault_Id: 301,
        Task_To_Create: 'Approval Task',
        Assign_To_Type: 'Role Based',
        Assign_To_Role: 'Department Manager',
        Priority: 'High',
        Status: 'Active',
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetSLAPoliciesWithoutPaginationQuery).mockReturnValue({
    data: [{ id: 101, Policy_Name: 'Approval Turnaround SLA' }],
    isLoading: false,
  } as any);

  vi.mocked(useCreateTaskDefaultMutation).mockReturnValue([createTaskSpy, { isLoading: false }] as any);
  vi.mocked(useUpdateTaskDefaultMutation).mockReturnValue([updateTaskSpy, { isLoading: false }] as any);
  vi.mocked(useDeleteTaskDefaultMutation).mockReturnValue([deleteTaskSpy, { isLoading: false }] as any);
  vi.mocked(useCreateAutoTaskRuleMutation).mockReturnValue([createRuleSpy, { isLoading: false }] as any);
  vi.mocked(useLazyExportTaskDefaultsQuery).mockReturnValue([exportTasksSpy, { isFetching: false }] as any);
  vi.mocked(useLazyExportAutoTaskRulesQuery).mockReturnValue([exportRulesSpy, { isFetching: false }] as any);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('integrates TaskDefaultCRUD and AutoTaskRuleCRUD APIs on /settings-master/task-defaults', async () => {
  render(<TaskDefaultsScreen />);

  // 1. Create TaskDefault (POST)
  fireEvent.click(screen.getByRole('button', { name: 'Add Task Type' }));
  const taskDialog = within(await screen.findByRole('dialog'));
  fireEvent.change(taskDialog.getByPlaceholderText('Approval Task'), { target: { value: 'Approval Task' } });
  fireEvent.change(taskDialog.getByPlaceholderText('TASK_APPR'), { target: { value: 'TASK_APPR' } });
  fireEvent.click(taskDialog.getByRole('button', { name: 'Add Task Type' }));

  await waitFor(() =>
    expect(createTaskSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        Organization_Id: 1,
        Task_Type: 'Approval Task',
        Task_Code: 'TASK_APPR',
        Module: 'Workflow',
        Default_Owner_Type: 'Role Based',
        Default_Owner_Role: 'Approver (Role)',
        Default_Priority: 'High',
        Default_Due_In: 3,
        Due_Unit: 'Days',
        SLA_Enabled: true,
        SLA_Policy_Id: 101,
        Status: 'Active',
      }),
    ),
  );

  // 2. Create AutoTaskRule (POST)
  fireEvent.click(screen.getByRole('button', { name: 'Add Rule' }));
  const ruleDialog = within(await screen.findByRole('dialog'));
  fireEvent.change(ruleDialog.getByPlaceholderText('Create Approval Review Task'), {
    target: { value: 'Create Approval Review Task' },
  });
  fireEvent.change(ruleDialog.getByPlaceholderText('ATR_APPR_REV'), { target: { value: 'ATR_APPR_REV' } });
  fireEvent.click(ruleDialog.getByRole('button', { name: 'Add Rule' }));

  await waitFor(() =>
    expect(createRuleSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        Organization_Id: 1,
        Rule_Name: 'Create Approval Review Task',
        Rule_Code: 'ATR_APPR_REV',
        Module: 'Procurement',
        Trigger_Event: 'Approval Initiated',
        Conditions: [{ field: 'Amount', operator: 'Greater Than', value: 100000 }],
        TaskDefault_Id: 301,
        Task_To_Create: 'Approval Task',
        Assign_To_Type: 'Role Based',
        Assign_To_Role: 'Department Manager',
        Priority: 'High',
        Status: 'Active',
      }),
    ),
  );

  // 3. Update TaskDefault (PATCH) via Save & Publish
  fireEvent.click(screen.getByRole('button', { name: 'Edit Approval Task' }));
  fireEvent.change(screen.getByLabelText('Default Due In'), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save & Publish' }));
  await waitFor(() => expect(updateTaskSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 301, Default_Due_In: 2 })));

  // 4. Delete TaskDefault (DELETE)
  fireEvent.click(screen.getByRole('button', { name: 'Delete Approval Task' }));
  await waitFor(() => expect(deleteTaskSpy).toHaveBeenCalledWith(301));
});
