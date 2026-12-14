import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WorkflowTemplateCreateScreen } from './WorkflowTemplateCreateScreen';
import { WorkflowTemplatesListScreen } from './WorkflowTemplatesListScreen';
import { WorkflowDefaultsScreen } from './WorkflowDefaultsScreen';
import {
  useActivateWorkflowTemplateMutation,
  useArchiveWorkflowTemplateMutation,
  useBulkSaveWorkflowStagesMutation,
  useCreateWorkflowTemplateMutation,
  useDeactivateWorkflowTemplateMutation,
  useDeleteWorkflowTemplateMutation,
  useDuplicateWorkflowTemplateMutation,
  useFilterWorkflowStagesMutation,
  useFilterWorkflowTemplatesMutation,
  useGetWorkflowTemplatesPaginatedQuery,
  useGetWorkflowTemplatesWithoutPaginationQuery,
  useLazyExportWorkflowStagesQuery,
  useLazyExportWorkflowTemplatesQuery,
  useLazyGetWorkflowTemplateByIdQuery,
  useLazySearchWorkflowTemplatesQuery,
  useUpdateWorkflowTemplateMutation,
} from '@/service/api/workflowTemplatesApi';
import { useGetSLAPoliciesWithoutPaginationQuery } from '@/service/api/slaEscalationsApi';
import { useGetTaskDefaultsWithoutPaginationQuery } from '@/service/api/taskDefaultsApi';

const pushSpy = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushSpy }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/service/api/workflowTemplatesApi', () => ({
  useGetWorkflowTemplatesPaginatedQuery: vi.fn(),
  useGetWorkflowTemplatesWithoutPaginationQuery: vi.fn(),
  useCreateWorkflowTemplateMutation: vi.fn(),
  useUpdateWorkflowTemplateMutation: vi.fn(),
  useDeleteWorkflowTemplateMutation: vi.fn(),
  useBulkSaveWorkflowStagesMutation: vi.fn(),
  useActivateWorkflowTemplateMutation: vi.fn(),
  useDuplicateWorkflowTemplateMutation: vi.fn(),
  useDeactivateWorkflowTemplateMutation: vi.fn(),
  useArchiveWorkflowTemplateMutation: vi.fn(),
  useLazySearchWorkflowTemplatesQuery: vi.fn(),
  useFilterWorkflowTemplatesMutation: vi.fn(),
  useFilterWorkflowStagesMutation: vi.fn(),
  useLazyGetWorkflowTemplateByIdQuery: vi.fn(),
  useLazyExportWorkflowTemplatesQuery: vi.fn(),
  useLazyExportWorkflowStagesQuery: vi.fn(),
}));

vi.mock('@/service/api/slaEscalationsApi', () => ({
  useGetSLAPoliciesWithoutPaginationQuery: vi.fn(),
}));

vi.mock('@/service/api/taskDefaultsApi', () => ({
  useGetTaskDefaultsWithoutPaginationQuery: vi.fn(),
}));

