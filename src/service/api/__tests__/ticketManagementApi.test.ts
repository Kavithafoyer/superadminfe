// @vitest-environment node
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { baseApi } from '../../baseApi';
import {
  extractTicketApiError,
  extractTicketFileName,
  resolveTicketFileUrl,
  ticketManagementApi,
} from '../ticketManagementApi';

const {
  createTicketManagement,
  getTicketManagementById,
  updateTicketManagement,
  patchTicketManagement,
  deleteTicketManagement,
  getTicketManagementAssignedToList,
  getTicketManagementCreatedByList,
  searchTicketManagementAssignedTo,
  searchTicketManagementCreatedBy,
  filterTicketManagementAssignedTo,
  filterTicketManagementCreatedBy,
  getTicketPartners,
} = ticketManagementApi.endpoints;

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
  vi.stubEnv('NEXT_PUBLIC_TENANT_NAME', 'default');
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

      if (url.pathname.includes('PartnerWithoutPagination')) {
        return Response.json({
          data: [
            {
              id: 7,
              Partner_Id: 'PTR0007',
              Trade_Name: 'CloudBridge Partners',
              Legal_Name: 'CloudBridge Technologies Pvt Ltd',
              Primary_Email: 'desk@cloudbridge.io',
              Primary_Phone: '+91-9000011111',
              City: 'Bengaluru',
              Country: 'India',
            },
          ],
        });
      }
      if (url.pathname.includes('Filter')) {
        return Response.json({
          count: 24,
          page: 1,
          results: [{ id: 12, TicketManagement_Id: 'TKM000000012' }],
        });
      }
      if (url.pathname.includes('CRUD')) {
        return Response.json({
          id: 12,
          TicketManagement_Id: 'TKM000000012',
          Priority: 'P1-High',
          Ticket_Description: 'Test description',
        });
      }
      return Response.json({
        count: 1,
        next: null,
        previous: null,
        results: [{ id: 12, TicketManagement_Id: 'TKM000000012' }],
      });
    })
  );
});

