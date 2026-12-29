import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SlaEscalationsScreen } from './SlaEscalationsScreen';
import {
  useBulkSaveSLAEscalationLevelsMutation,
  useCreateSLAPolicyMutation,
  useDeleteSLAPolicyMutation,
  useEvaluateSLAEscalationMutation,
  useGetBusinessHoursDropdownListQuery,
  useGetSLAEscalationLevelsWithoutPaginationQuery,
  useGetSLAPoliciesWithoutPaginationQuery,
  useGetSLAPriorityMatrixQuery,
  useGetSLARolesWithoutPaginationQuery,
  useLazyExportSLAEscalationLevelsQuery,
  useLazyExportSLAPoliciesQuery,
  useUpdateSLAPolicyMutation,
} from '@/service/api/slaEscalationsApi';

vi.mock('@/service/api/slaEscalationsApi', () => ({
  useGetSLAPoliciesWithoutPaginationQuery: vi.fn(),
  useGetSLAEscalationLevelsWithoutPaginationQuery: vi.fn(),
  useGetSLAPriorityMatrixQuery: vi.fn(),
  useGetSLARolesWithoutPaginationQuery: vi.fn(),
  useGetBusinessHoursDropdownListQuery: vi.fn(),
  useCreateSLAPolicyMutation: vi.fn(),
  useUpdateSLAPolicyMutation: vi.fn(),
  useDeleteSLAPolicyMutation: vi.fn(),
  useBulkSaveSLAEscalationLevelsMutation: vi.fn(),
  useEvaluateSLAEscalationMutation: vi.fn(),
  useLazyExportSLAPoliciesQuery: vi.fn(),
  useLazyExportSLAEscalationLevelsQuery: vi.fn(),
}));

