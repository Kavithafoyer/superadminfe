// @vitest-environment node
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { baseApi } from '../../baseApi';
import { ticketAssignmentApi } from '../ticketAssignmentApi';

const {
  // Support Team
  createSupportTeam,
  getSupportTeamById,
  updateSupportTeam,
  patchSupportTeam,
  deleteSupportTeam,
  getSupportTeamListWithPagination,
  searchSupportTeams,
  getSupportTeamsWithoutPagination,
  filterSupportTeams,
  // Workflow
  createTicketWorkflow,
  getTicketWorkflowById,
  updateTicketWorkflow,
  patchTicketWorkflow,
  deleteTicketWorkflow,
  getTicketWorkflowListWithPagination,
  searchTicketWorkflows,
  getTicketWorkflowsWithoutPagination,
  filterTicketWorkflows,
  // Workflow Step
  createTicketWorkflowStep,
  getTicketWorkflowStepById,
  updateTicketWorkflowStep,
  patchTicketWorkflowStep,
  deleteTicketWorkflowStep,
  getTicketWorkflowStepListWithPagination,
  getTicketWorkflowStepsWithoutPagination,
  // Assignment Rule
  createTicketAssignmentRule,
  getTicketAssignmentRuleById,
  updateTicketAssignmentRule,
  patchTicketAssignmentRule,
  deleteTicketAssignmentRule,
  getTicketAssignmentRuleListWithPagination,
  searchTicketAssignmentRules,
  getTicketAssignmentRulesWithoutPagination,
  filterTicketAssignmentRules,
  // Escalation Rule
  createTicketEscalationRule,
  getTicketEscalationRuleById,
  updateTicketEscalationRule,
  patchTicketEscalationRule,
  deleteTicketEscalationRule,
  getTicketEscalationRuleListWithPagination,
  searchTicketEscalationRules,
  getTicketEscalationRulesWithoutPagination,
  filterTicketEscalationRules,
  // Assignment / Allocation / Escalation / History
  previewTicketAssignmentRules,
  getTicketEligibleTeams,
  getTicketEligibleTeamMembers,
  assignTicket,
  allocateTicket,
  escalateTicket,
  getTicketAssignmentHistory,
} = ticketAssignmentApi.endpoints;

function createStore() {
  return configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (defaults) => defaults().concat(baseApi.middleware),
  });
}

const requests: { path: string; method: string; body: unknown }[] = [];
let store: ReturnType<typeof createStore>;