afterEach(() => {
  store.dispatch(baseApi.util.resetApiState());
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('dispatches all TicketManagement CRUD, List, Search, and POST Filter endpoints cleanly', async () => {
  // 1A. Create (with File without File_Name stripped automatically, TicketManagement_Id stripped, and Backup_Assigned_To kept as integer User ID)
  await store
    .dispatch(
      createTicketManagement.initiate({
        Organization_Id: 1,
        Priority: 'P1-High',
        Ticket_Description: 'Clicking Download PDF returns 500 error',
        Backup_Assigned_To: 8,
        File: 'only-file-no-name',
        TicketManagement_Id: 'TKM000000999',
      } as any)
    )
    .unwrap();

  await store
    .dispatch(
      createTicketManagement.initiate({
        Organization_Id: 1,
        Priority: 'P0-Critical',
        Ticket_Description: 'With attachment',
        File: 'data:image/png;base64,QUJDREVGRw==',
        File_Name: 'screenshot.png',
      })
    )
    .unwrap();

  // 1B. Get single
  const single = await store
    .dispatch(getTicketManagementById.initiate(12, { subscribe: false }))
    .unwrap();
  expect(single.TicketManagement_Id).toBe('TKM000000012');

  // 1C. PUT and PATCH
  await store
    .dispatch(
      updateTicketManagement.initiate({
        id: 12,
        Ticket_Status: 'In Progress',
        Priority: 'P0-Critical',
        File: 'data:image/png;base64,WFla',
        File_Name: 'fix.png',
      })
    )
    .unwrap();

  await store
    .dispatch(
      patchTicketManagement.initiate({
        id: 12,
        Ticket_Status: 'Resolved',
        Updated_By: 2,
      })
    )
    .unwrap();

  // 1D. DELETE
  await store.dispatch(deleteTicketManagement.initiate(12)).unwrap();

  // 2. List APIs
  await store
    .dispatch(
      getTicketManagementAssignedToList.initiate(
        { Assigned_To: 5, page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Created_By: 1, page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();

  // 3. Search APIs
  await store
    .dispatch(
      searchTicketManagementAssignedTo.initiate(
        { Assigned_To: 5, search: 'Billing', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementCreatedBy.initiate(
        { Created_By: 1, search: 'TKM000000012', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();

  // 4. Filter APIs (POST)
  const f1 = await store
    .dispatch(
      filterTicketManagementAssignedTo.initiate(
        {
          page: 1,
          Assigned_To: 5,
          TicketManagement_Id: 'TKM',
          Related_Module: 'Billing',
          Name: 'Acme',
          Ticket_Status: 'In Progress',
          Priority: 'P1-High',
        },
        { subscribe: false }
      )
    )
    .unwrap();
  expect(f1.count).toBe(24);

  await store
    .dispatch(
      filterTicketManagementCreatedBy.initiate(
        {
          page: 1,
          Created_By: 1,
          TicketManagement_Id: 'TKM',
          Related_Module: 'Billing',
          Name: 'Acme',
          Ticket_Status: 'New',
          Priority: 'P0-Critical',
        },
        { subscribe: false }
      )
    )
    .unwrap();

  expect(requests).toEqual([
    {
      path: 'TicketManagementCRUD/',
      method: 'POST',
      body: {
        Organization_Id: 1,
        Priority: 'P1-High',
        Ticket_Description: 'Clicking Download PDF returns 500 error',
        Backup_Assigned_To: 8,
      },
    },
    {
      path: 'TicketManagementCRUD/',
      method: 'POST',
      body: {
        Organization_Id: 1,
        Priority: 'P0-Critical',
        Ticket_Description: 'With attachment',
        File: 'QUJDREVGRw==',
        File_Name: 'screenshot.png',
      },
    },
    {
      path: 'TicketManagementCRUD/?id=12',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCRUD/',
      method: 'PUT',
      body: {
        id: 12,
        Ticket_Status: 'In Progress',
        Priority: 'P0-Critical',
        File: 'WFla',
        File_Name: 'fix.png',
      },
    },
    {
      path: 'TicketManagementCRUD/',
      method: 'PATCH',
      body: {
        id: 12,
        Ticket_Status: 'Resolved',
        Updated_By: 2,
      },
    },
    {
      path: 'TicketManagementCRUD/?id=12',
      method: 'DELETE',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToList/?Assigned_To=5&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Created_By=1&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToSearch/?Assigned_To=5&search=Billing&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedBySearch/?Created_By=1&search=TKM000000012&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToFilter/',
      method: 'POST',
      body: {
        page: 1,
        Assigned_To: 5,
        TicketManagement_Id: 'TKM',
        Related_Module: 'Billing',
        Name: 'Acme',
        Ticket_Status: 'In Progress',
        Priority: 'P1-High',
      },
    },
    {
      path: 'TicketManagementCreatedByFilter/',
      method: 'POST',
      body: {
        page: 1,
        Created_By: 1,
        TicketManagement_Id: 'TKM',
        Related_Module: 'Billing',
        Name: 'Acme',
        Ticket_Status: 'New',
        Priority: 'P0-Critical',
      },
    },
  ]);
});

it('extracts DRF error messages cleanly and hides raw Django tracebacks or HTML 500 pages', () => {
  expect(
    extractTicketApiError({ data: { Priority: ['This field is required.'] } })
  ).toBe('Priority: This field is required.');
  expect(
    extractTicketApiError({ data: { message: 'Ticket not found' } })
  ).toBe('Ticket not found');
  expect(
    extractTicketApiError(
      {
        status: 'PARSING_ERROR',
        originalStatus: 500,
        data: 'ProgrammingError at /pegatto_superadmin/superadmin/TicketManagementCreatedByList/\noperator does not exist: character varying = integer\nTraceback (most recent call last): ...',
        error: 'SyntaxError: Unexpected token P in JSON',
      },
      'Failed to load support tickets'
    )
  ).toBe('Failed to load support tickets (HTTP 500). Please try again.');
  expect(
    extractTicketApiError(
      {
        status: 500,
        data: '<!DOCTYPE html><html><body>Server Error</body></html>',
      },
      'Failed to load support tickets'
    )
  ).toBe('Failed to load support tickets (HTTP 500). Please try again.');
});

it('resolves backend relative media URLs and extracts filenames', () => {
  expect(resolveTicketFileUrl('/media/screenshot.png')).toBe(
    'http://localhost:8000/media/screenshot.png'
  );
  expect(resolveTicketFileUrl('https://cdn.example.com/bug.pdf')).toBe(
    'https://cdn.example.com/bug.pdf'
  );
  expect(resolveTicketFileUrl(null)).toBeNull();
  expect(extractTicketFileName('/media/bug%20report.png')).toBe('bug report.png');
  expect(extractTicketFileName('/media/a.png', 'custom.png')).toBe('custom.png');
});

it('fetches and normalizes partner lookup list from partner/PartnerWithoutPagination/', async () => {
  const partners = await store
    .dispatch(getTicketPartners.initiate(undefined, { subscribe: false }))
    .unwrap();
  expect(partners).toEqual([
    {
      id: 7,
      name: 'CloudBridge Partners',
      email: 'desk@cloudbridge.io',
      phone: '+91-9000011111',
      location: 'Bengaluru',
    },
  ]);
});

it('dispatches PATCH for ticket assignment and escalation without Backup_Assigned_To_id', async () => {
  await store
    .dispatch(
      patchTicketManagement.initiate({
        id: 12,
        Assigned_To: 9,
        Assigned_Person: 'Priya S',
        Backup_Assigned_To: 14,
        Team: 'L2 Technical',
        Ticket_Level: 'L2',
        Priority: 'P0-Critical',
        Updated_By: 3,
      })
    )
    .unwrap();

  expect(requests).toEqual([
    {
      path: 'TicketManagementCRUD/',
      method: 'PATCH',
      body: {
        id: 12,
        Assigned_To: 9,
        Assigned_Person: 'Priya S',
        Backup_Assigned_To: 14,
        Team: 'L2 Technical',
        Ticket_Level: 'L2',
        Priority: 'P0-Critical',
        Updated_By: 3,
      },
    },
  ]);
});

it('dispatches TicketManagementCreatedByList with Type_Name and tab=my_tickets across Customer, Partner, and Central menus', async () => {
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Customer', page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Customer', tab: 'my_tickets', page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Partner', page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Partner', tab: 'my_tickets', page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { tab: 'my_tickets', page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();

  expect(requests).toEqual([
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Customer&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Customer&tab=my_tickets&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Partner&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Partner&tab=my_tickets&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?tab=my_tickets&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
  ]);
});

it('dispatches TicketManagementAssignedToList with Type_Name across Customer, Partner, and Central menus', async () => {
  await store
    .dispatch(
      getTicketManagementAssignedToList.initiate(
        { Assigned_To: 5, Type_Name: 'Customer', page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementAssignedToList.initiate(
        { Assigned_To: 5, Type_Name: 'Partner', page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementAssignedToList.initiate(
        { Assigned_To: 5, page: 1, page_size: 10 },
        { subscribe: false }
      )
    )
    .unwrap();

  expect(requests).toEqual([
    {
      path: 'TicketManagementAssignedToList/?Assigned_To=5&Type_Name=Customer&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToList/?Assigned_To=5&Type_Name=Partner&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToList/?Assigned_To=5&page=1&page_size=10',
      method: 'GET',
      body: undefined,
    },
  ]);
});

it('dispatches exact Central Ticket Management List, Search, and POST Filter contracts without Type_Name', async () => {
  await store
    .dispatch(getTicketManagementCreatedByList.initiate({ tab: 'all', page: 1 }, { subscribe: false }))
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate({ tab: 'my_assignments', page: 1 }, { subscribe: false })
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate({ tab: 'my_tickets', page: 1 }, { subscribe: false })
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementCreatedBy.initiate({ tab: 'all', search: 'invoice', page: 1 }, { subscribe: false })
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementAssignedTo.initiate(
        { tab: 'my_assignments', search: 'invoice', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementCreatedBy.initiate(
        { tab: 'my_tickets', search: 'invoice', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementCreatedBy.initiate(
        {
          tab: 'all',
          Product_Id: 11,
          Category: 'Technical Issue',
          Priority: 'P1-High',
          Ticket_Status: 'Open',
          Assigned_To: 2,
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementAssignedTo.initiate(
        {
          tab: 'my_assignments',
          Product_Id: 11,
          Category: 'Technical Issue',
          Priority: 'P1-High',
          Ticket_Status: 'Open',
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementCreatedBy.initiate(
        {
          tab: 'my_tickets',
          Product_Id: 11,
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();

  expect(requests).toEqual([
    { path: 'TicketManagementCreatedByList/?tab=all&page=1', method: 'GET', body: undefined },
    {
      path: 'TicketManagementCreatedByList/?tab=my_assignments&page=1',
      method: 'GET',
      body: undefined,
    },
    { path: 'TicketManagementCreatedByList/?tab=my_tickets&page=1', method: 'GET', body: undefined },
    {
      path: 'TicketManagementCreatedBySearch/?tab=all&search=invoice&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToSearch/?tab=my_assignments&search=invoice&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedBySearch/?tab=my_tickets&search=invoice&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByFilter/',
      method: 'POST',
      body: {
        tab: 'all',
        Product_Id: 11,
        Category: 'Technical Issue',
        Priority: 'P1-High',
        Ticket_Status: 'Open',
        Assigned_To: 2,
        page: 1,
      },
    },
    {
      path: 'TicketManagementAssignedToFilter/',
      method: 'POST',
      body: {
        tab: 'my_assignments',
        Product_Id: 11,
        Category: 'Technical Issue',
        Priority: 'P1-High',
        Ticket_Status: 'Open',
        page: 1,
      },
    },
    {
      path: 'TicketManagementCreatedByFilter/',
      method: 'POST',
      body: {
        tab: 'my_tickets',
        Product_Id: 11,
        page: 1,
      },
    },
  ]);
});

it('dispatches exact Customer Support List, Search, and POST Filter contracts with Type_Name=Customer', async () => {
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Customer', tab: 'all', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Customer', tab: 'my_tickets', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Customer', tab: 'assigned_to_me', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementCreatedBy.initiate(
        { Type_Name: 'Customer', tab: 'all', search: 'invoice', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementCreatedBy.initiate(
        { Type_Name: 'Customer', tab: 'my_tickets', search: 'invoice', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementAssignedTo.initiate(
        { Type_Name: 'Customer', tab: 'assigned_to_me', search: 'invoice', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementCreatedBy.initiate(
        {
          Type_Name: 'Customer',
          tab: 'all',
          Product_Id: 11,
          Category: 'Technical Issue',
          Priority: 'P1-High',
          Ticket_Status: 'Open',
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementCreatedBy.initiate(
        {
          Type_Name: 'Customer',
          tab: 'my_tickets',
          Product_Id: 11,
          Category: 'Technical Issue',
          Priority: 'P1-High',
          Ticket_Status: 'Open',
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementAssignedTo.initiate(
        {
          Type_Name: 'Customer',
          tab: 'assigned_to_me',
          Product_Id: 11,
          Category: 'Technical Issue',
          Priority: 'P1-High',
          Ticket_Status: 'Open',
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();

  expect(requests).toEqual([
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Customer&tab=all&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Customer&tab=my_tickets&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Customer&tab=assigned_to_me&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedBySearch/?Type_Name=Customer&tab=all&search=invoice&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedBySearch/?Type_Name=Customer&tab=my_tickets&search=invoice&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToSearch/?Type_Name=Customer&tab=assigned_to_me&search=invoice&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByFilter/',
      method: 'POST',
      body: {
        Type_Name: 'Customer',
        tab: 'all',
        Product_Id: 11,
        Category: 'Technical Issue',
        Priority: 'P1-High',
        Ticket_Status: 'Open',
        page: 1,
      },
    },
    {
      path: 'TicketManagementCreatedByFilter/',
      method: 'POST',
      body: {
        Type_Name: 'Customer',
        tab: 'my_tickets',
        Product_Id: 11,
        Category: 'Technical Issue',
        Priority: 'P1-High',
        Ticket_Status: 'Open',
        page: 1,
      },
    },
    {
      path: 'TicketManagementAssignedToFilter/',
      method: 'POST',
      body: {
        Type_Name: 'Customer',
        tab: 'assigned_to_me',
        Product_Id: 11,
        Category: 'Technical Issue',
        Priority: 'P1-High',
        Ticket_Status: 'Open',
        page: 1,
      },
    },
  ]);
});

it('dispatches exact Partner Support List, Search, and POST Filter contracts with Type_Name=Partner', async () => {
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Partner', tab: 'all', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Partner', tab: 'my_tickets', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Type_Name: 'Partner', tab: 'assigned_to_me', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementCreatedBy.initiate(
        { Type_Name: 'Partner', tab: 'all', search: 'commission', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementCreatedBy.initiate(
        { Type_Name: 'Partner', tab: 'my_tickets', search: 'commission', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementAssignedTo.initiate(
        { Type_Name: 'Partner', tab: 'assigned_to_me', search: 'commission', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementCreatedBy.initiate(
        {
          Type_Name: 'Partner',
          tab: 'all',
          Product_Id: 11,
          Category: 'Billing',
          Priority: 'P2-Medium',
          Ticket_Status: 'Open',
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementCreatedBy.initiate(
        {
          Type_Name: 'Partner',
          tab: 'my_tickets',
          Product_Id: 11,
          Category: 'Billing',
          Priority: 'P2-Medium',
          Ticket_Status: 'Open',
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementAssignedTo.initiate(
        {
          Type_Name: 'Partner',
          tab: 'assigned_to_me',
          Product_Id: 11,
          Category: 'Billing',
          Priority: 'P2-Medium',
          Ticket_Status: 'Open',
          page: 1,
        },
        { subscribe: false }
      )
    )
    .unwrap();

  expect(requests).toEqual([
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Partner&tab=all&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Partner&tab=my_tickets&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Type_Name=Partner&tab=assigned_to_me&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedBySearch/?Type_Name=Partner&tab=all&search=commission&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedBySearch/?Type_Name=Partner&tab=my_tickets&search=commission&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToSearch/?Type_Name=Partner&tab=assigned_to_me&search=commission&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByFilter/',
      method: 'POST',
      body: {
        Type_Name: 'Partner',
        tab: 'all',
        Product_Id: 11,
        Category: 'Billing',
        Priority: 'P2-Medium',
        Ticket_Status: 'Open',
        page: 1,
      },
    },
    {
      path: 'TicketManagementCreatedByFilter/',
      method: 'POST',
      body: {
        Type_Name: 'Partner',
        tab: 'my_tickets',
        Product_Id: 11,
        Category: 'Billing',
        Priority: 'P2-Medium',
        Ticket_Status: 'Open',
        page: 1,
      },
    },
    {
      path: 'TicketManagementAssignedToFilter/',
      method: 'POST',
      body: {
        Type_Name: 'Partner',
        tab: 'assigned_to_me',
        Product_Id: 11,
        Category: 'Billing',
        Priority: 'P2-Medium',
        Ticket_Status: 'Open',
        page: 1,
      },
    },
  ]);
});

it('passes Created_By on Central my_tickets and Assigned_To on Central my_assignments across List, Search, and Filter', async () => {
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Created_By: 5, tab: 'my_tickets', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      getTicketManagementCreatedByList.initiate(
        { Assigned_To: 5, tab: 'my_assignments', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementCreatedBy.initiate(
        { Created_By: 5, tab: 'my_tickets', search: 'invoice', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      searchTicketManagementAssignedTo.initiate(
        { Assigned_To: 5, tab: 'my_assignments', search: 'invoice', page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementCreatedBy.initiate(
        { Created_By: 5, tab: 'my_tickets', Product_Id: 11, page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();
  await store
    .dispatch(
      filterTicketManagementAssignedTo.initiate(
        { Assigned_To: 5, tab: 'my_assignments', Product_Id: 11, page: 1 },
        { subscribe: false }
      )
    )
    .unwrap();

  expect(requests).toEqual([
    {
      path: 'TicketManagementCreatedByList/?Created_By=5&tab=my_tickets&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByList/?Assigned_To=5&tab=my_assignments&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedBySearch/?Created_By=5&tab=my_tickets&search=invoice&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementAssignedToSearch/?Assigned_To=5&tab=my_assignments&search=invoice&page=1',
      method: 'GET',
      body: undefined,
    },
    {
      path: 'TicketManagementCreatedByFilter/',
      method: 'POST',
      body: { Created_By: 5, tab: 'my_tickets', Product_Id: 11, page: 1 },
    },
    {
      path: 'TicketManagementAssignedToFilter/',
      method: 'POST',
      body: { Assigned_To: 5, tab: 'my_assignments', Product_Id: 11, page: 1 },
    },
  ]);
});
