'use client';

import { CustomerSelect } from '@/components/customer/CustomerSelect';
import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Layers,
  Clock,
  XCircle,
  Zap,
  Search,
  Download,
  Plus,
  LayoutGrid,
  Eye,
  MoreVertical,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CreateActivationRequestForm } from './CreateActivationRequestForm';
import { PurchaseActivationTabs } from './PurchaseActivationTabs';
import { QueueRecord, PriorityLevel, ProductType, PlanEdition } from './purchaseActivationTypes';
import { getProductBadgeStyle } from './purchaseActivationUtils';
import {
  useGetActivationQueuePaginatedQuery,
  useFilterActivationQueueQuery,
  useGetActivationQueueKPIQuery,
  useDeleteActivationQueueMutation,
  useActivationQueueActionMutation,
  useGetPurchaseActivationLookupsQuery,
  downloadActivationQueueExportCsv,
} from '@/service/api/superAdminService';
import {
  useGetApprovalInboxQuery,
  type ApprovalRequestItem,
} from '@/service/api/notificationsApi';

interface LiveQueueRecord extends QueueRecord {
  editData?: React.ComponentProps<typeof CreateActivationRequestForm>['editRow'];
  backendId?: number;
  purchaseId?: string;
  purchaseCode?: string;
  rejectionReason?: string;
  licenseKey?: string;
  reviewerName?: string;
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

function mapBackendToQueue(row: any): LiveQueueRecord {
  const rawStatus = String(row.Status || 'Pending');
  const timelineRaw = Array.isArray(row.Activation_Process) ? row.Activation_Process : [];

  return {
    backendId: Number(row.id),
    editData: row,
    purchaseId: row.Purchase_Id ? String(row.Purchase_Id) : undefined,
    purchaseCode: row.purchase_code ? String(row.purchase_code) : undefined,
    id: row.Request_Id || row.Request_Code || `REQ-${row.id}`,
    customerTenant: row.customer_name || row.Customer_Name || 'Unknown',
    requestType: (row.Request_Type || 'Activation') as any,
    product: (row.product_name || row.Product_Name || 'Pegatto CRM') as ProductType,
    planEdition: (row.plan_edition_display || row.Plan_Edition_Name || row.plan_name || 'Standard') as PlanEdition,
    requestedBy: row.Requested_By || row.created_by_name || 'Super Admin',
    requestedOn: formatDateTime(row.Requested_On || row.Created_Date),
    priority: (row.Priority || 'Medium') as PriorityLevel,
    status: rawStatus as QueueRecord['status'],
    rejectionReason: row.Rejection_Reason || '',
    licenseKey: row.license_key || '',
    reviewerName: row.reviewer_name || '',
    processTimeline:
      timelineRaw.length > 0
        ? timelineRaw.map((t: any) => {
          const st = String(t.status || 'pending').toLowerCase();
          return {
            title: t.step || t.title || 'Step',
            detail: t.detail || formatDateTime(t.timestamp) || '-',
            status:
              st === 'completed'
                ? 'completed'
                : st === 'in_progress' || st === 'in-progress'
                  ? 'in-progress'
                  : 'pending',
          };
        })
        : [
          { title: 'Request Received', detail: formatDateTime(row.Requested_On), status: 'completed' },
          {
            title: 'Under Review',
            detail: row.reviewer_name || 'Pending Review',
            status: rawStatus === 'In Review' ? 'in-progress' : rawStatus === 'Approved' ? 'completed' : 'pending',
          },
          {
            title: 'Approval & Provisioning',
            detail: row.license_key || '-',
            status: rawStatus === 'Approved' ? 'completed' : 'pending',
          },
        ],
  };
}

export function ActivationQueueScreen() {
  const router = useRouter();
  const [selectedRequest, setSelectedRequest] = useState<LiveQueueRecord | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(true);
  const [editing, setEditing] = useState<LiveQueueRecord | null>(null);
  const [formKey, setFormKey] = useState(0);
  const openEditor = (record: LiveQueueRecord) => {
    setSelectedRequest(record);
    const canEdit = Boolean(record.backendId && record.editData);
    setEditing(canEdit ? record : null);
    setFormKey((key) => key + 1);
    setIsCreateOpen(canEdit);
  };
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [visibleCols, setVisibleCols] = useState({
    reqId: true,
    customer: true,
    product: true,
    plan: true,
    type: true,
    requestedOn: true,
    status: true,
    priority: true,
  });

  // Sub-tabs
  const [statusSubTab, setStatusSubTab] = useState<string>('All Requests');

  // Filters
  const [productFilter, setProductFilter] = useState('All Products');
  const [typeFilter, setTypeFilter] = useState('All Types');
  const [tenantFilter, setTenantFilter] = useState('All Tenants');
  const [planFilter, setPlanFilter] = useState('All Plans');
  const [dateRange, setDateRange] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState('10');

  const { data: lookups } = useGetPurchaseActivationLookupsQuery();
  const { data: approvalInbox = [], isSuccess: approvalsLoaded, isFetching: approvalsLoading, refetch: refetchApprovals } = useGetApprovalInboxQuery(
    { status: 'ALL', scope: 'all' },
    { refetchOnMountOrArgChange: true }
  );
  const [runQueueAction, { isLoading: isDeciding }] = useActivationQueueActionMutation();
  const [deleteQueueRequest] = useDeleteActivationQueueMutation();

  const statusParam = statusSubTab === 'All Requests' ? undefined : statusSubTab;

  const scopeParams = useMemo(
    () => ({
      Product_Id: productFilter !== 'All Products' ? productFilter : undefined,
      Request_Type: typeFilter !== 'All Types' ? typeFilter : undefined,
      Customer_Id: tenantFilter !== 'All Tenants' ? tenantFilter : undefined,
      Plan_Id: planFilter !== 'All Plans' ? planFilter : undefined,
      Status: statusParam,
      from_date: dateRange || undefined,
      to_date: toDate || undefined,
      search: searchQuery.trim() || undefined,
      page: currentPage,
      page_size: Number(rowsPerPage) || 10,
    }),
    [
      productFilter,
      typeFilter,
      tenantFilter,
      planFilter,
      statusParam,
      dateRange,
      toDate,
      searchQuery,
      currentPage,
      rowsPerPage,
    ]
  );

  const hasFilters = Boolean(
    productFilter !== 'All Products' ||
    typeFilter !== 'All Types' ||
    tenantFilter !== 'All Tenants' ||
    planFilter !== 'All Plans' ||
    statusParam ||
    dateRange ||
    toDate ||
    searchQuery.trim()
  );

  const {
    data: paginatedRes,
    isLoading: isListLoading,
    isFetching: isListFetching,
    refetch: refetchPaginated,
  } = useGetActivationQueuePaginatedQuery(scopeParams, {
    skip: hasFilters,
    refetchOnMountOrArgChange: true,
  });

  const {
    data: filteredRes,
    isLoading: isFilterLoading,
    isFetching: isFilterFetching,
    refetch: refetchFiltered,
  } = useFilterActivationQueueQuery(scopeParams, {
    skip: !hasFilters,
    refetchOnMountOrArgChange: true,
  });

  const { data: kpiData, refetch: refetchKpi } = useGetActivationQueueKPIQuery(
    {
      Product_Id: scopeParams.Product_Id,
      Request_Type: scopeParams.Request_Type,
      Customer_Id: scopeParams.Customer_Id,
      Plan_Id: scopeParams.Plan_Id,
      from_date: scopeParams.from_date,
      to_date: scopeParams.to_date,
      search: scopeParams.search,
    },
    { refetchOnMountOrArgChange: true }
  );

  const activeRes = hasFilters ? filteredRes : paginatedRes;
  const isLoading = isListLoading || isFilterLoading || isListFetching || isFilterFetching;

  const requests: LiveQueueRecord[] = useMemo(() => {
    const raw = Array.isArray(activeRes) ? activeRes : activeRes?.results || activeRes?.data || [];
    return raw.map(mapBackendToQueue);
  }, [activeRes]);

  const totalCount = Number(activeRes?.count ?? requests.length);
  const pageSizeNum = Number(rowsPerPage) || 10;
  const totalPages = Math.max(1, Number(activeRes?.total_pages ?? Math.ceil(totalCount / pageSizeNum)));

  useEffect(() => {
    if (requests.length > 0) {
      setSelectedRequest((prev) =>
        prev && requests.some((r) => r.id === prev.id) ? prev : requests[0]
      );
    } else {
      setSelectedRequest(null);
    }
  }, [requests]);

  const { approvalByObjectId, approvalByRefCode } = useMemo(() => {
    const byObj = new Map<string, ApprovalRequestItem>();
    const byRef = new Map<string, ApprovalRequestItem>();

    for (const item of approvalInbox) {
      const ct = (item.content_type_label || '').toLowerCase();
      if (
        ct &&
        !ct.includes('activationqueuerequest') &&
        !ct.includes('purchaseactivation')
      ) {
        continue;
      }

      const objKey = String(item.object_id || '');
      if (objKey) {
        const existing = byObj.get(objKey);
        if (!existing || (existing.status !== 'PENDING' && item.status === 'PENDING')) {
          byObj.set(objKey, item);
        }
      }

      const refKey = String(item.extra_data?.reference_code || '');
      if (refKey) {
        const existingRef = byRef.get(refKey);
        if (!existingRef || (existingRef.status !== 'PENDING' && item.status === 'PENDING')) {
          byRef.set(refKey, item);
        }
      }
    }
    return { approvalByObjectId: byObj, approvalByRefCode: byRef };
  }, [approvalInbox]);

  const getLinkedApproval = (req: LiveQueueRecord | null): ApprovalRequestItem | null => {
    if (!req) return null;
    if (req.backendId && approvalByObjectId.has(String(req.backendId))) {
      return approvalByObjectId.get(String(req.backendId)) ?? null;
    }
    if (req.id && approvalByRefCode.has(req.id)) {
      return approvalByRefCode.get(req.id) ?? null;
    }
    if (req.purchaseId && approvalByObjectId.has(req.purchaseId)) {
      return approvalByObjectId.get(req.purchaseId) ?? null;
    }
    if (req.purchaseCode && approvalByRefCode.has(req.purchaseCode)) {
      return approvalByRefCode.get(req.purchaseCode) ?? null;
    }
    return null;
  };

  const refetchAll = () => {
    if (hasFilters) {
      refetchFiltered();
    } else {
      refetchPaginated();
    }
    refetchKpi();
    refetchApprovals();
  };

  const handleApprovalAction = async (req: LiveQueueRecord, action: 'approve_activate' | 'reject') => {
    if (isDeciding || approvalsLoading) return;
    const linked = getLinkedApproval(req);
    setOpenActionRowId(null);
    setActionMenuPos(null);
    if (linked || !approvalsLoaded || !req.backendId) {
      router.push(linked ? `/approvals/${linked.id}` : '/approvals');
      return;
    }
    try {
      const result = await runQueueAction({ action, id: req.backendId }).unwrap();
      if (result?.data) setSelectedRequest(mapBackendToQueue(result.data));
      toast.success(action === 'approve_activate' ? 'Activation approved and provisioned.' : 'Activation request rejected.');
      refetchAll();
    } catch (error: any) {
      toast.error(error?.data?.Error || 'Could not update the activation request.');
    }
  };

  const handleDeleteRequest = async (req: LiveQueueRecord) => {
    if (!req.backendId) return;
    try {
      await deleteQueueRequest({ id: req.backendId }).unwrap();
      toast.success(`Deleted request ${req.id}`);
      setOpenActionRowId(null);
      refetchAll();
    } catch (err: any) {
      toast.error(err?.data?.Error || 'Failed to delete request');
    }
  };

  const handleExport = async () => {
    const ok = await downloadActivationQueueExportCsv({
      Product_Id: scopeParams.Product_Id,
      Request_Type: scopeParams.Request_Type,
      Customer_Id: scopeParams.Customer_Id,
      Plan_Id: scopeParams.Plan_Id,
      Status: scopeParams.Status,
      from_date: scopeParams.from_date,
      to_date: scopeParams.to_date,
      search: scopeParams.search,
    });
    if (ok) toast.success('Activation queue exported to CSV');
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(requests.map((r) => r.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    const item = requests.find((r) => r.id === id);
    if (item) setSelectedRequest(item);
  };

  const getPriorityPill = (priority: PriorityLevel) => {
    if (priority === 'High') {
      return (
        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ffedd5] text-[#c2410c]">
          &uarr; High
        </span>
      );
    }
    if (priority === 'Medium') {
      return (
        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ede9fe] text-[#7c3aed]">
          Medium
        </span>
      );
    }
    return (
      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#dcfce7] text-[#15803d]">
        Low
      </span>
    );
  };

  const getQueueStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'approved') return 'bg-[#dcfce7] text-[#15803d]';
    if (s === 'in review') return 'bg-[#e0f2fe] text-[#0284c7]';
    if (s === 'rejected') return 'bg-[#fee2e2] text-[#dc2626]';
    return 'bg-[#fef3c7] text-[#b45309]';
  };

  const tabCounts = kpiData?.tab_counts || {};
  const productOptions: any[] = lookups?.products || [];
  const customerOptions: any[] = lookups?.customers || [];
  const planOptions: any[] = lookups?.plans || [];

  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * pageSizeNum + 1;
  const endIndex = Math.min(totalCount, currentPage * pageSizeNum);

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* 1. Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-1">
            <span>Purchase & Activation</span>
            <span className="text-slate-400">&rsaquo;</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">Activation Queue</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Activation Queue
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Review and process pending license and add-on activation requests.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleExport}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-lg flex items-center gap-2 shadow-xs transition-all shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4 stroke-[2.5]" />
            <span>Export Queue</span>
          </Button>
          <Button
            onClick={() => { setEditing(null); setFormKey((key) => key + 1); setIsCreateOpen(true); }}
            className="bg-[#6222cc] hover:bg-[#5219b0] text-white font-semibold rounded-lg cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Request
          </Button>
        </div>
      </div>