beforeEach(() => {
  requests.length = 0;
  store = createStore();
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:8000');
  vi.stubEnv('NEXT_PUBLIC_TENANT_NAME', 'pegatto_superadmin');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      const url = new URL(request.url);
      const hasBody =
        request.method === 'POST' ||
        request.method === 'PUT' ||
        request.method === 'PATCH';
      requests.push({
        path: url.pathname.split('/superadmin/')[1] + url.search,
        method: request.method,
        body: hasBody ? await request.json() : undefined,
      });

      if (url.pathname.includes('TicketAssignmentWorkflowSteplistwithoutpaginaton')) {
        return Response.json([
          { id: 2, Workflow_Id: 1, Team_Id: 2, Step_Order: 2 },
          { id: 1, Workflow_Id: 1, Team_Id: 1, Step_Order: 1 },
          { id: 3, Workflow_Id: 2, Team_Id: 4, Step_Order: 1 },
        ]);
      }
      if (url.pathname.includes('listwithoutpaginaton')) {
        return Response.json([{ id: 1 }]);
      }
      if (
        url.pathname.includes('ListwithPagination') ||
        url.pathname.includes('Search') ||
        url.pathname.includes('Filter')
      ) {
        return Response.json({ count: 1, results: [{ id: 1 }] });
      }
      if (url.pathname.includes('TicketAssignmentRulePreview')) {
        return Response.json({
          Status: 'Success',
          Ticket_Id: 19,
          Matching_Rules_Count: 1,
          results: [{ Rule_Id: 1, WorkflowStep_Id: 1 }],
        });
      }
      if (url.pathname.includes('TicketEligibleTeams')) {
        return Response.json({ Status: 'Success', Ticket_Id: 19, count: 1, results: [] });
      }
      if (url.pathname.includes('TicketEligibleTeamMembers')) {
        return Response.json({ Status: 'Success', Ticket_Id: 19, count: 1, results: [] });
      }
      if (url.pathname.includes('TicketAssign/')) {
        return Response.json({
          Status: 'Success',
          Message: 'Ticket assigned to Team Lead successfully.',
          Data: { id: 19, TicketManagement_Id: 'TKM000000019', Ticket_Status: 'Open' },
        });
      }
      if (url.pathname.includes('TicketAllocate/')) {
        return Response.json({
          Status: 'Success',
          Message: 'Ticket allocated successfully.',
          Action: 'Allocated',
          Data: { id: 19, TicketManagement_Id: 'TKM000000019', Ticket_Status: 'Open' },
        });
      }
      if (url.pathname.includes('TicketEscalate/')) {
        return Response.json({
          Status: 'Success',
          Message: 'Ticket escalated successfully.',
          Data: { id: 19, TicketManagement_Id: 'TKM000000019', Ticket_Status: 'Escalated' },
        });
      }
      if (url.pathname.includes('TicketAssignmentHistory')) {
        return Response.json({
          Status: 'Success',
          Ticket_Id: 19,
          Summary: {
            Total_Actions: 1,
            Assigned_Count: 1,
            Allocated_Count: 0,
            Reassigned_Count: 0,
            Escalated_Count: 0,
          },
          count: 1,
          results: [{ Action: 'Assigned' }],
        });
      }
      return Response.json({ id: 1 });
    })
  );
});

