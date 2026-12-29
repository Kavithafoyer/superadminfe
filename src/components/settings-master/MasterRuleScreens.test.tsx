import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApprovalRulesScreen } from './ApprovalRulesScreen';
import { AssignmentRulesScreen } from './AssignmentRulesScreen';
import { SlaEscalationsScreen } from './SlaEscalationsScreen';
import { TaxMastersScreen } from './TaxMastersScreen';

vi.mock('@/service/api/slaEscalationsApi', () => ({
  useGetSLAPoliciesWithoutPaginationQuery: () => ({ data: [], isLoading: false }),
  useGetSLAEscalationLevelsWithoutPaginationQuery: () => ({ data: [], isLoading: false }),
  useGetSLAPriorityMatrixQuery: () => ({ data: [], isLoading: false }),
  useGetSLARolesWithoutPaginationQuery: () => ({ data: [], isLoading: false }),
  useCreateSLAPolicyMutation: () => [vi.fn(), { isLoading: false }],
  useUpdateSLAPolicyMutation: () => [vi.fn(), { isLoading: false }],
  useDeleteSLAPolicyMutation: () => [vi.fn(), { isLoading: false }],
  useBulkSaveSLAEscalationLevelsMutation: () => [vi.fn(), { isLoading: false }],
  useEvaluateSLAEscalationMutation: () => [vi.fn(), { isLoading: false }],
  useLazyExportSLAPoliciesQuery: () => [vi.fn(), { isFetching: false }],
  useLazyExportSLAEscalationLevelsQuery: () => [vi.fn(), { isFetching: false }],
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it('edits a tax across tabs, rejects a duplicate code, and restores a published mapping', () => {
  const view = render(<TaxMastersScreen />);
  const code = screen.getByRole('textbox', { name: /Tax Code/ });
  fireEvent.change(code, { target: { value: 'GST05' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save & Publish' }));
  expect(localStorage.length).toBe(0);
  fireEvent.change(code, { target: { value: 'GST18' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tax Mapping' }));
  fireEvent.change(screen.getByLabelText('New entry for Tax Mapping'), { target: { value: 'Training' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save & Publish' }));
  view.unmount();
  render(<TaxMastersScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Tax Mapping' }));
  expect(screen.getByText('Training')).toBeTruthy();
});

it('changes transaction choices and the flow when editing an approval rule', () => {
  render(<ApprovalRulesScreen />);
  fireEvent.change(screen.getByLabelText(/Applicable Module/), { target: { value: 'HR' } });
  expect(screen.getByLabelText<HTMLSelectElement>(/Transaction Type/).value).toBe('Leave Request');
  fireEvent.click(screen.getByRole('radio', { name: 'Parallel (All)' }));
  expect(screen.getByText('All approvals required')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Filter by Module'), { target: { value: 'HR' } });
  const list = within(screen.getByRole('table', { name: 'Approval Rules List' }));
  expect(list.getByRole('cell', { name: 'Purchase Approval – IT' })).toBeTruthy();
  expect(list.queryByRole('cell', { name: 'Vendor Onboarding' })).toBeNull();
});

it('keeps assignment team and flow in sync when switching records and cancelling edits', () => {
  render(<AssignmentRulesScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit Ticket Assignment – Support' }));
  expect(screen.getByText('Support Agent 1')).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/Assign To/), { target: { value: 'IT Sales' } });
  expect(screen.getByText('IT Account Manager')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByText('IT Account Manager')).toBeNull();
  expect(screen.getByText('Support Agent 1')).toBeTruthy();
});

it('validates SLA escalation recipients and preserves independently edited policies', () => {
  const view = render(<SlaEscalationsScreen />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Level' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save & Publish' }));
  expect(localStorage.length).toBe(0);
  fireEvent.change(screen.getByLabelText('Level 4 recipient'), { target: { value: 'Duty Manager' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save & Publish' }));
  view.unmount();
  render(<SlaEscalationsScreen />);
  expect(screen.getByRole('cell', { name: 'Duty Manager' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Edit Approval Turnaround' }));
  expect(screen.queryByRole('cell', { name: 'Duty Manager' })).toBeNull();
});