const createPolicySpy = vi.fn();
const updatePolicySpy = vi.fn();
const deletePolicySpy = vi.fn();
const bulkSaveSpy = vi.fn();
const evaluateSpy = vi.fn();
const exportPoliciesSpy = vi.fn();
const exportLevelsSpy = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  createPolicySpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 101, Policy_Name: 'Approval Turnaround SLA' }) });
  updatePolicySpy.mockReturnValue({ unwrap: () => Promise.resolve({ id: 101 }) });
  deletePolicySpy.mockReturnValue({ unwrap: () => Promise.resolve({ status: true }) });
  bulkSaveSpy.mockReturnValue({ unwrap: () => Promise.resolve([{ id: 1 }]) });
  evaluateSpy.mockReturnValue({ unwrap: () => Promise.resolve({ response_deadline: '2026-12-10T11:00:00Z' }) });
  exportPoliciesSpy.mockReturnValue({ unwrap: () => Promise.resolve([]) });
  exportLevelsSpy.mockReturnValue({ unwrap: () => Promise.resolve([]) });

  vi.mocked(useGetSLAPoliciesWithoutPaginationQuery).mockReturnValue({
    data: [
      {
        id: 101,
        Organization_Id: 1,
        Policy_Name: 'Existing API SLA',
        Policy_Code: 'SLA_EXIST',
        Module: 'Workflow',
        Applies_To: 'Approval Task',
        Priority: 'High',
        Response_Time: 30,
        Response_Unit: 'Minutes',
        Resolution_Time: 24,
        Resolution_Unit: 'Hours',
        Business_Hours_Label: 'Mon-Fri, 9:00 AM-6:00 PM',
        Notify_On_SLA_Breach: true,
        Notify_Before_Breach: true,
        Warning_Minutes: 15,
        Auto_Escalate_On_Breach: true,
        SLA_Compliance_Dashboard: true,
        Include_SLA_In_Reports: true,
        Status: 'Active',
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetSLAEscalationLevelsWithoutPaginationQuery).mockReturnValue({
    data: [
      {
        id: 201,
        SLAPolicy_Id: 101,
        Level_No: 1,
        Level_Code: 'L1',
        Escalate_To_Role: 'Team Lead',
        After_Breach_Value: 15,
        After_Breach_Unit: 'Minutes',
        Notify_Channels: ['Email', 'In-App'],
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetSLAPriorityMatrixQuery).mockReturnValue({
    data: [
      {
        priority: 'High',
        SLAPolicy_Id: 101,
        SLAPolicy_Code: 'SLA_EXIST',
        Policy_Name: 'Existing API SLA',
        Response_Time: 30,
        Response_Unit: 'Minutes',
        Resolution_Time: 24,
        Resolution_Unit: 'Hours',
        escalation_levels: [
          {
            id: 201,
            SLAPolicy_Id: 101,
            Level_No: 1,
            Level_Code: 'L1',
            Escalate_To_Role: 'Team Lead',
            After_Breach_Value: 15,
            After_Breach_Unit: 'Minutes',
            Notify_Channels: ['Email', 'In-App'],
          },
        ],
      },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetSLARolesWithoutPaginationQuery).mockReturnValue({
    data: [
      { id: 1, name: 'Team Lead' },
      { id: 2, name: 'Support Manager' },
    ],
    isLoading: false,
  } as any);

  vi.mocked(useGetBusinessHoursDropdownListQuery).mockReturnValue({
    data: [
      { id: 1, label: 'Mon-Fri, 9:00 AM-6:00 PM', value: 'Mon-Fri, 9:00 AM-6:00 PM' },
      { id: 2, label: '24 x 7', value: '24 x 7' },
    ],
    isLoading: false,
  } as any);
  vi.mocked(useCreateSLAPolicyMutation).mockReturnValue([createPolicySpy, { isLoading: false }] as any);
  vi.mocked(useUpdateSLAPolicyMutation).mockReturnValue([updatePolicySpy, { isLoading: false }] as any);
  vi.mocked(useDeleteSLAPolicyMutation).mockReturnValue([deletePolicySpy, { isLoading: false }] as any);
  vi.mocked(useBulkSaveSLAEscalationLevelsMutation).mockReturnValue([bulkSaveSpy, { isLoading: false }] as any);
  vi.mocked(useEvaluateSLAEscalationMutation).mockReturnValue([evaluateSpy, { isLoading: false }] as any);
  vi.mocked(useLazyExportSLAPoliciesQuery).mockReturnValue([exportPoliciesSpy, { isFetching: false }] as any);
  vi.mocked(useLazyExportSLAEscalationLevelsQuery).mockReturnValue([exportLevelsSpy, { isFetching: false }] as any);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('does not insert an Untitled policy row when clicking Add Rule and integrates SLA APIs', async () => {
  render(<SlaEscalationsScreen />);

  // Click + Add Rule -> no "Untitled policy" row should appear in the table
  fireEvent.click(screen.getByRole('button', { name: 'Add Rule' }));
  expect(screen.queryByText('Untitled policy')).toBeNull();

  // Fill Policy Name & Policy Code and create via SLAPolicyCRUD POST
  fireEvent.change(screen.getByPlaceholderText('Approval Turnaround SLA'), { target: { value: 'Approval Turnaround SLA' } });
  fireEvent.change(screen.getByPlaceholderText('SLA_APPR_STD'), { target: { value: 'SLA_APPR_STD' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create SLA Policy' }));

  await waitFor(() =>
    expect(createPolicySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        Organization_Id: 1,
        Policy_Name: 'Approval Turnaround SLA',
        Policy_Code: 'SLA_APPR_STD',
        Module: 'Workflow',
        Applies_To: 'Approval Task',
        Priority: 'High',
        Response_Time: 30,
        Response_Unit: 'Minutes',
        Resolution_Time: 24,
        Resolution_Unit: 'Hours',
        Status: 'Active',
      }),
    ),
  );

  // Select the API policy to test Update, BulkSave, Evaluate, and Delete
  fireEvent.click(screen.getByRole('button', { name: 'Edit Existing API SLA' }));

  fireEvent.click(screen.getByRole('button', { name: 'Update Policy (API)' }));
  await waitFor(() => expect(updatePolicySpy).toHaveBeenCalledWith(expect.objectContaining({ id: 101 })));

  fireEvent.click(screen.getByRole('button', { name: 'Save Matrix (API)' }));
  await waitFor(() =>
    expect(bulkSaveSpy).toHaveBeenCalledWith({
      SLAPolicy_Id: 101,
      levels: [
        {
          Level_No: 1,
          Level_Code: 'L1',
          Escalate_To_Role: 'Team Lead',
          After_Breach_Value: 15,
          After_Breach_Unit: 'Minutes',
          Notify_Channels: ['Email', 'In-App'],
        },
      ],
    }),
  );

  fireEvent.click(screen.getByRole('button', { name: 'Evaluate Deadlines' }));
  await waitFor(() => expect(evaluateSpy).toHaveBeenCalledWith({ SLAPolicy_Id: 101 }));

  fireEvent.click(screen.getByRole('button', { name: 'Delete Existing API SLA' }));
  await waitFor(() => expect(deletePolicySpy).toHaveBeenCalledWith(101));
});

it('renders priority matrix, role dropdown, escalation delay units, full SLA flow, and saves matrix & alert updates on API rows', async () => {
  evaluateSpy.mockReturnValueOnce({
    unwrap: () =>
      Promise.resolve({
        started_at: '2026-12-29T07:00:00Z',
        response_due: '2026-12-29T07:30:00Z',
        warning_at: '2026-12-30T06:45:00Z',
        resolution_due: '2026-12-30T07:00:00Z',
        is_breached: false,
        escalations: [
          {
            level_no: 1,
            level_code: 'L1',
            escalate_to_role: 'Team Lead',
            trigger_at: '2026-12-30T07:15:00Z',
            breached: false,
          },
        ],
      }),
  });

  render(<SlaEscalationsScreen />);

  // Priority-wise SLA & Escalation Matrix table exists and selects row on Configure/Selected
  expect(screen.getByRole('table', { name: 'Priority-wise SLA & Escalation Matrix' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Selected' })).toBeTruthy();

  // Full SLA flow steps are displayed
  expect(screen.getByText('Response SLA')).toBeTruthy();
  expect(screen.getByText('Warning')).toBeTruthy();
  expect(screen.getByText('Resolution Breach')).toBeTruthy();

  // Add a second level on the API row -> should use role dropdown and Minutes/Hours/Days units only
  fireEvent.click(screen.getByRole('button', { name: 'Add Level' }));
  const roleSelect = screen.getByLabelText('Level 2 recipient') as HTMLSelectElement;
  expect(roleSelect.tagName).toBe('SELECT');
  fireEvent.change(roleSelect, { target: { value: 'Support Manager' } });

  const unitSelect = screen.getByLabelText('Level 2 delay unit') as HTMLSelectElement;
  const unitLabels = Array.from(unitSelect.options).map(o => o.text);
  expect(unitLabels).toEqual(['Minutes', 'Hours', 'Days']);

  fireEvent.click(screen.getByRole('button', { name: 'Save Matrix (API)' }));
  await waitFor(() =>
    expect(bulkSaveSpy).toHaveBeenCalledWith({
      SLAPolicy_Id: 101,
      levels: [
        {
          Level_No: 1,
          Level_Code: 'L1',
          Escalate_To_Role: 'Team Lead',
          After_Breach_Value: 15,
          After_Breach_Unit: 'Minutes',
          Notify_Channels: ['Email', 'In-App'],
        },
        {
          Level_No: 2,
          Level_Code: 'L2',
          Escalate_To_Role: 'Support Manager',
          After_Breach_Value: 1,
          After_Breach_Unit: 'Hours',
          Notify_Channels: ['Email', 'In-App'],
        },
      ],
    }),
  );

  // Formatted deadline preview renders Escalation Triggers
  fireEvent.click(screen.getByRole('button', { name: 'Evaluate Deadlines' }));
  await waitFor(() => expect(screen.getByText('On Track')).toBeTruthy());
  expect(screen.getByText('Escalation Triggers')).toBeTruthy();

  // Save Alert Settings directly from SLA Monitoring & Alerts card
  fireEvent.click(screen.getByRole('button', { name: 'Save Alert Settings (API)' }));
  await waitFor(() => expect(updatePolicySpy).toHaveBeenCalledWith(expect.objectContaining({ id: 101 })));
});