afterEach(() => {
  store.dispatch(baseApi.util.resetApiState());
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('dispatches all 30 SupportTeam, Workflow, Step, Rule, Assignment, Allocation, Escalation, and History endpoints with exact spelling', async () => {
  // 1. Support Team (5 endpoints, 9 RTK hooks)
  await store
    .dispatch(
      createSupportTeam.initiate({
        Organization_Id: 1,
        AccessGroup_Id: 6,
        Team_Name: 'Education Functional',
        Product_Id: 11,
        Ticket_Level: 'L1',
        Team_Lead: 5,
        Team_Members: [8, 9],
        is_active: true,
      })
    )
    .unwrap();
  await store.dispatch(getSupportTeamById.initiate(1)).unwrap();
  await store
    .dispatch(
      updateSupportTeam.initiate({
        id: 1,
        Organization_Id: 1,
        Team_Name: 'Education Functional Updated',
        Product_Id: 11,
        Ticket_Level: 'L1',
        Team_Lead: 5,
        Team_Members: [8],
        is_active: true,
      })
    )
    .unwrap();
  await store
    .dispatch(patchSupportTeam.initiate({ id: 1, is_active: false }))
    .unwrap();
  await store.dispatch(deleteSupportTeam.initiate(1)).unwrap();
  await store
    .dispatch(getSupportTeamListWithPagination.initiate({ page: 1, page_size: 10 }))
    .unwrap();
  await store.dispatch(searchSupportTeams.initiate({ search: 'Education', page: 1 })).unwrap();
  await store.dispatch(getSupportTeamsWithoutPagination.initiate()).unwrap();
  await store.dispatch(filterSupportTeams.initiate({ Ticket_Level: 'L1', page: 1 })).unwrap();

  // 2. Assignment Workflow (5 endpoints)
  await store
    .dispatch(
      createTicketWorkflow.initiate({
        Organization_Id: 1,
        Workflow_Name: 'Education Standard Support',
        Product_Id: 11,
        is_active: true,
      })
    )
    .unwrap();
  await store.dispatch(getTicketWorkflowById.initiate(1)).unwrap();
  await store
    .dispatch(
      updateTicketWorkflow.initiate({
        id: 1,
        Organization_Id: 1,
        Workflow_Name: 'Education Standard Support v2',
        Product_Id: 11,
        is_active: true,
      })
    )
    .unwrap();
  await store.dispatch(patchTicketWorkflow.initiate({ id: 1, is_active: false })).unwrap();
  await store.dispatch(deleteTicketWorkflow.initiate(1)).unwrap();
  await store
    .dispatch(getTicketWorkflowListWithPagination.initiate({ page: 1, page_size: 10 }))
    .unwrap();
  await store
    .dispatch(searchTicketWorkflows.initiate({ search: 'Education', page: 1 }))
    .unwrap();
  await store.dispatch(getTicketWorkflowsWithoutPagination.initiate()).unwrap();
  await store
    .dispatch(filterTicketWorkflows.initiate({ Workflow_Name: 'Education', page: 1 }))
    .unwrap();

  // 3. Assignment Workflow Step (3 endpoints) + client-side Workflow_Id filter & ascending Step_Order sort
  await store
    .dispatch(
      createTicketWorkflowStep.initiate({ Workflow_Id: 1, Team_Id: 1, Step_Order: 1 })
    )
    .unwrap();
  await store.dispatch(getTicketWorkflowStepById.initiate(1)).unwrap();
  await store
    .dispatch(
      updateTicketWorkflowStep.initiate({ id: 1, Workflow_Id: 1, Team_Id: 2, Step_Order: 2 })
    )
    .unwrap();
  await store.dispatch(patchTicketWorkflowStep.initiate({ id: 1, Step_Order: 3 })).unwrap();
  await store.dispatch(deleteTicketWorkflowStep.initiate(1)).unwrap();
  await store
    .dispatch(getTicketWorkflowStepListWithPagination.initiate({ page: 1, page_size: 10 }))
    .unwrap();
  const filteredSteps = await store
    .dispatch(getTicketWorkflowStepsWithoutPagination.initiate({ Workflow_Id: 1 }))
    .unwrap();
  expect(filteredSteps.map((s) => s.Step_Order)).toEqual([1, 2]);

  // 4. Assignment Rule (5 endpoints)
  await store
    .dispatch(
      createTicketAssignmentRule.initiate({
        Organization_Id: 1,
        Rule_Name: 'Education Customer Support',
        Product_Id: 11,
        Type_Name: 'Customer',
        Category: null,
        Priority: null,
        WorkflowStep_Id: 1,
        is_active: true,
      })
    )
    .unwrap();
  await store.dispatch(getTicketAssignmentRuleById.initiate(1)).unwrap();
  await store
    .dispatch(
      updateTicketAssignmentRule.initiate({
        id: 1,
        Organization_Id: 1,
        Rule_Name: 'Updated Rule',
        Product_Id: 11,
        WorkflowStep_Id: 1,
        is_active: true,
      })
    )
    .unwrap();
  await store
    .dispatch(patchTicketAssignmentRule.initiate({ id: 1, is_active: false }))
    .unwrap();
  await store.dispatch(deleteTicketAssignmentRule.initiate(1)).unwrap();
  await store
    .dispatch(getTicketAssignmentRuleListWithPagination.initiate({ page: 1, page_size: 10 }))
    .unwrap();
  await store
    .dispatch(searchTicketAssignmentRules.initiate({ search: 'Customer', page: 1 }))
    .unwrap();
  await store.dispatch(getTicketAssignmentRulesWithoutPagination.initiate()).unwrap();
  await store
    .dispatch(filterTicketAssignmentRules.initiate({ Type_Name: 'Customer', page: 1 }))
    .unwrap();

  // 5. Escalation Rule (5 endpoints)
  await store
    .dispatch(
      createTicketEscalationRule.initiate({
        Organization_Id: 1,
        Rule_Name: 'Education L1 Technical Escalation',
        WorkflowStep_Id: 1,
        Escalation_Type: 'Manual_Request',
        Escalation_Mode: 'Manual',
        Priority: null,
        Escalation_Hours: null,
        is_active: true,
      })
    )
    .unwrap();
  await store.dispatch(getTicketEscalationRuleById.initiate(1)).unwrap();
  await store
    .dispatch(
      updateTicketEscalationRule.initiate({
        id: 1,
        Organization_Id: 1,
        Rule_Name: 'Updated Escalation Rule',
        WorkflowStep_Id: 1,
        Escalation_Type: 'Manual_Request',
        Escalation_Mode: 'Manual',
        Escalation_Hours: null,
        is_active: true,
      })
    )
    .unwrap();
  await store
    .dispatch(patchTicketEscalationRule.initiate({ id: 1, is_active: false }))
    .unwrap();
  await store.dispatch(deleteTicketEscalationRule.initiate(1)).unwrap();
  await store
    .dispatch(getTicketEscalationRuleListWithPagination.initiate({ page: 1, page_size: 10 }))
    .unwrap();
  await store
    .dispatch(searchTicketEscalationRules.initiate({ search: 'Manual', page: 1 }))
    .unwrap();
  await store.dispatch(getTicketEscalationRulesWithoutPagination.initiate()).unwrap();
  await store
    .dispatch(filterTicketEscalationRules.initiate({ Priority: 'P1-High', page: 1 }))
    .unwrap();

  // 6 & 7. Assignment, Allocation, Escalation, History (7 endpoints)
  await store.dispatch(previewTicketAssignmentRules.initiate({ Ticket_Id: 19 })).unwrap();
  await store
    .dispatch(getTicketEligibleTeams.initiate({ Ticket_Id: 19, Workflow_Id: 1 }))
    .unwrap();
  await store.dispatch(getTicketEligibleTeamMembers.initiate({ Ticket_Id: 19 })).unwrap();
  await store
    .dispatch(
      assignTicket.initiate({
        Ticket_Id: 19,
        WorkflowStep_Id: 1,
        Remarks: 'Assigned to L1 Team Lead',
      })
    )
    .unwrap();
  await store
    .dispatch(
      allocateTicket.initiate({
        Ticket_Id: 19,
        Assigned_To: 8,
        Remarks: 'Allocated to Arun',
      })
    )
    .unwrap();
  await store
    .dispatch(
      escalateTicket.initiate({
        Ticket_Id: 19,
        EscalationRule_Id: 2,
        Remarks: 'Escalating to L2',
      })
    )
    .unwrap();
  await store.dispatch(getTicketAssignmentHistory.initiate({ Ticket_Id: 19 })).unwrap();

  const paths = requests.map((r) => `${r.method} ${r.path}`);
  expect(paths).toContain('GET SupportTeamlistwithoutpaginaton/');
  expect(paths).toContain('GET TicketAssignmentWorkflowlistwithoutpaginaton/');
  expect(paths).toContain('GET TicketAssignmentWorkflowSteplistwithoutpaginaton/?Workflow_Id=1');
  expect(paths).toContain('GET TicketAssignmentRulelistwithoutpaginaton/');
  expect(paths).toContain('GET TicketEscalationRulelistwithoutpaginaton/');
  expect(paths).toContain('POST TicketAssignmentRulePreview/');
  expect(paths).toContain('GET TicketEligibleTeams/?Ticket_Id=19&Workflow_Id=1');
  expect(paths).toContain('GET TicketEligibleTeamMembers/?Ticket_Id=19');
  expect(paths).toContain('POST TicketAssign/');
  expect(paths).toContain('POST TicketAllocate/');
  expect(paths).toContain('POST TicketEscalate/');
  expect(paths).toContain('GET TicketAssignmentHistory/?Ticket_Id=19');
});