      {/* 2. Top Metric Cards (Live KPI API) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <Layers className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Number of activation requests" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Requests</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {Number(kpiData?.total_requests ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#ffedd5] dark:bg-amber-950/60 text-[#ea580c] rounded-xl shrink-0">
            <Clock className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Activation requests awaiting a decision" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Review</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {Number(kpiData?.pending_review_count ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#dcfce7] dark:bg-emerald-950/60 text-[#16a34a] rounded-xl shrink-0">
            <Check className="h-6 w-6 stroke-[3]" />
          </div>
          <div>
            <p data-customer-tip="Activation requests approved today" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Approved (Today)</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {Number(kpiData?.approved_today_count ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#fee2e2] dark:bg-rose-950/60 text-[#ef4444] rounded-xl shrink-0">
            <XCircle className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Requests that were declined" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rejected</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {Number(kpiData?.rejected_count ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="w-12 h-12 flex items-center justify-center bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] rounded-xl shrink-0">
            <Zap className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <p data-customer-tip="Average time taken to process an activation request" tabIndex={0} className="text-xs font-semibold text-slate-500 dark:text-slate-400">Avg. Processing Time</p>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5">
              {kpiData?.avg_processing_time_label || '0 mins'}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Horizontal Sub-Menus / Tabs */}
      <PurchaseActivationTabs activeTab="Activation Queue" />

