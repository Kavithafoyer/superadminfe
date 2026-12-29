'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Key,
  CheckCircle2,
  Clock,
  Ban,
  Plus,
  Search,
  Download,
  Edit2,
  Calendar,
  Layers,
  AlertCircle,
  Trash2,
  RefreshCw,
  Loader2,
  Copy,
  Check,
  X,
  Shield,
  Users,
  CheckCircle,
  Sliders,
  ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  useGetLicenseMasterKPIQuery,
  useGetLicenseMasterPaginatedQuery,
  useSearchLicenseMasterQuery,
  useCreateLicenseMasterMutation,
  useUpdateLicenseMasterMutation,
  useDeleteLicenseMasterMutation,
  useExportLicenseMasterQuery,
  useLazyExportLicenseMasterQuery,
  downloadLicenseMasterExportCsv,
  useGetLicenseEntitlementPaginatedQuery,
  useSearchLicenseEntitlementQuery,
  useCreateLicenseEntitlementMutation,
  useUpdateLicenseEntitlementMutation,
  useDeleteLicenseEntitlementMutation,
  useGetLicenseLookupsQuery,
  useGetProductPlanEditionsQuery,
  useGetCustomerProductsQuery,
  useLicenseActionMutation,
  useGetLicenseUsageComplianceQuery,
  useGetLicenseAssignmentsPaginatedQuery,
  useCreateLicenseAssignmentMutation,
  useDeleteLicenseAssignmentMutation,
  useGetLicenseRenewalsPaginatedQuery,
  useGetPlanAddonsModulesFeaturesQuery,
  useGetLicenseCrmUsersQuery,
  LicenseMasterRecord,
  LicenseEntitlementRecord,
  LicenseUsageComplianceRow,
  LicenseAssignmentRecord,
  CreateLicenseMasterPayload,
  UpdateLicenseMasterPayload,
  CreateLicenseEntitlementPayload,
  LicenseStatus,
  EntitlementType,
  QtyLimitType,
  NestedEntitlementPayload,
} from '@/service/api/licenseEntitlementsApi';
import {
  useGetProductDropdownQuery,
  useGetAccountFullListQuery,
} from '@/service/api/superAdminService';

// Re-export types for backward compatibility
export type { LicenseItem, LicenseMasterRecord, LicenseEntitlementRecord } from '@/service/api/licenseEntitlementsApi';

