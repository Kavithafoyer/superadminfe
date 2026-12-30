'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  AlertCircle,
  Box,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit2,
  Eye,
  Key,
  Layers,
  Loader2,
  Lock,
  Plus,
  Power,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  Trash2,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { cn } from '@/lib/utils';
import {
  extractTicketApiError,
  useGetTicketProductCustomersQuery,
  useGetTicketSupportUsersQuery,
} from '@/service/api/ticketManagementApi';
import {
  PermissionOptionRecord,
  useGetAccessPermissionsListQuery,
} from '@/service/api/accessGroupsApi';
import { useGetRolesListQuery } from '@/service/api/rolesPermissionsApi';
import { useGetSuperAdminRolesQuery } from '@/service/api/superAdminMenuRoleApi';
import { useGetProductMasterListWithoutPaginationQuery } from '@/service/api/productAdminAccessApi';
import {
  PartnerAdminAccessRecord,
  PartnerOrganizationRecord,
  PartnerTenantMappingItem,
  useCreatePartnerAdminAccessMutation,
  useCreatePartnerOrganizationMutation,
  useGetPartnerAdminAccessListWithoutPaginationQuery,
  useGetPartnerAdminAccessPaginatedListQuery,
  useGetPartnerAdminDashboardQuery,
  useGetPartnerWithAdminCountQuery,
  usePatchPartnerAdminAccessMutation,
  usePatchPartnerOrganizationMutation,
  useRevokePartnerAdminAccessMutation,
  useUpdatePartnerAdminAccessMutation,
  useUpdatePartnerOrganizationMutation,
} from '@/service/api/partnerAdminAccessApi';

type SubTab = 'users' | 'products' | 'permissions' | 'portal' | 'summary';
type PermissionActionKey = 'view' | 'add' | 'change' | 'delete';

interface GroupedPermissionRow {
  key: string;
  label: string;
  view?: PermissionOptionRecord;
  add?: PermissionOptionRecord;
  change?: PermissionOptionRecord;
  delete?: PermissionOptionRecord;
}

const PARTNER_TYPES = [
  'Sales Partner',
  'Implementation Partner',
  'Support Partner',
  'Training Partner',
  'Reseller Partner',
  'Technology Partner',
];

const PORTAL_PRIVILEGE_GROUPS: Array<{
  group: string;
  items: Array<{ key: string; label: string; sensitive?: boolean }>;
}> = [
  {
    group: 'Portal Access',
    items: [
      { key: 'portal_login', label: 'Enable Partner Portal Login' },
      { key: 'dashboard_access', label: 'Dashboard Access' },
      { key: 'profile_management', label: 'Profile Management' },
    ],
  },
  {
    group: 'User Management',
    items: [
      { key: 'view_partner_users', label: 'View Partner Users' },
      { key: 'invite_partner_users', label: 'Invite Partner Users', sensitive: true },
      { key: 'manage_partner_users', label: 'Manage Partner Users', sensitive: true },
      { key: 'deactivate_partner_users', label: 'Deactivate Partner Users', sensitive: true },
    ],
  },
  {
    group: 'Customer Management',
    items: [
      { key: 'register_customers', label: 'Register New Customers' },
      { key: 'request_customer_onboarding', label: 'Request Customer Onboarding' },
      { key: 'manage_assigned_customers', label: 'Manage Assigned Customers' },
    ],
  },
  {
    group: 'Product Management',
    items: [
      { key: 'view_assigned_products', label: 'View Assigned Products' },
      { key: 'request_additional_products', label: 'Request Additional Products' },
      { key: 'request_product_activation', label: 'Request Product Activation' },
    ],
  },
  {
    group: 'Support & Reports',
    items: [
      { key: 'raise_support_tickets', label: 'Raise Support Tickets' },
      { key: 'view_partner_tickets', label: 'View Authorized Partner Tickets' },
      { key: 'escalate_support_tickets', label: 'Escalate Support Tickets' },
      { key: 'view_reports', label: 'View Reports' },
      { key: 'download_reports', label: 'Download Reports' },
      { key: 'export_authorized_data', label: 'Export Authorized Data', sensitive: true },
    ],
  },
  {
    group: 'Financial & Additional Access',
    items: [
      { key: 'view_commissions', label: 'View Commission Details' },
      { key: 'view_invoices', label: 'View Authorized Invoices' },
      { key: 'view_payments', label: 'View Payment Details' },
      { key: 'request_subscription_changes', label: 'Request Subscription Changes' },
      { key: 'request_customer_app_access', label: 'Request Customer Application Access' },
    ],
  },
];

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getPermissionAction(codename?: string): PermissionActionKey | null {
  const code = String(codename || '').toLowerCase();
  if (code.startsWith('view_')) return 'view';
  if (code.startsWith('add_')) return 'add';
  if (code.startsWith('change_')) return 'change';
  if (code.startsWith('delete_')) return 'delete';
  return null;
}

