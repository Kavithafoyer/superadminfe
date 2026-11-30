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
  LicenseMasterRecord,
  LicenseEntitlementRecord,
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

const DEFAULT_NEW_LICENSE_ENTITLEMENTS: NestedEntitlementPayload[] = [
  { Entitlement_Name: 'Core Modules', Entitlement_Type: 'Module', Qty_Limit: 'Included', Status: 'Enabled' },
  { Entitlement_Name: 'AI Lead Scoring', Entitlement_Type: 'Feature', Qty_Limit: 'Limited', Limit_Value: 50, Unit: 'Users', Status: 'Enabled' },
  { Entitlement_Name: 'Cloud Storage', Entitlement_Type: 'Storage', Qty_Limit: 'Limited', Limit_Value: 100, Unit: 'GB', Status: 'Enabled' },
];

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
  const [licenseRightTab, setLicenseRightTab] = useState<'overview' | 'edit'>('overview');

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

  // Manage Seats Modal for Assignment Tab
  const [isManageSeatsModalOpen, setIsManageSeatsModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<LicenseMasterRecord | null>(null);
  const [manageSeatsCount, setManageSeatsCount] = useState<number>(50);

  // Form States - Create License
  const [newLicenseForm, setNewLicenseForm] = useState<CreateLicenseMasterPayload>({
    Customer_Id: 1,
    Product_Id: 1,
    Plan_Id: 1,
    ProductEdition_id: 1,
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
    entitlements: [...DEFAULT_NEW_LICENSE_ENTITLEMENTS],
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
    Description: '',
    Is_Active: true,
  });

  // Custom Entitlement builder input in create form
  const [newEntitlementInputName, setNewEntitlementInputName] = useState('');
  const [newEntitlementInputType, setNewEntitlementInputType] = useState<EntitlementType>('Feature');
  const [newEntitlementInputLimit, setNewEntitlementInputLimit] = useState<QtyLimitType>('Included');

  // Dropdowns from backend
  const { data: productDropdownList = [] } = useGetProductDropdownQuery();
  const { data: accountList = [] } = useGetAccountFullListQuery();

  // Set default ids once dropdowns load
  useEffect(() => {
    if (accountList.length > 0 && !newLicenseForm.Customer_Id) {
      setNewLicenseForm((prev) => ({ ...prev, Customer_Id: accountList[0].id }));
    }
  }, [accountList, newLicenseForm.Customer_Id]);

  useEffect(() => {
    if (productDropdownList.length > 0 && !newLicenseForm.Product_Id) {
      setNewLicenseForm((prev) => ({ ...prev, Product_Id: productDropdownList[0].id }));
    }
  }, [productDropdownList, newLicenseForm.Product_Id]);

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

  // Export Hooks & State (GET /default/superadmin/LicenseMasterExport/?Status=Active)
  const [triggerExportLicenses, { isFetching: isExportingQuery }] = useLazyExportLicenseMasterQuery();
  const [isExportingDirect, setIsExportingDirect] = useState(false);
  const isExporting = isExportingQuery || isExportingDirect;

  // Active Selected License for Side Panel
  const selectedLicense = useMemo(() => {
    if (selectedLicenseKey) {
      const found = licenses.find(
        (l) => l.License_Key === selectedLicenseKey || l.License_Id === selectedLicenseKey || String(l.id) === selectedLicenseKey
      );
      if (found) return found;
    }
    return licenses[0] || null;
  }, [licenses, selectedLicenseKey]);

  // Sync selected license to edit form
  useEffect(() => {
    if (selectedLicense && !isCreateLicenseMode) {
      setEditingLicense({
        License_Key: selectedLicense.License_Key,
        id: selectedLicense.id,
        Customer_Id: selectedLicense.Customer_Id,
        Product_Id: selectedLicense.Product_Id,
        Entitled_Users: selectedLicense.Entitled_Users ?? 50,
        Valid_To: selectedLicense.Valid_To || '',
        Status: selectedLicense.Status || 'Active',
        Auto_Renew: selectedLicense.Auto_Renew ?? true,
        Notes: selectedLicense.Notes || '',
        Updated_By: 1,
      });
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
        Description: selectedEntitlement.Description || '',
        Is_Active: selectedEntitlement.Is_Active ?? true,
      });
    }
  }, [selectedEntitlement, isCreateEntitlementMode]);

  // Assignments aggregated from live licenses
  const assignmentsList = useMemo(() => {
    return licenses.map((lic) => {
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
        lastAssigned: lic.Valid_From || lic.Created_Date || 'Recently',
        overAllocated: assigned > entitled,
        rawLicense: lic,
      };
    }).filter((item) => {
      if (!assignmentSearch.trim()) return true;
      const q = assignmentSearch.toLowerCase();
      return (
        item.tenantName.toLowerCase().includes(q) ||
        item.product.toLowerCase().includes(q) ||
        item.licenseKey.toLowerCase().includes(q)
      );
    });
  }, [licenses, assignmentSearch]);

  // Compliance Alerts aggregated from live licenses
  const complianceAlertsList = useMemo(() => {
    const alerts: Array<{
      id: string;
      severity: 'Critical' | 'Warning' | 'Info';
      tenantName: string;
      licenseKey: string;
      issue: string;
      details: string;
      detectedAt: string;
      status: 'Open' | 'Grace Period' | 'Resolved';
      rawLicense: LicenseMasterRecord;
    }> = [];

    licenses.forEach((lic) => {
      const tenant = lic.customer_name || lic.Customer_Name || lic.customerTenant || `Tenant #${lic.Customer_Id || '-'}`;
      const lKey = lic.License_Key || lic.licenseKey || 'N/A';
      const entitled = Number(lic.Entitled_Users) || 0;
      const assigned = Number(lic.Assigned_Users) || 0;

      if (lic.Status === 'Suspended') {
        alerts.push({
          id: `susp-${lic.id || lKey}`,
          severity: 'Critical',
          tenantName: tenant,
          licenseKey: lKey,
          issue: 'License Suspended',
          details: 'Subscription suspended by administrator or payment gateway.',
          detectedAt: lic.Updated_Date || 'Today',
          status: 'Open',
          rawLicense: lic,
        });
      }

      if (assigned > entitled) {
        alerts.push({
          id: `over-${lic.id || lKey}`,
          severity: 'Critical',
          tenantName: tenant,
          licenseKey: lKey,
          issue: `Seat Over-allocation (${assigned}/${entitled})`,
          details: `Tenant has allocated ${assigned} seats exceeding maximum limit of ${entitled}.`,
          detectedAt: 'Live Telemetry',
          status: 'Open',
          rawLicense: lic,
        });
      }

      if (lic.Status === 'Expiring') {
        alerts.push({
          id: `exp-${lic.id || lKey}`,
          severity: 'Warning',
          tenantName: tenant,
          licenseKey: lKey,
          issue: `License Expiring Soon (${lic.Valid_To})`,
          details: 'Grace period countdown active. Auto-renewal status pending.',
          detectedAt: 'Scheduler',
          status: 'Grace Period',
          rawLicense: lic,
        });
      }
    });

    return alerts;
  }, [licenses]);

  // Renewals Queue aggregated from live licenses
  const renewalsList = useMemo(() => {
    return licenses.map((lic) => {
      const expiry = lic.Valid_To ? new Date(lic.Valid_To) : new Date();
      const diffDays = Math.ceil((expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      return {
        id: String(lic.id || lic.License_Key),
        licenseKey: lic.License_Key || lic.licenseKey || 'N/A',
        customerTenant: lic.customer_name || lic.Customer_Name || lic.customerTenant || `Customer #${lic.Customer_Id}`,
        product: lic.product_name || lic.Product_Name || lic.product || 'Pegatto CRM',
        planEdition: lic.edition_name || lic.Edition_Name || lic.planEdition || 'Standard',
        expiryDate: lic.Valid_To || '2026-12-31',
        daysRemaining: diffDays,
        contractValue: `$${((lic.Entitled_Users || 10) * 120).toLocaleString()}/yr`,
        renewalStatus: lic.Auto_Renew ? 'Auto-Renew Queued' : 'Pending Action',
        paymentMethod: 'Credit Card (Auto-Pay)',
        autoRenew: Boolean(lic.Auto_Renew),
        rawLicense: lic,
      };
    });
  }, [licenses]);

  // Handlers for License Create/Edit
  const handleStartCreateLicense = useCallback(() => {
    setIsCreateLicenseMode(true);
    setNewLicenseForm({
      Customer_Id: accountList[0]?.id || 1,
      Product_Id: productDropdownList[0]?.id || 1,
      Plan_Id: 1,
      ProductEdition_id: 1,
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
      entitlements: [...DEFAULT_NEW_LICENSE_ENTITLEMENTS],
    });
  }, [accountList, productDropdownList]);

  const handleSelectLicenseRow = useCallback((lKey: string | null) => {
    setSelectedLicenseKey(lKey);
    setIsCreateLicenseMode(false);
    setLicenseRightTab('overview');
  }, []);

  const handleCreateLicenseSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
      const payload: CreateLicenseMasterPayload = {
        ...newLicenseForm,
        Is_Active: isAct,
      };
      const res = await createLicenseMutation(payload).unwrap();
      toast.success('License issued successfully!');
      setIsCreateLicenseMode(false);
      setLicenseRightTab('overview');
      if (res?.License_Key) {
        setSelectedLicenseKey(res.License_Key);
      }
      refetchLicenses();
      refetchKpi();
    } catch (err: any) {
      const msg = err?.data?.message || err?.data?.detail || err?.data?.error || 'Failed to issue license';
      toast.error(msg);
    }
  };

  const handleUpdateLicenseSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingLicense) return;

    try {
      const isAct = editingLicense.Status === 'Active' || editingLicense.Status === 'Expiring';
      const payload: UpdateLicenseMasterPayload = {
        ...editingLicense,
        Is_Active: isAct,
      };
      await updateLicenseMutation(payload).unwrap();
      toast.success('License updated successfully!');
      setLicenseRightTab('overview');
      refetchLicenses();
      refetchKpi();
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
    if (!newEntitlementInputName.trim()) {
      toast.error('Enter an entitlement name');
      return;
    }
    const current = newLicenseForm.entitlements || [];
    setNewLicenseForm({
      ...newLicenseForm,
      entitlements: [
        ...current,
        {
          Entitlement_Name: newEntitlementInputName.trim(),
          Entitlement_Type: newEntitlementInputType,
          Qty_Limit: newEntitlementInputLimit,
          Status: 'Enabled',
        },
      ],
    });
    setNewEntitlementInputName('');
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
    setIsManageSeatsModalOpen(true);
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
      setIsManageSeatsModalOpen(false);
      refetchLicenses();
      refetchKpi();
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
    } catch (err: any) {
      toast.error('Failed to update auto-renew');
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
        let colorTheme = 'text-[#6366f1] bg-purple-50 border-purple-100';
        if (c.key === 'total_licenses') {
          icon = Key;
          colorTheme = 'text-[#6366f1] bg-purple-50 border-purple-100';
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
        colorTheme: 'text-[#6366f1] bg-purple-50 border-purple-100',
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

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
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
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6366f1]" />
            ) : (
              <Download className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{isExporting ? 'Exporting...' : 'Export'}</span>
          </Button>

          {activeTab === 'licenses' ? (
            <Button
              type="button"
              onClick={handleStartCreateLicense}
              className="bg-[#6366f1] hover:bg-[#4f46e5] text-white font-medium text-xs sm:text-sm h-9 px-4 rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Issue New License</span>
            </Button>
          ) : activeTab === 'entitlements' ? (
            <Button
              type="button"
              onClick={handleStartCreateEntitlement}
              className="bg-[#6366f1] hover:bg-[#4f46e5] text-white font-medium text-xs sm:text-sm h-9 px-4 rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Define Entitlement</span>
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
                    <Loader2 className="h-5 w-5 animate-spin text-[#6366f1]" />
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
      <div className="border-b border-slate-200">
        <nav className="flex space-x-6 sm:space-x-8 text-xs sm:text-sm">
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
                'pb-3 font-semibold transition-all relative cursor-pointer',
                activeTab === tab.id
                  ? 'text-[#6366f1] border-b-2 border-[#6366f1] -mb-[1px]'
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 flex-1 max-w-2xl">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Product</label>
                  <select
                    value={filterProduct}
                    onChange={(e) => {
                      setFilterProduct(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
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
                    className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-slate-800 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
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
                  className="text-xs text-[#6366f1] h-8"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>

          {/* MAIN 2-COLUMN SECTION: DIRECTORY (LEFT 7 COLS) & RIGHT PANEL (CREATE / OVERVIEW 5 COLS) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: LICENSES TABLE */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4 text-[#6366f1]" />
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
                  className="text-xs text-[#6366f1] hover:bg-purple-50 h-7 px-2 font-semibold gap-1"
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
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#6366f1] mb-2" />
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
                            className="mt-3 text-xs text-[#6366f1] border-purple-200 hover:bg-purple-50"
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
                                ? 'bg-indigo-50/70 border-l-3 border-l-[#6366f1]'
                                : 'hover:bg-slate-50/70'
                            )}
                          >
                            <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                              <span className="font-mono text-[#6366f1] text-[11px]">{lKey}</span>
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
                                  className="p-1 rounded text-slate-400 hover:text-[#6366f1] hover:bg-slate-100 cursor-pointer"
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
                  <span className="h-6 px-2 rounded bg-[#6366f1] text-white font-semibold flex items-center justify-center">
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

            {/* RIGHT COLUMN: CREATE FORM IN PLACE OF OVERVIEW (5 COLS) */}
            <div className="lg:col-span-5 sticky top-4">
              {isCreateLicenseMode ? (
                /* ==============================================================
                   MODE A: CREATE NEW LICENSE FORM (IN PLACE OF OVERVIEW, NO POPUP)
                   ============================================================== */
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                  {/* Create Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-indigo-50 text-[#6366f1] rounded-xl border border-indigo-100">
                        <Key className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">Issue New License</h3>
                        <p className="text-[11px] text-slate-500">Provision license key &amp; allocate seats in real-time</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="bg-indigo-100 text-[#4f46e5] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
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
                    {/* Row 1: Customer Account & Product */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Customer / Account *</label>
                        <select
                          value={newLicenseForm.Customer_Id}
                          onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Customer_Id: Number(e.target.value) || e.target.value })}
                          className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                        >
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
                          onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Product_Id: Number(e.target.value) || e.target.value })}
                          className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                        >
                          {productDropdownList.map((prod) => (
                            <option key={prod.id} value={prod.id}>
                              {prod.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Row 2: License Type & Entitled Seats */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">License Model *</label>
                        <select
                          value={newLicenseForm.License_Type}
                          onChange={(e) => setNewLicenseForm({ ...newLicenseForm, License_Type: e.target.value as any })}
                          className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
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
                    <div className="grid grid-cols-2 gap-3">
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
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Initial Status</label>
                        <select
                          value={newLicenseForm.Status}
                          onChange={(e) => setNewLicenseForm({ ...newLicenseForm, Status: e.target.value as LicenseStatus })}
                          className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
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
                            className="rounded border-slate-300 accent-[#6366f1] text-[#6366f1] h-4 w-4"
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

                    {/* Entitlements Builder (Inline in the create form) */}
                    <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-[#6366f1]" />
                          Attached Entitlements ({(newLicenseForm.entitlements || []).length})
                        </span>
                        <span className="text-[10px] text-slate-400">Included with this key</span>
                      </div>

                      {/* Entitlement chips */}
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                        {(newLicenseForm.entitlements || []).map((ent, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200 text-[11px]"
                          >
                            <div>
                              <span className="font-semibold text-slate-800">{ent.Entitlement_Name}</span>
                              <span className="text-slate-500 ml-1.5 text-[10px]">
                                ({ent.Entitlement_Type} • {ent.Qty_Limit})
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemovePresetEntitlement(idx)}
                              className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Quick add entitlement to new license */}
                      <div className="pt-2 border-t border-slate-200/80 flex items-center gap-1.5">
                        <Input
                          placeholder="Feature or Add-on name..."
                          value={newEntitlementInputName}
                          onChange={(e) => setNewEntitlementInputName(e.target.value)}
                          className="h-7 text-xs bg-white flex-1"
                        />
                        <select
                          value={newEntitlementInputType}
                          onChange={(e) => setNewEntitlementInputType(e.target.value as any)}
                          className="h-7 text-[11px] bg-white border border-slate-200 rounded-md px-1.5"
                        >
                          <option value="Feature">Feature</option>
                          <option value="Module">Module</option>
                          <option value="Storage">Storage</option>
                          <option value="API">API</option>
                        </select>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleAddPresetEntitlement}
                          className="h-7 text-xs px-2 border-indigo-200 text-[#6366f1] hover:bg-indigo-50"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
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
                      <Button
                        type="submit"
                        disabled={isCreatingLicense}
                        className="bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs h-9 px-4 font-semibold shadow-xs cursor-pointer"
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
                        <span className="text-xs font-mono font-bold text-[#6366f1]">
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
                        className="bg-indigo-50 hover:bg-indigo-100 text-[#4f46e5] text-xs h-7 px-2 font-semibold rounded-lg"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        <span>New</span>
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
                          ? 'bg-slate-900 text-white shadow-2xs'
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
                          ? 'bg-slate-900 text-white shadow-2xs'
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
                      <div className="grid grid-cols-2 gap-3 text-xs">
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
                                  className={cn('h-full transition-all', isOver ? 'bg-rose-500' : 'bg-[#6366f1]')}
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
                            <Layers className="h-3.5 w-3.5 text-[#6366f1]" />
                            Nested Entitlements ({(selectedLicense.entitlements || []).length})
                          </h4>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsAddingInlineEntitlement(!isAddingInlineEntitlement)}
                            className="text-[11px] h-7 text-[#6366f1] hover:bg-purple-50"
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

                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={inlineEntitlementType}
                                onChange={(e) => setInlineEntitlementType(e.target.value as any)}
                                className="bg-white border border-slate-200 rounded-lg p-1.5 text-[11px]"
                              >
                                <option value="Feature">Feature</option>
                                <option value="Addon">Addon</option>
                                <option value="Module">Module</option>
                                <option value="Storage">Storage</option>
                                <option value="API">API</option>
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
                              <div className="grid grid-cols-2 gap-2">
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
                                className="h-7 text-[11px] bg-[#6366f1] text-white"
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
                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Entitled Seats</label>
                          <Input
                            type="number"
                            min={1}
                            value={editingLicense.Entitled_Users ?? 50}
                            onChange={(e) => setEditingLicense({ ...editingLicense, Entitled_Users: Number(e.target.value) })}
                            className="text-xs h-9 bg-slate-50/70"
                          />
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Valid To (Expiration Date)</label>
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

                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">License Status</label>
                          <select
                            value={editingLicense.Status}
                            onChange={(e) => setEditingLicense({ ...editingLicense, Status: e.target.value as LicenseStatus })}
                            className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                          >
                            <option value="Active">Active</option>
                            <option value="Expiring">Expiring</option>
                            <option value="Suspended">Suspended</option>
                            <option value="Revoked">Revoked</option>
                          </select>
                        </div>

                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Notes / Terms</label>
                          <Input
                            value={editingLicense.Notes || ''}
                            onChange={(e) => setEditingLicense({ ...editingLicense, Notes: e.target.value })}
                            className="text-xs h-9 bg-slate-50/70"
                          />
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            checked={Boolean(editingLicense.Auto_Renew)}
                            onChange={(e) => setEditingLicense({ ...editingLicense, Auto_Renew: e.target.checked })}
                            className="rounded border-slate-300 accent-[#6366f1] text-[#6366f1] h-4 w-4"
                          />
                          <span className="text-slate-700 font-medium text-xs">Enable Automatic Renewal</span>
                        </label>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setLicenseRightTab('overview')}
                            className="text-xs h-9"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            disabled={isUpdatingLicense}
                            className="bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs h-9 px-4 font-semibold shadow-xs"
                          >
                            {isUpdatingLicense && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                            <span>Save Changes</span>
                          </Button>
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
                    className="mt-3 bg-[#6366f1] text-white text-xs h-8 px-3"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    <span>Issue First License</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          TAB 2: ENTITLEMENTS CATALOG - TWO COLUMN (LEFT DIRECTORY, RIGHT DEFINE/EDIT FORM)
         ============================================================== */}
      {activeTab === 'entitlements' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT: ENTITLEMENTS TABLE (7 COLS) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#6366f1]" />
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
                    <option value="Module">Module</option>
                    <option value="Storage">Storage</option>
                    <option value="API">API</option>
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
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#6366f1] mb-2" />
                          <span>Loading entitlements...</span>
                        </td>
                      </tr>
                    ) : entitlementsList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          <AlertCircle className="h-7 w-7 mx-auto text-slate-300 mb-2" />
                          <p className="font-semibold text-slate-700">No entitlements found</p>
                          <Button
                            type="button"
                            onClick={handleStartCreateEntitlement}
                            className="mt-3 text-xs bg-[#6366f1] text-white"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            <span>Define New Entitlement</span>
                          </Button>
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
                                ? 'bg-indigo-50/70 border-l-3 border-l-[#6366f1]'
                                : 'hover:bg-slate-50/70'
                            )}
                          >
                            <td className="py-3 px-3 font-mono text-[#6366f1] font-semibold whitespace-nowrap">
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

            {/* RIGHT: DEFINE / EDIT ENTITLEMENT FORM IN RIGHT PANEL (5 COLS, NO POPUP) */}
            <div className="lg:col-span-5 sticky top-4">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-indigo-50 text-[#6366f1] rounded-xl border border-indigo-100">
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
                      className="bg-indigo-50 hover:bg-indigo-100 text-[#4f46e5] text-xs h-7 px-2 font-semibold rounded-lg"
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

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Entitlement Type *</label>
                      <select
                        value={entitlementCatalogForm.Entitlement_Type}
                        onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Entitlement_Type: e.target.value as EntitlementType })}
                        className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                      >
                        <option value="Feature">Feature</option>
                        <option value="Addon">Addon</option>
                        <option value="Module">Module</option>
                        <option value="Storage">Storage</option>
                        <option value="API">API</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Quota Rule *</label>
                      <select
                        value={entitlementCatalogForm.Qty_Limit}
                        onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Qty_Limit: e.target.value as QtyLimitType })}
                        className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                      >
                        <option value="Included">Included</option>
                        <option value="Limited">Limited</option>
                        <option value="Unlimited">Unlimited</option>
                      </select>
                    </div>
                  </div>

                  {entitlementCatalogForm.Qty_Limit === 'Limited' && (
                    <div className="grid grid-cols-2 gap-3">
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

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Status</label>
                      <select
                        value={entitlementCatalogForm.Status}
                        onChange={(e) => setEntitlementCatalogForm({ ...entitlementCatalogForm, Status: e.target.value as any })}
                        className="w-full bg-slate-50/70 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                      >
                        <option value="Enabled">Enabled</option>
                        <option value="Disabled">Disabled</option>
                        <option value="Suspended">Suspended</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Scope</label>
                      <span className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center text-slate-600 font-medium">
                        Global Catalog
                      </span>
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
                      className="bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs h-9 px-4 font-semibold shadow-xs cursor-pointer"
                    >
                      {(isCreatingEntitlement || isUpdatingEntitlement) && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                      <span>{isCreateEntitlementMode ? 'Define Entitlement' : 'Save Changes'}</span>
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          TAB 3: TENANT SEAT ALLOCATION
         ============================================================== */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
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
                    <th className="py-3 px-3">Seats (Assigned / Entitled)</th>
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
                        <td className="py-3 px-3 font-mono text-[#6366f1]">{asg.licenseKey}</td>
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
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenManageSeats(asg)}
                            className="text-xs h-7 px-2.5"
                          >
                            Adjust Seats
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
      )}

      {/* ==============================================================
          TAB 4: COMPLIANCE & AUDITS
         ============================================================== */}
      {activeTab === 'compliance' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Live License Compliance Alerts</h3>
              <p className="text-xs text-slate-500">Real-time alerts for seat overallocation, suspension, and imminent expirations.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                    <th className="py-3 px-3">Severity</th>
                    <th className="py-3 px-3">Tenant</th>
                    <th className="py-3 px-3">License Key</th>
                    <th className="py-3 px-3">Issue</th>
                    <th className="py-3 px-3">Details</th>
                    <th className="py-3 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {complianceAlertsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-emerald-600 font-semibold">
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
                              alert.severity === 'Critical' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                            )}
                          >
                            {alert.severity}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">{alert.tenantName}</td>
                        <td className="py-3 px-3 font-mono text-[#6366f1]">{alert.licenseKey}</td>
                        <td className="py-3 px-3 font-semibold text-slate-800">{alert.issue}</td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs">{alert.details}</td>
                        <td className="py-3 px-3 text-center">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {alert.status}
                          </span>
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
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Upcoming License Renewals</h3>
                <p className="text-xs text-slate-500">Monitor expiration dates and automated renewal statuses.</p>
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
                        <td className="py-3 px-3 font-mono text-[#6366f1] font-semibold">{ren.licenseKey}</td>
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
                              setActiveTab('licenses');
                              setSelectedLicenseKey(ren.licenseKey);
                              setIsCreateLicenseMode(false);
                              setLicenseRightTab('edit');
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
        </div>
      )}

      {/* ==============================================================
          MODAL: MANAGE SEATS (For Tab 3 quick adjustment)
         ============================================================== */}
      <Dialog open={isManageSeatsModalOpen} onOpenChange={setIsManageSeatsModalOpen}>
        <DialogContent className="sm:max-w-sm bg-white">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Adjust Tenant Seats</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Modify entitled seats for {editingAssignment?.License_Key}.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            <label className="font-semibold text-slate-700 text-xs block mb-1">Total Entitled Seats</label>
            <Input
              type="number"
              min={1}
              value={manageSeatsCount}
              onChange={(e) => setManageSeatsCount(Number(e.target.value))}
              className="text-xs h-9"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setIsManageSeatsModalOpen(false)} className="text-xs h-9">
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleManageSeatsSubmit}
              className="bg-[#6366f1] hover:bg-[#4f46e5] text-white text-xs h-9 px-4 font-semibold"
            >
              Save Seats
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