export function LicenseEntitlementsScreen() {
  const router = useRouter();

  // Active top tab
  const [activeTab, setActiveTab] = useState<'licenses' | 'entitlements' | 'assignments' | 'compliance' | 'renewals'>('licenses');

  // Filters for Licenses Tab (Tab 1)
  const [filterProduct, setFilterProduct] = useState('All Products');
  const [filterStatus, setFilterStatus] = useState('All Status');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedLicenseSearch, setDebouncedLicenseSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Debounce License Search input (350ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedLicenseSearch(searchQuery.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Filters for Entitlements Tab (Tab 2)
  const [entitlementSearch, setEntitlementSearch] = useState('');
  const [debouncedEntitlementSearch, setDebouncedEntitlementSearch] = useState('');
  const [entitlementTypeFilter, setEntitlementTypeFilter] = useState('All');

  // Debounce Entitlement Search input (350ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedEntitlementSearch(entitlementSearch.trim());
    }, 350);
    return () => clearTimeout(handler);
  }, [entitlementSearch]);

  // Filters for Assignments Tab (Tab 3)
  const [assignmentSearch, setAssignmentSearch] = useState('');

  // Selected License for Side Details (Tab 1)
  const [selectedLicenseKey, setSelectedLicenseKey] = useState<string | null>(null);

  // Tab 1 Right Panel Mode: 'create' vs 'view' ('overview' | 'edit')
  const [isCreateLicenseMode, setIsCreateLicenseMode] = useState(false);
  const [createLicenseStep, setCreateLicenseStep] = useState<1 | 2 | 3>(1);
  const [draftSeatAllocations, setDraftSeatAllocations] = useState<
    Array<{
      Assigned_User_Id?: number | null;
      Assignee_Name: string;
      Assignee_Email: string;
      Role_Name: string;
      Seats_Allocated: number;
    }>
  >([]);
  const [draftSeatInput, setDraftSeatInput] = useState<{
    Assigned_User_Id: number | null;
    Assignee_Name: string;
    Assignee_Email: string;
    Role_Name: string;
    Seats_Allocated: number;
  }>({
    Assigned_User_Id: null,
    Assignee_Name: '',
    Assignee_Email: '',
    Role_Name: 'Standard User',
    Seats_Allocated: 1,
  });
  const [licenseRightTab, setLicenseRightTab] = useState<'overview' | 'edit'>('overview');
  const [editLicenseStep, setEditLicenseStep] = useState<1 | 2 | 3>(1);
  const [editLicenseEntitlements, setEditLicenseEntitlements] = useState<NestedEntitlementPayload[]>([]);
  const [editDraftSeats, setEditDraftSeats] = useState<
    Array<{ Assignee_Name: string; Assignee_Email: string; Role_Name: string; Seats_Allocated: number }>
  >([]);
  const [editDraftSeatInput, setEditDraftSeatInput] = useState({
    Assignee_Name: '',
    Assignee_Email: '',
    Role_Name: 'Standard User',
    Seats_Allocated: 1,
  });
  const [editEntitlementInputName, setEditEntitlementInputName] = useState('');
  const [editEntitlementInputType, setEditEntitlementInputType] = useState<EntitlementType>('Feature');
  const [editEntitlementInputLimit, setEditEntitlementInputLimit] = useState<QtyLimitType>('Included');
  const [editEntitlementInputLimitValue, setEditEntitlementInputLimitValue] = useState<number>(100);
  const [editEntitlementInputUnit, setEditEntitlementInputUnit] = useState<string>('Users');
  const [editEntitlementInputStatus, setEditEntitlementInputStatus] = useState<'Enabled' | 'Disabled' | 'Suspended'>('Enabled');
  const [editEntitlementInputScope, setEditEntitlementInputScope] = useState<string>('');
  const [editEntitlementInputDesc, setEditEntitlementInputDesc] = useState<string>('');

  // Tab 2 Right Panel Mode: 'create' vs 'edit'
  const [isCreateEntitlementMode, setIsCreateEntitlementMode] = useState(false);
  const [selectedEntitlementId, setSelectedEntitlementId] = useState<string | number | null>(null);

  // Inline "Add Entitlement to License" state inside overview
  const [isAddingInlineEntitlement, setIsAddingInlineEntitlement] = useState(false);
  const [inlineEntitlementName, setInlineEntitlementName] = useState('');
  const [inlineEntitlementType, setInlineEntitlementType] = useState<EntitlementType>('Feature');
  const [inlineEntitlementLimit, setInlineEntitlementLimit] = useState<QtyLimitType>('Included');
  const [inlineLimitValue, setInlineLimitValue] = useState<number>(100);
  const [inlineUnit, setInlineUnit] = useState('Users');

  // Copied state indicator
  const [copiedKey, setCopiedKey] = useState(false);

  // Delete Confirmation State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ type: 'license' | 'entitlement'; id: string | number; name: string } | null>(null);

  // Side Panel Mode for Tab 3 (Tenant Seat Allocation)
  const [isSeatPanelOpen, setIsSeatPanelOpen] = useState(false);
  const [seatPanelMode, setSeatPanelMode] = useState<'assign' | 'adjust'>('assign');
  const [editingAssignment, setEditingAssignment] = useState<LicenseMasterRecord | null>(null);
  const [manageSeatsCount, setManageSeatsCount] = useState<number>(50);

  // Assign User Seat Form (LicenseAssignmentCRUD)
  const [assignSeatForm, setAssignSeatForm] = useState<{
    License_Id: number | string;
    License_Key: string;
    Assignee_Name: string;
    Assignee_Email: string;
    Role_Name: string;
    Seats_Allocated: number;
  }>({
    License_Id: '',
    License_Key: '',
    Assignee_Name: '',
    Assignee_Email: '',
    Role_Name: 'Standard User',
    Seats_Allocated: 1,
  });

  // Extend / Renew License Modal (LicenseActionAPI action="extend")
  const [extendTarget, setExtendTarget] = useState<{
    id: number | string;
    licenseKey: string;
    customerTenant: string;
    validTo: string;
  } | null>(null);
  const [extendDays, setExtendDays] = useState<number>(365);
  const [extendNotes, setExtendNotes] = useState<string>('');
  const [renewalQueueFilter, setRenewalQueueFilter] = useState<'all' | 'expiring_30' | 'auto_renew' | 'manual'>('all');
  const [complianceFilter, setComplianceFilter] = useState<'alerts' | 'all'>('alerts');

  // Form States - Create License
  const [newLicenseForm, setNewLicenseForm] = useState<CreateLicenseMasterPayload>({
    Customer_Id: '',
    Product_Id: '',
    Plan_Id: '',
    ProductEdition_id: '',
    Subscription_Id: 1,
    License_Type: 'Subscription',
    Entitled_Users: 50,
    Assigned_Users: 0,
    Valid_From: new Date().toISOString().split('T')[0],
    Valid_To: new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
    Activated_On: new Date().toISOString().split('T')[0],
    Status: 'Active',
    Auto_Renew: true,
    Notes: 'Enterprise license provisioned via SuperAdmin.',
    entitlements: [],
  });

  // Form States - Edit License
  const [editingLicense, setEditingLicense] = useState<UpdateLicenseMasterPayload | null>(null);

  // Form States - Create / Edit Entitlement Catalog (Tab 2)
  const [entitlementCatalogForm, setEntitlementCatalogForm] = useState<CreateLicenseEntitlementPayload>({
    License_Id: 1,
    Entitlement_Name: '',
    Entitlement_Type: 'Feature',
    Qty_Limit: 'Included',
    Limit_Value: 100,
    Unit: 'Users',
    Status: 'Enabled',
    Scope: '',
    Description: '',
    Is_Active: true,
  });

  // Custom Entitlement builder input in create form
  const [newEntitlementInputName, setNewEntitlementInputName] = useState('');
  const [newEntitlementInputType, setNewEntitlementInputType] = useState<EntitlementType>('Feature');
  const [newEntitlementInputLimit, setNewEntitlementInputLimit] = useState<QtyLimitType>('Included');
  const [newEntitlementInputLimitValue, setNewEntitlementInputLimitValue] = useState<number>(100);
  const [newEntitlementInputUnit, setNewEntitlementInputUnit] = useState<string>('Users');
  const [newEntitlementInputStatus, setNewEntitlementInputStatus] = useState<'Enabled' | 'Disabled' | 'Suspended'>('Enabled');
  const [newEntitlementInputScope, setNewEntitlementInputScope] = useState<string>('');
  const [newEntitlementInputDesc, setNewEntitlementInputDesc] = useState<string>('');

  // Dropdowns from backend
  const { data: productDropdownList = [] } = useGetProductDropdownQuery();
  const { data: accountList = [] } = useGetAccountFullListQuery();
  const {
    data: crmUsersList = [],
    isLoading: isCrmUsersLoading,
    isError: isCrmUsersError,
    refetch: refetchCrmUsers,
  } = useGetLicenseCrmUsersQuery(undefined, {
    skip: !isCreateLicenseMode && licenseRightTab !== 'edit',
  });
  const {
    currentData: createPlanItems,
    isLoading: isCreatePlanItemsLoading,
    isFetching: isCreatePlanItemsFetching,
    isError: isCreatePlanItemsError,
    refetch: refetchCreatePlanItems,
  } = useGetPlanAddonsModulesFeaturesQuery(
    isCreateLicenseMode && newLicenseForm.Plan_Id ? { plan_id: Number(newLicenseForm.Plan_Id) } : skipToken,
    { refetchOnMountOrArgChange: true }
  );
  const {
    currentData: editPlanItems,
    isLoading: isEditPlanItemsLoading,
    isFetching: isEditPlanItemsFetching,
    isError: isEditPlanItemsError,
    refetch: refetchEditPlanItems,
  } = useGetPlanAddonsModulesFeaturesQuery(
    !isCreateLicenseMode && editingLicense?.Plan_Id ? { plan_id: Number(editingLicense.Plan_Id) } : skipToken,
    { refetchOnMountOrArgChange: true }
  );
  const { data: createCustomerProducts = [] } = useGetCustomerProductsQuery(
    isCreateLicenseMode && newLicenseForm.Customer_Id ? { Customer_Id: newLicenseForm.Customer_Id } : skipToken
  );
  const { data: editCustomerProducts = [] } = useGetCustomerProductsQuery(
    !isCreateLicenseMode && editingLicense?.Customer_Id ? { Customer_Id: editingLicense.Customer_Id } : skipToken
  );
  const { data: createPlanRes } = useGetProductPlanEditionsQuery(
    isCreateLicenseMode && newLicenseForm.Product_Id ? { Product_Id: newLicenseForm.Product_Id } : skipToken
  );
  const { data: createEditionRes } = useGetProductPlanEditionsQuery(
    isCreateLicenseMode && newLicenseForm.Product_Id && newLicenseForm.Plan_Id
      ? { Product_Id: newLicenseForm.Product_Id, Plan_Id: newLicenseForm.Plan_Id }
      : skipToken
  );
  const { data: editPlanRes } = useGetProductPlanEditionsQuery(
    !isCreateLicenseMode && editingLicense?.Product_Id ? { Product_Id: editingLicense.Product_Id } : skipToken
  );
  const { data: editEditionRes } = useGetProductPlanEditionsQuery(
    !isCreateLicenseMode && editingLicense?.Product_Id && editingLicense?.Plan_Id
      ? { Product_Id: editingLicense.Product_Id, Plan_Id: editingLicense.Plan_Id }
      : skipToken
  );

  const normalizePlanOptions = useCallback((rows: any[]) => {
    const seen = new Set<string>();
    const options: Array<{ id: number; label: string }> = [];
    for (const item of rows) {
      const id = Number(item?.id ?? (Number.isFinite(Number(item?.Plan_Id)) ? item.Plan_Id : undefined));
      if (!Number.isFinite(id) || id <= 0) continue;
      const key = String(id);
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({
        id,
        label: item?.Plan_Name || item?.plan_name || item?.Plan_Code || item?.name || `Plan #${id}`,
      });
    }
    return options;
  }, []);

  const normalizeEditionOptions = useCallback((rows: any[]) => {
    const seen = new Set<string>();
    const options: Array<{ id: number; label: string }> = [];
    for (const item of rows) {
      const rawId = item?.id ?? item?.ProductEdition_id ?? (Number.isFinite(Number(item?.Edition_Id)) ? item.Edition_Id : undefined);
      const id = Number(rawId);
      if (!Number.isFinite(id) || id <= 0) continue;
      const key = String(id);
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({
        id,
        label: item?.Edition_Name || item?.ProductEdition_Name || item?.edition_name || item?.Edition_Code || item?.name || `Edition #${id}`,
      });
    }
    return options;
  }, []);

  const createPlanLookups = useMemo(() => normalizePlanOptions(createPlanRes?.plans ?? []), [createPlanRes?.plans, normalizePlanOptions]);
  const createEditionLookups = useMemo(() => normalizeEditionOptions(createEditionRes?.editions ?? []), [createEditionRes?.editions, normalizeEditionOptions]);
  const editPlanLookups = useMemo(() => normalizePlanOptions(editPlanRes?.plans ?? []), [editPlanRes?.plans, normalizePlanOptions]);
  const editEditionLookups = useMemo(() => normalizeEditionOptions(editEditionRes?.editions ?? []), [editEditionRes?.editions, normalizeEditionOptions]);

  // KPI Statistics (GET /default/superadmin/LicenseMasterKPI/)
  const {
    data: kpiData,
    isLoading: isKpiLoading,
    refetch: refetchKpi,
  } = useGetLicenseMasterKPIQuery();

  // --------------------------------------------------------------------------
  // LICENSE MASTER DATA QUERY: SEPARATE SEARCH API vs LIST WITH PAGINATION API
  // --------------------------------------------------------------------------
  const isLicenseSearching = Boolean(debouncedLicenseSearch);
  const selectedProductObj = productDropdownList.find((p) => p.name === filterProduct);

  const licensePaginatedPayload = useMemo(() => {
    if (isLicenseSearching) return skipToken;
    return {
      page: currentPage,
      page_size: rowsPerPage,
      ...(filterStatus !== 'All Status' ? { Status: filterStatus } : {}),
      ...(selectedProductObj?.id ? { Product_Id: selectedProductObj.id } : {}),
    };
  }, [isLicenseSearching, currentPage, rowsPerPage, filterStatus, selectedProductObj]);

  const licenseSearchPayload = useMemo(() => {
    if (!isLicenseSearching) return skipToken;
    return {
      search: debouncedLicenseSearch,
      page: currentPage,
      page_size: rowsPerPage,
    };
  }, [isLicenseSearching, debouncedLicenseSearch, currentPage, rowsPerPage]);

  // List with Pagination Endpoint: GET /default/superadmin/LicenseMasterListwithPagination/?page=1&page_size=10&Status=Active
  const licensePaginatedQuery = useGetLicenseMasterPaginatedQuery(licensePaginatedPayload);

  // Dedicated Search Endpoint: GET /default/superadmin/LicenseMasterSearch/?search=...
  const licenseSearchQuery = useSearchLicenseMasterQuery(licenseSearchPayload);

  const activeLicenseQuery = isLicenseSearching ? licenseSearchQuery : licensePaginatedQuery;
  const licenseResponse = activeLicenseQuery.data;
  const isLicensesLoading = activeLicenseQuery.isLoading;
  const isLicensesFetching = activeLicenseQuery.isFetching;

  const refetchLicenses = useCallback(() => {
    if (isLicenseSearching) {
      licenseSearchQuery.refetch();
    } else {
      licensePaginatedQuery.refetch();
    }
  }, [isLicenseSearching, licenseSearchQuery, licensePaginatedQuery]);

  const licenses = useMemo(() => licenseResponse?.results ?? [], [licenseResponse?.results]);
  const totalCount = licenseResponse?.count ?? licenses.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / rowsPerPage));

  // --------------------------------------------------------------------------
  // LICENSE ENTITLEMENTS DATA QUERY: SEPARATE SEARCH API vs LIST WITH PAGINATION API
  // --------------------------------------------------------------------------
  const isEntitlementSearching = Boolean(debouncedEntitlementSearch);

  const entitlementPaginatedPayload = useMemo(() => {
    if (isEntitlementSearching) return skipToken;
    return {
      page: 1,
      page_size: 50,
      ...(entitlementTypeFilter !== 'All' ? { Entitlement_Type: entitlementTypeFilter } : {}),
    };
  }, [isEntitlementSearching, entitlementTypeFilter]);

  const entitlementSearchPayload = useMemo(() => {
    if (!isEntitlementSearching) return skipToken;
    return {
      search: debouncedEntitlementSearch,
    };
  }, [isEntitlementSearching, debouncedEntitlementSearch]);

  // List with Pagination Endpoint: GET /default/superadmin/LicenseEntitlementListwithPagination/?page=1&page_size=50
  const entitlementPaginatedQuery = useGetLicenseEntitlementPaginatedQuery(entitlementPaginatedPayload);

  // Dedicated Search Endpoint: GET /default/superadmin/LicenseEntitlementSearch/?search=...
  const entitlementSearchQuery = useSearchLicenseEntitlementQuery(entitlementSearchPayload);

  const activeEntitlementQuery = isEntitlementSearching ? entitlementSearchQuery : entitlementPaginatedQuery;
  const entitlementResponse = activeEntitlementQuery.data;
  const isEntitlementsLoading = activeEntitlementQuery.isLoading;
  const isEntitlementsFetching = activeEntitlementQuery.isFetching;

  const refetchEntitlements = useCallback(() => {
    if (isEntitlementSearching) {
      entitlementSearchQuery.refetch();
    } else {
      entitlementPaginatedQuery.refetch();
    }
  }, [isEntitlementSearching, entitlementSearchQuery, entitlementPaginatedQuery]);

  const entitlementsList = useMemo(() => entitlementResponse?.results ?? [], [entitlementResponse?.results]);

  // Mutations
  const [createLicenseMutation, { isLoading: isCreatingLicense }] = useCreateLicenseMasterMutation();
  const [updateLicenseMutation, { isLoading: isUpdatingLicense }] = useUpdateLicenseMasterMutation();
  const [deleteLicenseMutation, { isLoading: isDeletingLicense }] = useDeleteLicenseMasterMutation();
  const [createEntitlementMutation, { isLoading: isCreatingEntitlement }] = useCreateLicenseEntitlementMutation();
  const [updateEntitlementMutation, { isLoading: isUpdatingEntitlement }] = useUpdateLicenseEntitlementMutation();
  const [deleteEntitlementMutation, { isLoading: isDeletingEntitlement }] = useDeleteLicenseEntitlementMutation();
  const [licenseActionMutation, { isLoading: isRunningLicenseAction }] = useLicenseActionMutation();
  const [createAssignmentMutation, { isLoading: isCreatingAssignment }] = useCreateLicenseAssignmentMutation();
  const [deleteAssignmentMutation] = useDeleteLicenseAssignmentMutation();

  // Live Lookups, Compliance, Assignments & Renewals Queries
  const { data: licenseLookups } = useGetLicenseLookupsQuery();
  const { data: usageComplianceData, refetch: refetchCompliance } = useGetLicenseUsageComplianceQuery();
  const { data: seatAssignmentsData, refetch: refetchAssignments } = useGetLicenseAssignmentsPaginatedQuery({
    page: 1,
    page_size: 50,
    ...(assignmentSearch.trim() ? { search: assignmentSearch.trim() } : {}),
  });
  const { data: renewalHistoryData, refetch: refetchRenewals } = useGetLicenseRenewalsPaginatedQuery({
    page: 1,
    page_size: 50,
  });

  // Export Hooks & State (GET /default/superadmin/LicenseMasterExport/?Status=Active)
  const [triggerExportLicenses, { isFetching: isExportingQuery }] = useLazyExportLicenseMasterQuery();
  const [isExportingDirect, setIsExportingDirect] = useState(false);
  const isExporting = isExportingQuery || isExportingDirect;

  // Active Selected License for Side Panel (only when user clicks a row)
  const selectedLicense = useMemo(() => {
    if (selectedLicenseKey) {
      const found = licenses.find(
        (l) => l.License_Key === selectedLicenseKey || l.License_Id === selectedLicenseKey || String(l.id) === selectedLicenseKey
      );
      if (found) return found;
    }
    return null;
  }, [licenses, selectedLicenseKey]);
  const isLicensePanelOpen = isCreateLicenseMode || selectedLicense !== null;

  // Sync selected license to edit form
  useEffect(() => {
    if (selectedLicense && !isCreateLicenseMode) {
      setEditingLicense({
        License_Key: selectedLicense.License_Key,
        id: selectedLicense.id,
        Customer_Id: selectedLicense.Customer_Id,
        Product_Id: selectedLicense.Product_Id,
        Plan_Id: selectedLicense.Plan_Id ?? '',
        ProductEdition_id: selectedLicense.ProductEdition_id ?? selectedLicense.Edition_Id ?? '',
        License_Type: selectedLicense.License_Type || 'Subscription',
        Entitled_Users: selectedLicense.Entitled_Users ?? 50,
        Valid_From: selectedLicense.Valid_From || '',
        Valid_To: selectedLicense.Valid_To || '',
        Status: selectedLicense.Status || 'Active',
        Auto_Renew: selectedLicense.Auto_Renew ?? true,
        Notes: selectedLicense.Notes || '',
        Updated_By: 1,
      });
      setEditLicenseStep(1);
      setEditDraftSeats([]);
      setEditLicenseEntitlements(
        (selectedLicense.entitlements || []).map((ent: any) => ({
          id: ent.id,
          Entitlement_Name: ent.Entitlement_Name,
          Entitlement_Type: ent.Entitlement_Type || 'Feature',
          Qty_Limit: ent.Qty_Limit || 'Included',
          Limit_Value: ent.Limit_Value ?? null,
          Unit: ent.Unit || '',
          Status: ent.Status || 'Enabled',
          Scope: ent.Scope || '',
          Description: ent.Description || '',
          Is_Active: ent.Is_Active ?? true,
        }))
      );
    }
  }, [selectedLicense, isCreateLicenseMode]);

  // Sync selected entitlement for Tab 2
  const selectedEntitlement = useMemo(() => {
    if (selectedEntitlementId) {
      const found = entitlementsList.find(
        (e) => String(e.id || e.Entitlement_Id) === String(selectedEntitlementId)
      );
      if (found) return found;
    }
    return entitlementsList[0] || null;
  }, [entitlementsList, selectedEntitlementId]);

  useEffect(() => {
    if (selectedEntitlement && !isCreateEntitlementMode) {
      setEntitlementCatalogForm({
        id: selectedEntitlement.id,
        Entitlement_Id: selectedEntitlement.Entitlement_Id,
        License_Id: selectedEntitlement.License_Id || 1,
        Entitlement_Name: selectedEntitlement.Entitlement_Name || '',
        Entitlement_Type: selectedEntitlement.Entitlement_Type || 'Feature',
        Qty_Limit: selectedEntitlement.Qty_Limit || 'Included',
        Limit_Value: selectedEntitlement.Limit_Value ?? 100,
        Unit: selectedEntitlement.Unit || 'Users',
        Status: selectedEntitlement.Status || 'Enabled',
        Scope: selectedEntitlement.Scope || '',
        Description: selectedEntitlement.Description || '',
        Is_Active: selectedEntitlement.Is_Active ?? true,
      });
    }
  }, [selectedEntitlement, isCreateEntitlementMode]);

  // Assignments aggregated from LicenseUsageComplianceAPI (all licenses) with fallback to current page
  const assignmentsList = useMemo(() => {
    const complianceRows: LicenseUsageComplianceRow[] = usageComplianceData?.results ?? [];
    const source = complianceRows.length > 0
      ? complianceRows.map((c) => {
          const matchingLic = licenses.find((l) => String(l.id) === String(c.id) || l.License_Key === c.License_Key);
          return {
            id: c.id,
            tenantName: c.Customer_Name || `Customer #${c.id}`,
            product: c.Product_Name || 'Pegatto CRM',
            licenseKey: c.License_Key,
            planEdition: c.Plan_Edition_Name || 'Standard',
            totalSeats: c.Entitled_Users,
            activeSeats: c.Assigned_Users,
            seatPct: c.Seat_Utilization_Pct,
            lastAssigned: c.Last_Activity || c.Valid_To || 'Recently',
            overAllocated: c.Assigned_Users > c.Entitled_Users,
            rawLicense: matchingLic || ({
              id: c.id,
              License_Id: c.License_Id,
              License_Key: c.License_Key,
              Entitled_Users: c.Entitled_Users,
              Assigned_Users: c.Assigned_Users,
              Valid_From: '',
              Valid_To: c.Valid_To || '',
              Status: (c.License_Status as LicenseStatus) || 'Active',
            } as LicenseMasterRecord),
          };
        })
      : licenses.map((lic) => {
          const entitled = Number(lic.Entitled_Users) || 0;
          const assigned = Number(lic.Assigned_Users) || 0;
          const lKey = lic.License_Key || lic.licenseKey || 'N/A';
          return {
            id: lic.id || lKey,
            tenantName: lic.customer_name || lic.Customer_Name || lic.customerTenant || `Customer #${lic.Customer_Id || '-'}`,
            product: lic.product_name || lic.Product_Name || lic.product || 'Pegatto CRM',
            licenseKey: lKey,
            planEdition: lic.edition_name || lic.Edition_Name || lic.planEdition || 'Standard',
            totalSeats: entitled,
            activeSeats: assigned,
            seatPct: entitled > 0 ? Math.round((assigned / entitled) * 1000) / 10 : 0,
            lastAssigned: lic.Valid_From || lic.Created_Date || 'Recently',
            overAllocated: assigned > entitled,
            rawLicense: lic,
          };
        });

    return source.filter((item) => {
      if (!assignmentSearch.trim()) return true;
      const q = assignmentSearch.toLowerCase();
      return (
        item.tenantName.toLowerCase().includes(q) ||
        item.product.toLowerCase().includes(q) ||
        item.licenseKey.toLowerCase().includes(q)
      );
    });
  }, [usageComplianceData?.results, licenses, assignmentSearch]);

  const userSeatAssignments: LicenseAssignmentRecord[] = useMemo(
    () => seatAssignmentsData?.results ?? [],
    [seatAssignmentsData?.results]
  );

  // Compliance & Audits powered by LicenseUsageComplianceAPI
  const complianceRowsAll: LicenseUsageComplianceRow[] = useMemo(
    () => usageComplianceData?.results ?? [],
    [usageComplianceData?.results]
  );

  const complianceAlertsList = useMemo(() => {
    const alerts: Array<{
      id: string;
      licenseId: number | string;
      severity: 'Critical' | 'Warning' | 'Info';
      tenantName: string;
      licenseKey: string;
      issue: string;
      details: string;
      status: string;
      licenseStatus: string;
      seatPct: number;
      limitBreaches: number;
      validTo: string;
    }> = [];

    if (complianceRowsAll.length > 0) {
      complianceRowsAll.forEach((row) => {
        if (complianceFilter === 'alerts' && row.Compliance_Status === 'Compliant') return;
        const severity: 'Critical' | 'Warning' | 'Info' =
          row.Compliance_Status === 'Non-Compliant' || row.Compliance_Status === 'Over Limit'
            ? 'Critical'
            : row.Compliance_Status === 'Attention Required'
            ? 'Warning'
            : 'Info';
        const issue =
          row.Compliance_Status === 'Over Limit'
            ? `Quota / Limit Breach (${row.Assigned_Users}/${row.Entitled_Users} seats, ${row.Limit_Breaches} entitlement breaches)`
            : row.Compliance_Status === 'Non-Compliant'
            ? `License ${row.License_Status}`
            : row.Compliance_Status === 'Attention Required'
            ? row.Days_To_Expiry !== null && row.Days_To_Expiry <= 30
              ? `Expiring in ${row.Days_To_Expiry} days`
              : `High Seat Utilization (${row.Seat_Utilization_Pct}%)`
            : 'Compliant';
        alerts.push({
          id: `comp-${row.id}`,
          licenseId: row.id,
          severity,
          tenantName: row.Customer_Name || `License #${row.id}`,
          licenseKey: row.License_Key,
          issue,
          details: `${row.Product_Name} • ${row.Assigned_Users}/${row.Entitled_Users} seats (${row.Seat_Utilization_Pct}%) • ${row.Entitlements_Count} entitlements`,
          status: row.Compliance_Status,
          licenseStatus: row.License_Status,
          seatPct: row.Seat_Utilization_Pct,
          limitBreaches: row.Limit_Breaches,
          validTo: row.Valid_To || '',
        });
      });
      return alerts;
    }

    licenses.forEach((lic) => {
      const tenant = lic.customer_name || lic.Customer_Name || lic.customerTenant || `Tenant #${lic.Customer_Id || '-'}`;
      const lKey = lic.License_Key || lic.licenseKey || 'N/A';
      const entitled = Number(lic.Entitled_Users) || 0;
      const assigned = Number(lic.Assigned_Users) || 0;

      if (lic.Status === 'Suspended' || lic.Status === 'Revoked' || lic.Status === 'Expired') {
        alerts.push({
          id: `susp-${lic.id || lKey}`,
          licenseId: lic.id || lKey,
          severity: 'Critical',
          tenantName: tenant,
          licenseKey: lKey,
          issue: `License ${lic.Status}`,
          details: `License status is ${lic.Status}.`,
          status: 'Non-Compliant',
          licenseStatus: lic.Status,
          seatPct: entitled > 0 ? Math.round((assigned / entitled) * 100) : 0,
          limitBreaches: 0,
          validTo: lic.Valid_To || '',
        });
      } else if (assigned > entitled) {
        alerts.push({
          id: `over-${lic.id || lKey}`,
          licenseId: lic.id || lKey,
          severity: 'Critical',
          tenantName: tenant,
          licenseKey: lKey,
          issue: `Seat Over-allocation (${assigned}/${entitled})`,
          details: `Tenant allocated ${assigned} seats exceeding limit of ${entitled}.`,
          status: 'Over Limit',
          licenseStatus: lic.Status,
          seatPct: entitled > 0 ? Math.round((assigned / entitled) * 100) : 0,
          limitBreaches: 1,
          validTo: lic.Valid_To || '',
        });
      }
    });

    return alerts;
  }, [complianceRowsAll, complianceFilter, licenses]);

  // Renewals Queue aggregated from LicenseUsageComplianceAPI + licenses
  const renewalsList = useMemo(() => {
    const base = complianceRowsAll.length > 0
      ? complianceRowsAll.map((row) => {
          const matchingLic = licenses.find((l) => String(l.id) === String(row.id) || l.License_Key === row.License_Key);
          const diffDays = row.Days_To_Expiry ?? (row.Valid_To ? Math.ceil((new Date(row.Valid_To).getTime() - Date.now()) / 86400000) : 0);
          const autoRenew = matchingLic ? Boolean(matchingLic.Auto_Renew) : true;
          return {
            id: String(row.id),
            numericId: row.id,
            licenseKey: row.License_Key,
            customerTenant: row.Customer_Name || `License #${row.id}`,
            product: row.Product_Name || 'Pegatto CRM',
            planEdition: row.Plan_Edition_Name || 'Standard',
            expiryDate: row.Valid_To || '—',
            daysRemaining: diffDays,
            autoRenew,
            rawLicense: matchingLic || ({
              id: row.id,
              License_Key: row.License_Key,
              Valid_To: row.Valid_To || '',
              Status: (row.License_Status as LicenseStatus) || 'Active',
              Auto_Renew: autoRenew,
            } as LicenseMasterRecord),
          };
        })
      : licenses.map((lic) => {
          const expiry = lic.Valid_To ? new Date(lic.Valid_To) : new Date();
          const diffDays = Math.ceil((expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          return {
            id: String(lic.id || lic.License_Key),
            numericId: lic.id || lic.License_Key,
            licenseKey: lic.License_Key || lic.licenseKey || 'N/A',
            customerTenant: lic.customer_name || lic.Customer_Name || lic.customerTenant || `Customer #${lic.Customer_Id}`,
            product: lic.product_name || lic.Product_Name || lic.product || 'Pegatto CRM',
            planEdition: lic.edition_name || lic.Edition_Name || lic.planEdition || 'Standard',
            expiryDate: lic.Valid_To || '2026-12-31',
            daysRemaining: diffDays,
            autoRenew: Boolean(lic.Auto_Renew),
            rawLicense: lic,
          };
        });

    return base
      .filter((item) => {
        if (renewalQueueFilter === 'expiring_30') return item.daysRemaining <= 30;
        if (renewalQueueFilter === 'auto_renew') return item.autoRenew;
        if (renewalQueueFilter === 'manual') return !item.autoRenew;
        return true;
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [complianceRowsAll, licenses, renewalQueueFilter]);

  const renewalHistoryList = useMemo(
    () => renewalHistoryData?.results ?? [],
    [renewalHistoryData?.results]
  );

  // Handlers for License Create/Edit
  const handleStartCreateLicense = useCallback(() => {
    setIsCreateLicenseMode(true);
    setCreateLicenseStep(1);
    setDraftSeatAllocations([]);
    setDraftSeatInput({
      Assigned_User_Id: null,
      Assignee_Name: '',
      Assignee_Email: '',
      Role_Name: 'Standard User',
      Seats_Allocated: 1,
    });
    setNewLicenseForm({
      Customer_Id: '',
      Product_Id: '',
      Plan_Id: '',
      ProductEdition_id: '',
      Subscription_Id: 1,
      License_Type: 'Subscription',
      Entitled_Users: 50,
      Assigned_Users: 0,
      Valid_From: new Date().toISOString().split('T')[0],
      Valid_To: new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
      Activated_On: new Date().toISOString().split('T')[0],
      Status: 'Active',
      Auto_Renew: true,
      Notes: 'Enterprise license provisioned via SuperAdmin.',
      Organization_Id: 1,
      Created_By: 1,
      entitlements: [],
    });
  }, [accountList, productDropdownList, licenseLookups]);

  const handleSelectLicenseRow = useCallback((lKey: string | null) => {
    setSelectedLicenseKey(lKey);
    setIsCreateLicenseMode(false);
    setEditLicenseStep(1);
    setLicenseRightTab('overview');
  }, []);

  const handleCreateLicenseSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (createLicenseStep < 3) {
      if (createLicenseStep === 1) {
        if (!newLicenseForm.Customer_Id || !newLicenseForm.Product_Id || !newLicenseForm.Entitled_Users || newLicenseForm.Entitled_Users <= 0) {
          toast.error('Please complete Customer, Product, and Entitled Seats');
          return;
        }
        setCreateLicenseStep(2);
      } else {
        setCreateLicenseStep(3);
      }
      return;
    }
    if (!newLicenseForm.Customer_Id || !newLicenseForm.Product_Id) {
      toast.error('Please select both Customer and Product');
      return;
    }
    if (!newLicenseForm.Entitled_Users || newLicenseForm.Entitled_Users <= 0) {
      toast.error('Entitled seats must be greater than 0');
      return;
    }

    try {
      const isAct = newLicenseForm.Status === 'Active' || newLicenseForm.Status === 'Expiring';
      const seatsToSave = [
        ...draftSeatAllocations,
        ...(draftSeatInput.Assignee_Name.trim()
          ? [
              {
                Assigned_User_Id: draftSeatInput.Assigned_User_Id,
                Assignee_Name: draftSeatInput.Assignee_Name.trim(),
                Assignee_Email: draftSeatInput.Assignee_Email.trim(),
                Role_Name: draftSeatInput.Role_Name.trim() || 'Standard User',
                Seats_Allocated: Math.max(1, Number(draftSeatInput.Seats_Allocated) || 1),
              },
            ]
          : []),
      ];
      const totalRequestedSeats = seatsToSave.reduce(
        (sum, seat) => sum + Math.max(1, Number(seat.Seats_Allocated) || 1),
        0
      );
      const maxEntitledSeats = Number(newLicenseForm.Entitled_Users) || 0;
      if (maxEntitledSeats > 0 && totalRequestedSeats > maxEntitledSeats) {
        toast.error(`Allocated seats (${totalRequestedSeats}) exceed Entitled Seats (${maxEntitledSeats}).`);
        return;
      }
      const payload: CreateLicenseMasterPayload = {
        Customer_Id: Number(newLicenseForm.Customer_Id),
        Product_Id: Number(newLicenseForm.Product_Id),
        ...(newLicenseForm.Plan_Id ? { Plan_Id: Number(newLicenseForm.Plan_Id) } : {}),
        ...(newLicenseForm.ProductEdition_id ? { ProductEdition_id: Number(newLicenseForm.ProductEdition_id) } : {}),
        License_Type: newLicenseForm.License_Type,
        Entitled_Users: maxEntitledSeats,
        Valid_From: newLicenseForm.Valid_From,
        Valid_To: newLicenseForm.Valid_To,
        Status: newLicenseForm.Status,
        ...(newLicenseForm.Notes ? { Notes: newLicenseForm.Notes } : {}),
        Auto_Renew: Boolean(newLicenseForm.Auto_Renew),
        Is_Active: isAct,
        entitlements: (newLicenseForm.entitlements || []).map((ent) => {
          const entStatus = ent.Status || 'Enabled';
          const isLimited = ent.Qty_Limit === 'Limited';
          return {
            Entitlement_Name: ent.Entitlement_Name.trim(),
            Entitlement_Type: ent.Entitlement_Type || 'Feature',
            ...(ent.Feature_Id != null && ent.Feature_Id !== '' ? { Feature_Id: Number(ent.Feature_Id) } : {}),
            ...(ent.Addon_Id != null && ent.Addon_Id !== '' ? { Addon_Id: Number(ent.Addon_Id) } : {}),
            ...(ent.Module_Id != null && ent.Module_Id !== '' ? { Module_Id: Number(ent.Module_Id) } : {}),
            Qty_Limit: ent.Qty_Limit || 'Included',
            ...(isLimited ? { Limit_Value: Math.max(1, Number(ent.Limit_Value) || 1) } : {}),
            ...(isLimited && ent.Unit?.trim() ? { Unit: ent.Unit.trim() } : {}),
            Status: entStatus,
            Is_Active: entStatus === 'Enabled',
            ...(ent.Scope?.trim() ? { Scope: ent.Scope.trim() } : {}),
            ...(ent.Description?.trim() ? { Description: ent.Description.trim() } : {}),
          };
        }),
        assignments: seatsToSave.map((seat) => ({
          ...(seat.Assigned_User_Id ? { Assigned_User_Id: Number(seat.Assigned_User_Id) } : {}),
          Customer_Id: Number(newLicenseForm.Customer_Id),
          Assignee_Name: seat.Assignee_Name,
          ...(seat.Assignee_Email ? { Assignee_Email: seat.Assignee_Email } : {}),
          Role_Name: seat.Role_Name || 'Standard User',
          Seats_Allocated: Math.max(1, Number(seat.Seats_Allocated) || 1),
          Status: 'Active',
          Is_Active: true,
        })),
      };
      const res = await createLicenseMutation(payload).unwrap();
      toast.success('License issued successfully!');
      setIsCreateLicenseMode(false);
      setCreateLicenseStep(1);
      setDraftSeatAllocations([]);
      setDraftSeatInput({
        Assigned_User_Id: null,
        Assignee_Name: '',
        Assignee_Email: '',
        Role_Name: 'Standard User',
        Seats_Allocated: 1,
      });
      setLicenseRightTab('overview');
      if (res?.License_Key) {
        setSelectedLicenseKey(res.License_Key);
      }
      refetchLicenses();
      refetchKpi();
      refetchCompliance();
      refetchAssignments();
      refetchEntitlements();
    } catch (err: any) {
      const msg = err?.data?.message || err?.data?.detail || err?.data?.error || 'Failed to issue license';
      toast.error(msg);
    }
  };

  const handleUpdateLicenseSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingLicense) return;
    if (editLicenseStep < 3) {
      if (editLicenseStep === 1) {
        if (!editingLicense.Customer_Id || !editingLicense.Product_Id || !editingLicense.Entitled_Users || editingLicense.Entitled_Users <= 0) {
          toast.error('Please complete Customer, Product, and Entitled Seats');
          return;
        }
        setEditLicenseStep(2);
      } else {
        setEditLicenseStep(3);
      }
      return;
    }

    try {
      const isAct = editingLicense.Status === 'Active' || editingLicense.Status === 'Expiring';
      const existingAssignments = (seatAssignmentsData?.results || [])
        .filter((a) => String(a.License_Id) === String(editingLicense.id) && a.Status !== 'Revoked')
        .map((a) => ({
          ...(a.id ? { id: a.id } : {}),
          Assignee_Name: a.Assignee_Name || '',
          Assignee_Email: a.Assignee_Email || '',
          Role_Name: a.Role_Name || 'Standard User',
          Seats_Allocated: Math.max(1, Number(a.Seats_Allocated) || 1),
          Status: a.Status || 'Active',
        }));
      const editSeatsToSave = [
        ...editDraftSeats,
        ...(editDraftSeatInput.Assignee_Name.trim()
          ? [
              {
                Assignee_Name: editDraftSeatInput.Assignee_Name.trim(),
                Assignee_Email: editDraftSeatInput.Assignee_Email.trim(),
                Role_Name: editDraftSeatInput.Role_Name.trim() || 'Standard User',
                Seats_Allocated: Math.max(1, Number(editDraftSeatInput.Seats_Allocated) || 1),
              },
            ]
          : []),
      ].map((seat) => ({
        Assignee_Name: seat.Assignee_Name,
        Assignee_Email: seat.Assignee_Email || '',
        Role_Name: seat.Role_Name || 'Standard User',
        Seats_Allocated: Math.max(1, Number(seat.Seats_Allocated) || 1),
        Status: 'Active',
      }));
      const payload: UpdateLicenseMasterPayload = {
        ...editingLicense,
        ...(editingLicense.Customer_Id ? { Customer_Id: Number(editingLicense.Customer_Id) } : {}),
        ...(editingLicense.Product_Id ? { Product_Id: Number(editingLicense.Product_Id) } : {}),
        ...(editingLicense.Plan_Id ? { Plan_Id: Number(editingLicense.Plan_Id) } : {}),
        ...(editingLicense.ProductEdition_id ? { ProductEdition_id: Number(editingLicense.ProductEdition_id) } : {}),
        ...(editingLicense.Entitled_Users != null ? { Entitled_Users: Number(editingLicense.Entitled_Users) } : {}),
        Is_Active: isAct,
        entitlements: editLicenseEntitlements.map((ent) => ({
          ...ent,
          ...(ent.Feature_Id != null ? { Feature_Id: Number(ent.Feature_Id) } : {}),
          ...(ent.Addon_Id != null ? { Addon_Id: Number(ent.Addon_Id) } : {}),
          ...(ent.Module_Id != null ? { Module_Id: Number(ent.Module_Id) } : {}),
          Qty_Limit: ent.Qty_Limit || 'Included',
          Status: ent.Status || 'Enabled',
        })),
        assignments: [...existingAssignments, ...editSeatsToSave],
      };
      await updateLicenseMutation(payload).unwrap();
      toast.success('License updated successfully!');
      setEditDraftSeats([]);
      setEditDraftSeatInput({ Assignee_Name: '', Assignee_Email: '', Role_Name: 'Standard User', Seats_Allocated: 1 });
      setEditLicenseStep(1);
      setLicenseRightTab('overview');
      refetchLicenses();
      refetchKpi();
      refetchCompliance();
      refetchAssignments();
      refetchEntitlements();
    } catch (err: any) {
      const msg = err?.data?.message || err?.data?.detail || err?.data?.error || 'Failed to update license';
      toast.error(msg);
    }
  };

  const handleDeleteLicenseClick = (lic: LicenseMasterRecord) => {
    setItemToDelete({
      type: 'license',
      id: lic.id || lic.License_Key,
      name: lic.License_Key,
    });
    setDeleteModalOpen(true);
  };

  // Add entitlement to the creation builder list
  const handleAddPresetEntitlement = () => {
    const trimmedName = newEntitlementInputName.trim();
    if (!trimmedName) {
      toast.error('Enter an entitlement name');
      return;
    }
    const typeItems =
      newEntitlementInputType === 'Module'
        ? createPlanItems?.modules ?? []
        : newEntitlementInputType === 'Addon'
          ? createPlanItems?.addons ?? []
          : createPlanItems?.features ?? [];
    const matchedItem = typeItems.find(
      (item) => item.name.toLowerCase() === trimmedName.toLowerCase()
    );
    const current = newLicenseForm.entitlements || [];
    setNewLicenseForm({
      ...newLicenseForm,
      entitlements: [
        ...current,
        {
          Entitlement_Name: trimmedName,
          Entitlement_Type: newEntitlementInputType,
          ...(newEntitlementInputType === 'Feature' && matchedItem ? { Feature_Id: matchedItem.id } : {}),
          ...(newEntitlementInputType === 'Addon' && matchedItem ? { Addon_Id: matchedItem.id } : {}),
          ...(newEntitlementInputType === 'Module' && matchedItem ? { Module_Id: matchedItem.id } : {}),
          Qty_Limit: newEntitlementInputLimit,
          ...(newEntitlementInputLimit === 'Limited'
            ? {
                Limit_Value: Math.max(1, Number(newEntitlementInputLimitValue) || 100),
                Unit: newEntitlementInputUnit.trim() || 'Users',
              }
            : {}),
          Status: newEntitlementInputStatus,
          Is_Active: newEntitlementInputStatus === 'Enabled',
          ...(newEntitlementInputScope.trim() ? { Scope: newEntitlementInputScope.trim() } : {}),
          ...(newEntitlementInputDesc.trim() ? { Description: newEntitlementInputDesc.trim() } : {}),
        },
      ],
    });
    setNewEntitlementInputName('');
    setNewEntitlementInputScope('');
    setNewEntitlementInputDesc('');
  };

  const handleRemovePresetEntitlement = (idx: number) => {
    const current = [...(newLicenseForm.entitlements || [])];
    current.splice(idx, 1);
    setNewLicenseForm({ ...newLicenseForm, entitlements: current });
  };

  // Inline add entitlement to active selected license
  const handleInlineAddEntitlement = async () => {
    if (!inlineEntitlementName.trim()) {
      toast.error('Please enter entitlement name');
      return;
    }
    if (!selectedLicense) return;

    try {
      await createEntitlementMutation({
        License_Id: selectedLicense.License_Key || selectedLicense.id || 1,
        Entitlement_Name: inlineEntitlementName.trim(),
        Entitlement_Type: inlineEntitlementType,
        Qty_Limit: inlineEntitlementLimit,
        Limit_Value: inlineEntitlementLimit === 'Limited' ? inlineLimitValue : null,
        Unit: inlineEntitlementLimit === 'Limited' ? inlineUnit : undefined,
        Status: 'Enabled',
      }).unwrap();
      toast.success(`Entitlement "${inlineEntitlementName}" added to ${selectedLicense.License_Key}!`);
      setInlineEntitlementName('');
      setIsAddingInlineEntitlement(false);
      refetchLicenses();
      refetchEntitlements();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to add entitlement');
    }
  };

  // Handlers for Entitlements Catalog Tab (Tab 2)
  const handleStartCreateEntitlement = () => {
    setIsCreateEntitlementMode(true);
    setSelectedEntitlementId(null);
    setEntitlementCatalogForm({
      License_Id: selectedLicense?.License_Key || selectedLicense?.id || 1,
      Entitlement_Name: '',
      Entitlement_Type: 'Feature',
      Qty_Limit: 'Included',
      Limit_Value: 100,
      Unit: 'Users',
      Status: 'Enabled',
      Scope: '',
      Description: '',
      Is_Active: true,
    });
  };

  const handleSelectEntitlementRow = (ent: LicenseEntitlementRecord) => {
    setSelectedEntitlementId(ent.id || ent.Entitlement_Id || null);
    setIsCreateEntitlementMode(false);
  };

  const handleSaveEntitlementCatalog = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!entitlementCatalogForm.Entitlement_Name.trim()) {
      toast.error('Please enter entitlement name');
      return;
    }

    try {
      const isAct = entitlementCatalogForm.Status === 'Enabled';
      if (isCreateEntitlementMode) {
        await createEntitlementMutation({
          ...entitlementCatalogForm,
          Is_Active: isAct,
          License_Id: selectedLicense?.License_Key || selectedLicense?.id || 1,
        }).unwrap();
        toast.success('Entitlement defined successfully!');
        setIsCreateEntitlementMode(false);
      } else {
        const entId = entitlementCatalogForm.id || entitlementCatalogForm.Entitlement_Id || selectedEntitlementId;
        await updateEntitlementMutation({
          ...entitlementCatalogForm,
          Is_Active: isAct,
          id: entId,
        }).unwrap();
        toast.success('Entitlement updated successfully!');
      }
      refetchEntitlements();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to save entitlement');
    }
  };

  const handleDeleteEntitlementClick = (ent: LicenseEntitlementRecord) => {
    setItemToDelete({
      type: 'entitlement',
      id: ent.Entitlement_Id || ent.id || '',
      name: ent.Entitlement_Name,
    });
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      if (itemToDelete.type === 'license') {
        await deleteLicenseMutation(itemToDelete.id).unwrap();
        toast.success(`License "${itemToDelete.name}" deleted successfully`);
        if (selectedLicenseKey === itemToDelete.id) {
          setSelectedLicenseKey(null);
        }
        refetchLicenses();
        refetchKpi();
      } else {
        await deleteEntitlementMutation(itemToDelete.id).unwrap();
        toast.success(`Entitlement "${itemToDelete.name}" deleted successfully`);
        if (selectedEntitlementId === itemToDelete.id) {
          setSelectedEntitlementId(null);
        }
        refetchEntitlements();
      }
      setDeleteModalOpen(false);
      setItemToDelete(null);
    } catch (err: any) {
      const msg = err?.data?.message || err?.data?.detail || 'Failed to delete record';
      toast.error(msg);
    }
  };

  const handleCopyLicenseKey = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(true);
    toast.success('License key copied to clipboard');
    setTimeout(() => setCopiedKey(false), 2000);
  };

  // Manage Seats Handlers for Tab 3
  const handleOpenManageSeats = (assignment: any) => {
    setEditingAssignment(assignment.rawLicense);
    setManageSeatsCount(assignment.totalSeats);
    setSeatPanelMode('adjust');
    setIsSeatPanelOpen(true);
  };

  const handleManageSeatsSubmit = async () => {
    if (!editingAssignment) return;
    try {
      await updateLicenseMutation({
        License_Key: editingAssignment.License_Key,
        id: editingAssignment.id,
        Entitled_Users: Number(manageSeatsCount),
        Updated_By: 1,
      }).unwrap();
      toast.success(`Seats updated to ${manageSeatsCount}`);
      setSeatPanelMode('assign');
      refetchLicenses();
      refetchKpi();
      refetchCompliance();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to update seats');
    }
  };

  const handleToggleAutoRenew = async (lic: LicenseMasterRecord) => {
    try {
      await updateLicenseMutation({
        License_Key: lic.License_Key,
        id: lic.id,
        Auto_Renew: !lic.Auto_Renew,
        Updated_By: 1,
      }).unwrap();
      toast.success(`Auto-renew ${!lic.Auto_Renew ? 'enabled' : 'disabled'} for ${lic.License_Key}`);
      refetchLicenses();
      refetchCompliance();
    } catch (err: any) {
      toast.error('Failed to update auto-renew');
    }
  };

  const handleLicenseQuickAction = async (
    id: number | string,
    action: 'suspend' | 'revoke' | 'activate',
    licenseKey: string
  ) => {
    try {
      await licenseActionMutation({ id, action }).unwrap();
      toast.success(`License ${licenseKey} ${action}d successfully`);
      refetchLicenses();
      refetchKpi();
      refetchCompliance();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.message || `Failed to ${action} license`);
    }
  };

  const handleAssignSeatSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetLicenseId = assignSeatForm.License_Id || assignmentsList[0]?.id;
    if (!targetLicenseId || !assignSeatForm.Assignee_Name.trim()) {
      toast.error('License and Assignee Name are required');
      return;
    }
    try {
      await createAssignmentMutation({
        License_Id: targetLicenseId,
        Assignee_Name: assignSeatForm.Assignee_Name.trim(),
        Assignee_Email: assignSeatForm.Assignee_Email.trim() || undefined,
        Role_Name: assignSeatForm.Role_Name.trim() || 'Standard User',
        Seats_Allocated: Math.max(1, Number(assignSeatForm.Seats_Allocated) || 1),
        Status: 'Active',
        Is_Active: true,
      }).unwrap();
      toast.success(`Seat assigned to ${assignSeatForm.Assignee_Name}`);
      setAssignSeatForm((prev) => ({
        ...prev,
        Assignee_Name: '',
        Assignee_Email: '',
        Role_Name: 'Standard User',
        Seats_Allocated: 1,
      }));
      refetchAssignments();
      refetchCompliance();
      refetchLicenses();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.message || 'Failed to assign seat');
    }
  };

  const handleRevokeSeatAssignment = async (id: number | string, assigneeName: string) => {
    try {
      await deleteAssignmentMutation(id).unwrap();
      toast.success(`Seat assignment removed for ${assigneeName}`);
      refetchAssignments();
      refetchCompliance();
      refetchLicenses();
    } catch (err: any) {
      toast.error(err?.data?.Error || 'Failed to remove seat assignment');
    }
  };

  const handleExtendLicenseSubmit = async () => {
    if (!extendTarget) return;
    try {
      await licenseActionMutation({
        id: extendTarget.id,
        action: 'extend',
        extend_days: Math.max(1, Number(extendDays) || 365),
        renewal_type: 'Manual Extension',
        notes: extendNotes.trim() || undefined,
      }).unwrap();
      toast.success(`Extended ${extendTarget.licenseKey} by ${extendDays} days`);
      setExtendTarget(null);
      setExtendNotes('');
      refetchLicenses();
      refetchKpi();
      refetchCompliance();
      refetchRenewals();
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.message || 'Failed to extend license');
    }
  };

  // Export via Server API (GET /default/superadmin/LicenseMasterExport/?Status=Active)
  const handleExportLicenses = async () => {
    setIsExportingDirect(true);
    toast.info('Exporting licenses from server...');
    const params = {
      ...(filterStatus !== 'All Status' ? { Status: filterStatus } : {}),
      ...(selectedProductObj?.id ? { Product_Id: selectedProductObj.id } : {}),
      ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
    };

    try {
      // 1. Direct server export with binary streaming & Content-Disposition filename
      const serverSuccess = await downloadLicenseMasterExportCsv(params);
      if (serverSuccess) {
        toast.success('Licenses exported to CSV successfully');
        return;
      }

      // 2. Secondary attempt via RTK Query endpoint with responseHandler
      try {
        const result = await triggerExportLicenses(Object.keys(params).length > 0 ? params : undefined).unwrap();
        if (typeof result === 'string' && result.trim().length > 0) {
          const blob = new Blob([result], { type: 'text/csv;charset=utf-8;' });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.setAttribute('href', url);
          link.setAttribute('download', `licenses_export_${new Date().toISOString().split('T')[0]}.csv`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
          toast.success('Licenses exported to CSV successfully');
          return;
        } else if (result?.download_url || result?.file_url || result?.url) {
          window.open(result.download_url || result.file_url || result.url, '_blank');
          toast.success('License export downloaded');
          return;
        }
      } catch {
        // Fallback to client dataset
      }

      // 3. Fallback to client dataset if server export is unavailable or returned empty
      if (licenses.length > 0) {
        const headers = ['License_Key', 'Customer', 'Product', 'Edition', 'Entitled_Users', 'Valid_From', 'Valid_To', 'Status'];
        const rows = licenses.map((l) => [
          l.License_Key,
          `"${(l.customer_name || l.Customer_Name || l.customerTenant || '').replace(/"/g, '""')}"`,
          `"${(l.product_name || l.Product_Name || l.product || '').replace(/"/g, '""')}"`,
          `"${(l.edition_name || l.Edition_Name || l.planEdition || '').replace(/"/g, '""')}"`,
          l.Entitled_Users ?? 0,
          l.Valid_From || '',
          l.Valid_To || '',
          l.Status || '',
        ]);
        const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `licenses_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        toast.success('Licenses exported to CSV');
      } else {
        toast.info('No licenses to export');
      }
    } catch {
      toast.error('Failed to export licenses');
    } finally {
      setIsExportingDirect(false);
    }
  };

  // Memoized KPI cards using exact backend keys & labels:
  // { status: true, total_licenses: 2, active_licenses: 1, expiring_30_days: 0, suspended_revoked: 1, cards: [...] }
  const kpiCardsList = useMemo(() => {
    const rawCards = kpiData?.cards;
    if (Array.isArray(rawCards) && rawCards.length > 0) {
      return rawCards.map((c) => {
        let icon = Key;
        let colorTheme = 'text-[#6222cc] bg-purple-50 border-purple-100';
        if (c.key === 'total_licenses') {
          icon = Key;
          colorTheme = 'text-[#6222cc] bg-purple-50 border-purple-100';
        } else if (c.key === 'active_licenses') {
          icon = CheckCircle2;
          colorTheme = 'text-emerald-600 bg-emerald-50 border-emerald-100';
        } else if (c.key === 'expiring_30_days') {
          icon = Clock;
          colorTheme = 'text-amber-600 bg-amber-50 border-amber-100';
        } else if (c.key === 'suspended_revoked') {
          icon = Ban;
          colorTheme = 'text-rose-600 bg-rose-50 border-rose-100';
        }
        return {
          key: c.key,
          label: c.label,
          value: c.value,
          icon,
          colorTheme,
        };
      });
    }

    return [
      {
        key: 'total_licenses',
        label: 'Total Licenses',
        value: kpiData?.total_licenses ?? totalCount,
        icon: Key,
        colorTheme: 'text-[#6222cc] bg-purple-50 border-purple-100',
      },
      {
        key: 'active_licenses',
        label: 'Active Licenses',
        value: kpiData?.active_licenses ?? 0,
        icon: CheckCircle2,
        colorTheme: 'text-emerald-600 bg-emerald-50 border-emerald-100',
      },
      {
        key: 'expiring_30_days',
        label: 'Expiring (30 Days)',
        value: kpiData?.expiring_30_days ?? 0,
        icon: Clock,
        colorTheme: 'text-amber-600 bg-amber-50 border-amber-100',
      },
      {
        key: 'suspended_revoked',
        label: 'Suspended / Revoked',
        value: kpiData?.suspended_revoked ?? 0,
        icon: Ban,
        colorTheme: 'text-rose-600 bg-rose-50 border-rose-100',
      },
    ];
  }, [kpiData, totalCount]);

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* 1. BREADCRUMBS */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="hover:text-slate-800 cursor-pointer" onClick={() => router.push('/products/master')}>
          Product Management
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">License &amp; Entitlements</span>
      </div>

      {/* 2. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            License &amp; Entitlements Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Provision, monitor, and regulate customer software licenses, feature allocations, and seat quotas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              refetchLicenses();
              refetchKpi();
              refetchEntitlements();
              toast.success('Refreshed license data');
            }}
            className="text-xs h-9 gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer rounded-lg"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', (isLicensesFetching || isKpiLoading) && 'animate-spin')} />
            <span>Refresh</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isExporting}
            onClick={handleExportLicenses}
            className="text-xs h-9 gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer rounded-lg"
          >
            {isExporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
            ) : (
              <Download className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{isExporting ? 'Exporting...' : 'Export'}</span>
          </Button>

          {activeTab === 'licenses' ? (
            <Button
              type="button"
              onClick={handleStartCreateLicense}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white font-medium text-xs sm:text-sm h-9 px-4 rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Issue New License</span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* 3. STAT CARDS (EXACT BACKEND API LABELS & VALUES) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCardsList.map((card) => {
          const CardIcon = card.icon;
          return (
            <div key={card.key} className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex items-center gap-4">
              <div className={cn('p-3 rounded-2xl border shrink-0', card.colorTheme)}>
                <CardIcon className="h-5 w-5 stroke-[2]" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
                  {isKpiLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#6222cc]" />
                  ) : (
                    card.value ?? 0
                  )}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. TABS NAVIGATION */}
      <div className="border-b border-slate-200 overflow-x-auto">
        <nav className="flex min-w-max space-x-5 sm:space-x-8 text-xs sm:text-sm">
          {[
            { id: 'licenses', label: 'Licenses' },
            { id: 'entitlements', label: 'Entitlements Catalog' },
            { id: 'assignments', label: 'Tenant Seat Allocation' },
            { id: 'compliance', label: 'Compliance & Audits' },
            { id: 'renewals', label: 'Renewals Queue' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                'pb-3 font-semibold transition-all relative cursor-pointer whitespace-nowrap shrink-0',
                activeTab === tab.id
                  ? 'text-[#6222cc] border-b-2 border-[#6222cc] -mb-[1px]'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* ==============================================================
          TAB 1: LICENSES - TWO-COLUMN SPLIT (TABLE LEFT, CREATE/EDIT/OVERVIEW RIGHT)
         ============================================================== */}
      {activeTab === 'licenses' && (
        <div className="space-y-4">
          {/* FILTER BAR */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-2xl">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Product</label>
                  <select
                    value={filterProduct}
                    onChange={(e) => {
                      setFilterProduct(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-slate-800 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                  >
                    <option value="All Products">All Products</option>
                    {productDropdownList.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Status</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => {
                      setFilterStatus(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-slate-800 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                  >
                    <option value="All Status">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Expiring">Expiring</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Revoked">Revoked</option>
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="font-semibold text-slate-600 block mb-1">Search Licenses</label>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="License key, customer, tenant..."
                      className="pl-8 pr-7 h-8 text-xs rounded-lg border-slate-200 bg-white"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setDebouncedLicenseSearch('');
                          setCurrentPage(1);
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                        title="Clear search"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {(filterProduct !== 'All Products' || filterStatus !== 'All Status' || searchQuery) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFilterProduct('All Products');
                    setFilterStatus('All Status');
                    setSearchQuery('');
                    setCurrentPage(1);
                  }}
                  className="text-xs text-[#6222cc] h-8"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>

          {/* MAIN 2-COLUMN SECTION: DIRECTORY (LEFT 7 COLS) & RIGHT PANEL (CREATE / OVERVIEW 5 COLS) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: LICENSES TABLE */}
            <div className={cn(isLicensePanelOpen ? 'lg:col-span-7' : 'lg:col-span-12', 'bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden')}>
              <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4 text-[#6222cc]" />
                  <h3 className="font-bold text-slate-900 text-xs sm:text-sm">Licenses Directory</h3>
                  <span className="px-2 py-0.5 text-[10px] rounded-full bg-slate-100 font-semibold text-slate-600">
                    {totalCount} Total
                  </span>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleStartCreateLicense}
                  className="text-xs text-[#6222cc] hover:bg-purple-50 h-7 px-2 font-semibold gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New License</span>
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                      <th className="py-3 px-3">License Key</th>
                      <th className="py-3 px-3">Customer / Tenant</th>
                      <th className="py-3 px-3">Product</th>
                      <th className="py-3 px-3">Seats</th>
                      <th className="py-3 px-3">Valid Until</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLicensesLoading ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#6222cc] mb-2" />
                          <span>Loading licenses...</span>
                        </td>
                      </tr>
                    ) : licenses.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          <AlertCircle className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                          <p className="font-semibold text-slate-700">No licenses found</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleStartCreateLicense}
                            className="mt-3 text-xs text-[#6222cc] border-purple-200 hover:bg-purple-50"
                          >
                            <Plus className="h-3.5 w-3.5 mr-1" />
                            <span>Issue License in Right Panel</span>
                          </Button>
                        </td>
                      </tr>
                    ) : (
                      licenses.map((lic) => {
                        const lKey = lic.License_Key || lic.licenseKey;
                        const isSelected = !isCreateLicenseMode && (selectedLicense?.License_Key === lKey || String(selectedLicense?.id) === String(lic.id));
                        const customerName = lic.customer_name || lic.Customer_Name || lic.customerTenant || `Customer #${lic.Customer_Id || '-'}`;
                        const prodName = lic.product_name || lic.Product_Name || lic.product || 'Pegatto CRM';

                        return (
                          <tr
                            key={String(lic.id || lKey)}
                            onClick={() => handleSelectLicenseRow(lKey || null)}
                            className={cn(
                              'transition-colors cursor-pointer',
                              isSelected
                                ? 'bg-purple-50/70 border-l-3 border-l-[#6222cc]'
                                : 'hover:bg-slate-50/70'
                            )}
                          >
                            <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                              <span className="font-mono text-[#6222cc] text-[11px]">{lKey}</span>
                            </td>
                            <td className="py-3 px-3 text-slate-800 font-medium whitespace-nowrap">
                              {customerName}
                            </td>
                            <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                              {prodName}
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">
                              {lic.Entitled_Users ?? lic.users ?? 0} seats
                            </td>
                            <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                              {lic.Valid_To || lic.validTo}
                            </td>
                            <td className="py-3 px-3 text-center whitespace-nowrap">
                              <span
                                className={cn(
                                  'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                                  lic.Status === 'Active'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : lic.Status === 'Expiring'
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-rose-100 text-rose-700'
                                )}
                              >
                                {lic.Status}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleSelectLicenseRow(lKey || null);
                                    setLicenseRightTab('edit');
                                  }}
                                  className="p-1 rounded text-slate-400 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                                  title="Edit License in Right Panel"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLicenseClick(lic)}
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  title="Revoke / Delete License"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
                <span>Showing {totalCount === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1} - {Math.min(currentPage * rowsPerPage, totalCount)} of {totalCount}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  >
                    &lt;
                  </button>
                  <span className="h-6 px-2 rounded bg-[#6222cc] text-white font-semibold flex items-center justify-center">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  >
                    &gt;
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: CREATE / OVERVIEW PANEL (5 COLS) */}
            {isLicensePanelOpen && (
            <div className="lg:col-span-5 lg:sticky lg:top-4 lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto pr-0.5">
              {isCreateLicenseMode ? (
                /* ==============================================================
                   MODE A: CREATE NEW LICENSE FORM (IN PLACE OF OVERVIEW, NO POPUP)
                   ============================================================== */
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                  {/* Create Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-purple-50 text-[#6222cc] rounded-xl border border-purple-100">
                        <Key className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">Issue New License</h3>
                        <p className="text-[11px] text-slate-500">Provision license key &amp; allocate seats in real-time</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="bg-purple-100 text-[#521cb0] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                        New
                      </span>
                      {selectedLicense && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsCreateLicenseMode(false)}
                          className="h-7 px-2 text-slate-500 hover:text-slate-800 text-xs"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Create Form Fields */}
                  <form onSubmit={handleCreateLicenseSubmit} className="space-y-3.5 text-xs">
                    {/* 3-Step Wizard Header */}
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-2.5">
                      {(
                        [
                          { step: 1, label: '1. License' },
                          { step: 2, label: '2. Entitlements' },
                          { step: 3, label: '3. Seat Allocation' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.step}
                          type="button"
                          onClick={() => {
                            if (item.step > 1 && (!newLicenseForm.Customer_Id || !newLicenseForm.Product_Id || !newLicenseForm.Entitled_Users)) {
                              toast.error('Complete Step 1 (Customer, Product, Entitled Seats) first');
                              return;
                            }
                            setCreateLicenseStep(item.step);
                          }}
                          className={cn(
                            'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer',
                            createLicenseStep === item.step
                              ? 'bg-[#6222cc] text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                          )}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    {createLicenseStep === 1 && (
                      <>
                        {/* Row 1: Customer Account & Product */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Customer / Account *</label>
                            <select
                              value={newLicenseForm.Customer_Id}
                              onChange={(e) => {
                                setDraftSeatAllocations([]);
                                setDraftSeatInput({
                                  Assigned_User_Id: null,
                                  Assignee_Name: '',
                                  Assignee_Email: '',
                                  Role_Name: 'Standard User',
                                  Seats_Allocated: 1,
                                });
                                setNewLicenseForm({
                                  ...newLicenseForm,
                                  Customer_Id: e.target.value ? Number(e.target.value) : '',
                                  Product_Id: '',
                                  Plan_Id: '',
                                  ProductEdition_id: '',
                                  entitlements: [],
                                });
                              }}
                              className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                            >
                              <option value="">Select Customer</option>
                              {accountList.map((acc: any) => (
                                <option key={acc.id} value={acc.id}>
                                  {acc.Organization_Name || acc.customer_name || `Account #${acc.id}`}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Target Product *</label>
                            <select
                              value={newLicenseForm.Product_Id}
                              disabled={!newLicenseForm.Customer_Id}
                              onChange={(e) => setNewLicenseForm({
                                ...newLicenseForm,
                                Product_Id: e.target.value ? Number(e.target.value) : '',
                                ProductEdition_id: '',
                                Plan_Id: '',
                                entitlements: [],
                              })}
                              className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none disabled:opacity-60"
                            >
                              <option value="">{newLicenseForm.Customer_Id ? 'Select Product' : 'Select Customer first'}</option>
                              {createCustomerProducts.map((prod) => (
                                <option key={prod.id} value={prod.id}>
                                  {prod.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Row 1.5: Plan & Edition */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Plan</label>
                            <select
                              value={newLicenseForm.Plan_Id ?? ''}
                              disabled={!newLicenseForm.Product_Id}
                              onChange={(e) => setNewLicenseForm({
                                ...newLicenseForm,
                                Plan_Id: e.target.value ? Number(e.target.value) : '',
                                ProductEdition_id: '',
                                entitlements: [],
                              })}
                              className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none disabled:opacity-60"
                            >
                              <option value="">{newLicenseForm.Product_Id ? 'Select Plan' : 'Select Product first'}</option>
                              {createPlanLookups.map((plan) => (
                                <option key={plan.id} value={plan.id}>
                                  {plan.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Edition</label>
                            <select
                              value={newLicenseForm.ProductEdition_id ?? ''}
                              disabled={!newLicenseForm.Plan_Id}
                              onChange={(e) => setNewLicenseForm({
                                ...newLicenseForm,
                                ProductEdition_id: e.target.value ? Number(e.target.value) : '',
                              })}
                              className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none disabled:opacity-60"
                            >
                              <option value="">{newLicenseForm.Plan_Id ? 'Select Edition' : 'Select Plan first'}</option>
                              {createEditionLookups.map((ed) => (
                                <option key={ed.id} value={ed.id}>
                                  {ed.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Row 2: License Type & Entitled Seats */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">License Model *</label>
                            <select
                              value={newLicenseForm.License_Type}
                              onChange={(e) => setNewLicenseForm({ ...newLicenseForm, License_Type: e.target.value as any })}
                              className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                            >
                              <option value="Subscription">Subscription</option>
                              <option value="Perpetual">Perpetual</option>
                              <option value="Trial">Trial</option>
                              <option value="Usage-based">Usage-based</option>
                            </select>
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Entitled Seats *</label>
                            <Input
                              type="number"
                              min={1}
                              value={newLicenseForm.Entitled_Users}
                              onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Entitled_Users: Number(e.target.value) })}
                              className="text-xs h-9 bg-slate-50/70"
                            />
                          </div>
                        </div>

                        {/* Row 3: Validity Dates */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Valid From *</label>
                            <div className="relative">
                              <Input
                                type="date"
                                value={newLicenseForm.Valid_From}
                                onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Valid_From: e.target.value })}
                                className="text-xs h-9 bg-slate-50/70 pl-8"
                              />
                              <Calendar className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Valid To *</label>
                            <div className="relative">
                              <Input
                                type="date"
                                value={newLicenseForm.Valid_To}
                                onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Valid_To: e.target.value })}
                                className="text-xs h-9 bg-slate-50/70 pl-8"
                              />
                              <Calendar className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                          </div>
                        </div>

                        {/* Row 4: Status & Auto-Renew */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Initial Status</label>
                            <select
                              value={newLicenseForm.Status}
                              onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Status: e.target.value as LicenseStatus })}
                              className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                            >
                              <option value="Active">Active</option>
                              <option value="Expiring">Expiring</option>
                              <option value="Suspended">Suspended</option>
                            </select>
                          </div>

                          <div className="flex flex-col justify-end pb-1.5">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(newLicenseForm.Auto_Renew)}
                                onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Auto_Renew: e.target.checked })}
                                className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-4 w-4"
                              />
                              <span className="font-semibold text-slate-700 text-xs">Auto-Renew License</span>
                            </label>
                          </div>
                        </div>

                        {/* Row 5: Notes */}
                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Enterprise Notes / SLA</label>
                          <Input
                            value={newLicenseForm.Notes || ''}
                            onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Notes: e.target.value })}
                            placeholder="Internal SLA or provisioning terms..."
                            className="text-xs h-9 bg-slate-50/70"
                          />
                        </div>
                      </>
                    )}

                    {createLicenseStep === 2 && (
                      <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-3.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-[#6222cc]" />
                            Select Features &amp; Add-ons ({(newLicenseForm.entitlements || []).length} selected)
                          </span>
                          {(newLicenseForm.entitlements || []).length > 0 && (
                            <button
                              type="button"
                              onClick={() => setNewLicenseForm({ ...newLicenseForm, entitlements: [] })}
                              className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                            >
                              Clear all
                            </button>
                          )}
                        </div>

                        {(newLicenseForm.entitlements || []).length > 0 && (
                          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                            {(newLicenseForm.entitlements || []).map((ent, idx) => (
                              <div
                                key={`${ent.Entitlement_Type}-${ent.Feature_Id ?? ent.Addon_Id ?? ent.Module_Id ?? ent.Entitlement_Name}-${idx}`}
                                className="flex items-start justify-between gap-2 p-2 bg-white rounded-lg border border-purple-200/80 text-[11px]"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-semibold text-slate-800 truncate">{ent.Entitlement_Name}</span>
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                                      {ent.Entitlement_Type}
                                    </span>
                                    <span className={cn(
                                      'px-1.5 py-0.5 rounded text-[10px] font-semibold',
                                      (ent.Status || 'Enabled') === 'Enabled'
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-slate-100 text-slate-600'
                                    )}>
                                      {ent.Status || 'Enabled'}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-0.5">
                                    {ent.Qty_Limit === 'Limited' && ent.Limit_Value
                                      ? `Limited: ${ent.Limit_Value} ${ent.Unit || ''}`.trim()
                                      : ent.Qty_Limit || 'Included'}
                                    {ent.Scope ? ` • Scope: ${ent.Scope}` : ''}
                                    {ent.Description ? ` • ${ent.Description}` : ''}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Remove ${ent.Entitlement_Name}`}
                                  onClick={() => handleRemovePresetEntitlement(idx)}
                                  className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer shrink-0"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Plan-Based Multi-Select for Selected Entitlement Type */}
                        {(() => {
                          const hasPlan = Boolean(newLicenseForm.Plan_Id);
                          const isBusy = hasPlan && (isCreatePlanItemsLoading || isCreatePlanItemsFetching);
                          const typeLabel =
                            newEntitlementInputType === 'Module'
                              ? 'Modules'
                              : newEntitlementInputType === 'Addon'
                                ? 'Add-ons'
                                : 'Features';
                          const planList =
                            newEntitlementInputType === 'Module'
                              ? createPlanItems?.modules ?? []
                              : newEntitlementInputType === 'Addon'
                                ? createPlanItems?.addons ?? []
                                : createPlanItems?.features ?? [];
                          return (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-700 text-[11px] block">
                                  Plan {typeLabel}
                                </span>
                                {isCreatePlanItemsError && hasPlan && (
                                  <button
                                    type="button"
                                    onClick={() => void refetchCreatePlanItems()}
                                    className="text-[10px] font-semibold text-rose-600 underline cursor-pointer"
                                  >
                                    Retry
                                  </button>
                                )}
                              </div>
                              {!hasPlan ? (
                                <p className="text-[11px] text-slate-400 py-1.5 px-2.5 bg-white rounded-lg border border-dashed border-slate-200">
                                  Select a Plan in Step 1 to load plan-based {typeLabel.toLowerCase()}.
                                </p>
                              ) : isBusy ? (
                                <div className="flex items-center gap-2 text-[11px] text-slate-500 py-2 px-2.5 bg-white rounded-lg border border-slate-200">
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                                  <span>Loading plan {typeLabel.toLowerCase()}...</span>
                                </div>
                              ) : isCreatePlanItemsError ? (
                                <p className="text-[11px] text-rose-600 py-1.5 px-2.5 bg-rose-50 rounded-lg border border-rose-200">
                                  Could not load plan {typeLabel.toLowerCase()}.
                                </p>
                              ) : planList.length === 0 ? (
                                <p className="text-[11px] text-slate-400 py-1.5 px-2.5 bg-white rounded-lg border border-dashed border-slate-200">
                                  No {typeLabel.toLowerCase()} found for the selected plan.
                                </p>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                                  {planList.map((item) => {
                                    const selected = (newLicenseForm.entitlements || []).some((e) =>
                                      newEntitlementInputType === 'Module'
                                        ? e.Module_Id === item.id || (e.Entitlement_Type === 'Module' && e.Entitlement_Name === item.name)
                                        : newEntitlementInputType === 'Addon'
                                          ? e.Addon_Id === item.id || (e.Entitlement_Type === 'Addon' && e.Entitlement_Name === item.name)
                                          : e.Feature_Id === item.id || (e.Entitlement_Type === 'Feature' && e.Entitlement_Name === item.name)
                                    );
                                    return (
                                      <label
                                        key={`${newEntitlementInputType}-${item.id}`}
                                        className={cn(
                                          'flex items-center gap-2 px-2.5 py-2 rounded-lg border text-[11px] cursor-pointer transition-all',
                                          selected
                                            ? 'bg-purple-50 border-purple-300 text-[#521cb0] font-semibold'
                                            : 'bg-white border-slate-200 text-slate-700 hover:border-purple-200'
                                        )}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={selected}
                                          onChange={() => {
                                            const current = newLicenseForm.entitlements || [];
                                            const next = selected
                                              ? current.filter((e) =>
                                                  !(newEntitlementInputType === 'Module'
                                                    ? e.Module_Id === item.id || (e.Entitlement_Type === 'Module' && e.Entitlement_Name === item.name)
                                                    : newEntitlementInputType === 'Addon'
                                                      ? e.Addon_Id === item.id || (e.Entitlement_Type === 'Addon' && e.Entitlement_Name === item.name)
                                                      : e.Feature_Id === item.id || (e.Entitlement_Type === 'Feature' && e.Entitlement_Name === item.name))
                                                )
                                              : [
                                                  ...current,
                                                  {
                                                    Entitlement_Name: item.name,
                                                    Entitlement_Type: newEntitlementInputType,
                                                    ...(newEntitlementInputType === 'Feature' ? { Feature_Id: item.id } : {}),
                                                    ...(newEntitlementInputType === 'Addon' ? { Addon_Id: item.id } : {}),
                                                    ...(newEntitlementInputType === 'Module' ? { Module_Id: item.id } : {}),
                                                    Qty_Limit: newEntitlementInputLimit,
                                                    ...(newEntitlementInputLimit === 'Limited'
                                                      ? { Limit_Value: Math.max(1, Number(newEntitlementInputLimitValue) || 100), Unit: newEntitlementInputUnit.trim() || 'Users' }
                                                      : {}),
                                                    Status: newEntitlementInputStatus,
                                                    Is_Active: newEntitlementInputStatus === 'Enabled',
                                                    ...(newEntitlementInputScope.trim() ? { Scope: newEntitlementInputScope.trim() } : {}),
                                                    ...(newEntitlementInputDesc.trim() ? { Description: newEntitlementInputDesc.trim() } : {}),
                                                  },
                                                ];
                                            setNewLicenseForm({ ...newLicenseForm, entitlements: next });
                                          }}
                                          className="rounded border-slate-300 accent-[#6222cc] h-3.5 w-3.5 shrink-0"
                                        />
                                        <span className="truncate">{item.name}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Custom / Rule Fields (matching Entitlements Catalog) */}
                        <div className="space-y-2.5 pt-2.5 border-t border-slate-200/80">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">Entitlement Name *</label>
                              <Input
                                placeholder="e.g. Lead Management"
                                value={newEntitlementInputName}
                                onChange={(e) => setNewEntitlementInputName(e.target.value)}
                                className="h-8 text-xs bg-white"
                              />
                            </div>

                            <div>
                              <label htmlFor="create-entitlement-type" className="font-semibold text-slate-700 block mb-1">Entitlement Type *</label>
                              <select
                                id="create-entitlement-type"
                                value={newEntitlementInputType}
                                onChange={(e) => setNewEntitlementInputType(e.target.value as EntitlementType)}
                                className="w-full h-8 text-xs bg-white border border-slate-200 rounded-lg px-2"
                              >
                                <option value="Feature">Feature</option>
                                <option value="Addon">Addon</option>
                                <option value="Module">Module</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">Quota Rule *</label>
                              <select
                                value={newEntitlementInputLimit}
                                onChange={(e) => setNewEntitlementInputLimit(e.target.value as QtyLimitType)}
                                className="w-full h-8 text-xs bg-white border border-slate-200 rounded-lg px-2"
                              >
                                <option value="Included">Included</option>
                                <option value="Limited">Limited</option>
                                <option value="Unlimited">Unlimited</option>
                              </select>
                            </div>

                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">Status</label>
                              <select
                                value={newEntitlementInputStatus}
                                onChange={(e) => setNewEntitlementInputStatus(e.target.value as 'Enabled' | 'Disabled' | 'Suspended')}
                                className="w-full h-8 text-xs bg-white border border-slate-200 rounded-lg px-2"
                              >
                                <option value="Enabled">Enabled</option>
                                <option value="Disabled">Disabled</option>
                                <option value="Suspended">Suspended</option>
                              </select>
                            </div>
                          </div>

                          {newEntitlementInputLimit === 'Limited' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Quota Limit</label>
                                <Input
                                  type="number"
                                  min={1}
                                  value={newEntitlementInputLimitValue}
                                  onChange={(e) => setNewEntitlementInputLimitValue(Number(e.target.value))}
                                  className="h-8 text-xs bg-white"
                                />
                              </div>
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Unit</label>
                                <Input
                                  value={newEntitlementInputUnit}
                                  onChange={(e) => setNewEntitlementInputUnit(e.target.value)}
                                  placeholder="Users, GB, Calls..."
                                  className="h-8 text-xs bg-white"
                                />
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">Scope</label>
                              <Input
                                value={newEntitlementInputScope}
                                onChange={(e) => setNewEntitlementInputScope(e.target.value)}
                                placeholder="Enter scope..."
                                className="h-8 text-xs bg-white"
                              />
                            </div>
                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">Description</label>
                              <Input
                                value={newEntitlementInputDesc}
                                onChange={(e) => setNewEntitlementInputDesc(e.target.value)}
                                placeholder="Brief capability description..."
                                className="h-8 text-xs bg-white"
                              />
                            </div>
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleAddPresetEntitlement}
                            className="h-8 text-xs w-full border-purple-200 text-[#6222cc] hover:bg-purple-50"
                          >
                            <Plus className="h-3.5 w-3.5 mr-1" /> Add Entitlement
                          </Button>
                        </div>
                      </div>
                    )}

                    {createLicenseStep === 3 && (() => {
                      const allocatedSeats = draftSeatAllocations.reduce((s, x) => s + x.Seats_Allocated, 0);
                      const maxSeats = Number(newLicenseForm.Entitled_Users) || 0;
                      const remainingSeats = Math.max(0, maxSeats - allocatedSeats);
                      return (
                      <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-[#6222cc]" />
                            Initial User Seat Allocation
                          </span>
                          <span className={cn(
                            'text-[10px] font-semibold',
                            allocatedSeats > maxSeats ? 'text-rose-600' : 'text-slate-500'
                          )}>
                            {allocatedSeats} / {maxSeats} seats ({remainingSeats} left)
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label htmlFor="create-seat-user-select" className="font-semibold text-slate-700">
                                Select User
                              </label>
                              {isCrmUsersError && (
                                <button
                                  type="button"
                                  onClick={() => void refetchCrmUsers()}
                                  className="text-[10px] font-semibold text-rose-600 underline cursor-pointer"
                                >
                                  Retry loading users
                                </button>
                              )}
                            </div>
                            <select
                              id="create-seat-user-select"
                              disabled={isCrmUsersLoading}
                              value={draftSeatInput.Assigned_User_Id ?? ''}
                              onChange={(e) => {
                                const selectedId = e.target.value ? Number(e.target.value) : null;
                                const user = crmUsersList.find((u) => u.id === selectedId);
                                if (user) {
                                  setDraftSeatInput({
                                    ...draftSeatInput,
                                    Assigned_User_Id: user.id,
                                    Assignee_Name: user.name,
                                    Assignee_Email: user.email,
                                    Role_Name: user.role || 'Standard User',
                                  });
                                } else {
                                  setDraftSeatInput({
                                    ...draftSeatInput,
                                    Assigned_User_Id: null,
                                  });
                                }
                              }}
                              className="w-full h-8 bg-white border border-slate-200 rounded-lg px-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none disabled:opacity-60"
                            >
                              <option value="">
                                {isCrmUsersLoading
                                  ? 'Loading users...'
                                  : crmUsersList.length > 0
                                    ? 'Select CRM user (or enter manually below)'
                                    : 'No CRM users found (enter manually below)'}
                              </option>
                              {crmUsersList.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.email ? `${u.name} (${u.email})` : u.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Assignee Name *</label>
                            <Input
                              value={draftSeatInput.Assignee_Name}
                              onChange={(e) => setDraftSeatInput({ ...draftSeatInput, Assignee_Name: e.target.value })}
                              placeholder="e.g. John Doe"
                              className="h-8 text-xs bg-white"
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">Assignee Email</label>
                              <Input
                                type="email"
                                value={draftSeatInput.Assignee_Email}
                                onChange={(e) => setDraftSeatInput({ ...draftSeatInput, Assignee_Email: e.target.value })}
                                placeholder="user@company.com"
                                className="h-8 text-xs bg-white"
                              />
                            </div>
                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">Role</label>
                              <Input
                                value={draftSeatInput.Role_Name}
                                onChange={(e) => setDraftSeatInput({ ...draftSeatInput, Role_Name: e.target.value })}
                                placeholder="Standard User"
                                className="h-8 text-xs bg-white"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Seats Allocated</label>
                            <Input
                              type="number"
                              min={1}
                              max={maxSeats > 0 ? maxSeats : undefined}
                              value={draftSeatInput.Seats_Allocated}
                              onChange={(e) => setDraftSeatInput({ ...draftSeatInput, Seats_Allocated: Number(e.target.value) })}
                              className="h-8 text-xs bg-white"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (!draftSeatInput.Assignee_Name.trim()) {
                                toast.error('Select a user or enter an Assignee Name');
                                return;
                              }
                              const requested = Math.max(1, Number(draftSeatInput.Seats_Allocated) || 1);
                              if (maxSeats > 0 && allocatedSeats + requested > maxSeats) {
                                toast.error(`Only ${remainingSeats} seat${remainingSeats === 1 ? '' : 's'} remaining out of ${maxSeats}.`);
                                return;
                              }
                              setDraftSeatAllocations((prev) => [
                                ...prev,
                                {
                                  Assigned_User_Id: draftSeatInput.Assigned_User_Id,
                                  Assignee_Name: draftSeatInput.Assignee_Name.trim(),
                                  Assignee_Email: draftSeatInput.Assignee_Email.trim(),
                                  Role_Name: draftSeatInput.Role_Name.trim() || 'Standard User',
                                  Seats_Allocated: requested,
                                },
                              ]);
                              setDraftSeatInput({
                                Assigned_User_Id: null,
                                Assignee_Name: '',
                                Assignee_Email: '',
                                Role_Name: 'Standard User',
                                Seats_Allocated: 1,
                              });
                            }}
                            className="h-8 text-xs w-full border-purple-200 text-[#6222cc] hover:bg-purple-50"
                          >
                            <Plus className="h-3.5 w-3.5 mr-1" /> Add User Seat
                          </Button>
                        </div>

                        {draftSeatAllocations.length > 0 && (
                          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                            {draftSeatAllocations.map((s, idx) => (
                              <div key={idx} className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200 text-[11px]">
                                <div className="min-w-0">
                                  <span className="font-semibold text-slate-800">{s.Assignee_Name}</span>
                                  {s.Assignee_Email && (
                                    <span className="text-slate-400 ml-1 text-[10px]">({s.Assignee_Email})</span>
                                  )}
                                  <div className="text-slate-500 text-[10px]">
                                    {s.Role_Name} • {s.Seats_Allocated} seat{s.Seats_Allocated > 1 ? 's' : ''}
                                    {s.Assigned_User_Id ? ` • User #${s.Assigned_User_Id}` : ''}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Remove ${s.Assignee_Name}`}
                                  onClick={() => setDraftSeatAllocations((prev) => prev.filter((_, i) => i !== idx))}
                                  className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer shrink-0"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      );
                    })()}

                    {/* Wizard Action Buttons */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        {selectedLicense && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsCreateLicenseMode(false)}
                            className="text-xs h-9"
                          >
                            Cancel
                          </Button>
                        )}
                        {createLicenseStep > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setCreateLicenseStep((prev) => (prev === 3 ? 2 : 1))}
                            className="text-xs h-9"
                          >
                            &larr; Previous
                          </Button>
                        )}
                      </div>

                      {createLicenseStep < 3 ? (
                        <Button
                          key="create-next-step"
                          type="button"
                          onClick={() => {
                            if (createLicenseStep === 1) {
                              if (!newLicenseForm.Customer_Id || !newLicenseForm.Product_Id || !newLicenseForm.Entitled_Users || newLicenseForm.Entitled_Users <= 0) {
                                toast.error('Please complete Customer, Product, and Entitled Seats');
                                return;
                              }
                              setCreateLicenseStep(2);
                            } else {
                              setCreateLicenseStep(3);
                            }
                          }}
                          className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold shadow-xs cursor-pointer"
                        >
                          Next &rarr;
                        </Button>
                      ) : (
                        <Button
                          key="create-submit-license"
                          type="submit"
                          disabled={isCreatingLicense}
                          className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold shadow-xs cursor-pointer"
                        >
                          {isCreatingLicense ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                              <span>Issuing...</span>
                            </>
                          ) : (
                            <>
                              <Key className="h-3.5 w-3.5 mr-1.5" />
                              <span>Issue Software License</span>
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </form>
                </div>
              ) : selectedLicense ? (
                /* ==============================================================
                   MODE B: SELECTED LICENSE OVERVIEW & IN-PLACE EDIT TABS
                   ============================================================== */
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                  {/* Top Bar with License Key, Status & Mode Switcher */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-mono font-bold text-[#6222cc]">
                          {selectedLicense.License_Key || selectedLicense.licenseKey}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyLicenseKey(selectedLicense.License_Key || selectedLicense.licenseKey || '')}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                          title="Copy License Key"
                        >
                          {copiedKey ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        </button>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 leading-tight">
                        {selectedLicense.customer_name || selectedLicense.Customer_Name || selectedLicense.customerTenant || 'Customer License'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase',
                          selectedLicense.Status === 'Active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : selectedLicense.Status === 'Expiring'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-rose-100 text-rose-700'
                        )}
                      >
                        {selectedLicense.Status}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleStartCreateLicense}
                        className="bg-purple-50 hover:bg-purple-100 text-[#521cb0] text-xs h-7 px-2 font-semibold rounded-lg"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        <span>New</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Close license details"
                        onClick={() => {
                          setIsCreateLicenseMode(false);
                          setSelectedLicenseKey(null);
                        }}
                        className="h-7 w-7 text-slate-400 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Right Panel Sub-Tabs: Overview vs Edit */}
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                    <button
                      type="button"
                      onClick={() => setLicenseRightTab('overview')}
                      className={cn(
                        'text-xs font-semibold px-3 py-1.5 rounded-lg transition-all cursor-pointer',
                        licenseRightTab === 'overview'
                          ? 'bg-[#6222cc] text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                      )}
                    >
                      Overview &amp; Quotas
                    </button>
                    <button
                      type="button"
                      onClick={() => setLicenseRightTab('edit')}
                      className={cn(
                        'text-xs font-semibold px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1',
                        licenseRightTab === 'edit'
                          ? 'bg-[#6222cc] text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                      )}
                    >
                      <Edit2 className="h-3 w-3" />
                      <span>Edit License</span>
                    </button>
                  </div>

                  {licenseRightTab === 'overview' ? (
                    /* SUB-VIEW 1: OVERVIEW & SEAT PROGRESS & ATTACHED ENTITLEMENTS */
                    <div className="space-y-4">
                      {/* Metric Tiles */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                          <span className="text-slate-400 block text-[10px] font-semibold uppercase">Product / Tier</span>
                          <span className="font-semibold text-slate-800 mt-0.5 block truncate">
                            {selectedLicense.product_name || selectedLicense.Product_Name || selectedLicense.product || 'Pegatto CRM'}
                          </span>
                        </div>

                        <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                          <span className="text-slate-400 block text-[10px] font-semibold uppercase">Entitled Seats</span>
                          <span className="font-bold text-slate-800 mt-0.5 block">
                            {selectedLicense.Entitled_Users ?? selectedLicense.users ?? 0} Users
                          </span>
                        </div>

                        <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                          <span className="text-slate-400 block text-[10px] font-semibold uppercase">Valid From</span>
                          <span className="font-semibold text-slate-800 mt-0.5 block">
                            {selectedLicense.Valid_From || selectedLicense.validFrom || '-'}
                          </span>
                        </div>

                        <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                          <span className="text-slate-400 block text-[10px] font-semibold uppercase">Valid Until</span>
                          <span className="font-semibold text-slate-800 mt-0.5 block">
                            {selectedLicense.Valid_To || selectedLicense.validTo || '-'}
                          </span>
                        </div>
                      </div>

                      {/* Seat Allocation Progress Bar */}
                      <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">Seat Utilization</span>
                          <span className="font-bold text-slate-900">
                            {selectedLicense.Assigned_Users || 0} / {selectedLicense.Entitled_Users || 0} assigned
                          </span>
                        </div>
                        {(() => {
                          const entitled = Number(selectedLicense.Entitled_Users) || 1;
                          const assigned = Number(selectedLicense.Assigned_Users) || 0;
                          const pct = Math.min(100, Math.round((assigned / entitled) * 100));
                          const isOver = assigned > entitled;
                          return (
                            <div>
                              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                                <div
                                  className={cn('h-full transition-all', isOver ? 'bg-rose-500' : 'bg-[#6222cc]')}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                                <span>{pct}% allocated</span>
                                <span className={cn('font-semibold', isOver ? 'text-rose-600' : 'text-emerald-600')}>
                                  {isOver ? 'Over-Allocated' : 'Within Quota'}
                                </span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Assigned Entitlements Section */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-[#6222cc]" />
                            Nested Entitlements ({(selectedLicense.entitlements || []).length})
                          </h4>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsAddingInlineEntitlement(!isAddingInlineEntitlement)}
                            className="text-[11px] h-7 text-[#6222cc] hover:bg-purple-50"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            <span>Add Quota</span>
                          </Button>
                        </div>

                        {/* Inline Entitlement Form when adding */}
                        {isAddingInlineEntitlement && (
                          <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-indigo-900 text-[11px]">Attach Entitlement to this License</span>
                              <button
                                type="button"
                                onClick={() => setIsAddingInlineEntitlement(false)}
                                className="text-slate-400 hover:text-slate-600"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>

                            <Input
                              placeholder="Entitlement Name (e.g. Email Automation)"
                              value={inlineEntitlementName}
                              onChange={(e) => setInlineEntitlementName(e.target.value)}
                              className="h-8 text-xs bg-white"
                            />

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <select
                                value={inlineEntitlementType}
                                onChange={(e) => setInlineEntitlementType(e.target.value as EntitlementType)}
                                className="bg-white border border-slate-200 rounded-lg p-1.5 text-[11px]"
                              >
                                <option value="Feature">Feature</option>
                                <option value="Addon">Addon</option>
                                <option value="Module">Module</option>
                              </select>

                              <select
                                value={inlineEntitlementLimit}
                                onChange={(e) => setInlineEntitlementLimit(e.target.value as any)}
                                className="bg-white border border-slate-200 rounded-lg p-1.5 text-[11px]"
                              >
                                <option value="Included">Included</option>
                                <option value="Limited">Limited</option>
                                <option value="Unlimited">Unlimited</option>
                              </select>
                            </div>

                            {inlineEntitlementLimit === 'Limited' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <Input
                                  type="number"
                                  value={inlineLimitValue}
                                  onChange={(e) => setInlineLimitValue(Number(e.target.value))}
                                  placeholder="Limit Value"
                                  className="h-8 text-xs bg-white"
                                />
                                <Input
                                  value={inlineUnit}
                                  onChange={(e) => setInlineUnit(e.target.value)}
                                  placeholder="Unit (Users, GB...)"
                                  className="h-8 text-xs bg-white"
                                />
                              </div>
                            )}

                            <div className="flex items-center justify-end gap-1.5 pt-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsAddingInlineEntitlement(false)}
                                className="h-7 text-[11px]"
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={isCreatingEntitlement}
                                onClick={handleInlineAddEntitlement}
                                className="h-7 text-[11px] bg-[#6222cc] text-white"
                              >
                                {isCreatingEntitlement && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                                Add to License
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* List of Entitlements */}
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {(selectedLicense.entitlements || []).length === 0 ? (
                            <p className="text-xs text-slate-400 italic p-3 bg-slate-50 rounded-xl text-center">
                              No nested entitlements attached yet. Click &quot;Add Quota&quot; to configure.
                            </p>
                          ) : (
                            (selectedLicense.entitlements || []).map((ent, idx) => (
                              <div
                                key={idx}
                                className="p-2.5 bg-slate-50/70 border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                              >
                                <div>
                                  <span className="font-semibold text-slate-800 block">
                                    {ent.Entitlement_Name || (ent as any).feature || 'Feature'}
                                  </span>
                                  <span className="text-[10px] text-slate-500">
                                    {ent.Entitlement_Type || 'Feature'} • Quota: {ent.Qty_Limit || (ent as any).quota || 'Included'}
                                    {ent.Limit_Value ? ` (${ent.Limit_Value} ${ent.Unit || ''})` : ''}
                                  </span>
                                </div>
                                <span className="bg-emerald-100 text-emerald-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                                  {ent.Status || 'Enabled'}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Bottom Quick Action Buttons */}
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteLicenseClick(selectedLicense)}
                          className="text-xs h-8 text-rose-600 border-rose-200 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          <span>Delete</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setLicenseRightTab('edit')}
                          className="text-xs h-8 cursor-pointer"
                        >
                          <Edit2 className="h-3 w-3 mr-1.5" />
                          <span>Edit Details</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* SUB-VIEW 2: EDIT LICENSE IN-PLACE FORM (NO POPUP) */
                    editingLicense && (
                      <form onSubmit={handleUpdateLicenseSubmit} className="space-y-3.5 text-xs">
                        {/* 3-Step Wizard Header */}
                        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-2.5">
                          {(
                            [
                              { step: 1, label: '1. License' },
                              { step: 2, label: '2. Entitlements' },
                              { step: 3, label: '3. Seat Allocation' },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.step}
                              type="button"
                              onClick={() => setEditLicenseStep(item.step)}
                              className={cn(
                                'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer',
                                editLicenseStep === item.step
                                  ? 'bg-[#6222cc] text-white shadow-2xs'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                              )}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>

                        {editLicenseStep === 1 && (
                          <>
                            {/* Row 1: Customer Account & Product */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Customer / Account *</label>
                                <select
                                  value={editingLicense.Customer_Id ?? ''}
                                  onChange={(e) => setEditingLicense({
                                    ...editingLicense,
                                    Customer_Id: e.target.value ? Number(e.target.value) : '',
                                    Product_Id: '',
                                    ProductEdition_id: '',
                                    Plan_Id: '',
                                  })}
                                  className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                                >
                                  <option value="">Select Customer</option>
                                  {accountList.map((acc: any) => (
                                    <option key={acc.id} value={acc.id}>
                                      {acc.Organization_Name || acc.customer_name || `Account #${acc.id}`}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Target Product *</label>
                                <select
                                  value={editingLicense.Product_Id ?? ''}
                                  disabled={!editingLicense.Customer_Id}
                                  onChange={(e) => setEditingLicense({
                                    ...editingLicense,
                                    Product_Id: e.target.value ? Number(e.target.value) : '',
                                    ProductEdition_id: '',
                                    Plan_Id: '',
                                  })}
                                  className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none disabled:opacity-60"
                                >
                                  <option value="">{editingLicense.Customer_Id ? 'Select Product' : 'Select Customer first'}</option>
                                  {editCustomerProducts.map((prod) => (
                                    <option key={prod.id} value={prod.id}>
                                      {prod.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Row 1.5: Plan & Edition */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Plan</label>
                                <select
                                  value={editingLicense.Plan_Id ?? ''}
                                  onChange={(e) => setEditingLicense({
                                    ...editingLicense,
                                    Plan_Id: e.target.value ? Number(e.target.value) : '',
                                    ProductEdition_id: '',
                                  })}
                                  className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                                >
                                  <option value="">Select Plan</option>
                                  {editPlanLookups.map((plan) => (
                                    <option key={plan.id} value={plan.id}>
                                      {plan.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Edition</label>
                                <select
                                  value={editingLicense.ProductEdition_id ?? ''}
                                  disabled={!editingLicense.Plan_Id}
                                  onChange={(e) => setEditingLicense({
                                    ...editingLicense,
                                    ProductEdition_id: e.target.value ? Number(e.target.value) : '',
                                  })}
                                  className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none disabled:opacity-60"
                                >
                                  <option value="">{editingLicense.Plan_Id ? 'Select Edition' : 'Select Plan first'}</option>
                                  {editEditionLookups.map((ed) => (
                                    <option key={ed.id} value={ed.id}>
                                      {ed.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Row 2: License Model & Entitled Seats */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">License Model *</label>
                                <select
                                  value={editingLicense.License_Type || 'Subscription'}
                                  onChange={(e) => setEditingLicense({ ...editingLicense, License_Type: e.target.value as any })}
                                  className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                                >
                                  <option value="Subscription">Subscription</option>
                                  <option value="Perpetual">Perpetual</option>
                                  <option value="Trial">Trial</option>
                                  <option value="Usage-based">Usage-based</option>
                                </select>
                              </div>

                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Entitled Seats *</label>
                                <Input
                                  type="number"
                                  min={1}
                                  value={editingLicense.Entitled_Users ?? 50}
                                  onChange={(e) => setEditingLicense({ ...editingLicense, Entitled_Users: Number(e.target.value) })}
                                  className="text-xs h-9 bg-slate-50/70"
                                />
                              </div>
                            </div>

                            {/* Row 3: Validity Dates */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Valid From *</label>
                                <div className="relative">
                                  <Input
                                    type="date"
                                    value={editingLicense.Valid_From || ''}
                                    onChange={(e) => setEditingLicense({ ...editingLicense, Valid_From: e.target.value })}
                                    className="text-xs h-9 bg-slate-50/70 pl-8"
                                  />
                                  <Calendar className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                </div>
                              </div>

                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Valid To (Expiration Date) *</label>
                                <div className="relative">
                                  <Input
                                    type="date"
                                    value={editingLicense.Valid_To || ''}
                                    onChange={(e) => setEditingLicense({ ...editingLicense, Valid_To: e.target.value })}
                                    className="text-xs h-9 bg-slate-50/70 pl-8"
                                  />
                                  <Calendar className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                </div>
                              </div>
                            </div>

                            {/* Row 4: License Status & Auto Renew */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">License Status</label>
                                <select
                                  value={editingLicense.Status}
                                  onChange={(e) => setEditingLicense({ ...editingLicense, Status: e.target.value as LicenseStatus })}
                                  className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                                >
                                  <option value="Active">Active</option>
                                  <option value="Expiring">Expiring</option>
                                  <option value="Suspended">Suspended</option>
                                  <option value="Revoked">Revoked</option>
                                </select>
                              </div>

                              <label className="flex items-center gap-2 cursor-pointer pb-2">
                                <input
                                  type="checkbox"
                                  checked={Boolean(editingLicense.Auto_Renew)}
                                  onChange={(e) => setEditingLicense({ ...editingLicense, Auto_Renew: e.target.checked })}
                                  className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-4 w-4"
                                />
                                <span className="text-slate-700 font-medium text-xs">Enable Automatic Renewal</span>
                              </label>
                            </div>

                            {/* Row 5: Notes / Terms */}
                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">Notes / Terms</label>
                              <Input
                                value={editingLicense.Notes || ''}
                                onChange={(e) => setEditingLicense({ ...editingLicense, Notes: e.target.value })}
                                className="text-xs h-9 bg-slate-50/70"
                              />
                            </div>
                          </>
                        )}

                        {editLicenseStep === 2 && (
                          <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                <Layers className="h-3.5 w-3.5 text-[#6222cc]" />
                                Attached Entitlements ({editLicenseEntitlements.length})
                              </span>
                              <span className="text-[10px] text-slate-400">Included with this key</span>
                            </div>

                            {editLicenseEntitlements.length > 0 ? (
                              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                {editLicenseEntitlements.map((ent, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200 text-[11px]"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="font-semibold text-slate-800 truncate">{ent.Entitlement_Name}</span>
                                      <span className="text-slate-400 shrink-0">
                                        ({ent.Entitlement_Type} • {ent.Qty_Limit === 'Limited' && ent.Limit_Value ? `Limited: ${ent.Limit_Value} ${ent.Unit || ''}` : ent.Qty_Limit})
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setEditLicenseEntitlements((prev) => prev.filter((_, i) => i !== idx))}
                                      className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400 italic text-center py-2">
                                No entitlements attached yet. Pick from Features / Add-ons below or add a custom rule.
                              </div>
                            )}

                            {/* Plan-Based Multi-Select for Selected Entitlement Type */}
                            {(() => {
                              const hasPlan = Boolean(editingLicense.Plan_Id);
                              const isBusy = hasPlan && (isEditPlanItemsLoading || isEditPlanItemsFetching);
                              const typeLabel =
                                editEntitlementInputType === 'Module'
                                  ? 'Modules'
                                  : editEntitlementInputType === 'Addon'
                                    ? 'Add-ons'
                                    : 'Features';
                              const planList =
                                editEntitlementInputType === 'Module'
                                  ? editPlanItems?.modules ?? []
                                  : editEntitlementInputType === 'Addon'
                                    ? editPlanItems?.addons ?? []
                                    : editPlanItems?.features ?? [];
                              return (
                                <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="text-[11px] font-semibold text-slate-600">Plan {typeLabel}</div>
                                    {isEditPlanItemsError && hasPlan && (
                                      <button
                                        type="button"
                                        onClick={() => void refetchEditPlanItems()}
                                        className="text-[10px] font-semibold text-rose-600 underline cursor-pointer"
                                      >
                                        Retry
                                      </button>
                                    )}
                                  </div>
                                  {!hasPlan ? (
                                    <span className="block text-[11px] text-slate-400 italic">
                                      Select a Plan in Step 1 to load plan-based {typeLabel.toLowerCase()}.
                                    </span>
                                  ) : isBusy ? (
                                    <div className="flex items-center gap-2 text-[11px] text-slate-500 py-1">
                                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6222cc]" />
                                      <span>Loading plan {typeLabel.toLowerCase()}...</span>
                                    </div>
                                  ) : isEditPlanItemsError ? (
                                    <span className="block text-[11px] text-rose-600">
                                      Could not load plan {typeLabel.toLowerCase()}.
                                    </span>
                                  ) : planList.length === 0 ? (
                                    <span className="block text-[11px] text-slate-400 italic">
                                      No {typeLabel.toLowerCase()} found for the selected plan.
                                    </span>
                                  ) : (
                                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                                      {planList.map((item) => {
                                        const isSelected = editLicenseEntitlements.some((e) =>
                                          editEntitlementInputType === 'Module'
                                            ? e.Module_Id === item.id || (e.Entitlement_Type === 'Module' && e.Entitlement_Name === item.name)
                                            : editEntitlementInputType === 'Addon'
                                              ? e.Addon_Id === item.id || (e.Entitlement_Type === 'Addon' && e.Entitlement_Name === item.name)
                                              : e.Feature_Id === item.id || (e.Entitlement_Type === 'Feature' && e.Entitlement_Name === item.name)
                                        );
                                        return (
                                          <button
                                            key={`${editEntitlementInputType}-${item.id}`}
                                            type="button"
                                            onClick={() => {
                                              if (isSelected) {
                                                setEditLicenseEntitlements((prev) =>
                                                  prev.filter((e) =>
                                                    !(editEntitlementInputType === 'Module'
                                                      ? e.Module_Id === item.id || (e.Entitlement_Type === 'Module' && e.Entitlement_Name === item.name)
                                                      : editEntitlementInputType === 'Addon'
                                                        ? e.Addon_Id === item.id || (e.Entitlement_Type === 'Addon' && e.Entitlement_Name === item.name)
                                                        : e.Feature_Id === item.id || (e.Entitlement_Type === 'Feature' && e.Entitlement_Name === item.name))
                                                  )
                                                );
                                              } else {
                                                setEditLicenseEntitlements((prev) => [
                                                  ...prev,
                                                  {
                                                    Entitlement_Name: item.name,
                                                    Entitlement_Type: editEntitlementInputType,
                                                    ...(editEntitlementInputType === 'Feature' ? { Feature_Id: item.id } : {}),
                                                    ...(editEntitlementInputType === 'Addon' ? { Addon_Id: item.id } : {}),
                                                    ...(editEntitlementInputType === 'Module' ? { Module_Id: item.id } : {}),
                                                    Qty_Limit: editEntitlementInputLimit,
                                                    Limit_Value: editEntitlementInputLimit === 'Limited' ? editEntitlementInputLimitValue : undefined,
                                                    Unit: editEntitlementInputLimit === 'Limited' ? editEntitlementInputUnit : '',
                                                    Status: editEntitlementInputStatus,
                                                    Scope: editEntitlementInputScope,
                                                    Description: editEntitlementInputDesc,
                                                    Is_Active: editEntitlementInputStatus === 'Enabled',
                                                  },
                                                ]);
                                              }
                                            }}
                                            className={cn(
                                              'inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md border transition-colors cursor-pointer',
                                              isSelected
                                                ? 'bg-[#6222cc] text-white border-[#6222cc]'
                                                : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                                            )}
                                          >
                                            {isSelected ? <Check className="h-3 w-3 shrink-0" /> : <Plus className="h-3 w-3 shrink-0" />}
                                            <span className="truncate">{item.name}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Custom Entitlement Fields */}
                            <div className="pt-2 border-t border-slate-200/80 space-y-2.5">
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Entitlement Name *</label>
                                <Input
                                  placeholder="e.g. AI Copilot Addon"
                                  value={editEntitlementInputName}
                                  onChange={(e) => setEditEntitlementInputName(e.target.value)}
                                  className="h-8 text-xs bg-white"
                                />
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label htmlFor="edit-entitlement-type" className="font-semibold text-slate-700 block mb-1">Entitlement Type *</label>
                                  <select
                                    id="edit-entitlement-type"
                                    value={editEntitlementInputType}
                                    onChange={(e) => setEditEntitlementInputType(e.target.value as EntitlementType)}
                                    className="w-full h-8 bg-white border border-slate-200 rounded-md px-2 text-xs outline-none focus:ring-1 focus:ring-purple-500"
                                  >
                                    <option value="Feature">Feature</option>
                                    <option value="Addon">Addon</option>
                                    <option value="Module">Module</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="font-semibold text-slate-700 block mb-1">Quota Rule *</label>
                                  <select
                                    value={editEntitlementInputLimit}
                                    onChange={(e) => setEditEntitlementInputLimit(e.target.value as QtyLimitType)}
                                    className="w-full h-8 bg-white border border-slate-200 rounded-md px-2 text-xs outline-none focus:ring-1 focus:ring-purple-500"
                                  >
                                    <option value="Included">Included</option>
                                    <option value="Limited">Limited</option>
                                    <option value="Unlimited">Unlimited</option>
                                  </select>
                                </div>
                              </div>

                              {editEntitlementInputLimit === 'Limited' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div>
                                    <label className="font-semibold text-slate-700 block mb-1">Quota Limit</label>
                                    <Input
                                      type="number"
                                      min={1}
                                      value={editEntitlementInputLimitValue}
                                      onChange={(e) => setEditEntitlementInputLimitValue(Number(e.target.value) || 1)}
                                      className="h-8 text-xs bg-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="font-semibold text-slate-700 block mb-1">Unit</label>
                                    <Input
                                      value={editEntitlementInputUnit}
                                      onChange={(e) => setEditEntitlementInputUnit(e.target.value)}
                                      placeholder="Users, GB, Calls..."
                                      className="h-8 text-xs bg-white"
                                    />
                                  </div>
                                </div>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="font-semibold text-slate-700 block mb-1">Status</label>
                                  <select
                                    value={editEntitlementInputStatus}
                                    onChange={(e) => setEditEntitlementInputStatus(e.target.value as 'Enabled' | 'Disabled' | 'Suspended')}
                                    className="w-full h-8 bg-white border border-slate-200 rounded-md px-2 text-xs outline-none focus:ring-1 focus:ring-purple-500"
                                  >
                                    <option value="Enabled">Enabled</option>
                                    <option value="Disabled">Disabled</option>
                                    <option value="Suspended">Suspended</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="font-semibold text-slate-700 block mb-1">Scope</label>
                                  <Input
                                    value={editEntitlementInputScope}
                                    onChange={(e) => setEditEntitlementInputScope(e.target.value)}
                                    placeholder="Enter scope..."
                                    className="h-8 text-xs bg-white"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Description</label>
                                <Input
                                  value={editEntitlementInputDesc}
                                  onChange={(e) => setEditEntitlementInputDesc(e.target.value)}
                                  placeholder="Brief capability description..."
                                  className="h-8 text-xs bg-white"
                                />
                              </div>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const name = editEntitlementInputName.trim();
                                  if (!name) {
                                    toast.error('Please enter an entitlement name');
                                    return;
                                  }
                                  const typeItems =
                                    editEntitlementInputType === 'Module'
                                      ? editPlanItems?.modules ?? []
                                      : editEntitlementInputType === 'Addon'
                                        ? editPlanItems?.addons ?? []
                                        : editPlanItems?.features ?? [];
                                  const matchedItem = typeItems.find(
                                    (item) => item.name.toLowerCase() === name.toLowerCase()
                                  );
                                  setEditLicenseEntitlements((prev) => [
                                    ...prev,
                                    {
                                      Entitlement_Name: name,
                                      Entitlement_Type: editEntitlementInputType,
                                      ...(editEntitlementInputType === 'Feature' && matchedItem ? { Feature_Id: matchedItem.id } : {}),
                                      ...(editEntitlementInputType === 'Addon' && matchedItem ? { Addon_Id: matchedItem.id } : {}),
                                      ...(editEntitlementInputType === 'Module' && matchedItem ? { Module_Id: matchedItem.id } : {}),
                                      Qty_Limit: editEntitlementInputLimit,
                                      Limit_Value: editEntitlementInputLimit === 'Limited' ? editEntitlementInputLimitValue : undefined,
                                      Unit: editEntitlementInputLimit === 'Limited' ? editEntitlementInputUnit : '',
                                      Status: editEntitlementInputStatus,
                                      Scope: editEntitlementInputScope,
                                      Description: editEntitlementInputDesc,
                                      Is_Active: editEntitlementInputStatus === 'Enabled',
                                    },
                                  ]);
                                  setEditEntitlementInputName('');
                                }}
                                className="h-8 text-xs w-full border-purple-200 text-[#6222cc] hover:bg-purple-50"
                              >
                                <Plus className="h-3.5 w-3.5 mr-1" /> Add Entitlement
                              </Button>
                            </div>
                          </div>
                        )}

                        {editLicenseStep === 3 && (() => {
                          const existingSeats = userSeatAssignments.filter(
                            (ua) => String(ua.License_Id) === String(editingLicense.id) || ua.License_Key === editingLicense.License_Key
                          );
                          const totalAllocated =
                            existingSeats.reduce((s, x) => s + (Number(x.Seats_Allocated) || 0), 0) +
                            editDraftSeats.reduce((s, x) => s + x.Seats_Allocated, 0);
                          return (
                            <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                  <Users className="h-3.5 w-3.5 text-[#6222cc]" />
                                  User Seat Allocation
                                </span>
                                <span className="text-[10px] font-semibold text-slate-500">
                                  {totalAllocated} / {editingLicense.Entitled_Users ?? 0} seats
                                </span>
                              </div>

                              {existingSeats.length > 0 && (
                                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Existing Seats</div>
                                  {existingSeats.map((ua) => (
                                    <div key={ua.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200 text-[11px]">
                                      <div>
                                        <span className="font-semibold text-slate-800">{ua.Assignee_Name}</span>
                                        <span className="text-slate-500 ml-1.5 text-[10px]">
                                          ({ua.Role_Name || 'Standard User'} • {ua.Seats_Allocated ?? 0} seat{(ua.Seats_Allocated ?? 0) > 1 ? 's' : ''})
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          try {
                                            await deleteAssignmentMutation(ua.id).unwrap();
                                            toast.success('Seat revoked');
                                            refetchAssignments();
                                            refetchLicenses();
                                          } catch {
                                            toast.error('Failed to revoke seat');
                                          }
                                        }}
                                        className="text-rose-600 hover:text-rose-700 text-[10px] font-semibold cursor-pointer"
                                      >
                                        Revoke
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}

                              <div className="space-y-2.5 pt-1 border-t border-slate-200/70">
                                <div>
                                  <label className="font-semibold text-slate-700 block mb-1">Assignee Name *</label>
                                  <Input
                                    value={editDraftSeatInput.Assignee_Name}
                                    onChange={(e) => setEditDraftSeatInput({ ...editDraftSeatInput, Assignee_Name: e.target.value })}
                                    placeholder="e.g. John Doe"
                                    className="h-8 text-xs bg-white"
                                  />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div>
                                    <label className="font-semibold text-slate-700 block mb-1">Assignee Email</label>
                                    <Input
                                      type="email"
                                      value={editDraftSeatInput.Assignee_Email}
                                      onChange={(e) => setEditDraftSeatInput({ ...editDraftSeatInput, Assignee_Email: e.target.value })}
                                      placeholder="user@company.com"
                                      className="h-8 text-xs bg-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="font-semibold text-slate-700 block mb-1">Role</label>
                                    <Input
                                      value={editDraftSeatInput.Role_Name}
                                      onChange={(e) => setEditDraftSeatInput({ ...editDraftSeatInput, Role_Name: e.target.value })}
                                      placeholder="Standard User"
                                      className="h-8 text-xs bg-white"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="font-semibold text-slate-700 block mb-1">Seats Allocated</label>
                                  <Input
                                    type="number"
                                    min={1}
                                    value={editDraftSeatInput.Seats_Allocated}
                                    onChange={(e) => setEditDraftSeatInput({ ...editDraftSeatInput, Seats_Allocated: Number(e.target.value) })}
                                    className="h-8 text-xs bg-white"
                                  />
                                </div>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (!editDraftSeatInput.Assignee_Name.trim()) {
                                      toast.error('Enter an Assignee Name');
                                      return;
                                    }
                                    setEditDraftSeats((prev) => [
                                      ...prev,
                                      {
                                        ...editDraftSeatInput,
                                        Assignee_Name: editDraftSeatInput.Assignee_Name.trim(),
                                        Assignee_Email: editDraftSeatInput.Assignee_Email.trim(),
                                        Role_Name: editDraftSeatInput.Role_Name.trim() || 'Standard User',
                                        Seats_Allocated: Math.max(1, Number(editDraftSeatInput.Seats_Allocated) || 1),
                                      },
                                    ]);
                                    setEditDraftSeatInput({ Assignee_Name: '', Assignee_Email: '', Role_Name: 'Standard User', Seats_Allocated: 1 });
                                  }}
                                  className="h-8 text-xs w-full border-purple-200 text-[#6222cc] hover:bg-purple-50"
                                >
                                  <Plus className="h-3.5 w-3.5 mr-1" /> Add User Seat
                                </Button>
                              </div>

                              {editDraftSeats.length > 0 && (
                                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                                  <div className="text-[10px] font-semibold uppercase tracking-wider text-purple-500">Pending New Seats</div>
                                  {editDraftSeats.map((s, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-2 bg-white rounded-lg border border-purple-200 text-[11px]">
                                      <div>
                                        <span className="font-semibold text-slate-800">{s.Assignee_Name}</span>
                                        <span className="text-slate-500 ml-1.5 text-[10px]">
                                          ({s.Role_Name} • {s.Seats_Allocated} seat{s.Seats_Allocated > 1 ? 's' : ''})
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setEditDraftSeats((prev) => prev.filter((_, i) => i !== idx))}
                                        className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Wizard Action Buttons */}
                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditLicenseStep(1);
                                setLicenseRightTab('overview');
                              }}
                              className="text-xs h-9"
                            >
                              Cancel
                            </Button>
                            {editLicenseStep > 1 && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setEditLicenseStep((prev) => (prev === 3 ? 2 : 1))}
                                className="text-xs h-9"
                              >
                                &larr; Previous
                              </Button>
                            )}
                          </div>

                          {editLicenseStep < 3 ? (
                            <Button
                              key="edit-next-step"
                              type="button"
                              onClick={() => {
                                if (editLicenseStep === 1) {
                                  if (!editingLicense.Customer_Id || !editingLicense.Product_Id || !editingLicense.Entitled_Users || editingLicense.Entitled_Users <= 0) {
                                    toast.error('Please complete Customer, Product, and Entitled Seats');
                                    return;
                                  }
                                  setEditLicenseStep(2);
                                } else {
                                  setEditLicenseStep(3);
                                }
                              }}
                              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold shadow-xs cursor-pointer"
                            >
                              Next &rarr;
                            </Button>
                          ) : (
                            <Button
                              key="edit-submit-license"
                              type="submit"
                              disabled={isUpdatingLicense || isRunningLicenseAction}
                              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold shadow-xs cursor-pointer"
                            >
                              {(isUpdatingLicense || isRunningLicenseAction) && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                              <span>Save Changes</span>
                            </Button>
                          )}
                        </div>
                      </form>
                    )
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-8 text-center text-slate-400">
                  <Key className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-semibold text-slate-600">No License Selected</p>
                  <Button
                    type="button"
                    onClick={handleStartCreateLicense}
                    className="mt-3 bg-[#6222cc] text-white text-xs h-8 px-3"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    <span>Issue First License</span>
                  </Button>
                </div>
              )}
            </div>
            )}
          </div>
        </div>
      )}

      {/* ==============================================================
          TAB 2: ENTITLEMENTS CATALOG - TWO COLUMN (LEFT DIRECTORY, RIGHT DEFINE/EDIT FORM)
         ============================================================== */}
      {activeTab === 'entitlements' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: ENTITLEMENTS TABLE (FULL WIDTH LIST) */}
            <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#6222cc]" />
                  <h3 className="text-sm font-bold text-slate-900">Entitlements Catalog</h3>
                  <span className="px-2 py-0.5 text-[10px] rounded-full bg-slate-100 font-semibold text-slate-600">
                    {entitlementsList.length} items
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={entitlementSearch}
                      onChange={(e) => setEntitlementSearch(e.target.value)}
                      placeholder="Search entitlements..."
                      className="pl-8 pr-7 h-8 text-xs w-48 sm:w-60 bg-white"
                    />
                    {entitlementSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setEntitlementSearch('');
                          setDebouncedEntitlementSearch('');
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                        title="Clear search"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <select
                    value={entitlementTypeFilter}
                    onChange={(e) => setEntitlementTypeFilter(e.target.value)}
                    className="h-8 text-xs bg-slate-50 border border-slate-200 rounded-lg px-2"
                  >
                    <option value="All">All Types</option>
                    <option value="Feature">Feature</option>
                    <option value="Addon">Addon</option>
                    <option value="Module">Module</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                      <th className="py-3 px-3">Entitlement ID</th>
                      <th className="py-3 px-3">Name</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3">Quota Rule</th>
                      <th className="py-3 px-3">Unit</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isEntitlementsLoading ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#6222cc] mb-2" />
                          <span>Loading entitlements...</span>
                        </td>
                      </tr>
                    ) : entitlementsList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          <AlertCircle className="h-7 w-7 mx-auto text-slate-300 mb-2" />
                          <p className="font-semibold text-slate-700">No entitlements found</p>
                        </td>
                      </tr>
                    ) : (
                      entitlementsList.map((ent) => {
                        const entId = ent.id || ent.Entitlement_Id;
                        const isSelected = !isCreateEntitlementMode && String(selectedEntitlementId) === String(entId);

                        return (
                          <tr
                            key={String(entId)}
                            onClick={() => handleSelectEntitlementRow(ent)}
                            className={cn(
                              'transition-colors cursor-pointer',
                              isSelected
                                ? 'bg-purple-50/70 border-l-3 border-l-[#6222cc]'
                                : 'hover:bg-slate-50/70'
                            )}
                          >
                            <td className="py-3 px-3 font-mono text-[#6222cc] font-semibold whitespace-nowrap">
                              {ent.Entitlement_Id || `ENT-${ent.id}`}
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                              {ent.Entitlement_Name}
                            </td>
                            <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                              {ent.Entitlement_Type}
                            </td>
                            <td className="py-3 px-3 text-slate-800 font-medium whitespace-nowrap">
                              {ent.Qty_Limit} {ent.Limit_Value ? `(${ent.Limit_Value})` : ''}
                            </td>
                            <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                              {ent.Unit || '-'}
                            </td>
                            <td className="py-3 px-3 text-center whitespace-nowrap">
                              <span
                                className={cn(
                                  'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                                  ent.Status === 'Enabled' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                                )}
                              >
                                {ent.Status}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => handleDeleteEntitlementClick(ent)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Delete Entitlement"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* RIGHT: DEFINE / EDIT ENTITLEMENT FORM IN RIGHT PANEL (COMMENTED OUT — LIST-ONLY VIEW)
            <div className="lg:col-span-5 lg:sticky lg:top-4">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-purple-50 text-[#6222cc] rounded-xl border border-purple-100">
                      <Layers className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {isCreateEntitlementMode ? 'Define New Entitlement' : 'Edit Entitlement'}
                      </h3>
                      <p className="text-[11px] text-slate-500">Configure global product capabilities and quotas</p>
                    </div>
                  </div>

                  {!isCreateEntitlementMode && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleStartCreateEntitlement}
                      className="bg-purple-50 hover:bg-purple-100 text-[#521cb0] text-xs h-7 px-2 font-semibold rounded-lg"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      <span>New</span>
                    </Button>
                  )}
                </div>

                <form onSubmit={handleSaveEntitlementCatalog} className="space-y-3.5 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Entitlement Name *</label>
                    <Input
                      value={entitlementCatalogForm.Entitlement_Name}
                      onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Entitlement_Name: e.target.value })}
                      placeholder="e.g. AI Copilot Addon"
                      className="text-xs h-9 bg-slate-50/70"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Entitlement Type *</label>
                      <select
                        value={entitlementCatalogForm.Entitlement_Type}
                        onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Entitlement_Type: e.target.value as EntitlementType })}
                        className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                      >
                        <option value="Feature">Feature</option>
                        <option value="Addon">Addon</option>
                        <option value="Module">Module</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Quota Rule *</label>
                      <select
                        value={entitlementCatalogForm.Qty_Limit}
                        onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Qty_Limit: e.target.value as QtyLimitType })}
                        className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                      >
                        <option value="Included">Included</option>
                        <option value="Limited">Limited</option>
                        <option value="Unlimited">Unlimited</option>
                      </select>
                    </div>
                  </div>

                  {entitlementCatalogForm.Qty_Limit === 'Limited' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Quota Limit</label>
                        <Input
                          type="number"
                          value={entitlementCatalogForm.Limit_Value ?? 100}
                          onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Limit_Value: Number(e.target.value) })}
                          className="text-xs h-9 bg-slate-50/70"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Unit</label>
                        <Input
                          value={entitlementCatalogForm.Unit || 'Users'}
                          onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Unit: e.target.value })}
                          placeholder="Users, GB, Calls..."
                          className="text-xs h-9 bg-slate-50/70"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Status</label>
                      <select
                        value={entitlementCatalogForm.Status}
                        onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Status: e.target.value as any })}
                        className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-purple-500 outline-none"
                      >
                        <option value="Enabled">Enabled</option>
                        <option value="Disabled">Disabled</option>
                        <option value="Suspended">Suspended</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Scope</label>
                      <Input
                        value={entitlementCatalogForm.Scope ?? ''}
                        onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Scope: e.target.value })}
                        placeholder="Enter scope..."
                        className="text-xs h-9 bg-slate-50/70"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Description</label>
                    <Input
                      value={entitlementCatalogForm.Description || ''}
                      onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Description: e.target.value })}
                      placeholder="Brief capability description..."
                      className="text-xs h-9 bg-slate-50/70"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    {isCreateEntitlementMode && selectedEntitlement && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsCreateEntitlementMode(false)}
                        className="text-xs h-9"
                      >
                        Cancel
                      </Button>
                    )}
                    <Button
                      type="submit"
                      disabled={isCreatingEntitlement || isUpdatingEntitlement}
                      className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold shadow-xs cursor-pointer"
                    >
                      {(isCreatingEntitlement || isUpdatingEntitlement) && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                      <span>{isCreateEntitlementMode ? 'Define Entitlement' : 'Save Changes'}</span>
                    </Button>
                  </div>
                </form>
              </div>
            </div>
            */}
          </div>
        </div>
      )}

      {/* ==============================================================
          TAB 3: TENANT SEAT ALLOCATION - TWO COLUMN SPLIT (LEFT TABLES, RIGHT SIDE PANEL)
         ============================================================== */}
      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: SEAT UTILIZATION & USER ASSIGNMENTS */}
          <div className={cn(isSeatPanelOpen ? 'lg:col-span-7' : 'lg:col-span-12', 'space-y-4')}>
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Tenant Seat Utilization</h3>
                  <p className="text-xs text-slate-500">Live seat consumption against provisioned contractual quotas.</p>
                </div>
                <Input
                  value={assignmentSearch}
                  onChange={(e) => setAssignmentSearch(e.target.value)}
                  placeholder="Search tenant or product..."
                  className="max-w-xs h-8 text-xs"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                      <th className="py-3 px-3">Tenant Name</th>
                      <th className="py-3 px-3">Product</th>
                      <th className="py-3 px-3">License Key</th>
                      <th className="py-3 px-3">Seats</th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {assignmentsList.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          No seat allocations found.
                        </td>
                      </tr>
                    ) : (
                      assignmentsList.map((asg) => (
                        <tr key={String(asg.id)} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 font-semibold text-slate-900">{asg.tenantName}</td>
                          <td className="py-3 px-3 text-slate-700">{asg.product}</td>
                          <td className="py-3 px-3 font-mono text-[#6222cc]">{asg.licenseKey}</td>
                          <td className="py-3 px-3 font-semibold">
                            <span className={asg.overAllocated ? 'text-rose-600 font-bold' : 'text-slate-800'}>
                              {asg.activeSeats} / {asg.totalSeats}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span
                              className={cn(
                                'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                                asg.overAllocated ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                              )}
                            >
                              {asg.overAllocated ? 'Over-Allocated' : 'Compliant'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenManageSeats(asg)}
                                className="text-xs h-7 px-2"
                              >
                                Adjust
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  setSeatPanelMode('assign');
                                  setIsSeatPanelOpen(true);
                                  setAssignSeatForm({
                                    License_Id: asg.id,
                                    License_Key: asg.licenseKey,
                                    Assignee_Name: '',
                                    Assignee_Email: '',
                                    Role_Name: 'Standard User',
                                    Seats_Allocated: 1,
                                  });
                                }}
                                className="text-xs h-7 px-2 bg-[#6222cc] hover:bg-[#521cb0] text-white"
                              >
                                Assign
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* User Seat Assignments (LicenseAssignmentCRUD) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">User Seat Assignments</h3>
                  <p className="text-xs text-slate-500">Individual user seat allocations synced from LicenseAssignment.</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                      <th className="py-3 px-3">Assignment ID</th>
                      <th className="py-3 px-3">Assignee</th>
                      <th className="py-3 px-3">Email</th>
                      <th className="py-3 px-3">Role</th>
                      <th className="py-3 px-3">License Key</th>
                      <th className="py-3 px-3 text-center">Seats</th>
                      <th className="py-3 px-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {userSeatAssignments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">
                          No individual user seat assignments recorded yet.
                        </td>
                      </tr>
                    ) : (
                      userSeatAssignments.map((ua) => (
                        <tr key={ua.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono text-slate-600">{ua.Assignment_Id || `#${ua.id}`}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{ua.Assignee_Name || '—'}</td>
                          <td className="py-2.5 px-3 text-slate-600">{ua.Assignee_Email || '—'}</td>
                          <td className="py-2.5 px-3 text-slate-700">{ua.Role_Name || '—'}</td>
                          <td className="py-2.5 px-3 font-mono text-[#6222cc]">{(ua as any).license_key || ua.License_Key || ua.License_Id}</td>
                          <td className="py-2.5 px-3 text-center font-semibold">{ua.Seats_Allocated ?? 1}</td>
                          <td className="py-2.5 px-3 text-center">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleRevokeSeatAssignment(ua.id, ua.Assignee_Name || `#${ua.id}`)}
                              className="text-xs h-7 px-2.5 text-rose-600 border-rose-200 hover:bg-rose-50"
                            >
                              Revoke
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT: SIDE PANEL FOR ASSIGN USER SEAT / ADJUST TENANT SEATS */}
          {isSeatPanelOpen && (
          <div className="lg:col-span-5 lg:sticky lg:top-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-purple-50 text-[#6222cc] rounded-xl border border-purple-100">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {seatPanelMode === 'adjust' ? 'Adjust Tenant Seats' : 'Assign User Seat'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {seatPanelMode === 'adjust'
                        ? `Modify entitled seat quota for ${editingAssignment?.License_Key || 'selected license'}`
                        : 'Allocate a license seat to an individual user'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {seatPanelMode === 'adjust' && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setSeatPanelMode('assign')}
                      className="bg-purple-50 hover:bg-purple-100 text-[#6222cc] text-xs h-7 px-2 font-semibold rounded-lg"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      <span>Assign Seat</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Close seat panel"
                    onClick={() => setIsSeatPanelOpen(false)}
                    className="h-7 w-7 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {seatPanelMode === 'adjust' && editingAssignment ? (
                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">License Key</label>
                    <Input
                      value={editingAssignment.License_Key || ''}
                      disabled
                      className="text-xs h-9 bg-slate-100 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Total Entitled Seats *</label>
                    <Input
                      type="number"
                      min={1}
                      value={manageSeatsCount}
                      onChange={(e) => setManageSeatsCount(Number(e.target.value))}
                      className="text-xs h-9 bg-slate-50/70"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSeatPanelMode('assign')}
                      className="text-xs h-9"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      disabled={isUpdatingLicense}
                      onClick={handleManageSeatsSubmit}
                      className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold"
                    >
                      {isUpdatingLicense ? 'Saving...' : 'Save Seats'}
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAssignSeatSubmit} className="space-y-3.5 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">License *</label>
                    <select
                      value={String(assignSeatForm.License_Id || assignmentsList[0]?.id || '')}
                      onChange={(e) => {
                        const found = assignmentsList.find((a) => String(a.id) === e.target.value);
                        setAssignSeatForm({
                          ...assignSeatForm,
                          License_Id: e.target.value,
                          License_Key: found?.licenseKey || '',
                        });
                      }}
                      className="w-full h-9 rounded-lg border border-slate-200 px-2.5 bg-slate-50/70 text-xs"
                    >
                      {assignmentsList.map((a) => (
                        <option key={String(a.id)} value={String(a.id)}>
                          {a.licenseKey} — {a.tenantName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Assignee Name *</label>
                    <Input
                      required
                      value={assignSeatForm.Assignee_Name}
                      onChange={(e) => setAssignSeatForm({ ...assignSeatForm, Assignee_Name: e.target.value })}
                      placeholder="e.g. John Doe"
                      className="text-xs h-9 bg-slate-50/70"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Assignee Email</label>
                      <Input
                        type="email"
                        value={assignSeatForm.Assignee_Email}
                        onChange={(e) => setAssignSeatForm({ ...assignSeatForm, Assignee_Email: e.target.value })}
                        placeholder="user@company.com"
                        className="text-xs h-9 bg-slate-50/70"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Role</label>
                      <Input
                        value={assignSeatForm.Role_Name}
                        onChange={(e) => setAssignSeatForm({ ...assignSeatForm, Role_Name: e.target.value })}
                        placeholder="Standard User"
                        className="text-xs h-9 bg-slate-50/70"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Seats Allocated</label>
                    <Input
                      type="number"
                      min={1}
                      value={assignSeatForm.Seats_Allocated}
                      onChange={(e) => setAssignSeatForm({ ...assignSeatForm, Seats_Allocated: Number(e.target.value) })}
                      className="text-xs h-9 bg-slate-50/70"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button
                      type="submit"
                      disabled={isCreatingAssignment || assignmentsList.length === 0}
                      className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
                    >
                      {isCreatingAssignment && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                      <span>{isCreatingAssignment ? 'Assigning...' : 'Assign Seat'}</span>
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
          )}
        </div>
      )}

      {/* ==============================================================
          TAB 4: COMPLIANCE & AUDITS
         ============================================================== */}
      {activeTab === 'compliance' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Live License Compliance &amp; Audits</h3>
                <p className="text-xs text-slate-500">Real-time compliance evaluation across seat utilization, entitlement limits, and license validity.</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={complianceFilter === 'alerts' ? 'default' : 'outline'}
                  onClick={() => setComplianceFilter('alerts')}
                  className={cn('text-xs h-8', complianceFilter === 'alerts' && 'bg-[#6222cc] text-white hover:bg-[#521cb0]')}
                >
                  Alerts Only
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={complianceFilter === 'all' ? 'default' : 'outline'}
                  onClick={() => setComplianceFilter('all')}
                  className={cn('text-xs h-8', complianceFilter === 'all' && 'bg-[#6222cc] text-white hover:bg-[#521cb0]')}
                >
                  All Licenses ({complianceRowsAll.length})
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                    <th className="py-3 px-3">Severity</th>
                    <th className="py-3 px-3">Tenant</th>
                    <th className="py-3 px-3">License Key</th>
                    <th className="py-3 px-3">Issue / Telemetry</th>
                    <th className="py-3 px-3">Details</th>
                    <th className="py-3 px-3 text-center">Compliance</th>
                    <th className="py-3 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {complianceAlertsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-emerald-600 font-semibold">
                        <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500 mb-2" />
                        All tenant licenses are currently fully compliant!
                      </td>
                    </tr>
                  ) : (
                    complianceAlertsList.map((alert) => (
                      <tr key={alert.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <span
                            className={cn(
                              'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                              alert.severity === 'Critical'
                                ? 'bg-rose-100 text-rose-700'
                                : alert.severity === 'Warning'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-emerald-100 text-emerald-700'
                            )}
                          >
                            {alert.severity}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">{alert.tenantName}</td>
                        <td className="py-3 px-3 font-mono text-[#6222cc]">{alert.licenseKey}</td>
                        <td className="py-3 px-3 font-semibold text-slate-800">{alert.issue}</td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs">{alert.details}</td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={cn(
                              'text-[10px] font-semibold px-2 py-0.5 rounded-full',
                              alert.status === 'Compliant'
                                ? 'bg-emerald-100 text-emerald-700'
                                : alert.status === 'Attention Required'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-rose-100 text-rose-700'
                            )}
                          >
                            {alert.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {alert.licenseStatus === 'Suspended' || alert.licenseStatus === 'Revoked' ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isRunningLicenseAction}
                                onClick={() => handleLicenseQuickAction(alert.licenseId, 'activate', alert.licenseKey)}
                                className="text-xs h-7 px-2.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                              >
                                Activate
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setExtendTarget({
                                    id: alert.licenseId,
                                    licenseKey: alert.licenseKey,
                                    customerTenant: alert.tenantName,
                                    validTo: alert.validTo,
                                  });
                                  setExtendDays(365);
                                }}
                                className="text-xs h-7 px-2.5"
                              >
                                Extend
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          TAB 5: RENEWALS QUEUE
         ============================================================== */}
      {activeTab === 'renewals' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Upcoming License Renewals</h3>
                <p className="text-xs text-slate-500">Monitor expiration dates, toggle auto-renew, and process extensions via LicenseAction &amp; LicenseRenewal.</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'expiring_30', label: 'Expiring ≤ 30d' },
                    { id: 'auto_renew', label: 'Auto-Renew' },
                    { id: 'manual', label: 'Manual' },
                  ] as const
                ).map((pill) => (
                  <Button
                    key={pill.id}
                    type="button"
                    size="sm"
                    variant={renewalQueueFilter === pill.id ? 'default' : 'outline'}
                    onClick={() => setRenewalQueueFilter(pill.id)}
                    className={cn('text-xs h-7 px-2.5', renewalQueueFilter === pill.id && 'bg-[#6222cc] text-white hover:bg-[#521cb0]')}
                  >
                    {pill.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                    <th className="py-3 px-3">License Key</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Product</th>
                    <th className="py-3 px-3">Expiry Date</th>
                    <th className="py-3 px-3">Days Remaining</th>
                    <th className="py-3 px-3">Auto-Renew</th>
                    <th className="py-3 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {renewalsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No renewals found.
                      </td>
                    </tr>
                  ) : (
                    renewalsList.map((ren) => (
                      <tr key={ren.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 font-mono text-[#6222cc] font-semibold">{ren.licenseKey}</td>
                        <td className="py-3 px-3 font-semibold text-slate-900">{ren.customerTenant}</td>
                        <td className="py-3 px-3 text-slate-700">{ren.product}</td>
                        <td className="py-3 px-3 text-slate-800">{ren.expiryDate}</td>
                        <td className="py-3 px-3 font-semibold text-slate-800">
                          <span className={ren.daysRemaining < 30 ? 'text-amber-600 font-bold' : ''}>
                            {ren.daysRemaining} days
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => handleToggleAutoRenew(ren.rawLicense)}
                            className={cn(
                              'text-[10px] font-semibold px-2 py-0.5 rounded-full cursor-pointer',
                              ren.autoRenew ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                            )}
                          >
                            {ren.autoRenew ? 'Enabled' : 'Disabled'}
                          </button>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setExtendTarget({
                                id: ren.numericId,
                                licenseKey: ren.licenseKey,
                                customerTenant: ren.customerTenant,
                                validTo: ren.expiryDate,
                              });
                              setExtendDays(365);
                              setExtendNotes('');
                            }}
                            className="text-xs h-7 px-2.5"
                          >
                            Extend
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Renewal History (LicenseRenewal) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Renewal &amp; Extension History</h3>
              <p className="text-xs text-slate-500">Recorded extensions and renewals from LicenseRenewal.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                    <th className="py-3 px-3">Renewal ID</th>
                    <th className="py-3 px-3">License</th>
                    <th className="py-3 px-3">Previous Expiry</th>
                    <th className="py-3 px-3">New Expiry</th>
                    <th className="py-3 px-3">Extended</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {renewalHistoryList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No renewal history recorded yet.
                      </td>
                    </tr>
                  ) : (
                    renewalHistoryList.map((rh) => (
                      <tr key={rh.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono text-slate-600">{rh.Renewal_Id || `#${rh.id}`}</td>
                        <td className="py-2.5 px-3 font-mono text-[#6222cc]">{rh.License_Key || rh.License_Id}</td>
                        <td className="py-2.5 px-3 text-slate-600">{rh.Previous_Valid_To || '—'}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{rh.New_Valid_To || '—'}</td>
                        <td className="py-2.5 px-3 text-slate-700">+{rh.Extended_Days ?? 0} days</td>
                        <td className="py-2.5 px-3 text-slate-700">{rh.Renewal_Type || 'Manual Extension'}</td>
                        <td className="py-2.5 px-3">
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                            {rh.Renewal_Status || 'Completed'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate">{rh.Notes || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          MODAL: EXTEND / RENEW LICENSE (Tab 4 & Tab 5 - LicenseActionAPI)
         ============================================================== */}
      <Dialog open={Boolean(extendTarget)} onOpenChange={(open) => !open && setExtendTarget(null)}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Extend License Validity</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Extend {extendTarget?.licenseKey} ({extendTarget?.customerTenant}) — current expiry: {extendTarget?.validTo || '—'}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Extension Duration (Days)</label>
              <div className="flex gap-2 mb-2">
                {[30, 90, 180, 365].map((days) => (
                  <Button
                    key={days}
                    type="button"
                    size="sm"
                    variant={extendDays === days ? 'default' : 'outline'}
                    onClick={() => setExtendDays(days)}
                    className={cn('text-xs h-7 px-2.5', extendDays === days && 'bg-[#6222cc] text-white hover:bg-[#521cb0]')}
                  >
                    +{days}d
                  </Button>
                ))}
              </div>
              <Input
                type="number"
                min={1}
                value={extendDays}
                onChange={(e) => setExtendDays(Number(e.target.value))}
                className="text-xs h-9"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Renewal Notes</label>
              <Input
                value={extendNotes}
                onChange={(e) => setExtendNotes(e.target.value)}
                placeholder="Reason for extension or renewal reference..."
                className="text-xs h-9"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setExtendTarget(null)} className="text-xs h-9">
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isRunningLicenseAction}
              onClick={handleExtendLicenseSubmit}
              className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold"
            >
              {isRunningLicenseAction ? 'Extending...' : 'Confirm Extension'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDeleteDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title={`Delete ${itemToDelete?.type === 'license' ? 'License' : 'Entitlement'}?`}
        description={`Are you sure you want to delete "${itemToDelete?.name}"? This action cannot be undone.`}
        isDeleting={isDeletingLicense || isDeletingEntitlement}
      />
    </div>
  );
}