function formatModelLabel(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getPartnerUserDisplayName(rec: PartnerAdminAccessRecord): string {
  return rec.User_Details?.Name || rec.User_Details?.Email || `User #${rec.User_Id}`;
}

export function PartnerAdminAccessScreen() {
  // Left Panel: Partner List state
  const [partnerSearchInput, setPartnerSearchInput] = useState('');
  const [debouncedPartnerSearch, setDebouncedPartnerSearch] = useState('');
  const [partnerPage, setPartnerPage] = useState(1);
  const partnerPageSize = 8;
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedPartnerSearch(partnerSearchInput.trim());
      setPartnerPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [partnerSearchInput]);

  const { data: dashboard, isLoading: isDashboardLoading } = useGetPartnerAdminDashboardQuery();

  const {
    data: partnerListResp,
    isLoading: isPartnersLoading,
    isError: isPartnersError,
    refetch: refetchPartners,
  } = useGetPartnerWithAdminCountQuery({
    search: debouncedPartnerSearch || undefined,
    page: partnerPage,
    page_size: partnerPageSize,
  });

  const partners = partnerListResp?.results || [];
  const totalPartnersCount = partnerListResp?.count || 0;
  const totalPartnerPages = Math.max(1, Math.ceil(totalPartnersCount / partnerPageSize));

  useEffect(() => {
    if (partners.length === 0) return;
    const exists = partners.some((p) => p.Partner_Id === selectedPartnerId);
    if (!selectedPartnerId || !exists) {
      setSelectedPartnerId(partners[0].Partner_Id);
    }
  }, [partners, selectedPartnerId]);

  const selectedPartner: PartnerOrganizationRecord | null = useMemo(
    () => partners.find((p) => p.Partner_Id === selectedPartnerId) || null,
    [partners, selectedPartnerId],
  );

  // Right Panel: Tabs & User Filters
  const [subTab, setSubTab] = useState<SubTab>('users');
  const [userSearchInput, setUserSearchInput] = useState('');
  const [debouncedUserSearch, setDebouncedUserSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [userPage, setUserPage] = useState(1);
  const userPageSize = 10;

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedUserSearch(userSearchInput.trim());
      setUserPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [userSearchInput]);

  useEffect(() => {
    setUserPage(1);
    setUserSearchInput('');
    setDebouncedUserSearch('');
    setStatusFilter('');
    setRoleFilter('');
    setProductFilter('');
    setSelectedUserAssignmentId(null);
    setMappingProductId(null);
  }, [selectedPartnerId]);

  const {
    data: paginatedUsersResp,
    isLoading: isUsersLoading,
    isError: isUsersError,
    refetch: refetchUsers,
  } = useGetPartnerAdminAccessPaginatedListQuery(
    selectedPartnerId
      ? {
          Partner_Id: selectedPartnerId,
          search: debouncedUserSearch || undefined,
          status: statusFilter || undefined,
          role_id: roleFilter ? Number(roleFilter) : undefined,
          product_id: productFilter ? Number(productFilter) : undefined,
          page: userPage,
          page_size: userPageSize,
        }
      : skipToken,
  );

  const { data: allPartnerUsers = [] } = useGetPartnerAdminAccessListWithoutPaginationQuery(
    selectedPartnerId ? { Partner_Id: selectedPartnerId } : skipToken,
  );

  const [selectedUserAssignmentId, setSelectedUserAssignmentId] = useState<number | null>(null);
  useEffect(() => {
    if (allPartnerUsers.length === 0) {
      setSelectedUserAssignmentId(null);
      return;
    }
    const stillValid = allPartnerUsers.some((u) => u.id === selectedUserAssignmentId);
    if (!selectedUserAssignmentId || !stillValid) {
      setSelectedUserAssignmentId(allPartnerUsers[0].id);
    }
  }, [allPartnerUsers, selectedUserAssignmentId]);

  const selectedUserAssignment = useMemo(
    () => allPartnerUsers.find((u) => u.id === selectedUserAssignmentId) || null,
    [allPartnerUsers, selectedUserAssignmentId],
  );

  // Master Reference Data
  const { data: allProducts = [] } = useGetProductMasterListWithoutPaginationQuery();
  const { data: allUsers = [] } = useGetTicketSupportUsersQuery();
  const { data: superAdminRoles = [] } = useGetSuperAdminRolesQuery();
  const { data: allRoles = [] } = useGetRolesListQuery();
  const { data: allPermissions = [] } = useGetAccessPermissionsListQuery();

  const activeRoles = useMemo(() => {
    const source = superAdminRoles.length > 0
      ? superAdminRoles.map((r: any) => ({
          id: r.id,
          Role_Name: r.name || r.Role_Name || `Role #${r.id}`,
          Is_Deleted: r.Is_Deleted,
          Scope: r.Scope || r.scope || '',
        }))
      : allRoles;
    return source.filter((r: any) => {
      if (r.Is_Deleted) return false;
      const rn = String(r.Role_Name || '').toLowerCase();
      if (rn === 'superadmin' || rn === 'super admin' || rn === 'platform super admin') {
        return false;
      }
      return true;
    });
  }, [superAdminRoles, allRoles]);

  const activeExistingUsers = useMemo(
    () =>
      allUsers.filter((u: any) => {
        if (u.is_active === false) return false;
        const ut = String(u.UserType || '').toLowerCase();
        return ut === 'partner' || ut === 'partner_user';
      }),
    [allUsers],
  );

  // Mutations
  const [createPartner, { isLoading: isCreatingPartner }] = useCreatePartnerOrganizationMutation();
  const [updatePartner, { isLoading: isUpdatingPartner }] = useUpdatePartnerOrganizationMutation();
  const [patchPartner, { isLoading: isPatchingPartner }] = usePatchPartnerOrganizationMutation();
  const [createPartnerUser, { isLoading: isCreatingUser }] = useCreatePartnerAdminAccessMutation();
  const [updatePartnerUser, { isLoading: isUpdatingUser }] = useUpdatePartnerAdminAccessMutation();
  const [patchPartnerUser, { isLoading: isPatchingUser }] = usePatchPartnerAdminAccessMutation();
  const [revokePartnerUser, { isLoading: isRevokingUser }] = useRevokePartnerAdminAccessMutation();

  // Add / Edit Partner Modal
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<PartnerOrganizationRecord | null>(null);
  const [pForm, setPForm] = useState({
    Partner_Code: '',
    Legal_Name: '',
    Partner_Type: 'Implementation Partner',
    Primary_Email: '',
    Primary_Phone: '',
    Website: '',
    Primary_Contact_Name: '',
    Address: '',
    Country: 'India',
    State: '',
    City: '',
    Pincode: '',
    Agreement_Start_Date: '',
    Agreement_End_Date: '',
    Remarks: '',
    Status: 'Active',
  });

  const openAddPartnerModal = () => {
    setEditingPartner(null);
    setPForm({
      Partner_Code: '',
      Legal_Name: '',
      Partner_Type: 'Implementation Partner',
      Primary_Email: '',
      Primary_Phone: '',
      Website: '',
      Primary_Contact_Name: '',
      Address: '',
      Country: 'India',
      State: '',
      City: '',
      Pincode: '',
      Agreement_Start_Date: '',
      Agreement_End_Date: '',
      Remarks: '',
      Status: 'Active',
    });
    setPartnerModalOpen(true);
  };

  const openEditPartnerModal = (p: PartnerOrganizationRecord) => {
    setEditingPartner(p);
    setPForm({
      Partner_Code: p.Partner_Code || '',
      Legal_Name: p.Legal_Name || p.Partner_Name || '',
      Partner_Type: p.Partner_Type || 'Implementation Partner',
      Primary_Email: p.Primary_Email || '',
      Primary_Phone: p.Primary_Phone || '',
      Website: p.Website || '',
      Primary_Contact_Name: p.Primary_Contact_Name || '',
      Address: p.Address || '',
      Country: p.Country || 'India',
      State: p.State || '',
      City: p.City || '',
      Pincode: p.Pincode || '',
      Agreement_Start_Date: p.Agreement_Start_Date || '',
      Agreement_End_Date: p.Agreement_End_Date || '',
      Remarks: p.Remarks || '',
      Status: p.Status || 'Active',
    });
    setPartnerModalOpen(true);
  };

  const handleSavePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pForm.Legal_Name.trim() || !pForm.Primary_Email.trim() || !pForm.Primary_Phone.trim() || !pForm.Primary_Contact_Name.trim()) {
      toast.error('Please fill all required partner fields.');
      return;
    }
    if (pForm.Agreement_Start_Date && pForm.Agreement_End_Date && pForm.Agreement_End_Date < pForm.Agreement_Start_Date) {
      toast.error('Agreement End Date cannot precede Agreement Start Date.');
      return;
    }
    try {
      if (editingPartner) {
        const res = await updatePartner({ id: editingPartner.Partner_Id, ...pForm }).unwrap();
        toast.success('Partner updated successfully.');
        setSelectedPartnerId(res.Partner_Id);
      } else {
        const res = await createPartner(pForm).unwrap();
        toast.success('Partner created successfully.');
        setSelectedPartnerId(res.Partner_Id);
      }
      setPartnerModalOpen(false);
      refetchPartners();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save partner.'));
    }
  };

  // Assign Products Modal
  const [assignProductsOpen, setAssignProductsOpen] = useState(false);
  const [partnerProductIds, setPartnerProductIds] = useState<number[]>([]);

  const openAssignProductsModal = () => {
    if (!selectedPartner) return;
    setPartnerProductIds(selectedPartner.Products || []);
    setAssignProductsOpen(true);
  };

  const handleSavePartnerProducts = async () => {
    if (!selectedPartner) return;
    try {
      await patchPartner({
        id: selectedPartner.Partner_Id,
        Products: partnerProductIds,
      }).unwrap();
      toast.success('Partner products updated.');
      setAssignProductsOpen(false);
      refetchPartners();
      refetchUsers();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to update partner products.'));
    }
  };

  // Tab 2: Product Access & Customer Mapping
  const [mappingProductId, setMappingProductId] = useState<number | null>(null);
  const partnerProductsList = selectedPartner?.Products_Details || [];
  useEffect(() => {
    if (partnerProductsList.length === 0) {
      setMappingProductId(null);
      return;
    }
    if (!mappingProductId || !partnerProductsList.some((p) => p.id === mappingProductId)) {
      setMappingProductId(partnerProductsList[0].id);
    }
  }, [partnerProductsList, mappingProductId]);

  const { data: productTenants = [], isFetching: isLoadingProductTenants } =
    useGetTicketProductCustomersQuery(
      mappingProductId ? { Product_Id: mappingProductId } : skipToken,
    );
  const [customerMappingSearch, setCustomerMappingSearch] = useState('');
  const [mappedTenantIdsForProduct, setMappedTenantIdsForProduct] = useState<number[]>([]);

  useEffect(() => {
    if (!selectedPartner || !mappingProductId) {
      setMappedTenantIdsForProduct([]);
      return;
    }
    const existing = (selectedPartner.Assigned_Tenants || [])
      .filter((t) => Number(t.Product_Id) === Number(mappingProductId))
      .map((t) => Number(t.Tenant_Id));
    setMappedTenantIdsForProduct(existing);
  }, [selectedPartner, mappingProductId]);

  const handleSaveCustomerMapping = async () => {
    if (!selectedPartner || !mappingProductId) return;
    const otherMappings = (selectedPartner.Assigned_Tenants || []).filter(
      (t) => Number(t.Product_Id) !== Number(mappingProductId),
    );
    const today = getTodayIso();
    const newMappings: PartnerTenantMappingItem[] = mappedTenantIdsForProduct.map((tid) => ({
      Product_Id: mappingProductId,
      Tenant_Id: tid,
      Status: 'Active',
      Assigned_Date: today,
    }));
    try {
      await patchPartner({
        id: selectedPartner.Partner_Id,
        Assigned_Tenants: [...otherMappings, ...newMappings],
      }).unwrap();
      toast.success('Customer mapping saved for product.');
      refetchPartners();
      refetchUsers();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save customer mapping.'));
    }
  };

  // Add / Edit Partner User Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserRecord, setEditingUserRecord] = useState<PartnerAdminAccessRecord | null>(null);
  const [userCreationMode, setUserCreationMode] = useState<'existing' | 'new'>('existing');
  const [uForm, setUForm] = useState({
    User_Id: '' as number | '',
    User_Name: '',
    Email: '',
    Mobile_Number: '',
    Designation: 'Partner Admin',
    Role_Id: '' as number | '',
    Product_Access_Scope: 'All Assigned Products' as 'All Assigned Products' | 'Selected Products',
    Products: [] as number[],
    Customer_Access_Scope: 'All Assigned Customers' as 'All Assigned Customers' | 'Selected Customers',
    Assigned_Tenants: [] as number[],
    Effective_From: getTodayIso(),
    Effective_To: '',
    Status: 'Active' as 'Active' | 'Inactive',
    Remarks: '',
  });
  const [revokeTarget, setRevokeTarget] = useState<PartnerAdminAccessRecord | null>(null);

  const openAddUserModal = () => {
    setEditingUserRecord(null);
    setUserCreationMode('existing');
    setUForm({
      User_Id: '',
      User_Name: '',
      Email: '',
      Mobile_Number: '',
      Designation: 'Partner Admin',
      Role_Id: '',
      Product_Access_Scope: 'All Assigned Products',
      Products: selectedPartner?.Products || [],
      Customer_Access_Scope: 'All Assigned Customers',
      Assigned_Tenants: (selectedPartner?.Assigned_Tenants || []).map((t) => t.Tenant_Id),
      Effective_From: getTodayIso(),
      Effective_To: '',
      Status: 'Active',
      Remarks: '',
    });
    setUserModalOpen(true);
  };

  const openEditUserModal = (rec: PartnerAdminAccessRecord) => {
    setEditingUserRecord(rec);
    setUserCreationMode('existing');
    const matchedRole = activeRoles.find((r) => Number(r.id) === Number(rec.Role_Id))
      || activeRoles.find((r) => r.Role_Name === rec.Role_Details?.Role_Name);
    setUForm({
      User_Id: rec.User_Id,
      User_Name: rec.User_Details?.Name || '',
      Email: rec.User_Details?.Email || '',
      Mobile_Number: rec.User_Details?.Phone || '',
      Designation: rec.User_Details?.Designation || 'Partner Admin',
      Role_Id: matchedRole ? matchedRole.id : rec.Role_Id,
      Product_Access_Scope:
        rec.Product_Access_Scope === 'Selected Products'
          ? 'Selected Products'
          : 'All Assigned Products',
      Products: rec.Products || [],
      Customer_Access_Scope:
        rec.Customer_Access_Scope === 'Selected Customers'
          ? 'Selected Customers'
          : 'All Assigned Customers',
      Assigned_Tenants: rec.Assigned_Tenants || [],
      Effective_From: rec.Effective_From || getTodayIso(),
      Effective_To: rec.Effective_To || '',
      Status: rec.is_active ? 'Active' : 'Inactive',
      Remarks: rec.Remarks || '',
    });
    setUserModalOpen(true);
  };

  const handleSavePartnerUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartner) return;
    if (!uForm.Role_Id) {
      toast.error('Please select a Partner Role.');
      return;
    }
    if (userCreationMode === 'existing' && !uForm.User_Id) {
      toast.error('Please select a user.');
      return;
    }
    if (userCreationMode === 'new' && (!uForm.User_Name.trim() || !uForm.Email.trim())) {
      toast.error('User Name and Email are required.');
      return;
    }
    if (uForm.Product_Access_Scope === 'Selected Products' && uForm.Products.length === 0) {
      toast.error('Please select at least one product.');
      return;
    }
    if (uForm.Customer_Access_Scope === 'Selected Customers' && uForm.Assigned_Tenants.length === 0) {
      toast.error('Please select at least one customer.');
      return;
    }
    if (uForm.Effective_To && uForm.Effective_From && uForm.Effective_To < uForm.Effective_From) {
      toast.error('Effective To cannot precede Effective From.');
      return;
    }

    const effectiveProducts =
      uForm.Product_Access_Scope === 'All Assigned Products'
        ? selectedPartner.Products || []
        : uForm.Products;
    const partnerTenantIds = (selectedPartner.Assigned_Tenants || [])
      .filter((t) => effectiveProducts.includes(Number(t.Product_Id)))
      .map((t) => Number(t.Tenant_Id));
    const effectiveTenants =
      uForm.Customer_Access_Scope === 'All Assigned Customers'
        ? Array.from(new Set(partnerTenantIds))
        : uForm.Assigned_Tenants;

    const selectedRoleObj = activeRoles.find((r) => Number(r.id) === Number(uForm.Role_Id));
    const payload: any = {
      Partner_Id: selectedPartner.Partner_Id,
      ...(superAdminRoles.length > 0
        ? { SuperAdmin_Role_Id: Number(uForm.Role_Id), Role_Name: selectedRoleObj?.Role_Name }
        : { Role_Id: Number(uForm.Role_Id) }),
      Product_Access_Scope: uForm.Product_Access_Scope,
      Products: effectiveProducts,
      Customer_Access_Scope: uForm.Customer_Access_Scope,
      Assigned_Tenants: effectiveTenants,
      Effective_From: uForm.Effective_From || null,
      Effective_To: uForm.Effective_To || null,
      Status: uForm.Status,
      is_active: uForm.Status === 'Active',
      Remarks: uForm.Remarks.trim(),
    };

    if (userCreationMode === 'existing') {
      payload.User_Id = Number(uForm.User_Id);
    } else {
      payload.User_Name = uForm.User_Name.trim();
      payload.Email = uForm.Email.trim();
      payload.Mobile_Number = uForm.Mobile_Number.trim();
      payload.Designation = uForm.Designation.trim();
    }

    try {
      if (editingUserRecord) {
        await updatePartnerUser({ id: editingUserRecord.id, ...payload }).unwrap();
        toast.success('Partner user updated.');
      } else {
        await createPartnerUser(payload).unwrap();
        toast.success('Partner user assigned.');
      }
      setUserModalOpen(false);
      refetchUsers();
      refetchPartners();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save partner user.'));
    }
  };

  const handleTogglePartnerUserStatus = async (rec: PartnerAdminAccessRecord) => {
    const nextActive = !rec.is_active;
    try {
      await patchPartnerUser({
        id: rec.id,
        is_active: nextActive,
        Status: nextActive ? 'Active' : 'Inactive',
      }).unwrap();
      toast.success(nextActive ? 'Partner user activated.' : 'Partner user deactivated.');
      refetchUsers();
      refetchPartners();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to update status.'));
    }
  };

  const handleConfirmRevokeUser = async () => {
    if (!revokeTarget) return;
    try {
      await revokePartnerUser(revokeTarget.id).unwrap();
      toast.success('Partner user access revoked.');
      setRevokeTarget(null);
      refetchUsers();
      refetchPartners();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to revoke access.'));
    }
  };

  // Tab 3: Permissions & Tab 4: Portal Privileges
  const [tabPermissionIds, setTabPermissionIds] = useState<number[]>([]);
  const [tabPortalPrivileges, setTabPortalPrivileges] = useState<string[]>([]);
  const [permSearch, setPermSearch] = useState('');

  useEffect(() => {
    if (!selectedUserAssignment) {
      setTabPermissionIds([]);
      setTabPortalPrivileges([]);
      return;
    }
    const eff =
      selectedUserAssignment.Effective_Permissions && selectedUserAssignment.Effective_Permissions.length > 0
        ? selectedUserAssignment.Effective_Permissions
        : selectedUserAssignment.Permissions && selectedUserAssignment.Permissions.length > 0
          ? selectedUserAssignment.Permissions
          : selectedUserAssignment.Role_Details?.Permission_Ids || [];
    setTabPermissionIds(eff);
    setTabPortalPrivileges(selectedUserAssignment.Portal_Privileges || []);
  }, [selectedUserAssignment]);

  const roleAllowedPermSet = useMemo(
    () => new Set<number>(selectedUserAssignment?.Role_Details?.Permission_Ids || []),
    [selectedUserAssignment],
  );

  const groupedPermissionRows = useMemo<GroupedPermissionRow[]>(() => {
    const map = new Map<string, GroupedPermissionRow>();
    for (const perm of allPermissions) {
      const action = getPermissionAction(perm.codename);
      if (!action) continue;
      const code = String(perm.codename || '');
      const idx = code.indexOf('_');
      const modelKey = idx >= 0 ? code.slice(idx + 1) : perm.name || 'general';
      if (!map.has(modelKey)) {
        map.set(modelKey, { key: modelKey, label: formatModelLabel(modelKey) });
      }
      map.get(modelKey)![action] = perm;
    }
    let rows = Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
    if (permSearch.trim()) {
      const q = permSearch.trim().toLowerCase();
      rows = rows.filter((r) => r.label.toLowerCase().includes(q));
    }
    return rows;
  }, [allPermissions, permSearch]);

  const handleSaveUserPermissions = async () => {
    if (!selectedUserAssignment) return;
    try {
      await patchPartnerUser({
        id: selectedUserAssignment.id,
        Permissions: tabPermissionIds,
      }).unwrap();
      toast.success('Module permissions saved.');
      refetchUsers();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save permissions.'));
    }
  };

  const handleResetUserPermissions = async () => {
    if (!selectedUserAssignment) return;
    const defaults = selectedUserAssignment.Role_Details?.Permission_Ids || [];
    setTabPermissionIds(defaults);
    try {
      await patchPartnerUser({
        id: selectedUserAssignment.id,
        Permissions: defaults,
      }).unwrap();
      toast.success('Permissions reset to role defaults.');
      refetchUsers();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to reset permissions.'));
    }
  };

  const handleSavePortalPrivileges = async () => {
    if (!selectedUserAssignment) return;
    try {
      await patchPartnerUser({
        id: selectedUserAssignment.id,
        Portal_Privileges: tabPortalPrivileges,
      }).unwrap();
      toast.success('Portal privileges saved.');
      refetchUsers();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save portal privileges.'));
    }
  };

  const partnerUsersList = paginatedUsersResp?.results || [];
  const totalUsersCount = paginatedUsersResp?.count || 0;
  const totalUserPages = Math.max(1, Math.ceil(totalUsersCount / userPageSize));

  return (
    <UserAccessShell
      activeTab="partner-admin-access"
      title="Partner Admin Access"
      description="Manage partner administrators, their permissions, product access and portal privileges."
    >
      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
        <KpiTile
          label="Total Partners"
          value={isDashboardLoading ? '...' : String(dashboard?.Total_Partners ?? 0)}
          icon={Building2}
          tone="purple"
        />
        <KpiTile
          label="Active Partners"
          value={isDashboardLoading ? '...' : String(dashboard?.Active_Partners ?? 0)}
          icon={CheckCircle2}
          tone="green"
        />
        <KpiTile
          label="Partner Admins"
          value={isDashboardLoading ? '...' : String(dashboard?.Partner_Admins ?? 0)}
          icon={UserPlus}
          tone="amber"
        />
        <KpiTile
          label="Products Assigned"
          value={isDashboardLoading ? '...' : String(dashboard?.Products_Assigned ?? 0)}
          icon={Box}
          tone="blue"
        />
        <KpiTile
          label="Active Logins (30d)"
          value={isDashboardLoading ? '...' : String(dashboard?.Active_Logins ?? 0)}
          icon={Wrench}
          tone="rose"
        />
        <KpiTile
          label="Pending Approvals"
          value={isDashboardLoading ? '...' : String(dashboard?.Pending_Approvals ?? 0)}
          icon={Clock}
          tone="indigo"
        />
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL — PARTNERS LIST */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Partners ({totalPartnersCount})
            </h2>
            <Button
              size="sm"
              onClick={openAddPartnerModal}
              className="h-8 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Partner
            </Button>
          </div>

          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={partnerSearchInput}
              onChange={(e) => setPartnerSearchInput(e.target.value)}
              placeholder="Search partner by name, code or email..."
              className="pl-9 h-9 text-xs bg-slate-50/70 border-slate-200 rounded-xl"
            />
          </div>

          {isPartnersLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
              Loading partners...
            </div>
          ) : isPartnersError ? (
            <div className="py-10 text-center space-y-2">
              <AlertCircle className="w-5 h-5 text-rose-500 mx-auto" />
              <p className="text-xs text-slate-600">Failed to load partners.</p>
              <Button size="sm" variant="outline" onClick={() => refetchPartners()} className="h-7 text-xs">
                Retry
              </Button>
            </div>
          ) : partners.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No partners found. Click &ldquo;Add Partner&rdquo; to register one.
            </div>
          ) : (
            <>
              <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
                {partners.map((p) => {
                  const isSelected = p.Partner_Id === selectedPartnerId;
                  return (
                    <button
                      key={p.Partner_Id}
                      type="button"
                      onClick={() => setSelectedPartnerId(p.Partner_Id)}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all',
                        isSelected
                          ? 'bg-purple-50/80 border-purple-300 shadow-xs'
                          : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200',
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'text-xs font-semibold truncate',
                              isSelected ? 'text-purple-900' : 'text-slate-800',
                            )}
                          >
                            {p.Partner_Name}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {p.Partner_Code} • {p.Admin_Count} {p.Admin_Count === 1 ? 'Admin' : 'Admins'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                            p.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500',
                          )}
                        >
                          {p.Status}
                        </span>
                        <ChevronRight
                          className={cn(
                            'w-3.5 h-3.5',
                            isSelected ? 'text-purple-600' : 'text-slate-300',
                          )}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span>
                  Page {partnerPage} of {totalPartnerPages}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={partnerPage <= 1}
                    onClick={() => setPartnerPage((p) => Math.max(1, p - 1))}
                    className="h-7 px-2 rounded-lg"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={partnerPage >= totalPartnerPages}
                    onClick={() => setPartnerPage((p) => Math.min(totalPartnerPages, p + 1))}
                    className="h-7 px-2 rounded-lg"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* RIGHT PANEL — SELECTED PARTNER DETAILS & 5 TABS */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          {!selectedPartner ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Select a partner from the left panel to manage users, products, permissions, and portal privileges.
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">
                        {selectedPartner.Partner_Name}
                      </h2>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[11px] font-medium',
                          selectedPartner.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600',
                        )}
                      >
                        {selectedPartner.Status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Partner Code: {selectedPartner.Partner_Code} | Type: {selectedPartner.Partner_Type || '-'} | Joined:{' '}
                      {selectedPartner.Created_Date ? String(selectedPartner.Created_Date).slice(0, 10) : '-'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditPartnerModal(selectedPartner)}
                    className="h-9 px-3 rounded-xl text-xs gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit Partner
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!selectedPartner.is_active}
                    onClick={openAssignProductsModal}
                    title={!selectedPartner.is_active ? 'Activate partner before assigning products' : undefined}
                    className="h-9 px-3 rounded-xl text-xs gap-1.5"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Assign Products
                  </Button>
                </div>
              </div>

              {!selectedPartner.is_active && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">
                      {String(selectedPartner.Status).toLowerCase() === 'under review'
                        ? 'This partner is under review. Approval and activation are required before partner access can be enabled.'
                        : `Partner status is "${selectedPartner.Status}". Active partner status is required before partner access can be enabled.`}
                    </span>
                  </div>
                </div>
              )}

              {/* 5 Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 mt-4 mb-4 border-b border-slate-100 pb-3">
                {[
                  { id: 'users', label: `Partner Users (${totalUsersCount})` },
                  { id: 'products', label: 'Product Access' },
                  { id: 'permissions', label: 'Permissions' },
                  { id: 'portal', label: 'Portal Privileges' },
                  { id: 'summary', label: 'Access Summary' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSubTab(t.id as SubTab)}
                    className={cn(
                      'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors',
                      subTab === t.id
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: PARTNER ADMIN USERS */}
              {subTab === 'users' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-56">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          value={userSearchInput}
                          onChange={(e) => setUserSearchInput(e.target.value)}
                          placeholder="Search by name, email or role..."
                          className="pl-8 h-8 text-xs bg-slate-50/70 border-slate-200 rounded-xl"
                        />
                      </div>
                      <select
                        value={statusFilter}
                        onChange={(e) => {
                          setStatusFilter(e.target.value);
                          setUserPage(1);
                        }}
                        className="h-8 px-2.5 text-xs rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="">All Status</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                      <select
                        value={roleFilter}
                        onChange={(e) => {
                          setRoleFilter(e.target.value);
                          setUserPage(1);
                        }}
                        className="h-8 px-2.5 text-xs rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="">All Roles</option>
                        {activeRoles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.Role_Name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button
                      size="sm"
                      disabled={!selectedPartner.is_active}
                      onClick={openAddUserModal}
                      title={!selectedPartner.is_active ? 'Partner must be Active to add users' : undefined}
                      className="h-8 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add User
                    </Button>
                  </div>

                  {isUsersLoading ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                      Loading partner users...
                    </div>
                  ) : isUsersError ? (
                    <div className="py-10 text-center space-y-2">
                      <AlertCircle className="w-5 h-5 text-rose-500 mx-auto" />
                      <p className="text-xs text-slate-600">Failed to load partner users.</p>
                      <Button size="sm" variant="outline" onClick={() => refetchUsers()} className="h-7 text-xs">
                        Retry
                      </Button>
                    </div>
                  ) : partnerUsersList.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <Users className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-medium text-slate-600">
                        No partner users assigned to {selectedPartner.Partner_Name}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                              <th className="py-2.5 px-3">S.No</th>
                              <th className="py-2.5 px-3">User</th>
                              <th className="py-2.5 px-3">Email</th>
                              <th className="py-2.5 px-3">Role (Partner)</th>
                              <th className="py-2.5 px-3">Product Access</th>
                              <th className="py-2.5 px-3">Customer Access</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3">Last Login</th>
                              <th className="py-2.5 px-3 text-right sticky right-0 z-10 bg-slate-50/95 border-l border-slate-200">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {partnerUsersList.map((rec, idx) => {
                              const sno = (userPage - 1) * userPageSize + idx + 1;
                              return (
                                <tr key={rec.id} className="group hover:bg-slate-50/60">
                                  <td className="py-2.5 px-3 text-slate-500">{sno}</td>
                                  <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                                    {getPartnerUserDisplayName(rec)}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                    {rec.User_Details?.Email || '-'}
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-medium text-[11px]">
                                      {rec.Role_Details?.Role_Name || `Role #${rec.Role_Id}`}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <div className="flex flex-wrap gap-1">
                                      {rec.Product_Access_Scope === 'All Assigned Products'
                                        ? 'All Partner Products'
                                        : (rec.Products_Details || []).map((p) => (
                                            <span
                                              key={p.id}
                                              className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]"
                                            >
                                              {p.Product_Name}
                                            </span>
                                          ))}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                    {rec.Customer_Access_Scope === 'Selected Customers'
                                      ? `${rec.Assigned_Tenants?.length || 0} Selected`
                                      : 'All Assigned'}
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <span
                                      className={cn(
                                        'px-2 py-0.5 rounded-full text-[11px] font-medium border',
                                        rec.is_active
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : 'bg-slate-100 text-slate-600 border-slate-200',
                                      )}
                                    >
                                      {rec.Status || (rec.is_active ? 'Active' : 'Inactive')}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                                    {rec.User_Details?.last_login
                                      ? String(rec.User_Details.last_login).slice(0, 10)
                                      : 'Never'}
                                  </td>
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap sticky right-0 z-10 bg-white group-hover:bg-slate-50 border-l border-slate-100">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        title="View Access Summary"
                                        onClick={() => {
                                          setSelectedUserAssignmentId(rec.id);
                                          setSubTab('summary');
                                        }}
                                        className="p-1.5 rounded-lg text-slate-500 hover:text-purple-700 hover:bg-purple-50"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        title="Edit User"
                                        onClick={() => openEditUserModal(rec)}
                                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        title={rec.is_active ? 'Deactivate' : 'Activate'}
                                        disabled={isPatchingUser}
                                        onClick={() => handleTogglePartnerUserStatus(rec)}
                                        className={cn(
                                          'p-1.5 rounded-lg',
                                          rec.is_active
                                            ? 'text-amber-600 hover:bg-amber-50'
                                            : 'text-emerald-600 hover:bg-emerald-50',
                                        )}
                                      >
                                        <Power className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        title="Revoke Access"
                                        onClick={() => setRevokeTarget(rec)}
                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex items-center justify-between mt-3 text-xs text-slate-500">
                        <span>
                          Showing {(userPage - 1) * userPageSize + 1}–
                          {Math.min(userPage * userPageSize, totalUsersCount)} of {totalUsersCount}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={userPage <= 1}
                            onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                            className="h-7 px-2 rounded-lg"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </Button>
                          <span className="px-2 font-medium text-slate-700">
                            Page {userPage} of {totalUserPages}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={userPage >= totalUserPages}
                            onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                            className="h-7 px-2 rounded-lg"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 2: PRODUCT ACCESS & CUSTOMER MAPPING */}
              {subTab === 'products' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                        Assigned Products ({partnerProductsList.length})
                      </h3>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={openAssignProductsModal}
                        className="h-7 text-xs rounded-lg gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        Manage Products
                      </Button>
                    </div>
                    {partnerProductsList.length === 0 ? (
                      <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-400">
                        No products assigned to {selectedPartner.Partner_Name}. Click &ldquo;Assign Products&rdquo; to add products.
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                              <th className="py-2 px-3">Product Name</th>
                              <th className="py-2 px-3">Code</th>
                              <th className="py-2 px-3">Assigned Customers</th>
                              <th className="py-2 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {partnerProductsList.map((prod) => {
                              const custCount = (selectedPartner.Assigned_Tenants || []).filter(
                                (t) => Number(t.Product_Id) === prod.id,
                              ).length;
                              const isMappingThis = mappingProductId === prod.id;
                              return (
                                <tr
                                  key={prod.id}
                                  className={cn(isMappingThis ? 'bg-purple-50/50' : 'hover:bg-slate-50/60')}
                                >
                                  <td className="py-2 px-3 font-semibold text-slate-800">
                                    {prod.Product_Name}
                                  </td>
                                  <td className="py-2 px-3 text-slate-500">{prod.Product_Code || '-'}</td>
                                  <td className="py-2 px-3 text-slate-700">{custCount} Customers</td>
                                  <td className="py-2 px-3 text-right">
                                    <Button
                                      size="sm"
                                      variant={isMappingThis ? 'default' : 'outline'}
                                      onClick={() => setMappingProductId(prod.id)}
                                      className={cn(
                                        'h-7 text-[11px] rounded-lg',
                                        isMappingThis && 'bg-purple-600 hover:bg-purple-700 text-white',
                                      )}
                                    >
                                      Manage Customers
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Customer / Tenant Mapping for Selected Product */}
                  {mappingProductId && (
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-slate-900">
                            Customer / Tenant Mapping —{' '}
                            {partnerProductsList.find((p) => p.id === mappingProductId)?.Product_Name}
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Select which customers under this product are authorized for {selectedPartner.Partner_Name}.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            value={customerMappingSearch}
                            onChange={(e) => setCustomerMappingSearch(e.target.value)}
                            placeholder="Search customers..."
                            className="w-44 h-8 text-xs bg-white rounded-xl"
                          />
                          <Button
                            size="sm"
                            disabled={isPatchingPartner}
                            onClick={handleSaveCustomerMapping}
                            className="h-8 text-xs rounded-xl bg-purple-600 hover:bg-purple-700 text-white gap-1.5"
                          >
                            {isPatchingPartner ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            Save Customer Mapping
                          </Button>
                        </div>
                      </div>

                      {isLoadingProductTenants ? (
                        <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
                          <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                          Loading product customers...
                        </div>
                      ) : productTenants.length === 0 ? (
                        <p className="text-xs text-slate-400 py-4 text-center">
                          No customers/tenants found for this product.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-56 overflow-y-auto">
                          {productTenants
                            .filter((t) =>
                              `${t.Customer_Name || ''} ${t.Organization_Name || ''}`
                                .toLowerCase()
                                .includes(customerMappingSearch.trim().toLowerCase()),
                            )
                            .map((t) => {
                              const tid = t.Tenant_Id ?? t.id;
                              const checked = mappedTenantIdsForProduct.includes(tid);
                              return (
                                <label
                                  key={tid}
                                  className={cn(
                                    'flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer',
                                    checked
                                      ? 'bg-purple-50 border-purple-300 text-purple-900 font-medium'
                                      : 'bg-white border-slate-200 text-slate-700',
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setMappedTenantIdsForProduct((prev) =>
                                        prev.includes(tid)
                                          ? prev.filter((id) => id !== tid)
                                          : [...prev, tid],
                                      )
                                    }
                                    className="rounded text-purple-600"
                                  />
                                  <span className="truncate">
                                    {t.Customer_Name || t.Organization_Name}
                                  </span>
                                </label>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PERMISSIONS */}
              {subTab === 'permissions' && (
                <div className="space-y-4">
                  {allPartnerUsers.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-500">
                      Add a partner user first to configure module permissions.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-end justify-between gap-3 bg-slate-50/80 p-3 rounded-xl border border-slate-200/70">
                        <div className="w-full sm:w-72">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Partner User
                          </label>
                          <select
                            value={selectedUserAssignmentId ?? ''}
                            onChange={(e) => setSelectedUserAssignmentId(Number(e.target.value))}
                            className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                          >
                            {allPartnerUsers.map((u) => (
                              <option key={u.id} value={u.id}>
                                {getPartnerUserDisplayName(u)} ({u.Role_Details?.Role_Name})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <Input
                            value={permSearch}
                            onChange={(e) => setPermSearch(e.target.value)}
                            placeholder="Filter modules..."
                            className="w-44 h-8 text-xs bg-white rounded-xl"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isPatchingUser}
                            onClick={handleResetUserPermissions}
                            className="h-8 text-xs rounded-xl gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reset to Role Defaults
                          </Button>
                          <Button
                            size="sm"
                            disabled={isPatchingUser}
                            onClick={handleSaveUserPermissions}
                            className="h-8 text-xs rounded-xl bg-purple-600 hover:bg-purple-700 text-white gap-1"
                          >
                            <Save className="w-3.5 h-3.5" />
                            Save Changes
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-purple-50/50 border border-purple-100 rounded-xl px-3 py-2">
                        <Lock className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>
                          {roleAllowedPermSet.size === 0
                            ? `Assigned role (${selectedUserAssignment?.Role_Details?.Role_Name}) has 0 permissions configured in Roles & Permissions.`
                            : `Permissions outside the assigned role (${selectedUserAssignment?.Role_Details?.Role_Name}) are locked.`}
                        </span>
                      </div>

                      <div className="overflow-x-auto border border-slate-200/80 rounded-xl max-h-[400px] overflow-y-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                            <tr>
                              <th className="py-2 px-3">Module / Feature</th>
                              <th className="py-2 px-3 text-center">View</th>
                              <th className="py-2 px-3 text-center">Create</th>
                              <th className="py-2 px-3 text-center">Edit</th>
                              <th className="py-2 px-3 text-center">Delete</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {groupedPermissionRows.map((row) => (
                              <tr key={row.key} className="hover:bg-slate-50/60">
                                <td className="py-2 px-3 font-medium text-slate-800">{row.label}</td>
                                {(['view', 'add', 'change', 'delete'] as PermissionActionKey[]).map((act) => {
                                  const perm = row[act];
                                  if (!perm) {
                                    return (
                                      <td key={act} className="py-2 px-3 text-center text-slate-300">
                                        —
                                      </td>
                                    );
                                  }
                                  const inRole = roleAllowedPermSet.has(perm.id);
                                  const checked = inRole && tabPermissionIds.includes(perm.id);
                                  return (
                                    <td key={act} className="py-2 px-3 text-center">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        disabled={!inRole}
                                        onChange={() =>
                                          setTabPermissionIds((prev) =>
                                            prev.includes(perm.id)
                                              ? prev.filter((id) => id !== perm.id)
                                              : [...prev, perm.id],
                                          )
                                        }
                                        className="w-4 h-4 rounded text-purple-600 disabled:opacity-40"
                                      />
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 4: PORTAL PRIVILEGES */}
              {subTab === 'portal' && (
                <div className="space-y-4">
                  {allPartnerUsers.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-500">
                      Add a partner user first to configure portal privileges.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-end justify-between gap-3 bg-slate-50/80 p-3 rounded-xl border border-slate-200/70">
                        <div className="w-full sm:w-72">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Partner User
                          </label>
                          <select
                            value={selectedUserAssignmentId ?? ''}
                            onChange={(e) => setSelectedUserAssignmentId(Number(e.target.value))}
                            className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                          >
                            {allPartnerUsers.map((u) => (
                              <option key={u.id} value={u.id}>
                                {getPartnerUserDisplayName(u)} ({u.Role_Details?.Role_Name})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setTabPortalPrivileges(['portal_login', 'dashboard_access', 'profile_management'])}
                            className="h-8 text-xs rounded-xl gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reset to Defaults
                          </Button>
                          <Button
                            size="sm"
                            disabled={isPatchingUser}
                            onClick={handleSavePortalPrivileges}
                            className="h-8 text-xs rounded-xl bg-purple-600 hover:bg-purple-700 text-white gap-1"
                          >
                            <Save className="w-3.5 h-3.5" />
                            Save Privileges
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {PORTAL_PRIVILEGE_GROUPS.map((grp) => (
                          <div
                            key={grp.group}
                            className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-2"
                          >
                            <h4 className="text-xs font-bold text-slate-800">{grp.group}</h4>
                            <div className="space-y-1.5">
                              {grp.items.map((item) => {
                                const enabled = tabPortalPrivileges.includes(item.key);
                                return (
                                  <label
                                    key={item.key}
                                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/70 text-xs cursor-pointer"
                                  >
                                    <span className="text-slate-700">
                                      {item.label}
                                      {item.sensitive && (
                                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px]">
                                          Sensitive
                                        </span>
                                      )}
                                    </span>
                                    <input
                                      type="checkbox"
                                      checked={enabled}
                                      onChange={() =>
                                        setTabPortalPrivileges((prev) =>
                                          prev.includes(item.key)
                                            ? prev.filter((k) => k !== item.key)
                                            : [...prev, item.key],
                                        )
                                      }
                                      className="rounded text-purple-600"
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 5: ACCESS SUMMARY */}
              {subTab === 'summary' && (
                <div className="space-y-4">
                  {allPartnerUsers.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-500">
                      No partner users available to summarize.
                    </div>
                  ) : (
                    <>
                      <div className="w-full sm:w-80">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Select Partner User
                        </label>
                        <select
                          value={selectedUserAssignmentId ?? ''}
                          onChange={(e) => setSelectedUserAssignmentId(Number(e.target.value))}
                          className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                        >
                          {allPartnerUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {getPartnerUserDisplayName(u)} ({u.Role_Details?.Role_Name})
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedUserAssignment && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                            <h4 className="font-bold text-slate-900">Partner &amp; User Information</h4>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Partner Name</span>
                              <span className="font-medium text-slate-900">{selectedPartner.Partner_Name}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Partner Code</span>
                              <span className="font-medium text-slate-900">{selectedPartner.Partner_Code}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">User Name</span>
                              <span className="font-medium text-slate-900">{getPartnerUserDisplayName(selectedUserAssignment)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Email</span>
                              <span className="font-medium text-slate-900">{selectedUserAssignment.User_Details?.Email || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Partner Role</span>
                              <span className="font-medium text-purple-700">{selectedUserAssignment.Role_Details?.Role_Name || '-'}</span>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                            <h4 className="font-bold text-slate-900">Access Validity &amp; Audit</h4>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Effective From</span>
                              <span className="font-medium text-slate-900">{selectedUserAssignment.Effective_From || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Effective To</span>
                              <span className="font-medium text-slate-900">{selectedUserAssignment.Effective_To || 'No Expiry'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Effective Status</span>
                              <span className="font-semibold text-emerald-700">
                                {selectedUserAssignment.Is_Currently_Effective ? 'Effective' : 'Inactive / Restricted'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Assigned By</span>
                              <span className="font-medium text-slate-900">{selectedUserAssignment.Created_By_Name || '-'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Last Updated By</span>
                              <span className="font-medium text-slate-900">{selectedUserAssignment.Updated_By_Name || '-'}</span>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2">
                            <h4 className="font-bold text-slate-900">Authorized Products &amp; Customers</h4>
                            <div className="flex flex-wrap gap-1.5">
                              {(selectedUserAssignment.Products_Details || []).length === 0 ? (
                                <span className="text-slate-400">No products assigned</span>
                              ) : (
                                (selectedUserAssignment.Products_Details || []).map((p) => (
                                  <span key={p.id} className="px-2 py-0.5 rounded-lg bg-purple-50 text-purple-700 text-[11px] font-medium">
                                    {p.Product_Name}
                                  </span>
                                ))
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 pt-1">
                              Customers ({selectedUserAssignment.Customer_Access_Scope}):{' '}
                              {(selectedUserAssignment.Assigned_Tenants_Details || []).map((t) => t.tenant_name).join(', ') || 'None'}
                            </p>
                          </div>

                          <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2">
                            <h4 className="font-bold text-slate-900">Effective Permissions &amp; Portal Privileges</h4>
                            <p className="text-[11px] text-slate-600">
                              Effective Module Permissions:{' '}
                              <span className="font-bold text-slate-900">
                                {(selectedUserAssignment.Effective_Permissions || []).length}
                              </span>
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {(selectedUserAssignment.Portal_Privileges || []).length === 0 ? (
                                <span className="text-slate-400 text-[11px]">No portal privileges enabled</span>
                              ) : (
                                (selectedUserAssignment.Portal_Privileges || []).map((priv) => (
                                  <span key={priv} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-medium">
                                    {priv.replace(/_/g, ' ')}
                                  </span>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ADD / EDIT PARTNER MODAL */}
      {partnerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                {editingPartner ? `Edit Partner — ${editingPartner.Partner_Name}` : 'Add Partner Organization'}
              </h3>
              <button
                type="button"
                onClick={() => setPartnerModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePartner} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner Code</label>
                  <Input
                    value={pForm.Partner_Code}
                    onChange={(e) => setPForm((p) => ({ ...p, Partner_Code: e.target.value }))}
                    placeholder="Auto-generated if blank"
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner Name *</label>
                  <Input
                    value={pForm.Legal_Name}
                    onChange={(e) => setPForm((p) => ({ ...p, Legal_Name: e.target.value }))}
                    required
                    placeholder="e.g. Vyabi Solutions"
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner Type *</label>
                  <select
                    value={pForm.Partner_Type}
                    onChange={(e) => setPForm((p) => ({ ...p, Partner_Type: e.target.value }))}
                    className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    {PARTNER_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Official Email *</label>
                  <Input
                    type="email"
                    value={pForm.Primary_Email}
                    onChange={(e) => setPForm((p) => ({ ...p, Primary_Email: e.target.value }))}
                    required
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                  <Input
                    value={pForm.Primary_Phone}
                    onChange={(e) => setPForm((p) => ({ ...p, Primary_Phone: e.target.value }))}
                    required
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Person *</label>
                  <Input
                    value={pForm.Primary_Contact_Name}
                    onChange={(e) => setPForm((p) => ({ ...p, Primary_Contact_Name: e.target.value }))}
                    required
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Country</label>
                  <Input value={pForm.Country} onChange={(e) => setPForm((p) => ({ ...p, Country: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State</label>
                  <Input value={pForm.State} onChange={(e) => setPForm((p) => ({ ...p, State: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <Input value={pForm.City} onChange={(e) => setPForm((p) => ({ ...p, City: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={pForm.Status}
                    onChange={(e) => setPForm((p) => ({ ...p, Status: e.target.value }))}
                    className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Pending Approval">Pending Approval</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Agreement Start Date</label>
                  <Input type="date" value={pForm.Agreement_Start_Date} onChange={(e) => setPForm((p) => ({ ...p, Agreement_Start_Date: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Agreement End Date</label>
                  <Input type="date" value={pForm.Agreement_End_Date} min={pForm.Agreement_Start_Date || undefined} onChange={(e) => setPForm((p) => ({ ...p, Agreement_End_Date: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remarks</label>
                <Textarea value={pForm.Remarks} onChange={(e) => setPForm((p) => ({ ...p, Remarks: e.target.value }))} rows={2} className="text-xs rounded-xl" />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setPartnerModalOpen(false)} className="h-9 px-4 rounded-xl text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreatingPartner || isUpdatingPartner} className="h-9 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold">
                  {editingPartner ? 'Update Partner' : 'Save Partner'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN PRODUCTS MODAL */}
      {assignProductsOpen && selectedPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Assign Products — {selectedPartner.Partner_Name} ({selectedPartner.Partner_Code})
              </h3>
              <button type="button" onClick={() => setAssignProductsOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                {allProducts.map((prod) => {
                  const checked = partnerProductIds.includes(prod.id);
                  return (
                    <label
                      key={prod.id}
                      className={cn(
                        'flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer',
                        checked ? 'bg-purple-50 border-purple-300 text-purple-900 font-medium' : 'bg-white border-slate-200 text-slate-700',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setPartnerProductIds((prev) =>
                            prev.includes(prod.id) ? prev.filter((id) => id !== prod.id) : [...prev, prod.id],
                          )
                        }
                        className="rounded text-purple-600"
                      />
                      <span className="truncate">{prod.label}</span>
                    </label>
                  );
                })}
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setAssignProductsOpen(false)} className="h-9 px-4 rounded-xl text-xs">
                  Cancel
                </Button>
                <Button type="button" disabled={isPatchingPartner} onClick={handleSavePartnerProducts} className="h-9 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold">
                  Save Products
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT PARTNER USER MODAL */}
      {userModalOpen && selectedPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                {editingUserRecord ? 'Edit Partner User' : 'Add Partner Admin User'} — {selectedPartner.Partner_Name}
              </h3>
              <button type="button" onClick={() => setUserModalOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePartnerUser} className="p-5 overflow-y-auto space-y-4 text-xs">
              {!editingUserRecord && (
                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl w-fit">
                  <button
                    type="button"
                    onClick={() => setUserCreationMode('existing')}
                    className={cn(
                      'px-3 py-1 rounded-lg text-xs font-semibold',
                      userCreationMode === 'existing' ? 'bg-white shadow-xs text-purple-700' : 'text-slate-600',
                    )}
                  >
                    Select Existing User
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserCreationMode('new')}
                    className={cn(
                      'px-3 py-1 rounded-lg text-xs font-semibold',
                      userCreationMode === 'new' ? 'bg-white shadow-xs text-purple-700' : 'text-slate-600',
                    )}
                  >
                    Create New Partner User
                  </button>
                </div>
              )}

              {userCreationMode === 'existing' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Partner User *</label>
                    <select
                      value={uForm.User_Id}
                      onChange={(e) => setUForm((u) => ({ ...u, User_Id: e.target.value ? Number(e.target.value) : '' }))}
                      required
                      disabled={Boolean(editingUserRecord)}
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select user...</option>
                      {activeExistingUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name || u.username} ({u.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Partner Role *</label>
                    <select
                      value={uForm.Role_Id}
                      onChange={(e) => setUForm((u) => ({ ...u, Role_Id: e.target.value ? Number(e.target.value) : '' }))}
                      required
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select role...</option>
                      {activeRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.Role_Name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">User Name *</label>
                    <Input value={uForm.User_Name} onChange={(e) => setUForm((u) => ({ ...u, User_Name: e.target.value }))} required className="h-9 text-xs rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                    <Input type="email" value={uForm.Email} onChange={(e) => setUForm((u) => ({ ...u, Email: e.target.value }))} required className="h-9 text-xs rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Mobile Number</label>
                    <Input value={uForm.Mobile_Number} onChange={(e) => setUForm((u) => ({ ...u, Mobile_Number: e.target.value }))} className="h-9 text-xs rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Partner Role *</label>
                    <select
                      value={uForm.Role_Id}
                      onChange={(e) => setUForm((u) => ({ ...u, Role_Id: e.target.value ? Number(e.target.value) : '' }))}
                      required
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select role...</option>
                      {activeRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.Role_Name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Product Access Scope */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">Product Access *</label>
                  <select
                    value={uForm.Product_Access_Scope}
                    onChange={(e) =>
                      setUForm((u) => ({
                        ...u,
                        Product_Access_Scope: e.target.value as 'All Assigned Products' | 'Selected Products',
                      }))
                    }
                    className="h-7 px-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="All Assigned Products">All Assigned Partner Products</option>
                    <option value="Selected Products">Selected Products</option>
                  </select>
                </div>
                {uForm.Product_Access_Scope === 'Selected Products' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {partnerProductsList.map((p) => {
                      const checked = uForm.Products.includes(p.id);
                      return (
                        <label key={p.id} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setUForm((u) => ({
                                ...u,
                                Products: u.Products.includes(p.id)
                                  ? u.Products.filter((id) => id !== p.id)
                                  : [...u.Products, p.id],
                              }))
                            }
                            className="rounded text-purple-600"
                          />
                          <span>{p.Product_Name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Customer Access Scope */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">Customer Access *</label>
                  <select
                    value={uForm.Customer_Access_Scope}
                    onChange={(e) =>
                      setUForm((u) => ({
                        ...u,
                        Customer_Access_Scope: e.target.value as 'All Assigned Customers' | 'Selected Customers',
                      }))
                    }
                    className="h-7 px-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="All Assigned Customers">All Assigned Partner Customers</option>
                    <option value="Selected Customers">Selected Customers</option>
                  </select>
                </div>
                {uForm.Customer_Access_Scope === 'Selected Customers' && (
                  <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                    {(selectedPartner.Assigned_Tenants || []).map((t) => {
                      const checked = uForm.Assigned_Tenants.includes(t.Tenant_Id);
                      return (
                        <label key={`${t.Product_Id}-${t.Tenant_Id}`} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setUForm((u) => ({
                                ...u,
                                Assigned_Tenants: u.Assigned_Tenants.includes(t.Tenant_Id)
                                  ? u.Assigned_Tenants.filter((id) => id !== t.Tenant_Id)
                                  : [...u.Assigned_Tenants, t.Tenant_Id],
                              }))
                            }
                            className="rounded text-purple-600"
                          />
                          <span className="truncate">{t.Tenant_Name || `Tenant #${t.Tenant_Id}`}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Effective From *</label>
                  <Input type="date" value={uForm.Effective_From} onChange={(e) => setUForm((u) => ({ ...u, Effective_From: e.target.value }))} required className="h-9 text-xs rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Effective To</label>
                  <Input type="date" value={uForm.Effective_To} min={uForm.Effective_From || undefined} onChange={(e) => setUForm((u) => ({ ...u, Effective_To: e.target.value }))} className="h-9 text-xs rounded-xl" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status *</label>
                  <select
                    value={uForm.Status}
                    onChange={(e) => setUForm((u) => ({ ...u, Status: e.target.value as 'Active' | 'Inactive' }))}
                    className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setUserModalOpen(false)} className="h-9 px-4 rounded-xl text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreatingUser || isUpdatingUser} className="h-9 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold">
                  {editingUserRecord ? 'Update User' : 'Save User'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REVOKE PARTNER USER ACCESS */}
      <ConfirmDeleteDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title="Revoke Partner User Access"
        description={`Are you sure you want to revoke partner access for ${
          revokeTarget ? getPartnerUserDisplayName(revokeTarget) : ''
        }? Assignment history will be preserved.`}
        onConfirm={handleConfirmRevokeUser}
        isLoading={isRevokingUser}
      />
    </UserAccessShell>
  );
}