      {/* 3.1 Status Sub-tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold px-1 overflow-x-auto">
        {[
          { label: `All Requests (${Number(tabCounts.all_requests ?? kpiData?.total_requests ?? 0).toLocaleString('en-IN')})`, key: 'All Requests' },
          { label: `Pending (${Number(tabCounts.pending ?? 0).toLocaleString('en-IN')})`, key: 'Pending' },
          { label: `In Review (${Number(tabCounts.in_review ?? 0).toLocaleString('en-IN')})`, key: 'In Review' },
          { label: `Approved (${Number(tabCounts.approved ?? 0).toLocaleString('en-IN')})`, key: 'Approved' },
          { label: `Rejected (${Number(tabCounts.rejected ?? 0).toLocaleString('en-IN')})`, key: 'Rejected' },
        ].map((tab) => {
          const isActive = statusSubTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusSubTab(tab.key);
                setCurrentPage(1);
              }}
              className={cn(
                'pb-2.5 transition-colors relative cursor-pointer whitespace-nowrap',
                isActive
                  ? 'text-[#6222cc] dark:text-[#a78bfa] font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              )}
            >
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#6222cc] dark:bg-[#a78bfa] rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Filters Bar */}
      <div className="flex flex-wrap items-end gap-3 text-xs">
        <div className="flex flex-col gap-1 min-w-[135px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Product</span>
          <CustomerSelect
            value={productFilter}
            onChange={(e) => {
              setProductFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Products">All Products</option>
            {productOptions.map((p: any) => (
              <option key={p.id} value={String(p.id)}>
                {p.Product_Name}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[120px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Request Type</span>
          <CustomerSelect
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Types">All Types</option>
            <option value="Activation">Activation</option>
            <option value="Add-on">Add-on</option>
            <option value="Upgrade">Upgrade</option>
            <option value="Renewal">Renewal</option>
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[140px]">
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">Customer / Tenant</span>
          <CustomerSelect
            value={tenantFilter}
            onChange={(e) => {
              setTenantFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-slate-800 dark:text-slate-200 shadow-2xs font-medium cursor-pointer"
          >
            <option value="All Tenants">All Tenants</option>
            {customerOptions.map((c: any) => (
              <option key={c.id} value={String(c.id)}>
                {c.Organization_Name || c.Contact_Name || c.Account_Id}
              </option>
            ))}
          </CustomerSelect>
        </div>

        <div className="flex flex-col gap-1 min-w-[125px]">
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
            {planOptions.map((pl: any) => (
              <option key={pl.id} value={String(pl.id)}>
                {pl.Plan_Name}
              </option>
            ))}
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
              setTypeFilter('All Types');
              setTenantFilter('All Tenants');
              setPlanFilter('All Plans');
              setStatusSubTab('All Requests');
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
            onClick={() => {
              setCurrentPage(1);
              refetchAll();
              toast.success('Filters applied');
            }}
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
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by request ID, customer, tenant or product..."
            className="pl-9 text-xs h-9 bg-white dark:bg-slate-900 rounded-lg border-slate-200 dark:border-slate-800 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto relative">
          <Button
            variant="outline"
            onClick={handleExport}
            className="text-xs h-9 px-3.5 gap-1.5 text-[#6222cc] border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 font-semibold shadow-2xs hover:bg-purple-50/50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#6222cc]" />
            <span>Export</span>
          </Button>
          <div className="relative">
            <Button
              variant="outline"
              onClick={() => setIsColumnsOpen((v) => !v)}
              className="text-xs h-9 px-3.5 gap-1.5 text-[#6222cc] border-purple-200 dark:border-purple-900/60 bg-white dark:bg-slate-900 font-semibold shadow-2xs hover:bg-purple-50/50 cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#6222cc]" />
              <span>Columns</span>
            </Button>
            {isColumnsOpen && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-2.5 z-30 text-xs space-y-1.5">
                {[
                  { key: 'reqId', label: 'Request ID' },
                  { key: 'customer', label: 'Customer / Tenant' },
                  { key: 'product', label: 'Product' },
                  { key: 'plan', label: 'Plan / Edition' },
                  { key: 'type', label: 'Request Type' },
                  { key: 'requestedOn', label: 'Requested On' },
                  { key: 'status', label: 'Status' },
                  { key: 'priority', label: 'Priority' },
                ].map((col) => (
                  <label key={col.key} className="flex items-center gap-2 cursor-pointer py-0.5">
                    <input
                      type="checkbox"
                      checked={(visibleCols as any)[col.key]}
                      onChange={() =>
                        setVisibleCols((prev: any) => ({ ...prev, [col.key]: !prev[col.key] }))
                      }
                      className="rounded border-slate-300 text-[#6222cc]"
                    />
                    <span className="text-slate-700 dark:text-slate-200">{col.label}</span>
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
                      checked={selectedIds.length > 0 && selectedIds.length === requests.length}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                    />
                  </th>
                  {visibleCols.reqId && <th className="p-3.5 font-bold">Request ID</th>}
                  {visibleCols.customer && <th className="p-3.5 font-bold">Customer / Tenant</th>}
                  {visibleCols.product && <th className="p-3.5 font-bold">Product</th>}
                  {visibleCols.plan && <th className="p-3.5 font-bold">Plan / Edition</th>}
                  {visibleCols.type && <th className="p-3.5 font-bold">Request Type</th>}
                  {visibleCols.requestedOn && <th className="p-3.5 font-bold">Requested On</th>}
                  {visibleCols.status && <th className="p-3.5 font-bold">Status</th>}
                  {visibleCols.priority && <th className="p-3.5 font-bold">Priority</th>}
                  <th className="p-3.5 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {isLoading ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-400">
                      <Loader2 className="h-5 w-5 animate-spin inline mr-2 text-[#6222cc]" />
                      Loading activation queue...
                    </td>
                  </tr>
                ) : requests.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-slate-400">
                      No activation requests found matching your filters.
                    </td>
                  </tr>
                ) : (
                  requests.map((req) => {
                    const isSelected = (Boolean(editing) || !isCreateOpen) && selectedRequest?.id === req.id;
                    const isChecked = selectedIds.includes(req.id);

                    return (
                      <tr
                        key={req.id}
                        onClick={() => openEditor(req)}
                        className={cn(
                          'hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-colors cursor-pointer',
                          isSelected && 'bg-[#f6f2fe] dark:bg-purple-950/40'
                        )}
                      >
                        <td
                          className="p-3.5 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSelect(req.id);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => { }}
                            className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] cursor-pointer"
                          />
                        </td>
                        {visibleCols.reqId && (
                          <td className="p-3.5 font-bold text-[#6222cc] underline underline-offset-2 whitespace-nowrap">
                            <button type="button" aria-label={`Edit ${req.id}`} className="cursor-pointer underline"
                              onClick={(event) => { event.stopPropagation(); openEditor(req); }}>
                              {req.id}
                            </button>
                          </td>
                        )}
                        {visibleCols.customer && (
                          <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100">
                            {req.customerTenant}
                          </td>
                        )}
                        {visibleCols.product && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap',
                                getProductBadgeStyle(req.product)
                              )}
                            >
                              {req.product}
                            </span>
                          </td>
                        )}
                        {visibleCols.plan && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 font-medium">
                            {req.planEdition}
                          </td>
                        )}
                        {visibleCols.type && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 font-normal">
                            {req.requestType}
                          </td>
                        )}
                        {visibleCols.requestedOn && (
                          <td className="p-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap font-normal">
                            {req.requestedOn}
                          </td>
                        )}
                        {visibleCols.status && (
                          <td className="p-3.5">
                            <span
                              className={cn(
                                'inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap',
                                getQueueStatusBadge(req.status)
                              )}
                            >
                              {req.status}
                            </span>
                          </td>
                        )}
                        {visibleCols.priority && (
                          <td className="p-3.5">{getPriorityPill(req.priority)}</td>
                        )}
                        <td className="p-3.5 text-center relative">
                          <div
                            className="flex items-center justify-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRequest(req);
                                setEditing(null);
                                setIsCreateOpen(false);
                              }}
                              aria-label="View Details"
                              className="p-1 rounded-md text-slate-500 hover:text-[#6222cc] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button aria-label="More actions"
                              type="button"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                if (openActionRowId === req.id) {
                                  setOpenActionRowId(null);
                                  setActionMenuPos(null);
                                } else {
                                  setOpenActionRowId(req.id);
                                  setActionMenuPos({
                                    top: rect.bottom + 4,
                                    left: Math.max(12, rect.right - 175),
                                  });
                                }
                              }}
                              className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" />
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

          {openActionRowId && actionMenuPos && (() => {
            const activeRow = requests.find((r) => r.id === openActionRowId);
            if (!activeRow) return null;
            return (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => {
                    setOpenActionRowId(null);
                    setActionMenuPos(null);
                  }}
                />
                <div
                  style={{ top: actionMenuPos.top, left: actionMenuPos.left }}
                  className="fixed w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1.5 z-50 text-left text-xs"
                >
                  {activeRow.status !== 'Approved' && (
                    <button
                      type="button"
                      onClick={() => handleApprovalAction(activeRow, 'approve_activate')}
                      className="w-full px-3 py-1.5 text-left text-emerald-600 hover:bg-emerald-50 flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                  {activeRow.status !== 'Rejected' && activeRow.status !== 'Approved' && (
                    <button
                      type="button"
                      onClick={() => handleApprovalAction(activeRow, 'reject')}
                      className="w-full px-3 py-1.5 text-left text-amber-600 hover:bg-amber-50 flex items-center gap-2 cursor-pointer font-medium"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteRequest(activeRow)}
                    className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer font-medium"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </>
            );
          })()}

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-3.5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 gap-3">
            <div className="font-medium text-slate-600 dark:text-slate-400">
              Showing {startIndex}-{endIndex} of {totalCount.toLocaleString('en-IN')} requests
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
                {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={cn(
                      'w-6 h-6 rounded-md text-xs flex items-center justify-center cursor-pointer',
                      currentPage === pageNum
                        ? 'font-bold bg-[#6222cc] text-white shadow-xs'
                        : 'font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    {pageNum}
                  </button>
                ))}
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

        {isCreateOpen ? (
          <div className="lg:col-span-4">
            <CreateActivationRequestForm
              key={formKey}
              editRow={editing?.editData}
              onClose={() => { setEditing(null); setIsCreateOpen(false); }}
              onSuccess={(created) => {
                setSelectedRequest(mapBackendToQueue(created));
                setEditing(null);
                setIsCreateOpen(false);
                refetchAll();
              }}
            />
          </div>
        ) : (
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-1">
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Request Details
            </h3>
            {selectedRequest && (
              <span
                className={cn(
                  'text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-2xs',
                  getQueueStatusBadge(selectedRequest.status)
                )}
              >
                {selectedRequest.status}
              </span>
            )}
          </div>

          {!selectedRequest ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Select a request from the queue to view details.
            </p>
          ) : (
            <>
              <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="w-9 h-9 rounded-lg bg-[#f3e8ff] dark:bg-purple-950/60 text-[#8b5cf6] flex items-center justify-center shrink-0">
                  <Layers className="h-4 w-4 stroke-[2.5]" />
                </div>
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                    {selectedRequest.id}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {selectedRequest.product} &rsaquo; {selectedRequest.requestType} Request
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Customer / Tenant</span>
                  <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedRequest.customerTenant}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Plan / Edition</span>
                  <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedRequest.planEdition}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Request Type</span>
                  <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedRequest.requestType}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Requested On</span>
                  <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedRequest.requestedOn}
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 py-0.5">
                  <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">Requested By</span>
                  <span className="col-span-8 font-semibold text-slate-900 dark:text-slate-100">
                    : {selectedRequest.requestedBy}
                  </span>
                </div>
                {selectedRequest.licenseKey && (
                  <div className="grid grid-cols-12 gap-1 py-0.5">
                    <span className="col-span-4 text-slate-600 dark:text-slate-400 font-medium">License Key</span>
                    <span className="col-span-8 font-mono font-bold text-[#6222cc]">
                      : {selectedRequest.licenseKey}
                    </span>
                  </div>
                )}
                {selectedRequest.rejectionReason && (
                  <div className="grid grid-cols-12 gap-1 py-0.5">
                    <span className="col-span-4 text-rose-600 font-medium">Reason</span>
                    <span className="col-span-8 text-rose-600">: {selectedRequest.rejectionReason}</span>
                  </div>
                )}
              </div>

              {/* Activation Process Timeline */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Activation Process
                </h4>
                <div className="space-y-2 text-xs">
                  {selectedRequest.processTimeline.map((step, i) => (
                    <React.Fragment key={i}>
                      <div className="flex items-start gap-2.5">
                        {step.status === 'completed' ? (
                          <div className="w-5 h-5 rounded-full bg-[#6222cc] text-white flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </div>
                        ) : step.status === 'in-progress' ? (
                          <div className="w-5 h-5 rounded-full border-2 border-[#6222cc] bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 mt-0.5">
                            <div className="w-2 h-2 rounded-full bg-[#6222cc]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100">{step.title}</p>
                          <p className="text-[11px] text-slate-500">{step.detail || '-'}</p>
                        </div>
                      </div>
                      {i < selectedRequest.processTimeline.length - 1 && (
                        <div className="w-0.5 h-3.5 bg-slate-200 dark:bg-slate-700 ml-2.5 -my-1" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Bottom Action Buttons (Navigate to Document Approval) */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  size="sm"
                  disabled={isDeciding || approvalsLoading || selectedRequest.status === 'Approved' || selectedRequest.status === 'Rejected'}
                  onClick={() => handleApprovalAction(selectedRequest, 'approve_activate')}
                  className="text-xs bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold flex items-center gap-1 justify-center shadow-xs cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Approve</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isDeciding || approvalsLoading || selectedRequest.status === 'Rejected' || selectedRequest.status === 'Approved'}
                  onClick={() => handleApprovalAction(selectedRequest, 'reject')}
                  className="text-xs border-rose-300 text-rose-600 hover:bg-rose-50 font-semibold flex items-center gap-1 justify-center cursor-pointer"
                >
                  <X className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Reject</span>
                </Button>
              </div>
            </>
          )}
        </div>
        )}
      </div>
    </div>
  );
}

export default ActivationQueueScreen;