const createTemplateSpy = vi.fn();
const updateTemplateSpy = vi.fn();
const deleteTemplateSpy = vi.fn();
const bulkSaveStagesSpy = vi.fn();
const activateTemplateSpy = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  createTemplateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 801 }) });
  updateTemplateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 801 }) });
  deleteTemplateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ status: true }) });
  bulkSaveStagesSpy.mockReturnValue({ unwrap: () => Promise.resolve([{ id: 901 }]) });
  activateTemplateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 801, Status: 'Active' }) });

  vi.mocked(useGetWorkflowTemplatesPaginatedQuery).mockReturnValue({
    data: {
      results: [
        {
          id: 801,
          Organization_Id: 1,
          Template_Name: 'Purchase Approval Workflow',
          Template_Code: 'PUR_APPR_01',
          Business_Process: 'Procurement',
          Workflow_Type: 'Approval Workflow',
          Applies_To: ['Purchase Request'],
          Description: 'Multi-level approval.',
          Is_Reusable: true,
          Version: 1,
          Tags: ['Purchase'],
          Status: 'Draft',
        },
      ],
      count: 1,
      page: 1,
      total_pages: 1,
    },
    isLoading: false,
  } as any);

  vi.mocked(useGetWorkflowTemplatesWithoutPaginationQuery).mockReturnValue({
    data: [{ id: 801, Template_Name: 'Purchase Approval Workflow' }],
    isLoading: false,
  } as any);

  vi.mocked(useGetSLAPoliciesWithoutPaginationQuery).mockReturnValue({
    data: [{ id: 101, Policy_Name: 'Approval Turnaround SLA' }],
    isLoading: false,
  } as any);

  vi.mocked(useGetTaskDefaultsWithoutPaginationQuery).mockReturnValue({
    data: [{ id: 301, Task_Type: 'Approval Task' }],
    isLoading: false,
  } as any);

  vi.mocked(useCreateWorkflowTemplateMutation).mockReturnValue([createTemplateSpy, { isLoading: false }] as any);
  vi.mocked(useUpdateWorkflowTemplateMutation).mockReturnValue([updateTemplateSpy, { isLoading: false }] as any);
  vi.mocked(useDeleteWorkflowTemplateMutation).mockReturnValue([deleteTemplateSpy, { isLoading: false }] as any);
  vi.mocked(useBulkSaveWorkflowStagesMutation).mockReturnValue([bulkSaveStagesSpy, { isLoading: false }] as any);
  vi.mocked(useActivateWorkflowTemplateMutation).mockReturnValue([activateTemplateSpy, { isLoading: false }] as any);
  vi.mocked(useDuplicateWorkflowTemplateMutation).mockReturnValue([vi.fn(), { isLoading: false }] as any);
  vi.mocked(useDeactivateWorkflowTemplateMutation).mockReturnValue([vi.fn(), { isLoading: false }] as any);
  vi.mocked(useArchiveWorkflowTemplateMutation).mockReturnValue([vi.fn(), { isLoading: false }] as any);
  vi.mocked(useLazySearchWorkflowTemplatesQuery).mockReturnValue([vi.fn(), { isFetching: false }] as any);
  vi.mocked(useFilterWorkflowTemplatesMutation).mockReturnValue([vi.fn(), { isLoading: false }] as any);
  vi.mocked(useFilterWorkflowStagesMutation).mockReturnValue([vi.fn(), { isLoading: false }] as any);
  vi.mocked(useLazyGetWorkflowTemplateByIdQuery).mockReturnValue([vi.fn(), { isFetching: false }] as any);
  vi.mocked(useLazyExportWorkflowTemplatesQuery).mockReturnValue([vi.fn(), { isFetching: false }] as any);
  vi.mocked(useLazyExportWorkflowStagesQuery).mockReturnValue([vi.fn(), { isFetching: false }] as any);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('shows only the list on WorkflowTemplatesListScreen and navigates to /create on New Template or Edit', async () => {
  render(<WorkflowTemplatesListScreen />);

  // Wizard is NOT shown on the list page
  expect(screen.queryByRole('button', { name: /Next: Design Workflow/i })).toBeNull();

  // Clicking New Template navigates to /settings-master/workflow-templates/create
  fireEvent.click(screen.getByRole('button', { name: 'New Template' }));
  expect(pushSpy).toHaveBeenCalledWith('/settings-master/workflow-templates/create');

  // Clicking Edit navigates to /settings-master/workflow-templates/create?id=801
  fireEvent.click(screen.getByRole('button', { name: 'Edit Purchase Approval Workflow' }));
  expect(pushSpy).toHaveBeenCalledWith('/settings-master/workflow-templates/create?id=801');

  // Delete confirmation dialog works on the list page
  fireEvent.click(screen.getByRole('button', { name: 'Delete Purchase Approval Workflow' }));
  const dialog = within(await screen.findByRole('dialog'));
  fireEvent.click(dialog.getByRole('button', { name: 'Confirm Delete' }));
  await waitFor(() => expect(deleteTemplateSpy).toHaveBeenCalledWith(801));
});

it('runs 6-step WorkflowTemplateCreateScreen wizard and navigates back to workflow-templates on completion', async () => {
  render(<WorkflowTemplateCreateScreen />);

  // Step 1 -> Create Draft Template
  fireEvent.click(screen.getByRole('button', { name: /Next: Design Workflow/i }));
  await waitFor(() =>
    expect(createTemplateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        Organization_Id: 1,
        Template_Name: 'Purchase Approval Workflow',
        Template_Code: 'PUR_APPR_01',
        Business_Process: 'Procurement',
        Status: 'Draft',
      }),
    ),
  );

  // Step 2 -> Step 3 -> Bulk Save Stages
  fireEvent.click(screen.getByRole('button', { name: /Next: Stage Configuration/i }));
  fireEvent.click(screen.getByRole('button', { name: /Next: Rules & Automation/i }));
  await waitFor(() =>
    expect(bulkSaveStagesSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        WorkflowTemplate_Id: 801,
        stages: expect.any(Array),
      }),
    ),
  );

  // Step 4 -> Step 5 -> Step 6 -> Activate Template -> navigate back to list tab
  fireEvent.click(screen.getByRole('button', { name: /Next: Notifications/i }));
  fireEvent.click(screen.getByRole('button', { name: /Next: Review & Create/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Create Template' }));
  await waitFor(() => expect(activateTemplateSpy).toHaveBeenCalledWith({ id: 801 }));
  expect(pushSpy).toHaveBeenCalledWith('/settings-master/workflow-templates');
});

it('populates WorkflowDefaultsScreen dropdowns from without-pagination APIs', () => {
  render(<WorkflowDefaultsScreen />);
  expect(screen.getByRole('option', { name: 'Purchase Approval Workflow' })).toBeTruthy();
  expect(screen.getByRole('option', { name: 'Approval Turnaround SLA' })).toBeTruthy();
});
