'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  Layers,
  Loader2,
  Lock,
  Package,
  Plus,
  Power,
  RotateCcw,
  Save,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users,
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
  useGetTicketOrganizationsQuery,
  useGetTicketProductCustomersQuery,
  useGetTicketSupportUsersQuery,
} from '@/service/api/ticketManagementApi';
import {
  PermissionOptionRecord,
  useGetAccessPermissionsListQuery,
  useGetAccessProductModulesQuery,
} from '@/service/api/accessGroupsApi';
import { useGetSuperAdminRolesQuery } from '@/service/api/superAdminMenuRoleApi';
import {
  ProductAdminAccessRecord,
  useCreateProductAdminAccessMutation,
  useGetProductAdminAccessListQuery,
  useGetProductAdminAccessPaginatedListQuery,
  useGetProductAdminDashboardQuery,
  useGetProductWithAdminCountQuery,
  usePatchProductAdminAccessMutation,
  useRevokeProductAdminAccessMutation,
  useUpdateProductAdminAccessMutation,
} from '@/service/api/productAdminAccessApi';

type ActiveTab = 'assignments' | 'modules' | 'summary';

type PermissionActionKey = 'view' | 'add' | 'change' | 'delete';

interface GroupedPermissionRow {
  key: string;
  label: string;
  view?: PermissionOptionRecord;
  add?: PermissionOptionRecord;
  change?: PermissionOptionRecord;
  delete?: PermissionOptionRecord;
}

const PRODUCT_BADGE_COLORS = [
  'bg-purple-100 text-purple-700',
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-indigo-100 text-indigo-700',
  'bg-rose-100 text-rose-700',
];

function getTodayIsoDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getPermissionAction(codename?: string): PermissionActionKey | null {
  const code = String(codename || '').toLowerCase();
  if (code.startsWith('view_')) return 'view';
  if (code.startsWith('add_')) return 'add';
  if (code.startsWith('change_')) return 'change';
  if (code.startsWith('delete_')) return 'delete';
  return null;
}

function getPermissionModelName(perm: PermissionOptionRecord): string {
  const code = String(perm.codename || '');
  const idx = code.indexOf('_');
  return idx >= 0 ? code.slice(idx + 1) : perm.name || 'general';
}

