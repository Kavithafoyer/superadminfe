'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useState, useMemo, useEffect } from 'react';
import {
  Play,
  Clock,
  XCircle,
  RefreshCw,
  Calendar,
  Search,
  Download,
  LayoutGrid,
  Eye,
  Pencil,
  MoreVertical,
  Plus,
  Key,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PurchaseActivationTabs } from './PurchaseActivationTabs';
import { ActivationRecord, ProductType, PlanEdition } from './purchaseActivationTypes';
import { getProductBadgeStyle, getStatusBadgeStyle } from './purchaseActivationUtils';
import { ActivateLicenseModal } from './ActivateLicenseModal';
import {
  useGetActivationRecordPaginatedQuery,
  useSearchActivationRecordQuery,
  useFilterActivationRecordQuery,
  useGetActivationRecordKPIQuery,
  useGetPurchaseActivationLookupsQuery,
  useActivationRecordActionMutation,
  useDeleteActivationRecordMutation,
  downloadActivationRecordExportCsv,
} from '@/service/api/superAdminService';

interface LiveActivationRecord extends ActivationRecord {
  editData?: React.ComponentProps<typeof ActivateLicenseModal>['editRow'];
  backendId?: number;
}

function formatDateTime(raw?: string): string {
  if (!raw || raw === '-') return '-';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function mapBackendToActivation(row: any): LiveActivationRecord {
  const addons = Array.isArray(row.allocated_addons_details)
    ? row.allocated_addons_details.map((a: any) => a.Addon_Name || a.Addon_Code).filter(Boolean)
    : [];
  const timelineRaw = Array.isArray(row.Activation_Timeline) ? row.Activation_Timeline : [];
  const status = row.Status || 'Active';

  return {
    backendId: Number(row.id),
    editData: row,
    id: row.Activation_Id || row.Activation_Code || `ACT-${row.id}`,
    purchaseId: row.purchase_code || '-',
    customerTenant: row.customer_name || row.Customer_Name || 'Unknown',
    product: (row.product_name || row.Product_Name || 'Pegatto CRM') as ProductType,
    planEdition: (row.plan_edition_display || row.Plan_Edition_Name || row.plan_name || 'Standard') as PlanEdition,
    licenseKey: row.license_key_display || row.License_Key || 'PENDING-KEY',
    activatedOn: formatDateTime(row.Activated_On || row.Created_Date),
    validity: row.validity_label || (row.Valid_From && row.Valid_To ? `${row.Valid_From} - ${row.Valid_To}` : '1 Year License'),
    status: status as ActivationRecord['status'],
    entitlements: {
      users: `${Number(row.Assigned_Users || 0)} / ${Number(row.Entitled_Users || 0)}`,
      storage: `${Number(row.Storage_Limit_GB || 100)} GB`,
      coreModules: row.Core_Modules || 'Included',
      addOns: addons.length > 0 ? addons.join(', ') : '0 Add-ons',
    },
    timeline:
      timelineRaw.length > 0
        ? timelineRaw.map((t: any) => ({
            title: t.step || t.title || 'Step',
            date: formatDateTime(t.timestamp || t.date),
            completed: String(t.status || '').toLowerCase() === 'completed' || Boolean(t.completed),
          }))
        : [
            { title: 'License Provisioned', date: formatDateTime(row.Activated_On), completed: true },
            { title: `Status: ${status}`, date: formatDateTime(row.Activated_On), completed: status === 'Active' },
          ],
  };
}

export function ActivationsScreen() {
  const [selectedActivation, setSelectedActivation] = useState<LiveActivationRecord | null>(null);
  const [editing, setEditing] = useState<LiveActivationRecord | null>(null);
  const [formKey, setFormKey] = useState(0);
  const openEditor = (record: LiveActivationRecord) => {
    setSelectedActivation(record);
    const canEdit = Boolean(record.backendId && record.editData);
    setEditing(canEdit ? record : null);
    setFormKey((key) => key + 1);
    setIsModalOpen(canEdit);
  };
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(true);

  // Filters
  const [productFilter, setProductFilter] = useState('All Products');
  const [planFilter, setPlanFilter] = useState('All Plans');
  const [tenantFilter, setTenantFilter] = useState('All Tenants');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [dateRange, setDateRange] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState('10');
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [visibleCols, setVisibleCols] = useState({
    activationId: true,
    customer: true,
    product: true,
    plan: true,
    activatedOn: true,
    validity: true,
    status: true,
  });

  const scopeParams = useMemo(
    () => ({
      Product_Id: productFilter !== 'All Products' ? productFilter : undefined,
      Plan_Id: planFilter !== 'All Plans' ? planFilter : undefined,
      Customer_Id: tenantFilter !== 'All Tenants' ? tenantFilter : undefined,
      Status: statusFilter !== 'All Status' ? statusFilter : undefined,
      from_date: dateRange || undefined,
      to_date: toDate || undefined,
      search: searchQuery.trim() || undefined,
      page: currentPage,
      page_size: Number(rowsPerPage) || 10,
    }),
    [productFilter, planFilter, tenantFilter, statusFilter, dateRange, toDate, searchQuery, currentPage, rowsPerPage]
  );

  const hasDropdownOrDateFilter = Boolean(
    productFilter !== 'All Products' ||
      planFilter !== 'All Plans' ||
      tenantFilter !== 'All Tenants' ||
      statusFilter !== 'All Status' ||
      dateRange ||
      toDate
  );
  const hasSearchOnly = !hasDropdownOrDateFilter && Boolean(searchQuery.trim());

  const { data: kpiData, refetch: refetchKpi } = useGetActivationRecordKPIQuery(
    {
      Product_Id: scopeParams.Product_Id,
      Plan_Id: scopeParams.Plan_Id,
      Customer_Id: scopeParams.Customer_Id,
      from_date: scopeParams.from_date,
      to_date: scopeParams.to_date,
      search: scopeParams.search,
    },
    { refetchOnMountOrArgChange: true }
  );
  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const { data: paginatedRes, refetch: refetchPaginated } = useGetActivationRecordPaginatedQuery(
    { page: currentPage, page_size: Number(rowsPerPage) || 10 },
    { skip: hasDropdownOrDateFilter || hasSearchOnly, refetchOnMountOrArgChange: true }
  );
  const { data: searchRes, refetch: refetchSearch } = useSearchActivationRecordQuery(
    { search: searchQuery.trim(), page: currentPage, page_size: Number(rowsPerPage) || 10 },
    { skip: !hasSearchOnly, refetchOnMountOrArgChange: true }
  );
  const { data: filteredRes, refetch: refetchFiltered } = useFilterActivationRecordQuery(
    scopeParams,
    { skip: !hasDropdownOrDateFilter, refetchOnMountOrArgChange: true }
  );
  const [triggerRecordAction, { isLoading: isActionRunning }] = useActivationRecordActionMutation();
  const [deleteActivationRecord] = useDeleteActivationRecordMutation();

  const tabRes = hasDropdownOrDateFilter ? filteredRes : hasSearchOnly ? searchRes : paginatedRes;
  const refetchTab = () => {
    if (hasDropdownOrDateFilter) refetchFiltered();
    else if (hasSearchOnly) refetchSearch();
    else refetchPaginated();
    refetchKpi();
  };

  useEffect(() => {
    if (!openActionRowId && !isColumnsOpen) return;
    const closeMenus = () => {
      setOpenActionRowId(null);
      setActionMenuPos(null);
      setIsColumnsOpen(false);
    };
    document.addEventListener('click', closeMenus);
    return () => document.removeEventListener('click', closeMenus);
  }, [openActionRowId, isColumnsOpen]);

  const activations: LiveActivationRecord[] = useMemo(() => {
    const raw = Array.isArray(tabRes) ? tabRes : tabRes?.results || tabRes?.data || [];
    return raw.map(mapBackendToActivation);
  }, [tabRes]);

  useEffect(() => {
    if (activations.length > 0) {
      setSelectedActivation((prev) =>
        prev && activations.some((a) => a.id === prev.id) ? prev : activations[0]
      );
    }
  }, [activations]);

  const filteredActivations = activations;
  const totalCount = Number(tabRes?.count ?? filteredActivations.length);
  const totalPages = Math.max(1, Math.ceil(totalCount / (Number(rowsPerPage) || 10)));

  const handleActivationAction = async (
    rec: LiveActivationRecord,
    action: 'deactivate' | 'revoke' | 'renew' | 'activate'
  ) => {
    try {
      const res: any = await triggerRecordAction({
        action,
        ...(rec.backendId ? { id: rec.backendId } : { Activation_Id: rec.id }),
      }).unwrap();
      toast.success(`Action "${action}" completed for ${rec.id}`);
      if (res?.data) {
        setSelectedActivation(mapBackendToActivation(res.data));
      }
      refetchTab();
    } catch (err: any) {
      toast.error(err?.data?.Error || `Failed to run ${action}`);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredActivations.map((a) => a.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    const item = activations.find((a) => a.id === id);
    if (item) setSelectedActivation(item);
  };

  const handleCopyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast.success('License key copied to clipboard');
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* 1. Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <span>Purchase & Activation</span>
            <span className="text-slate-400">&rsaquo;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Activations</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Activations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track, manage and monitor license and add-on activations for all customers and tenants.
          </p>
        </div>

        <Button
          onClick={() => { setEditing(null); setFormKey((key) => key + 1); setIsModalOpen(true); }}
          className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-lg flex items-center gap-2 shadow-xs transition-all shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Activate License</span>
        </Button>
      </div>

      {/* 2. Top Metric Cards (6 Cards matching Image) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Total Activations */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#dcfce7] dark:bg-emerald-950/60 text-[#16a34a] rounded-xl shrink-0">
            <Check className="h-6 w-6 stroke-[3]" />
          </div>
          <div>
            <p data-customer-tip="Number of activation records" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Activations</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.total_activations ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Active */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <Play className="h-5 w-5 fill-[#8b5cf6]" />
          </div>
          <div>
            <p data-customer-tip="Activations currently in effect" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.active_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Pending */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#ffedd5] dark:bg-amber-950/60 text-[#ea580c] rounded-xl shrink-0">
            <Clock className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Activations awaiting completion" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.pending_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Failed */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#fee2e2] dark:bg-rose-950/60 text-[#ef4444] rounded-xl shrink-0">
            <XCircle className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Records marked as failed" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Failed</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.failed_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Renewed */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <RefreshCw className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <p data-customer-tip="Activations that have been renewed" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Renewed</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.renewed_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Expiring (30 Days) */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <Calendar className="h-5 w-5 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Activations due to expire in the next 30 days" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Expiring (30 Days)</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {(kpiData?.expiring_30_days_count ?? 0).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Horizontal Sub-Menus / Tabs */}
      <PurchaseActivationTabs activeTab="Activations" />

      {/* 4. Filters Bar */}
      <div className="flex flex-wrap items-end gap-3 text-xs">
        <div className="flex flex-col gap-1 min-w-[125px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Product</span>
          <CustomerSelect
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Products">All Products</option>
            {(lookups?.products || []).map((p: any) => (
              <option key={p.id} value={String(p.id)}>
                {p.Product_Name}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[110px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Plan / Edition</span>
          <CustomerSelect
            value={planFilter}
            onChange={(e) => {
              setPlanFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Plans">All Plans</option>
            {(lookups?.plans || []).map((pl: any) => (
              <option key={pl.id} value={String(pl.id)}>
                {pl.Plan_Name}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[125px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Tenant / Customer</span>
          <CustomerSelect
            value={tenantFilter}
            onChange={(e) => {
              setTenantFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Tenants">All Tenants</option>
            {(lookups?.customers || []).map((c: any) => (
              <option key={c.id} value={String(c.id)}>
                {c.Organization_Name || c.Contact_Name}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[115px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Activation Status</span>
          <CustomerSelect
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Status">All Status</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
            <option value="Deactivated">Deactivated</option>
            <option value="Revoked">Revoked</option>
            <option value="Expiring">Expiring (30 Days)</option>
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[135px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">From Date</span>
          <input
            type="date"
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          />
        </div>

        <div className="flex flex-col gap-1 min-w-[135px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">To Date</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            onClick={() => {
              setProductFilter('All Products');
              setPlanFilter('All Plans');
              setTenantFilter('All Tenants');
              setStatusFilter('All Status');
              setDateRange('');
              setToDate('');
              setSearchQuery('');
              setCurrentPage(1);
              toast.info('Filters have been reset');
            }}
            className="text-xs font-semibold text-[#6222cc] hover:underline px-2 cursor-pointer pb-1"
          >
            Reset
          </button>
          <Button
            onClick={() => toast.success('Filters applied')}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs px-5 py-2 rounded-lg shadow-xs cursor-pointer"
          >
            Apply
          </Button>
        </div>
      </div>

      {/* 5. Search Bar & Export Tools */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by activation ID, customer, tenant or license key..."
            className="pl-9 text-xs h-9 bg-white dark:bg-slate-900 rounded-lg border-slate-200 dark:border-slate-800 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            onClick={async () => {
              const ok = await downloadActivationRecordExportCsv({
                Product_Id: scopeParams.Product_Id,
                Plan_Id: scopeParams.Plan_Id,
                Customer_Id: scopeParams.Customer_Id,
                Status: scopeParams.Status,
                from_date: scopeParams.from_date,
                to_date: scopeParams.to_date,
                search: scopeParams.search,
              });
              if (ok) toast.success('Activations exported to CSV');
            }}
            className="text-xs h-9 px-3.5 gap-1.5 text-[#6222cc] border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 font-semibold shadow-2xs hover:bg-purple-50/50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>Export</span>
          </Button>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              onClick={() => setIsColumnsOpen((v) => !v)}
              className="text-xs h-9 px-3.5 gap-1.5 text-[#6222cc] border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 font-semibold shadow-2xs hover:bg-purple-50/50 cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#6222cc]" />
              <span>Columns</span>
            </Button>
            {isColumnsOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-3 z-30 space-y-2">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 pb-1 border-b border-slate-100 dark:border-slate-800">
                  Visible Columns
                </div>
                {(
                  [
                    ['activationId', 'Activation ID'],
                    ['customer', 'Customer / Tenant'],
                    ['product', 'Product'],
                    ['plan', 'Plan / Edition'],
                    ['activatedOn', 'Activated On'],
                    ['validity', 'Validity'],
                    ['status', 'Status'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visibleCols[key]}
                      onChange={() => setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }))}
                      className="accent-[#6222cc] rounded"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 6. Main Content Area: Table + Right Side Details Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Table Column (8 cols on large) */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        selectedIds.length > 0 && selectedIds.length === filteredActivations.length
                      }
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                    />
                  </th>
                  {visibleCols.activationId && <th className="p-3.5 font-bold">Activation ID</th>}
                  {visibleCols.customer && <th className="p-3.5 font-bold">Customer / Tenant</th>}
                  {visibleCols.product && <th className="p-3.5 font-bold">Product</th>}
                  {visibleCols.plan && <th className="p-3.5 font-bold">Plan / Edition</th>}
                  {visibleCols.activatedOn && <th className="p-3.5 font-bold">Activated On</th>}
                  {visibleCols.validity && <th className="p-3.5 font-bold">Validity</th>}
                  {visibleCols.status && <th className="p-3.5 font-bold">Status</th>}
                  <th className="p-3.5 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredActivations.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      No activations found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredActivations.map((activation) => {
                    const isSelected = (Boolean(editing) || !isModalOpen) && selectedActivation?.id === activation.id;
                    const isChecked = selectedIds.includes(activation.id);

                    return (
                      <tr
                        key={activation.id}
                        onClick={() => openEditor(activation)}
                        className={cn(
                          'hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-colors cursor-pointer',
                          isSelected && 'bg-[#f6f2fe] dark:bg-purple-950/40'
                        )}
                      >
                        <td
                          className="p-3.5 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSelect(activation.id);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSelect(activation.id)}
                            className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                          />
                        </td>
                        {visibleCols.activationId && (
                          <td className="p-3.5 font-bold text-[#6222cc] underline underline-offset-2">
                            <button type="button" aria-label={`Edit ${activation.id}`} className="cursor-pointer underline"
                              onClick={(event) => { event.stopPropagation(); openEditor(activation); }}>
                              {activation.id}
                            </button>
                          </td>
                        )}
                        {visibleCols.customer && (
                          <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100">
                            {activation.customerTenant}
                          </td>
                        )}
                        {visibleCols.product && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap',
                                getProductBadgeStyle(activation.product)
                              )}
                            >
                              {activation.product}
                            </span>
                          </td>
                        )}
                        {visibleCols.plan && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 font-normal">
                            {activation.planEdition}
                          </td>
                        )}
                        {visibleCols.activatedOn && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap font-normal">
                            {activation.activatedOn}
                          </td>
                        )}
                        {visibleCols.validity && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap font-normal">
                            {activation.validity}
                          </td>
                        )}
                        {visibleCols.status && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold',
                                getStatusBadgeStyle(activation.status)
                              )}
                            >
                              {activation.status}
                            </span>
                          </td>
                        )}
                        <td className="p-3.5 text-center relative">
                          <div
                            className="flex items-center justify-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(null);
                                setIsModalOpen(false);
                                setSelectedActivation(activation);
                              }}
                              aria-label="View Details"
                              className="p-1 rounded-md text-slate-500 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                if (openActionRowId === activation.id) {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                } else {
                                  const menuHeight = 140;
                                  const openUpwards = rect.bottom + menuHeight > window.innerHeight;
                                  setOpenActionRowId(activation.id);
                                  setActionMenuPos({
                                    top: openUpwards ? rect.top - menuHeight - 4 : rect.bottom + 4,
                                    left: Math.max(8, rect.right - 176),
                                  });
                                }
                              }}
                              aria-label="Actions"
                              className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </div>
                          {openActionRowId === activation.id && actionMenuPos && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ top: actionMenuPos.top, left: actionMenuPos.left }}
                              className="fixed w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-1.5 z-50 text-left text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                  handleActivationAction(activation, 'renew');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-purple-50 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Renew License
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                  handleCopyKey(activation.licenseKey);
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                Copy License Key
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                  handleActivationAction(activation, 'revoke');
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-rose-50 text-rose-600 border-t border-slate-100 mt-1 pt-1.5 cursor-pointer"
                              >
                                Revoke License
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-3.5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 gap-3">
            <div className="font-medium text-slate-600 dark:text-slate-400">
              Showing {filteredActivations.length === 0 ? 0 : (currentPage - 1) * Number(rowsPerPage) + 1}-
              {Math.min(currentPage * Number(rowsPerPage), totalCount)} of {totalCount.toLocaleString()} activations
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span>Rows per page:</span>
                <CustomerSelect
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-0.5 text-xs bg-white dark:bg-slate-800 cursor-pointer"
                >
                  <option value="10">10</option>
                  <option value="25">25</option>
                  <option value="50">50</option>
                </CustomerSelect>
              </div>

              <div className="flex items-center gap-1">
                <button aria-label="First page"
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(1)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronsLeft className="h-4 w-4" />
                </button>
                <button aria-label="Previous page"
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2.5 py-1 rounded-md font-bold text-xs bg-[#6222cc] text-white shadow-xs">
                  {currentPage} / {totalPages}
                </span>
                <button aria-label="Next page"
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button aria-label="Last page"
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(totalPages)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronsRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Details or Inline Activate License Panel */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {isModalOpen ? (
            <ActivateLicenseModal
              key={formKey}
              editRow={editing?.editData}
              inline
              isOpen={isModalOpen}
              onClose={() => { setEditing(null); setIsModalOpen(false); }}
              onUpdated={(row) => {
                setSelectedActivation(mapBackendToActivation(row));
                refetchTab();
              }}
              onSuccess={(newA) => {
                setSelectedActivation(newA);
                refetchTab();
              }}
            />
          ) : selectedActivation ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 flex flex-col gap-4">
          {/* Header */}
          <div className="flex items-center justify-between pb-1">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Activation Details
            </h3>
            <span className="bg-[#16a34a] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-2xs">
              {selectedActivation.status}
            </span>
          </div>

          {/* Subheader */}
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-lg bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] flex items-center justify-center shrink-0">
              <Key className="h-4 w-4 stroke-[2.5]" />
            </div>
            <div>
              <p className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                {selectedActivation.id}
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {selectedActivation.product} &rsaquo; {selectedActivation.planEdition}
              </p>
            </div>
          </div>

          {/* Key-Value Details */}
          <div className="space-y-1.5 text-xs">
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Customer / Tenant</span>
              <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                : {selectedActivation.customerTenant}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Purchase ID</span>
              <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                : {selectedActivation.purchaseId}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5 items-center">
              <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">License Key</span>
              <div className="col-span-8 flex items-center gap-1.5">
                <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100">
                  : {selectedActivation.licenseKey}
                </span>
                <button aria-label="Copy to clipboard"
                  type="button"
                  onClick={() => handleCopyKey(selectedActivation.licenseKey)}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Activated On</span>
              <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                : {selectedActivation.activatedOn}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1 py-0.5">
              <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Validity</span>
              <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                : {selectedActivation.validity}
              </span>
            </div>
          </div>

          {/* Entitlements (Active) */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Entitlements (Active)
            </h4>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </div>
                <span className="text-slate-600 dark:text-slate-400 font-medium w-24">Users</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  : {selectedActivation.entitlements.users}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </div>
                <span className="text-slate-600 dark:text-slate-400 font-medium w-24">Storage</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  : {selectedActivation.entitlements.storage}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-4 h-4 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </div>
                <span className="text-slate-600 dark:text-slate-400 font-medium w-24">Core Modules</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100 flex-1">
                  : {selectedActivation.entitlements.coreModules}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-4 h-4 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </div>
                <span className="text-slate-600 dark:text-slate-400 font-medium w-24">Add-ons</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100 flex-1">
                  : {selectedActivation.entitlements.addOns}
                </span>
              </div>
            </div>
          </div>

          {/* Activation Timeline */}
          <div className="bg-[#f8f5fe] dark:bg-purple-950/20 rounded-xl p-3.5 border border-purple-100/80 dark:border-purple-900/40 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Activation Timeline
            </h4>
            <div className="space-y-2">
              {selectedActivation.timeline.map((step, i) => (
                <React.Fragment key={i}>
                  <div className="flex items-start gap-2">
                    <div
                      className={cn(
                        'w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                        step.completed ? 'bg-[#16a34a] text-white' : 'bg-amber-400 text-white'
                      )}
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{step.title}</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">{step.date || '-'}</p>
                    </div>
                  </div>
                  {i < selectedActivation.timeline.length - 1 && (
                    <div className="w-0.5 h-3 bg-[#16a34a]/50 ml-2 -my-1" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Bottom Action Buttons (Row of 4 buttons matching Image) */}
          <div className="grid grid-cols-4 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              disabled={isActionRunning}
              onClick={() => handleActivationAction(selectedActivation, 'deactivate')}
              className="text-xs px-2 border-purple-200 text-[#6222cc] hover:bg-purple-50 font-semibold cursor-pointer"
            >
              Deactivate
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isActionRunning}
              onClick={() => handleActivationAction(selectedActivation, 'revoke')}
              className="text-xs px-2 border-purple-200 text-[#6222cc] hover:bg-purple-50 font-semibold cursor-pointer"
            >
              Revoke
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isActionRunning}
              onClick={() => handleActivationAction(selectedActivation, 'renew')}
              className="text-xs px-2 border-purple-200 text-[#6222cc] hover:bg-purple-50 font-semibold cursor-pointer"
            >
              Renew
            </Button>
            <Button
              size="sm"
              onClick={() => { setEditing(null); setFormKey((key) => key + 1); setIsModalOpen(true); }}
              className="text-xs px-2 bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold cursor-pointer shadow-xs"
            >
              New Activation
            </Button>
          </div>
        </div>
          ) : (
            <p className="rounded-xl border border-slate-200 bg-white p-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Select an activation from the table to view details.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default ActivationsScreen;