function formatModelLabel(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getUserDisplayName(rec: ProductAdminAccessRecord): string {
  if (rec.User_Details?.Name) return rec.User_Details.Name;
  if (rec.User_Details?.full_name) return rec.User_Details.full_name;
  const full = `${rec.User_Details?.first_name || ''} ${rec.User_Details?.last_name || ''}`.trim();
  if (full) return full;
  if (rec.User_Details?.username) return rec.User_Details.username;
  return `User #${rec.User_Id}`;
}

function getStatusBadgeClass(rec: ProductAdminAccessRecord): string {
  const status = String(rec.Status || (rec.is_active ? 'Active' : 'Inactive'));
  if (status === 'Revoked') return 'bg-rose-50 text-rose-700 border-rose-200';
  if (rec.is_active && status === 'Active') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  return 'bg-slate-100 text-slate-600 border-slate-200';
}

export function ProductAdminAccessScreen() {
  // Organizations (use first authorized org if available)
  const { data: organizations = [] } = useGetTicketOrganizationsQuery();
  const orgId = organizations[0]?.id ?? 1;

  // Left panel product search & selection
  const [productSearchInput, setProductSearchInput] = useState('');
  const [debouncedProductSearch, setDebouncedProductSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedProductSearch(productSearchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [productSearchInput]);

  const {
    data: dashboard,
    isLoading: isDashboardLoading,
  } = useGetProductAdminDashboardQuery({ Organization_Id: orgId });

  const {
    data: products = [],
    isLoading: isProductsLoading,
    isError: isProductsError,
    refetch: refetchProducts,
  } = useGetProductWithAdminCountQuery({
    Organization_Id: orgId,
    search: debouncedProductSearch || undefined,
  });

  useEffect(() => {
    if (products.length === 0) return;
    const exists = products.some((p) => p.Product_Id === selectedProductId);
    if (!selectedProductId || !exists) {
      setSelectedProductId(products[0].Product_Id);
    }
  }, [products, selectedProductId]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.Product_Id === selectedProductId) || null,
    [products, selectedProductId],
  );

  // Right panel tabs & filters
  const [activeTab, setActiveTab] = useState<ActiveTab>('assignments');
  const [activeOnly, setActiveOnly] = useState<boolean>(false);
  const [assignmentSearchInput, setAssignmentSearchInput] = useState('');
  const [debouncedAssignmentSearch, setDebouncedAssignmentSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedAssignmentSearch(assignmentSearchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [assignmentSearchInput]);

  useEffect(() => {
    setPage(1);
    setSelectedAssignmentIdForTabs(null);
  }, [selectedProductId]);

  const {
    data: paginatedAssignments,
    isLoading: isAssignmentsLoading,
    isFetching: isAssignmentsFetching,
    isError: isAssignmentsError,
    refetch: refetchAssignments,
  } = useGetProductAdminAccessPaginatedListQuery(
    selectedProductId
      ? {
          Product_Id: selectedProductId,
          Organization_Id: orgId,
          is_active: activeOnly ? true : undefined,
          search: debouncedAssignmentSearch || undefined,
          page,
          page_size: pageSize,
        }
      : skipToken,
  );

  // Full list for current product (used by Module Access & Access Summary dropdowns)
  const { data: allAssignments = [] } = useGetProductAdminAccessListQuery();
  const productAssignments = useMemo(
    () =>
      allAssignments.filter(
        (a) => a.Product_Id === selectedProductId && !a.Is_Deleted && a.Status !== 'Revoked',
      ),
    [allAssignments, selectedProductId],
  );

  const [selectedAssignmentIdForTabs, setSelectedAssignmentIdForTabs] = useState<number | null>(null);

  useEffect(() => {
    if (productAssignments.length === 0) {
      setSelectedAssignmentIdForTabs(null);
      return;
    }
    const stillValid = productAssignments.some((a) => a.id === selectedAssignmentIdForTabs);
    if (!selectedAssignmentIdForTabs || !stillValid) {
      setSelectedAssignmentIdForTabs(productAssignments[0].id);
    }
  }, [productAssignments, selectedAssignmentIdForTabs]);

  const selectedTabAssignment = useMemo(
    () => productAssignments.find((a) => a.id === selectedAssignmentIdForTabs) || null,
    [productAssignments, selectedAssignmentIdForTabs],
  );

  // Shared reference data: Users, Roles, Permissions, Product Modules, Product Tenants
  const { data: usersList = [] } = useGetTicketSupportUsersQuery();
  const { data: rolesList = [] } = useGetSuperAdminRolesQuery();
  const { data: allPermissions = [] } = useGetAccessPermissionsListQuery();
  const { data: productModules = [] } = useGetAccessProductModulesQuery(
    selectedProductId ? [selectedProductId] : skipToken,
  );
  const { data: productTenants = [] } = useGetTicketProductCustomersQuery(
    selectedProductId ? { Product_Id: selectedProductId } : skipToken,
  );

  const activeUsers = useMemo(
    () =>
      usersList.filter((u: any) => {
        if (u.is_active === false) return false;
        const ut = String(u.UserType || '').toLowerCase();
        return ut !== 'partner' && ut !== 'partner_user' && ut !== 'customer';
      }),
    [usersList],
  );

  const activeRoles = useMemo(
    () =>
      rolesList.filter((r) => {
        if (r.is_active === false) return false;
        const rn = String(r.name || '').toLowerCase();
        return rn !== 'superadmin' && rn !== 'super admin' && rn !== 'platform super admin';
      }),
    [rolesList],
  );

  // Mutations
  const [createAssignment, { isLoading: isCreating }] = useCreateProductAdminAccessMutation();
  const [updateAssignment, { isLoading: isUpdating }] = useUpdateProductAdminAccessMutation();
  const [patchAssignment, { isLoading: isPatching }] = usePatchProductAdminAccessMutation();
  const [revokeAssignment, { isLoading: isRevoking }] = useRevokeProductAdminAccessMutation();

  // Assign / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ProductAdminAccessRecord | null>(null);
  const [formUserId, setFormUserId] = useState<number | ''>('');
  const [formRoleId, setFormRoleId] = useState<number | ''>('');
  const [formScope, setFormScope] = useState<'All Tenants' | 'Selected Tenants'>('Selected Tenants');
  const [formTenantIds, setFormTenantIds] = useState<number[]>([]);
  const [formModuleIds, setFormModuleIds] = useState<number[]>([]);
  const [formPermissionIds, setFormPermissionIds] = useState<number[]>([]);
  const [formEffectiveFrom, setFormEffectiveFrom] = useState<string>(getTodayIsoDate());
  const [formEffectiveTo, setFormEffectiveTo] = useState<string>('');
  const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Active');
  const [formRemarks, setFormRemarks] = useState<string>('');
  const [userSearch, setUserSearch] = useState('');
  const [tenantSearch, setTenantSearch] = useState('');

  // Revoke confirmation
  const [revokeTarget, setRevokeTarget] = useState<ProductAdminAccessRecord | null>(null);

  // Module Access tab state
  const [tabModuleIds, setTabModuleIds] = useState<number[]>([]);
  const [tabPermissionIds, setTabPermissionIds] = useState<number[]>([]);
  const [tabModuleSearch, setTabModuleSearch] = useState('');

  useEffect(() => {
    if (!selectedTabAssignment) {
      setTabModuleIds([]);
      setTabPermissionIds([]);
      return;
    }
    setTabModuleIds(selectedTabAssignment.Modules || []);
    const effective =
      selectedTabAssignment.Effective_Permissions && selectedTabAssignment.Effective_Permissions.length > 0
        ? selectedTabAssignment.Effective_Permissions
        : selectedTabAssignment.Permissions && selectedTabAssignment.Permissions.length > 0
          ? selectedTabAssignment.Permissions
          : selectedTabAssignment.Role_Details?.Permission_Ids ||
            selectedTabAssignment.Role_Details?.permissions ||
            [];
    setTabPermissionIds(effective);
  }, [selectedTabAssignment]);

  const selectedFormRole = useMemo(
    () => activeRoles.find((r) => r.id === Number(formRoleId)) || null,
    [activeRoles, formRoleId],
  );

  const openAssignModal = () => {
    setEditingRecord(null);
    setFormUserId('');
    setFormRoleId('');
    setFormScope('Selected Tenants');
    setFormTenantIds([]);
    setFormModuleIds(productModules.map((m) => m.id));
    setFormPermissionIds([]);
    setFormEffectiveFrom(getTodayIsoDate());
    setFormEffectiveTo('');
    setFormStatus('Active');
    setFormRemarks('');
    setUserSearch('');
    setTenantSearch('');
    setIsModalOpen(true);
  };

  const openEditModal = (rec: ProductAdminAccessRecord) => {
    setEditingRecord(rec);
    setFormUserId(rec.User_Id);
    const matchedSaRole = activeRoles.find(
      (r) =>
        r.name.toLowerCase() === String(rec.Role_Details?.Role_Name || '').toLowerCase() ||
        r.id === rec.Role_Id,
    );
    setFormRoleId(matchedSaRole ? matchedSaRole.id : '');
    setFormScope(rec.Access_Scope === 'Selected Tenants' ? 'Selected Tenants' : 'All Tenants');
    setFormTenantIds(rec.Assigned_Tenants || []);
    setFormModuleIds(rec.Modules || []);
    setFormPermissionIds(
      rec.Permissions && rec.Permissions.length > 0
        ? rec.Permissions
        : rec.Role_Details?.Permission_Ids || rec.Role_Details?.permissions || [],
    );
    setFormEffectiveFrom(rec.Effective_From || getTodayIsoDate());
    setFormEffectiveTo(rec.Effective_To || '');
    setFormStatus(rec.is_active ? 'Active' : 'Inactive');
    setFormRemarks(rec.Remarks || '');
    setUserSearch('');
    setTenantSearch('');
    setIsModalOpen(true);
  };

  const handleRoleChangeInForm = (newRoleIdStr: string) => {
    const newId = newRoleIdStr ? Number(newRoleIdStr) : '';
    setFormRoleId(newId);
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.error('Please select a product first.');
      return;
    }
    if (!formUserId) {
      toast.error('Please select an internal user.');
      return;
    }
    if (!formRoleId) {
      toast.error('Please select an admin role.');
      return;
    }
    if (formScope === 'Selected Tenants' && formTenantIds.length === 0) {
      toast.error('Please select at least one tenant for Selected Tenants scope.');
      return;
    }
    if (!formEffectiveFrom) {
      toast.error('Effective From date is required.');
      return;
    }
    if (formEffectiveTo && formEffectiveTo < formEffectiveFrom) {
      toast.error('Effective To date cannot be earlier than Effective From date.');
      return;
    }

    const basePayload = {
      Organization_Id: orgId,
      User_Id: Number(formUserId),
      Product_Id: selectedProductId,
      SuperAdmin_Role_Id: Number(formRoleId),
      Role_Name: selectedFormRole?.name,
      Access_Scope: formScope,
      Assigned_Tenants: formScope === 'Selected Tenants' ? formTenantIds : [],
      Modules: formModuleIds,
      Permissions: formPermissionIds,
      Effective_From: formEffectiveFrom || null,
      Effective_To: formEffectiveTo || null,
      Remarks: formRemarks.trim(),
      Status: formStatus,
      is_active: formStatus === 'Active',
    };

    try {
      if (editingRecord) {
        await updateAssignment({ id: editingRecord.id, ...basePayload }).unwrap();
        toast.success('Product admin assignment updated.');
      } else {
        await createAssignment(basePayload).unwrap();
        toast.success('Product admin assigned successfully.');
      }
      setIsModalOpen(false);
      refetchAssignments();
      refetchProducts();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save assignment.'));
    }
  };

  const handleToggleActive = async (rec: ProductAdminAccessRecord) => {
    const nextActive = !rec.is_active;
    try {
      await patchAssignment({
        id: rec.id,
        is_active: nextActive,
        Status: nextActive ? 'Active' : 'Inactive',
      }).unwrap();
      toast.success(nextActive ? 'Assignment activated.' : 'Assignment deactivated.');
      refetchAssignments();
      refetchProducts();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to update status.'));
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await revokeAssignment(revokeTarget.id).unwrap();
      toast.success('Access revoked successfully.');
      setRevokeTarget(null);
      refetchAssignments();
      refetchProducts();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to revoke access.'));
    }
  };

  // Grouped permission matrix for Tab 2 (Module Access)
  const groupedPermissionRows = useMemo<GroupedPermissionRow[]>(() => {
    const map = new Map<string, GroupedPermissionRow>();
    for (const perm of allPermissions) {
      const action = getPermissionAction(perm.codename);
      if (!action) continue;
      const modelKey = getPermissionModelName(perm);
      if (!map.has(modelKey)) {
        map.set(modelKey, {
          key: modelKey,
          label: formatModelLabel(modelKey),
        });
      }
      const row = map.get(modelKey)!;
      row[action] = perm;
    }
    let rows = Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));

    // If product has configured modules, prioritize/filter if user searches
    if (tabModuleSearch.trim()) {
      const q = tabModuleSearch.trim().toLowerCase();
      rows = rows.filter((r) => r.label.toLowerCase().includes(q));
    }
    return rows;
  }, [allPermissions, tabModuleSearch]);

  const roleAllowedPermSet = useMemo(() => {
    const rolePerms =
      selectedTabAssignment?.Role_Details?.Permission_Ids ||
      selectedTabAssignment?.Role_Details?.permissions ||
      [];
    return new Set<number>(rolePerms);
  }, [selectedTabAssignment]);

  const handleToggleTabPermission = (permId: number) => {
    if (!roleAllowedPermSet.has(permId)) return;
    setTabPermissionIds((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId],
    );
  };

  const handleSaveModulePermissions = async () => {
    if (!selectedTabAssignment) return;
    try {
      await patchAssignment({
        id: selectedTabAssignment.id,
        Modules: tabModuleIds,
        Permissions: tabPermissionIds,
      }).unwrap();
      toast.success('Module & permission restrictions saved.');
      refetchAssignments();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save permission changes.'));
    }
  };

  const handleResetToRoleDefaults = async () => {
    if (!selectedTabAssignment) return;
    const roleDefaults =
      selectedTabAssignment.Role_Details?.Permission_Ids ||
      selectedTabAssignment.Role_Details?.permissions ||
      [];
    const allProductModIds = productModules.map((m) => m.id);
    setTabModuleIds(allProductModIds);
    setTabPermissionIds(roleDefaults);
    try {
      await patchAssignment({
        id: selectedTabAssignment.id,
        Modules: allProductModIds,
        Permissions: roleDefaults,
      }).unwrap();
      toast.success('Modules and permissions reset to role defaults.');
      refetchAssignments();
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to reset permissions.'));
    }
  };

  const assignmentsList = paginatedAssignments?.results || [];
  const totalAssignments = paginatedAssignments?.count || 0;
  const totalPages = Math.max(1, Math.ceil(totalAssignments / pageSize));

  const filteredModalUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return activeUsers;
    return activeUsers.filter((u) => {
      const name = `${u.name || ''} ${u.username || ''} ${u.email || ''}`.toLowerCase();
      return name.includes(q);
    });
  }, [activeUsers, userSearch]);

  const filteredModalTenants = useMemo(() => {
    const q = tenantSearch.trim().toLowerCase();
    if (!q) return productTenants;
    return productTenants.filter((t) =>
      `${t.Customer_Name || ''} ${t.Organization_Name || ''} ${t.Account_Id || ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [productTenants, tenantSearch]);

  return (
    <UserAccessShell
      activeTab="product-admin-access"
      title="Product Admin Access"
      description="Assign internal users as product administrators with role-based permissions, tenant scopes, and module access."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiTile
          label="Total Products"
          value={isDashboardLoading ? '...' : String(dashboard?.Total_Products ?? 0)}
          icon={Package}
          tone="purple"
        />
        <KpiTile
          label="Product Admins"
          value={isDashboardLoading ? '...' : String(dashboard?.Product_Admins ?? 0)}
          icon={UserCheck}
          tone="green"
        />
        <KpiTile
          label="Users with Product Access"
          value={isDashboardLoading ? '...' : String(dashboard?.Users_With_Product_Access ?? 0)}
          icon={Users}
          tone="amber"
        />
        <KpiTile
          label="Admin Roles"
          value={isDashboardLoading ? '...' : String(dashboard?.Admin_Roles ?? 0)}
          icon={Shield}
          tone="blue"
        />
        <KpiTile
          label="Active Assignments"
          value={isDashboardLoading ? '...' : String(dashboard?.Active_Assignments ?? 0)}
          icon={CheckCircle2}
          tone="rose"
        />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL — PRODUCTS LIST */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Products ({products.length})
            </h2>
          </div>

          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={productSearchInput}
              onChange={(e) => setProductSearchInput(e.target.value)}
              placeholder="Search products..."
              className="pl-9 h-9 text-xs bg-slate-50/70 border-slate-200 rounded-xl"
            />
          </div>

          {isProductsLoading ? (
            <div className="flex items-center justify-center py-12 text-slate-400 gap-2 text-xs">
              <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
              Loading products...
            </div>
          ) : isProductsError ? (
            <div className="flex flex-col items-center justify-center py-10 text-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-500" />
              <p className="text-xs text-slate-600">Failed to load products.</p>
              <Button size="sm" variant="outline" onClick={() => refetchProducts()} className="h-7 text-xs">
                Retry
              </Button>
            </div>
          ) : products.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No products found.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
              {products.map((prod, idx) => {
                const isSelected = prod.Product_Id === selectedProductId;
                const badgeColor = PRODUCT_BADGE_COLORS[idx % PRODUCT_BADGE_COLORS.length];
                return (
                  <button
                    key={prod.Product_Id}
                    type="button"
                    onClick={() => setSelectedProductId(prod.Product_Id)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all',
                      isSelected
                        ? 'bg-purple-50/80 border-purple-300 shadow-xs'
                        : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200',
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                          badgeColor,
                        )}
                      >
                        <Package className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            'text-xs font-semibold truncate',
                            isSelected ? 'text-purple-900' : 'text-slate-800',
                          )}
                        >
                          {prod.Product_Name}
                        </p>
                        {prod.Product_Code && (
                          <p className="text-[11px] text-slate-400 truncate">{prod.Product_Code}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-medium text-slate-500">
                        {prod.Admin_Count} {prod.Admin_Count === 1 ? 'Admin' : 'Admins'}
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
          )}
        </div>

        {/* RIGHT PANEL — PRODUCT DETAILS */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          {!selectedProduct ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Select a product from the left panel to view and manage product administrators.
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {selectedProduct.Product_Name}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200">
                      Product Admin Access
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Manage product administrators, tenant scopes, and module permissions for {selectedProduct.Product_Name}.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveOnly((prev) => !prev);
                      setPage(1);
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors',
                      activeOnly
                        ? 'bg-purple-50 text-purple-700 border-purple-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100',
                    )}
                  >
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full',
                        activeOnly ? 'bg-purple-600' : 'bg-slate-400',
                      )}
                    />
                    Active Only
                  </button>

                  <Button
                    onClick={openAssignModal}
                    className="h-9 px-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Assign Admin
                  </Button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1.5 mt-4 mb-4 border-b border-slate-100 pb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('assignments')}
                  className={cn(
                    'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors',
                    activeTab === 'assignments'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100',
                  )}
                >
                  User Assignments ({totalAssignments})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('modules')}
                  className={cn(
                    'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors',
                    activeTab === 'modules'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100',
                  )}
                >
                  Module Access
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('summary')}
                  className={cn(
                    'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors',
                    activeTab === 'summary'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100',
                  )}
                >
                  Access Summary
                </button>
              </div>

              {/* TAB 1: USER ASSIGNMENTS */}
              {activeTab === 'assignments' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="relative w-full sm:w-72">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <Input
                        value={assignmentSearchInput}
                        onChange={(e) => setAssignmentSearchInput(e.target.value)}
                        placeholder="Search user, email, or role..."
                        className="pl-8 h-8 text-xs bg-slate-50/70 border-slate-200 rounded-xl"
                      />
                    </div>
                    {isAssignmentsFetching && !isAssignmentsLoading && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Refreshing...
                      </span>
                    )}
                  </div>

                  {isAssignmentsLoading ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                      Loading assignments...
                    </div>
                  ) : isAssignmentsError ? (
                    <div className="py-10 text-center space-y-2">
                      <AlertCircle className="w-5 h-5 text-rose-500 mx-auto" />
                      <p className="text-xs text-slate-600">Failed to load assignments.</p>
                      <Button size="sm" variant="outline" onClick={() => refetchAssignments()} className="h-7 text-xs">
                        Retry
                      </Button>
                    </div>
                  ) : assignmentsList.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <Users className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-medium text-slate-600">
                        No administrators assigned to {selectedProduct.Product_Name}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Click &ldquo;Assign Admin&rdquo; to grant product administration access.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                              <th className="py-2.5 px-3">S.No</th>
                              <th className="py-2.5 px-3">User Name</th>
                              <th className="py-2.5 px-3">Email</th>
                              <th className="py-2.5 px-3">Assigned Role</th>
                              <th className="py-2.5 px-3">Access Scope</th>
                              <th className="py-2.5 px-3">Tenant Count</th>
                              <th className="py-2.5 px-3">Assigned Date</th>
                              <th className="py-2.5 px-3">Effective From</th>
                              <th className="py-2.5 px-3">Effective To</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3 text-right sticky right-0 z-10 bg-slate-50/95 border-l border-slate-200">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {assignmentsList.map((rec, idx) => {
                              const sno = (page - 1) * pageSize + idx + 1;
                              const isRevoked = rec.Status === 'Revoked';
                              return (
                                <tr key={rec.id} className="group hover:bg-slate-50/60 transition-colors">
                                  <td className="py-2.5 px-3 text-slate-500">{sno}</td>
                                  <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                                    {getUserDisplayName(rec)}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                    {rec.User_Details?.Email || rec.User_Details?.email || '-'}
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-medium text-[11px]">
                                      {rec.Role_Details?.Role_Name || `Role #${rec.Role_Id}`}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                                    {rec.Access_Scope || 'All Tenants'}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                                    {rec.Access_Scope === 'Selected Tenants'
                                      ? `${rec.Tenant_Count ?? rec.Assigned_Tenants?.length ?? 0} Selected`
                                      : 'All'}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                                    {rec.Created_Date ? String(rec.Created_Date).slice(0, 10) : '-'}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                    {rec.Effective_From || '-'}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                                    {rec.Effective_To || 'No Expiry'}
                                  </td>
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <span
                                      className={cn(
                                        'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border',
                                        getStatusBadgeClass(rec),
                                      )}
                                    >
                                      {rec.Status || (rec.is_active ? 'Active' : 'Inactive')}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap sticky right-0 z-10 bg-white group-hover:bg-slate-50 border-l border-slate-100">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        title="View Access Summary"
                                        onClick={() => {
                                          setSelectedAssignmentIdForTabs(rec.id);
                                          setActiveTab('summary');
                                        }}
                                        className="p-1.5 rounded-lg text-slate-500 hover:text-purple-700 hover:bg-purple-50"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                      {!isRevoked && (
                                        <>
                                          <button
                                            type="button"
                                            title="Edit Assignment"
                                            onClick={() => openEditModal(rec)}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50"
                                          >
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            title={rec.is_active ? 'Deactivate' : 'Activate'}
                                            disabled={isPatching}
                                            onClick={() => handleToggleActive(rec)}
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
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Pagination */}
                      <div className="flex items-center justify-between mt-3 text-xs text-slate-500">
                        <span>
                          Showing {(page - 1) * pageSize + 1}–
                          {Math.min(page * pageSize, totalAssignments)} of {totalAssignments}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="h-7 px-2 text-xs rounded-lg"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </Button>
                          <span className="px-2 font-medium text-slate-700">
                            Page {page} of {totalPages}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="h-7 px-2 text-xs rounded-lg"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 2: MODULE ACCESS */}
              {activeTab === 'modules' && (
                <div className="space-y-4">
                  {productAssignments.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-xs text-slate-500">
                      Assign an administrator to {selectedProduct.Product_Name} first to configure module permissions.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-end justify-between gap-3 bg-slate-50/80 p-3 rounded-xl border border-slate-200/70">
                        <div className="w-full sm:w-72">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Select Assigned Administrator
                          </label>
                          <select
                            value={selectedAssignmentIdForTabs ?? ''}
                            onChange={(e) => setSelectedAssignmentIdForTabs(Number(e.target.value))}
                            className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white text-slate-800"
                          >
                            {productAssignments.map((a) => (
                              <option key={a.id} value={a.id}>
                                {getUserDisplayName(a)} ({a.Role_Details?.Role_Name || `Role #${a.Role_Id}`})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="relative w-48">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <Input
                              value={tabModuleSearch}
                              onChange={(e) => setTabModuleSearch(e.target.value)}
                              placeholder="Filter modules..."
                              className="pl-8 h-8 text-xs bg-white border-slate-200 rounded-xl"
                            />
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isPatching}
                            onClick={handleResetToRoleDefaults}
                            className="h-8 text-xs rounded-xl gap-1.5"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reset to Role Defaults
                          </Button>
                          <Button
                            size="sm"
                            disabled={isPatching}
                            onClick={handleSaveModulePermissions}
                            className="h-8 text-xs rounded-xl bg-purple-600 hover:bg-purple-700 text-white gap-1.5"
                          >
                            {isPatching ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            Save Changes
                          </Button>
                        </div>
                      </div>

                      {/* Product Modules Selection for this Admin */}
                      <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-800">
                            Assigned Product Modules ({tabModuleIds.length}/{productModules.length})
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Product: {selectedProduct.Product_Name}
                          </span>
                        </div>
                        {productModules.length === 0 ? (
                          <p className="text-[11px] text-slate-400">
                            No modules configured in Module Master for {selectedProduct.Product_Name}.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {productModules.map((m) => {
                              const checked = tabModuleIds.includes(m.id);
                              return (
                                <label
                                  key={m.id}
                                  className={cn(
                                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer transition-colors',
                                    checked
                                      ? 'bg-purple-50 border-purple-300 text-purple-900 font-medium'
                                      : 'bg-white border-slate-200 text-slate-600',
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setTabModuleIds((prev) =>
                                        prev.includes(m.id)
                                          ? prev.filter((id) => id !== m.id)
                                          : [...prev, m.id],
                                      )
                                    }
                                    className="rounded text-purple-600"
                                  />
                                  <span>{m.Module_Name}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-purple-50/50 border border-purple-100 rounded-xl px-3 py-2">
                        <Lock className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>
                          {roleAllowedPermSet.size === 0
                            ? `The assigned role (${selectedTabAssignment?.Role_Details?.Role_Name}) currently has 0 permissions configured in Roles & Permissions.`
                            : `Permissions unavailable in the assigned role (${selectedTabAssignment?.Role_Details?.Role_Name}) are locked and cannot be granted here.`}
                        </span>
                      </div>

                      <div className="overflow-x-auto border border-slate-200/80 rounded-xl max-h-[420px] overflow-y-auto">
                        <table className="w-full text-left border-collapse">
                          <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 z-10">
                            <tr>
                              <th className="py-2.5 px-3">Module / Feature</th>
                              <th className="py-2.5 px-3 text-center">View</th>
                              <th className="py-2.5 px-3 text-center">Create</th>
                              <th className="py-2.5 px-3 text-center">Edit</th>
                              <th className="py-2.5 px-3 text-center">Delete</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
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
                                        onChange={() => handleToggleTabPermission(perm.id)}
                                        className="w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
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

              {/* TAB 3: ACCESS SUMMARY */}
              {activeTab === 'summary' && (
                <div className="space-y-4">
                  {productAssignments.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-xs text-slate-500">
                      No assignments available to summarize for {selectedProduct.Product_Name}.
                    </div>
                  ) : (
                    <>
                      <div className="w-full sm:w-80">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Select Administrator
                        </label>
                        <select
                          value={selectedAssignmentIdForTabs ?? ''}
                          onChange={(e) => setSelectedAssignmentIdForTabs(Number(e.target.value))}
                          className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white text-slate-800"
                        >
                          {productAssignments.map((a) => (
                            <option key={a.id} value={a.id}>
                              {getUserDisplayName(a)} ({a.Role_Details?.Role_Name || `Role #${a.Role_Id}`})
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedTabAssignment && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2.5 text-xs">
                            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <UserCheck className="w-4 h-4 text-purple-600" />
                              Administrator &amp; Role
                            </h3>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Administrator Name</span>
                              <span className="font-medium text-slate-900">
                                {getUserDisplayName(selectedTabAssignment)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Email</span>
                              <span className="font-medium text-slate-900">
                                {selectedTabAssignment.User_Details?.Email ||
                                  selectedTabAssignment.User_Details?.email ||
                                  '-'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Product Name</span>
                              <span className="font-medium text-slate-900">
                                {selectedTabAssignment.Product_Details?.Product_Name ||
                                  selectedProduct.Product_Name}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Assigned Role</span>
                              <span className="font-medium text-purple-700">
                                {selectedTabAssignment.Role_Details?.Role_Name || '-'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Assignment Status</span>
                              <span
                                className={cn(
                                  'px-2 py-0.5 rounded-full text-[11px] font-medium border',
                                  getStatusBadgeClass(selectedTabAssignment),
                                )}
                              >
                                {selectedTabAssignment.Status ||
                                  (selectedTabAssignment.is_active ? 'Active' : 'Inactive')}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2.5 text-xs">
                            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <Calendar className="w-4 h-4 text-purple-600" />
                              Scope &amp; Validity
                            </h3>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Access Scope</span>
                              <span className="font-medium text-slate-900">
                                {selectedTabAssignment.Access_Scope || 'All Tenants'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Effective From</span>
                              <span className="font-medium text-slate-900">
                                {selectedTabAssignment.Effective_From || '-'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Effective To</span>
                              <span className="font-medium text-slate-900">
                                {selectedTabAssignment.Effective_To || 'No Expiry'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Assigned By</span>
                              <span className="font-medium text-slate-900">
                                {selectedTabAssignment.Created_By_Name || '-'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Last Updated By</span>
                              <span className="font-medium text-slate-900">
                                {selectedTabAssignment.Updated_By_Name || '-'}
                              </span>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2 text-xs">
                            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <Building2 className="w-4 h-4 text-purple-600" />
                              Accessible Tenants
                            </h3>
                            {selectedTabAssignment.Access_Scope !== 'Selected Tenants' ? (
                              <p className="text-slate-600">
                                All current and future tenants under {selectedProduct.Product_Name}.
                              </p>
                            ) : (selectedTabAssignment.Assigned_Tenants_Details || []).length === 0 ? (
                              <p className="text-slate-400">No tenants selected.</p>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {(selectedTabAssignment.Assigned_Tenants_Details || []).map((t) => (
                                  <span
                                    key={t.id}
                                    className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium"
                                  >
                                    {t.tenant_name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2 text-xs">
                            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <Layers className="w-4 h-4 text-purple-600" />
                              Accessible Modules &amp; Effective Permissions
                            </h3>
                            <div className="flex flex-wrap gap-1.5">
                              {(selectedTabAssignment.Modules_Details || []).length === 0 ? (
                                <span className="text-slate-500">All Product Modules</span>
                              ) : (
                                (selectedTabAssignment.Modules_Details || []).map((m) => (
                                  <span
                                    key={m.id}
                                    className="px-2 py-0.5 rounded-lg bg-purple-50 text-purple-700 text-[11px] font-medium"
                                  >
                                    {m.Module_Name}
                                  </span>
                                ))
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 pt-1">
                              Effective Permissions Count:{' '}
                              <span className="font-semibold text-slate-800">
                                {(selectedTabAssignment.Effective_Permissions || []).length}
                              </span>
                            </p>
                            {selectedTabAssignment.Remarks && (
                              <p className="text-[11px] text-slate-500">
                                Remarks: <span className="text-slate-700">{selectedTabAssignment.Remarks}</span>
                              </p>
                            )}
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

      {/* ASSIGN / EDIT ADMIN MODAL */}
      {isModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingRecord ? 'Edit Product Admin Assignment' : 'Assign Product Admin'} —{' '}
                  {selectedProduct.Product_Name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure administrator role, tenant scope, modules, and effective dates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignment} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Product</label>
                  <Input
                    value={selectedProduct.Product_Name}
                    readOnly
                    className="h-9 text-xs bg-slate-100 text-slate-700 border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status *</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block font-semibold text-slate-700">Internal User *</label>
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Filter users..."
                      className="w-32 h-6 px-2 text-[11px] rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus:border-purple-400"
                    />
                  </div>
                  <select
                    value={formUserId}
                    onChange={(e) => setFormUserId(e.target.value ? Number(e.target.value) : '')}
                    required
                    className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Select internal user...</option>
                    {filteredModalUsers.map((u) => {
                      const label = u.name || u.username || u.email || `User #${u.id}`;
                      return (
                        <option key={u.id} value={u.id}>
                          {label} {u.email ? `(${u.email})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Admin Role *</label>
                  <select
                    value={formRoleId}
                    onChange={(e) => handleRoleChangeInForm(e.target.value)}
                    required
                    className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Select admin role...</option>
                    {activeRoles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}{r.code ? ` (${r.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Access Scope *</label>
                  <select
                    value={formScope}
                    onChange={(e) =>
                      setFormScope(e.target.value as 'All Tenants' | 'Selected Tenants')
                    }
                    className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="All Tenants">All Tenants</option>
                    <option value="Selected Tenants">Selected Tenants</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Effective From *</label>
                  <Input
                    type="date"
                    value={formEffectiveFrom}
                    onChange={(e) => setFormEffectiveFrom(e.target.value)}
                    required
                    className="h-9 text-xs rounded-xl border-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Effective To</label>
                  <Input
                    type="date"
                    value={formEffectiveTo}
                    min={formEffectiveFrom || undefined}
                    onChange={(e) => setFormEffectiveTo(e.target.value)}
                    className="h-9 text-xs rounded-xl border-slate-200"
                  />
                </div>
              </div>

              {formScope === 'Selected Tenants' && (
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700">
                      Select Tenants * ({formTenantIds.length} selected)
                    </label>
                    <Input
                      value={tenantSearch}
                      onChange={(e) => setTenantSearch(e.target.value)}
                      placeholder="Search tenants..."
                      className="w-48 h-7 text-xs bg-white rounded-lg"
                    />
                  </div>
                  {filteredModalTenants.length === 0 ? (
                    <p className="text-[11px] text-slate-400 py-2">
                      No tenants found for {selectedProduct.Product_Name}.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                      {filteredModalTenants.map((t) => {
                        const tid = t.Tenant_Id ?? t.id;
                        const checked = formTenantIds.includes(tid);
                        return (
                          <label
                            key={tid}
                            className={cn(
                              'flex items-center gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer text-[11px]',
                              checked
                                ? 'bg-purple-50 border-purple-300 text-purple-900'
                                : 'bg-white border-slate-200 text-slate-700',
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setFormTenantIds((prev) =>
                                  prev.includes(tid)
                                    ? prev.filter((id) => id !== tid)
                                    : [...prev, tid],
                                )
                              }
                              className="rounded text-purple-600"
                            />
                            <span className="truncate">{t.Customer_Name || t.Organization_Name}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Module Access */}
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">
                    Module Access ({formModuleIds.length} selected)
                  </label>
                  {selectedFormRole && (
                    <span className="text-[11px] text-purple-700">
                      Role provides {(selectedFormRole.permission_codes || []).length} menu permissions
                    </span>
                  )}
                </div>
                {productModules.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    No product-specific modules configured; default role permissions will apply.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                    {productModules.map((m) => {
                      const checked = formModuleIds.includes(m.id);
                      return (
                        <label
                          key={m.id}
                          className={cn(
                            'flex items-center gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer text-[11px]',
                            checked
                              ? 'bg-purple-50 border-purple-300 text-purple-900'
                              : 'bg-white border-slate-200 text-slate-700',
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setFormModuleIds((prev) =>
                                prev.includes(m.id)
                                  ? prev.filter((id) => id !== m.id)
                                  : [...prev, m.id],
                              )
                            }
                            className="rounded text-purple-600"
                          />
                          <span className="truncate">{m.Module_Name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remarks</label>
                <Textarea
                  value={formRemarks}
                  onChange={(e) => setFormRemarks(e.target.value)}
                  placeholder="Optional notes or justification..."
                  rows={2}
                  className="text-xs rounded-xl border-slate-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  className="h-9 px-4 rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="h-9 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1.5"
                >
                  {(isCreating || isUpdating) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingRecord ? 'Update Assignment' : 'Save Assignment'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REVOKE ACCESS CONFIRMATION */}
      <ConfirmDeleteDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title="Revoke Product Admin Access"
        description={`Are you sure you want to revoke product admin access for ${
          revokeTarget ? getUserDisplayName(revokeTarget) : ''
        }? Assignment history will be preserved.`}
        onConfirm={handleConfirmRevoke}
        isLoading={isRevoking}
      />
    </UserAccessShell>
  );
}
