'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  Users,
  TrendingUp,
  Clock,
  Plus,
  Search,
  Filter,
  ChevronDown,
  Edit2,
  Trash2,
  X,
  Loader2,
  RefreshCw,
  RotateCcw,
  AlertCircle,
  Shield,
  Percent,
  Bell,
  Sliders,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { skipToken } from '@reduxjs/toolkit/query';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  useGetTrialConfigurationKPIQuery,
  useGetTrialConfigurationsPaginatedQuery,
  useSearchTrialConfigurationsQuery,
  useCreateTrialConfigurationMutation,
  useUpdateTrialConfigurationMutation,
  useDeleteTrialConfigurationMutation,
  TrialConfigurationRecord,
  TrialConfigurationKPI,
  TrialStatus,
  CreateTrialConfigurationPayload,
  UpdateTrialConfigurationPayload,
} from '@/service/api/trialConfigurationApi';
import { useGetProductDropdownQuery, useGetProductEditionLookupsQuery } from '@/service/api/superAdminService';

// Re-export type for any external consumers
export type { TrialPlanItem, TrialConfigurationRecord } from '@/service/api/trialConfigurationApi';

const DEFAULT_NEW_PLAN: TrialConfigurationRecord = {
  Trial_Plan_Name: '',
  Product_Id: undefined,
  product_name: '',
  Edition_Id: undefined,
  edition_name: '',
  Trial_Duration_Days: 14,
  Feature_Scope: 'Selected Features',
  Enabled_Features: ['Lead Management', 'Contact Management'],
  Features_Summary: 'Core Lead & Contact Management',
  Allow_Conversion_To_Paid: true,
  Retain_Trial_Data: true,
  Auto_Expire_Trial: true,
  User_Limit: 10,
  Storage_Limit_GB: 5,
  Status: 'Active',
  Is_Active: true,
  Description: '',
  Trial_Rules: {
    require_credit_card: false,
    max_exports_per_day: 50,
    api_access: true,
    rate_limit_per_minute: 100,
  },
  Conversion_Settings: {
    discount_percentage: 10,
    discount_valid_days: 7,
    auto_convert: false,
    conversion_cta: 'Upgrade to Enterprise Plan',
  },
  Email_Notifications: {
    welcome_email: true,
    reminder_days_before_expiry: [7, 3, 1],
    expiry_email: true,
    conversion_offer_email: true,
  },
};

// ============================================================================
// MEMOIZED SUB-COMPONENTS (ELIMINATES RE-RENDER LAG ON FORM EDIT & SEARCH)
// ============================================================================

interface TrialKPICardsProps {
  kpiData?: TrialConfigurationKPI;
  isKpiLoading: boolean;
}

const TrialKPICards = React.memo(function TrialKPICards({ kpiData, isKpiLoading }: TrialKPICardsProps) {
  const activePlans = kpiData?.active_trial_plans ?? 0;
  const inProgress = kpiData?.trials_in_progress ?? 0;

  const rawConversions = kpiData?.trial_conversions ?? 0;
  const formattedConversions = String(rawConversions).includes('%')
    ? rawConversions
    : `${rawConversions}%`;

  const rawDuration =
    kpiData?.average_trial_duration_days ?? kpiData?.average_trial_duration ?? 0;
  const formattedAvgDuration = String(rawDuration).toLowerCase().includes('day')
    ? rawDuration
    : `${rawDuration} Days`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Active Trial Plans */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-4 shadow-2xs">
        <div className="p-3 bg-purple-50 text-purple-600 rounded-xl border border-purple-100/70 shrink-0">
          <Calendar className="h-5 w-5 stroke-[1.9]" />
        </div>
        <div>
          <span className="text-xs font-semibold text-slate-500">Active Trial Plans</span>
          <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
            {isKpiLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
            ) : (
              activePlans
            )}
          </h3>
        </div>
      </div>

      {/* Trials in Progress */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-4 shadow-2xs">
        <div className="p-3 bg-purple-50 text-purple-600 rounded-xl border border-purple-100/70 shrink-0">
          <Users className="h-5 w-5 stroke-[1.9]" />
        </div>
        <div>
          <span className="text-xs font-semibold text-slate-500">Trials in Progress</span>
          <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
            {isKpiLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
            ) : (
              typeof inProgress === 'number' ? inProgress.toLocaleString() : inProgress
            )}
          </h3>
        </div>
      </div>

      {/* Trial Conversions */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-4 shadow-2xs">
        <div className="p-3 bg-amber-50 text-amber-600 rounded-xl border border-amber-100/70 shrink-0">
          <TrendingUp className="h-5 w-5 stroke-[1.9]" />
        </div>
        <div>
          <span className="text-xs font-semibold text-slate-500">Trial Conversions</span>
          <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
            {isKpiLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-amber-600" />
            ) : (
              formattedConversions
            )}
          </h3>
        </div>
      </div>

      {/* Average Trial Duration */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center gap-4 shadow-2xs">
        <div className="p-3 bg-rose-50 text-rose-600 rounded-xl border border-rose-100/70 shrink-0">
          <Clock className="h-5 w-5 stroke-[1.9]" />
        </div>
        <div>
          <span className="text-xs font-semibold text-slate-500">Average Trial Duration</span>
          <h3 className="text-2xl font-bold text-slate-900 mt-0.5">
            {isKpiLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-rose-600" />
            ) : (
              formattedAvgDuration
            )}
          </h3>
        </div>
      </div>
    </div>
  );
});

interface TrialPlansDirectoryProps {
  trialList: TrialConfigurationRecord[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  selectedTrialId: string | number | null;
  isCreateMode: boolean;
  isPanelOpen: boolean;
  isListLoading: boolean;
  isListFetching: boolean;
  isListError: boolean;
  searchQuery: string;
  debouncedSearch: string;
  statusFilter: 'All' | TrialStatus;
  productFilter: 'All' | string | number;
  showFilterBar: boolean;
  productDropdownList: Array<{ id: number | string; name: string }>;
  onSearchChange: (val: string) => void;
  onClearSearch: () => void;
  onToggleFilterBar: () => void;
  onStatusFilterChange: (val: 'All' | TrialStatus) => void;
  onProductFilterChange: (val: 'All' | string | number) => void;
  onResetFilters: () => void;
  onRefresh: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onSelectRow: (trial: TrialConfigurationRecord) => void;
  onDeleteClick: (trial: TrialConfigurationRecord) => void;
  onCreateNewClick: () => void;
}

const TrialPlansDirectory = React.memo(function TrialPlansDirectory({
  trialList,
  totalCount,
  totalPages,
  currentPage,
  pageSize,
  selectedTrialId,
  isCreateMode,
  isPanelOpen,
  isListLoading,
  isListFetching,
  isListError,
  searchQuery,
  debouncedSearch,
  statusFilter,
  productFilter,
  showFilterBar,
  productDropdownList,
  onSearchChange,
  onClearSearch,
  onToggleFilterBar,
  onStatusFilterChange,
  onProductFilterChange,
  onResetFilters,
  onRefresh,
  onPageChange,
  onPageSizeChange,
  onSelectRow,
  onDeleteClick,
  onCreateNewClick,
}: TrialPlansDirectoryProps) {
  const hasActiveFilters = Boolean(
    searchQuery.trim() || debouncedSearch.trim() || statusFilter !== 'All' || productFilter !== 'All'
  );
  const activeFilterCount = (statusFilter !== 'All' ? 1 : 0) + (productFilter !== 'All' ? 1 : 0);

  return (
    <div className={cn(isPanelOpen ? 'lg:col-span-6' : 'lg:col-span-12', 'space-y-3')}>
      <div className="flex items-center justify-between pb-1">
        <h3 className="text-base font-bold text-slate-900">
          Trial Plans ({totalCount})
        </h3>
        {isListFetching && (
          <span className="text-[11px] text-purple-600 flex items-center gap-1">
            <Loader2 className="h-3 w-3 animate-spin" /> Updating list...
          </span>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search plan name, product or edition..."
              className="pl-9 pr-8 h-9 text-xs rounded-xl border-slate-200/90 bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={onClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={onToggleFilterBar}
            className={cn(
              'bg-white text-xs h-9 px-3 rounded-xl border-slate-200 gap-1.5 shadow-2xs cursor-pointer shrink-0',
              showFilterBar || activeFilterCount > 0
                ? 'border-[#6222cc] text-[#6222cc] bg-purple-50/50'
                : 'hover:bg-slate-50 text-slate-700'
            )}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6222cc] px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </Button>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              onClick={onResetFilters}
              className="bg-white text-xs h-9 px-3 rounded-xl border-purple-200 text-[#6222cc] hover:bg-purple-50 gap-1.5 shadow-2xs cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            aria-label="Refresh trial plans"
            title="Refresh list"
            disabled={isListFetching}
            onClick={onRefresh}
            className="bg-white text-xs h-9 w-9 p-0 rounded-xl border-slate-200 text-slate-600 hover:text-[#6222cc] hover:border-purple-200 hover:bg-purple-50/50 shadow-2xs cursor-pointer shrink-0"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isListFetching && 'animate-spin')} />
          </Button>
        </div>

        {/* Filter Dropdown Bar */}
        {showFilterBar && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-3 text-xs">
            <div>
              <label htmlFor="trial-status-filter" className="text-[11px] font-semibold text-slate-600 block mb-1">Status</label>
              <select
                id="trial-status-filter"
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value as any)}
                className="w-full h-8.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label htmlFor="trial-product-filter" className="text-[11px] font-semibold text-slate-600 block mb-1">Product</label>
              <select
                id="trial-product-filter"
                value={productFilter === 'All' ? 'All' : String(productFilter)}
                onChange={(e) => {
                  const val = e.target.value;
                  onProductFilterChange(val === 'All' ? 'All' : Number(val) || val);
                }}
                className="w-full h-8.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="All">All Products</option>
                {productDropdownList.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="outline"
              disabled={!hasActiveFilters}
              onClick={onResetFilters}
              className={cn(
                'h-8.5 px-3 rounded-lg text-xs font-semibold gap-1.5 shrink-0 cursor-pointer',
                hasActiveFilters
                  ? 'border-purple-200 bg-white text-[#6222cc] hover:bg-purple-50'
                  : 'border-slate-200 bg-slate-100 text-slate-400'
              )}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </Button>
          </div>
        )}
      </div>

      {isListError && trialList.length > 0 && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <span>Could not refresh trial plans. Showing the last loaded list.</span>
          <button type="button" onClick={onRefresh} className="font-semibold underline cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                <th className="py-3 px-3 font-semibold text-slate-800">Plan Name</th>
                <th className="py-3 px-3 font-semibold text-slate-800">Product</th>
                <th className="py-3 px-3 font-semibold text-slate-800">Edition</th>
                <th className="py-3 px-3 font-semibold text-slate-800">Trial Duration</th>
                <th className="py-3 px-3 font-semibold text-slate-800">Features</th>
                <th className="py-3 px-3 text-center font-semibold text-slate-800">Status</th>
                <th className="py-3 px-3 text-center font-semibold text-slate-800">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isListLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#6222cc] mb-2" />
                    <span>Loading trial plans...</span>
                  </td>
                </tr>
              ) : isListError && trialList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <AlertCircle className="h-8 w-8 mx-auto text-rose-400 mb-2" />
                    <p className="font-semibold text-slate-700">Could not load trial plans</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Please try again or reset your active filters.
                    </p>
                    <div className="mt-3 flex items-center justify-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onRefresh}
                        className="text-xs border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5 mr-1" />
                        <span>Retry</span>
                      </Button>
                      {hasActiveFilters && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={onResetFilters}
                          className="text-xs text-[#6222cc] border-purple-200 hover:bg-purple-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5 mr-1" />
                          <span>Reset Filters</span>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : trialList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <AlertCircle className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-700">No trial plans found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {hasActiveFilters
                        ? 'Try clearing your filters or search query.'
                        : 'Click "Create Trial Plan" to configure your first trial.'}
                    </p>
                    <div className="mt-3 flex items-center justify-center gap-2">
                      {hasActiveFilters && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={onResetFilters}
                          className="text-xs text-[#6222cc] border-purple-200 hover:bg-purple-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5 mr-1" />
                          <span>Reset Filters</span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onCreateNewClick}
                        className="text-xs text-[#6222cc] border-purple-200 hover:bg-purple-50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" />
                        <span>Create Trial Plan</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                trialList.map((tr, index) => {
                  const trId = tr.Trial_Id || tr.id;
                  const isSelected = !isCreateMode && selectedTrialId === trId;
                  const planName = tr.Trial_Plan_Name;
                  const productName = tr.product_name || tr.Product_Name || `Product #${tr.Product_Id || '-'}`;
                  const editionName = tr.edition_name || tr.Edition_Name || 'Standard';
                  const duration = tr.Trial_Duration_Days ?? 14;
                  const featuresSummary = tr.Features_Summary || 'Standard features';
                  const status = tr.Status || 'Active';

                  return (
                    <tr
                      key={String(trId || index)}
                      onClick={() => onSelectRow(tr)}
                      className={cn(
                        'transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-[#f8f5ff] border-l-2 border-l-[#6222cc]'
                          : 'hover:bg-slate-50/70'
                      )}
                    >
                      <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        <div>{planName}</div>
                        {tr.Trial_Id && (
                          <span className="text-[10px] font-mono text-slate-400">{tr.Trial_Id}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {productName}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {editionName}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">
                        {duration} Days
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap max-w-[150px] truncate" title={featuresSummary}>
                        {featuresSummary}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                            status === 'Active'
                              ? 'bg-emerald-100 text-emerald-700'
                              : status === 'Draft'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                          )}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => onSelectRow(tr)}
                            className="p-1 rounded text-slate-400 hover:text-[#6222cc] hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => onDeleteClick(tr)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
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

        {/* Pagination footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
              }}
              className="border border-slate-200 rounded px-1.5 py-0.5 bg-white text-slate-700 font-medium"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span>
              Showing {totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1} -{' '}
              {Math.min(currentPage * pageSize, totalCount)} of {totalCount}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1 || isListFetching}
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                &lt;
              </button>
              <span className="h-6 px-2 rounded bg-[#6222cc] text-white font-semibold text-xs flex items-center justify-center shadow-xs">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages || isListFetching}
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                className="p-1 rounded hover:bg-slate-100 text-slate-500 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                &gt;
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export function TrialConfigurationScreen() {
  const router = useRouter();

  // Active top tab
  const [activeTab, setActiveTab] = useState<'plans' | 'rules' | 'conversion' | 'notifications'>('plans');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TrialStatus>('All');
  const [productFilter, setProductFilter] = useState<'All' | string | number>('All');
  const [showFilterBar, setShowFilterBar] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form mode & selection
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [selectedTrialId, setSelectedTrialId] = useState<string | number | null>(null);
  const [formData, setFormData] = useState<TrialConfigurationRecord>(DEFAULT_NEW_PLAN);
  const [newFeatureInput, setNewFeatureInput] = useState('');

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<TrialConfigurationRecord | null>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // 1. Dropdown products & editions from backend
  const { data: productDropdownList = [] } = useGetProductDropdownQuery();
  const effectiveProductId =
    productDropdownList.some((p) => String(p.id) === String(formData.Product_Id))
      ? formData.Product_Id
      : productDropdownList[0]?.id;
  const { data: editionLookups = [] } = useGetProductEditionLookupsQuery(
    effectiveProductId ? { Product_Id: effectiveProductId } : undefined
  );

  // 2. KPI Statistics API
  const {
    data: kpiData,
    isLoading: isKpiLoading,
    refetch: refetchKpi,
  } = useGetTrialConfigurationKPIQuery(
    productFilter !== 'All' ? { Product_Id: productFilter } : undefined
  );

  // 3. Senior Query Integration: List with Pagination (GET) & Search (GET)
  const isSearching = Boolean(debouncedSearch.trim());

  // Stable Memoized Query Arguments (prevents re-render cascades on typing)
  const paginatedArgs = useMemo(() => {
    if (isSearching) return skipToken;
    return {
      page: currentPage,
      page_size: pageSize,
      ...(statusFilter !== 'All' ? { Status: statusFilter } : {}),
      ...(productFilter !== 'All' ? { Product_Id: productFilter } : {}),
    };
  }, [isSearching, currentPage, pageSize, statusFilter, productFilter]);

  const searchArgs = useMemo(() => {
    if (!isSearching) return skipToken;
    return {
      search: debouncedSearch.trim(),
      page: currentPage,
      page_size: pageSize,
    };
  }, [isSearching, debouncedSearch, currentPage, pageSize]);

  // 3a. List with Pagination (GET /default/superadmin/TrialConfigurationListwithPagination/?page=1&page_size=10&Status=Active)
  const paginatedListQuery = useGetTrialConfigurationsPaginatedQuery(paginatedArgs);

  // 3b. Search (GET /default/superadmin/TrialConfigurationSearch/?search=...)
  const searchQueryHook = useSearchTrialConfigurationsQuery(searchArgs);

  const activeQuery = isSearching ? searchQueryHook : paginatedListQuery;
  const paginatedResponse = activeQuery.data;
  const isListLoading = activeQuery.isLoading;
  const isListFetching = activeQuery.isFetching;
  const isListError = activeQuery.isError;

  const refetchList = useCallback(() => {
    if (isSearching) {
      searchQueryHook.refetch();
    } else {
      paginatedListQuery.refetch();
    }
  }, [isSearching, searchQueryHook, paginatedListQuery]);

  const trialList = useMemo(() => paginatedResponse?.results ?? [], [paginatedResponse?.results]);
  const totalCount = paginatedResponse?.count ?? trialList.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  // 4. Mutations
  const [createTrialMutation, { isLoading: isCreating }] = useCreateTrialConfigurationMutation();
  const [updateTrialMutation, { isLoading: isUpdating }] = useUpdateTrialConfigurationMutation();
  const [deleteTrialMutation, { isLoading: isDeleting }] = useDeleteTrialConfigurationMutation();

  const isPanelOpen = isCreateMode || selectedTrialId !== null;

  // Stable Memoized Handlers (Prevents table re-renders on form typing)
  const handleSelectRow = useCallback((trial: TrialConfigurationRecord) => {
    setIsCreateMode(false);
    setSelectedTrialId(trial.Trial_Id || trial.id || null);
    setFormData({ ...trial });
  }, []);

  const handleCreateNewClick = useCallback(() => {
    setIsCreateMode(true);
    setSelectedTrialId(null);
    setActiveTab('plans');
    setFormData({
      ...DEFAULT_NEW_PLAN,
      Trial_Plan_Name: '',
      Product_Id: productDropdownList[0]?.id || 1,
      product_name: productDropdownList[0]?.name || 'Pegatto CRM',
    });
  }, [productDropdownList]);

  const handleDeleteClick = useCallback((trial: TrialConfigurationRecord) => {
    setItemToDelete(trial);
    setDeleteModalOpen(true);
  }, []);

  const handleSearchChange = useCallback((val: string) => {
    setSearchQuery(val);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    setDebouncedSearch('');
    setCurrentPage(1);
  }, []);

  const handleToggleFilterBar = useCallback(() => {
    setShowFilterBar((prev) => !prev);
  }, []);

  const handleStatusFilterChange = useCallback((val: 'All' | TrialStatus) => {
    setStatusFilter(val);
    setCurrentPage(1);
  }, []);

  const handleProductFilterChange = useCallback((val: 'All' | string | number) => {
    setProductFilter(val);
    setCurrentPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('All');
    setProductFilter('All');
    setCurrentPage(1);
  }, []);

  const handleRefresh = useCallback(() => {
    refetchList();
    refetchKpi();
  }, [refetchList, refetchKpi]);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  const handleCancelForm = () => {
    if (isCreateMode) {
      setIsCreateMode(false);
      if (trialList.length > 0) {
        const first = trialList[0];
        setSelectedTrialId(first.Trial_Id || first.id || null);
        setFormData({ ...first });
      }
    } else {
      const original = trialList.find(
        (t) => (t.Trial_Id && t.Trial_Id === selectedTrialId) || (t.id && t.id === selectedTrialId)
      );
      if (original) {
        setFormData({ ...original });
      }
    }
  };

  const handleAddFeature = () => {
    const feat = newFeatureInput.trim();
    if (!feat) return;
    const current = formData.Enabled_Features ?? [];
    if (current.includes(feat)) {
      toast.error('Feature already added');
      return;
    }
    const updated = [...current, feat];
    setFormData({
      ...formData,
      Enabled_Features: updated,
      Features_Summary: updated.slice(0, 3).join(' + '),
    });
    setNewFeatureInput('');
  };

  const handleRemoveFeature = (featureToRemove: string | number) => {
    const current = formData.Enabled_Features ?? [];
    const updated = current.filter((f) => String(f) !== String(featureToRemove));
    setFormData({
      ...formData,
      Enabled_Features: updated,
      Features_Summary: updated.slice(0, 3).join(' + '),
    });
  };

  // Multi-step form tab navigation
  const handleNextTab = () => {
    if (activeTab === 'plans') {
      if (!formData.Trial_Plan_Name?.trim()) {
        toast.error('Please enter a Trial Plan Name to proceed');
        return;
      }
      setActiveTab('rules');
    } else if (activeTab === 'rules') {
      setActiveTab('conversion');
    } else if (activeTab === 'conversion') {
      setActiveTab('notifications');
    }
  };

  const handlePrevTab = () => {
    if (activeTab === 'notifications') {
      setActiveTab('conversion');
    } else if (activeTab === 'conversion') {
      setActiveTab('rules');
    } else if (activeTab === 'rules') {
      setActiveTab('plans');
    }
  };

  const handleJumpToSubmit = () => {
    if (!formData.Trial_Plan_Name?.trim()) {
      toast.error('Please enter a Trial Plan Name to proceed');
      return;
    }
    setActiveTab('notifications');
  };

  // Submit Handler for Create & Update
  const handleSaveTrial = async (targetStatus?: TrialStatus) => {
    const planName = formData.Trial_Plan_Name?.trim();
    if (!planName) {
      toast.error('Please enter a Trial Plan Name');
      return;
    }

    const currentStatus = targetStatus || formData.Status || 'Active';

    try {
      if (isCreateMode) {
        // Exact Create Payload (POST /superadmin/TrialConfigurationCRUD/)
        const createPayload: CreateTrialConfigurationPayload = {
          Trial_Plan_Name: planName,
          Product_Id: formData.Product_Id ? Number(formData.Product_Id) || formData.Product_Id : 1,
          Edition_Id: formData.Edition_Id ? Number(formData.Edition_Id) || formData.Edition_Id : 1,
          Plan_Id: formData.Plan_Id,
          Category_Id: formData.Category_Id,
          Trial_Duration_Days: Number(formData.Trial_Duration_Days) || 14,
          Feature_Scope: formData.Feature_Scope || 'Selected Features',
          Enabled_Features: formData.Enabled_Features || [],
          Features_Summary: formData.Features_Summary || '',
          Allow_Conversion_To_Paid: Boolean(formData.Allow_Conversion_To_Paid),
          Default_Converted_Plan_Id: formData.Default_Converted_Plan_Id,
          Retain_Trial_Data: Boolean(formData.Retain_Trial_Data),
          Auto_Expire_Trial: Boolean(formData.Auto_Expire_Trial),
          User_Limit: Number(formData.User_Limit) || 10,
          Storage_Limit_GB: Number(formData.Storage_Limit_GB) || 5,
          Trial_Rules: formData.Trial_Rules || {},
          Conversion_Settings: formData.Conversion_Settings || {},
          Email_Notifications: formData.Email_Notifications || {},
          Description: formData.Description || '',
          Status: currentStatus,
          Is_Active: currentStatus === 'Active',
          Organization_Id: 1,
          Created_By: 1,
        };

        const result = await createTrialMutation(createPayload).unwrap();
        toast.success(`Trial plan "${planName}" created successfully!`);
        setIsCreateMode(false);
        setSelectedTrialId(result.Trial_Id || result.id || null);
        setFormData(result);
      } else {
        // Exact Update Payload (PUT /superadmin/TrialConfigurationCRUD/)
        const editId = formData.Trial_Id || formData.id || selectedTrialId;
        const updatePayload: UpdateTrialConfigurationPayload = {
          Trial_Id: formData.Trial_Id || (editId ? String(editId) : undefined),
          id: formData.id ?? (editId || undefined),
          Trial_Plan_Name: planName,
          Product_Id: formData.Product_Id ? Number(formData.Product_Id) || formData.Product_Id : 1,
          Edition_Id: formData.Edition_Id ? Number(formData.Edition_Id) || formData.Edition_Id : 1,
          Plan_Id: formData.Plan_Id,
          Category_Id: formData.Category_Id,
          Trial_Duration_Days: Number(formData.Trial_Duration_Days) || 14,
          Feature_Scope: formData.Feature_Scope || 'Selected Features',
          Enabled_Features: formData.Enabled_Features || [],
          Features_Summary: formData.Features_Summary || '',
          Allow_Conversion_To_Paid: Boolean(formData.Allow_Conversion_To_Paid),
          Default_Converted_Plan_Id: formData.Default_Converted_Plan_Id,
          Retain_Trial_Data: Boolean(formData.Retain_Trial_Data),
          Auto_Expire_Trial: Boolean(formData.Auto_Expire_Trial),
          User_Limit: Number(formData.User_Limit) || 10,
          Storage_Limit_GB: Number(formData.Storage_Limit_GB) || 5,
          Trial_Rules: formData.Trial_Rules || {},
          Conversion_Settings: formData.Conversion_Settings || {},
          Email_Notifications: formData.Email_Notifications || {},
          Description: formData.Description || '',
          Status: currentStatus,
          Is_Active: currentStatus === 'Active',
          Updated_By: 1,
        };

        const result = await updateTrialMutation(updatePayload).unwrap();
        toast.success(`Trial plan "${planName}" updated successfully!`);
        setFormData(result);
      }
      refetchList();
      refetchKpi();
    } catch (err: any) {
      const msg = err?.data?.message || err?.data?.detail || err?.data?.error || err?.message || 'Failed to save trial plan';
      toast.error(msg);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    // Backend expects the primary key numeric 'id'
    const deleteId = itemToDelete.id;
    if (!deleteId) return;

    try {
      await deleteTrialMutation({ id: deleteId }).unwrap();
      toast.success(`Trial plan deleted successfully`);
      setDeleteModalOpen(false);
      setItemToDelete(null);
      if (selectedTrialId === itemToDelete.Trial_Id || selectedTrialId === itemToDelete.id) {
        setSelectedTrialId(null);
      }
      refetchList();
      refetchKpi();
    } catch (err: any) {
      const msg = err?.data?.message || err?.data?.detail || err?.data?.Error || 'Failed to delete trial plan';
      toast.error(msg);
    }
  };

  const isFormSaving = isCreating || isUpdating;

  return (
    <div className="w-full space-y-5 pb-12 font-sans text-slate-800 antialiased">
      {/* 1. BREADCRUMBS */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <span className="hover:text-slate-800 cursor-pointer" onClick={() => router.push('/products/master')}>
          Product Management
        </span>
        <span className="text-slate-400">&gt;</span>
        <span className="text-slate-800 font-semibold">Trial Configuration</span>
      </div>

      {/* 2. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Trial Configuration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Define and manage trial plans, duration, features, limits, and conversion rules for products.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              refetchList();
              refetchKpi();
              toast.success('Refreshing trial configurations...');
            }}
            className="h-9 text-xs rounded-lg gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', (isListFetching || isKpiLoading) && 'animate-spin')} />
            <span>Refresh</span>
          </Button>

          <Button
            type="button"
            onClick={handleCreateNewClick}
            className="bg-[#6222cc] hover:bg-[#521cb0] text-white font-medium text-xs sm:text-sm h-9 px-4 rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create Trial Plan</span>
          </Button>
        </div>
      </div>

      {/* 3. STAT CARDS (MEMOIZED TO AVOID FORM RE-RENDERS) */}
      <TrialKPICards kpiData={kpiData} isKpiLoading={isKpiLoading} />

      {/* 4. TWO-COLUMN LAYOUT: TABLE (LEFT) & FORM (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: TRIAL PLANS DIRECTORY (MEMOIZED TO AVOID FORM TYPING LAG) */}
        <TrialPlansDirectory
          trialList={trialList}
          totalCount={totalCount}
          totalPages={totalPages}
          currentPage={currentPage}
          pageSize={pageSize}
          selectedTrialId={selectedTrialId}
          isCreateMode={isCreateMode}
          isPanelOpen={isPanelOpen}
          isListLoading={isListLoading}
          isListFetching={isListFetching}
          isListError={isListError}
          searchQuery={searchQuery}
          debouncedSearch={debouncedSearch}
          statusFilter={statusFilter}
          productFilter={productFilter}
          showFilterBar={showFilterBar}
          productDropdownList={productDropdownList}
          onSearchChange={handleSearchChange}
          onClearSearch={handleClearSearch}
          onToggleFilterBar={handleToggleFilterBar}
          onStatusFilterChange={handleStatusFilterChange}
          onProductFilterChange={handleProductFilterChange}
          onResetFilters={handleResetFilters}
          onRefresh={handleRefresh}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          onSelectRow={handleSelectRow}
          onDeleteClick={handleDeleteClick}
          onCreateNewClick={handleCreateNewClick}
        />

        {/* RIGHT COLUMN: CONFIGURATION FORM (6 COLS) */}
        {isPanelOpen && (
        <div className="lg:col-span-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {isCreateMode ? 'Create Trial Plan' : 'Trial Plan Configuration'}
                  </h3>
                  <span
                    className={cn(
                      'text-[10px] font-semibold px-2 py-0.5 rounded-full',
                      formData.Status === 'Active'
                        ? 'bg-emerald-100 text-emerald-700'
                        : formData.Status === 'Draft'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                    )}
                  >
                    {formData.Status || 'Active'}
                  </span>
                </div>
                {formData.Trial_Id ? (
                  <span className="text-[11px] font-mono text-slate-400">ID: {formData.Trial_Id}</span>
                ) : (
                  <p className="text-[11px] text-slate-400">Define plan parameters, feature scopes, conversion rules & alerts</p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close trial configuration"
                onClick={() => {
                  setIsCreateMode(false);
                  setSelectedTrialId(null);
                }}
                className="h-7 w-7 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </Button>

              {isCreateMode ? (
                <span className="text-xs font-semibold text-[#6222cc] bg-purple-50 border border-purple-100 px-2.5 py-1 rounded-lg">
                  New Plan Mode
                </span>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCreateNewClick}
                  className="text-xs h-7 px-2.5 border-dashed border-purple-300 text-[#6222cc] hover:bg-purple-50 cursor-pointer"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  New Plan
                </Button>
              )}
            </div>

            {/* Form Section Tabs / Step Pills */}
            <div className="p-1 bg-slate-100/90 rounded-xl border border-slate-200/70 grid grid-cols-2 sm:grid-cols-4 gap-1">
              {[
                { id: 'plans', label: '1. Basics', icon: Sliders },
                { id: 'rules', label: '2. Rules', icon: Shield },
                { id: 'conversion', label: '3. Conversion', icon: Percent },
                { id: 'notifications', label: '4. Review & Submit', icon: Bell },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={cn(
                      'py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer select-none',
                      isActive
                        ? 'bg-white text-[#6222cc] shadow-xs font-bold border border-slate-200/60'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-white/40'
                    )}
                  >
                    <Icon className={cn('h-3.5 w-3.5 shrink-0', isActive ? 'text-[#6222cc]' : 'text-slate-400')} />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Step Progress Indicator */}
            <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5">
              <span>
                Step {activeTab === 'plans' ? '1' : activeTab === 'rules' ? '2' : activeTab === 'conversion' ? '3' : '4'} of 4:
                <strong className="text-slate-700 ml-1">
                  {activeTab === 'plans'
                    ? 'Plan Basics & Limits'
                    : activeTab === 'rules'
                      ? 'Trial Rules & Protections'
                      : activeTab === 'conversion'
                        ? 'Conversion & Offers'
                        : 'Review & Submit'}
                </strong>
              </span>
              <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
                <div
                  className="h-full bg-[#6222cc] rounded-full transition-all duration-300"
                  style={{
                    width:
                      activeTab === 'plans'
                        ? '25%'
                        : activeTab === 'rules'
                          ? '50%'
                          : activeTab === 'conversion'
                            ? '75%'
                            : '100%',
                  }}
                />
              </div>
            </div>

            {/* TAB CONTENT 1: TRIAL PLANS (BASIC, SCOPE & LIMITS) */}
            {activeTab === 'plans' && (
              <div className="space-y-4">
                {/* SECTION 1: Basic Information */}
                <div className="space-y-3 text-xs">
                  <h4 className="font-bold text-xs text-[#6222cc]">Basic Information</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Trial Plan Name *</label>
                      <Input
                        value={formData.Trial_Plan_Name || ''}
                        onChange={(e) => setFormData({ ...formData, Trial_Plan_Name: e.target.value })}
                        placeholder="e.g. Enterprise Cloud Trial"
                        className="text-xs h-9"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Product *</label>
                      <div className="relative">
                        <select
                          value={effectiveProductId || ''}
                          onChange={(e) => {
                            const pid = e.target.value;
                            const prod = productDropdownList.find((p) => String(p.id) === String(pid));
                            setFormData({
                              ...formData,
                              Product_Id: pid ? Number(pid) || pid : undefined,
                              product_name: prod?.name || formData.product_name,
                              Edition_Id: undefined,
                              edition_name: '',
                              Edition_Name: '',
                            });
                          }}
                          className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 text-xs"
                        >
                          {productDropdownList.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Edition *</label>
                      <div className="relative">
                        <select
                          value={formData.Edition_Id ? String(formData.Edition_Id) : formData.edition_name || formData.Edition_Name || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            const matched = editionLookups.find(
                              (ed) => String(ed.id) === val || ed.Edition_Name === val
                            );
                            const edName = matched?.Edition_Name || val;
                            setFormData({
                              ...formData,
                              Edition_Id: matched?.id ?? (Number(val) || undefined),
                              edition_name: edName,
                              Edition_Name: edName,
                            });
                          }}
                          className="w-full appearance-none bg-slate-50/70 border border-slate-200 rounded-lg pl-3 pr-8 py-2 font-medium text-slate-800 text-xs"
                        >
                          <option value="">Select edition</option>
                          {editionLookups.map((ed) => (
                            <option key={ed.id} value={String(ed.id)}>
                              {ed.Edition_Name || ed.Edition_Code || `Edition #${ed.id}`}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Trial Duration *</label>
                      <div className="relative">
                        <Input
                          type="number"
                          value={formData.Trial_Duration_Days ?? 14}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              Trial_Duration_Days: Number(e.target.value),
                            })
                          }
                          className="text-xs h-9 pr-14"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-xs">
                          Days
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Description</label>
                    <Input
                      value={formData.Description || ''}
                      onChange={(e) => setFormData({ ...formData, Description: e.target.value })}
                      placeholder="Optional notes or plan description..."
                      className="text-xs h-9"
                    />
                  </div>
                </div>

                {/* SECTION 2: Trial Access & Features */}
                <div className="space-y-3 text-xs pt-2 border-t border-slate-100">
                  <h4 className="font-bold text-xs text-[#6222cc]">Trial Access &amp; Features</h4>

                  <div className="space-y-2">
                    <label className="font-semibold text-slate-700">Feature Scope *</label>
                    <div className="flex items-center gap-5">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="featureScope"
                          checked={formData.Feature_Scope === 'All Features'}
                          onChange={() => setFormData({ ...formData, Feature_Scope: 'All Features' })}
                          className="text-[#6222cc] accent-[#6222cc]"
                        />
                        <span className="text-slate-700 text-xs">All Edition Features</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="featureScope"
                          checked={formData.Feature_Scope === 'Selected Features'}
                          onChange={() => setFormData({ ...formData, Feature_Scope: 'Selected Features' })}
                          className="text-[#6222cc] accent-[#6222cc]"
                        />
                        <span className="text-slate-700 text-xs font-semibold">Select Features</span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-semibold text-slate-700">
                      Enabled Features ({(formData.Enabled_Features ?? []).length})
                    </label>

                    <div className="flex items-center gap-2 mb-2">
                      <Input
                        value={newFeatureInput}
                        onChange={(e) => setNewFeatureInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddFeature();
                          }
                        }}
                        placeholder="Type feature name and press Add..."
                        className="text-xs h-8"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddFeature}
                        className="h-8 text-xs bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                      >
                        Add
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 p-2.5 bg-slate-50/70 border border-slate-200 rounded-xl min-h-[44px]">
                      {(formData.Enabled_Features ?? []).length === 0 ? (
                        <span className="text-slate-400 text-xs italic">No specific features added yet.</span>
                      ) : (
                        (formData.Enabled_Features ?? []).map((feat, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 bg-[#f8f5ff] text-[#6222cc] text-[11px] font-medium px-2.5 py-1 rounded-lg border border-purple-200/60"
                          >
                            <span>{String(feat)}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveFeature(feat)}
                              className="hover:text-red-500 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* SECTION 3: Conversion & Limits */}
                <div className="space-y-3 text-xs pt-2 border-t border-slate-100">
                  <h4 className="font-bold text-xs text-[#6222cc]">Conversion &amp; Limits</h4>

                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.Allow_Conversion_To_Paid)}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            Allow_Conversion_To_Paid: e.target.checked,
                          })
                        }
                        className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                      />
                      <span className="text-slate-700 text-xs">Allow conversion to paid plan after trial</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.Retain_Trial_Data)}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            Retain_Trial_Data: e.target.checked,
                          })
                        }
                        className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                      />
                      <span className="text-slate-700 text-xs">Retain trial data on conversion</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.Auto_Expire_Trial)}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            Auto_Expire_Trial: e.target.checked,
                          })
                        }
                        className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                      />
                      <span className="text-slate-700 text-xs">Auto-expire trial (deactivate access upon expiry)</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">User Limit</label>
                      <Input
                        type="number"
                        value={formData.User_Limit ?? 10}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            User_Limit: Number(e.target.value),
                          })
                        }
                        className="text-xs h-9"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Storage Limit</label>
                      <div className="relative">
                        <Input
                          type="number"
                          value={formData.Storage_Limit_GB ?? 5}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              Storage_Limit_GB: Number(e.target.value),
                            })
                          }
                          className="text-xs h-9 pr-10"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-xs">
                          GB
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: TRIAL RULES */}
            {activeTab === 'rules' && (
              <div className="space-y-4 text-xs">
                <div>
                  <h4 className="font-bold text-xs text-[#6222cc] mb-1">Trial Access &amp; Protection Rules</h4>
                  <p className="text-slate-500 text-[11px]">
                    Configure export constraints, API access, and verification rules during the active trial.
                  </p>
                </div>

                <div className="space-y-3 p-4 bg-slate-50/70 border border-slate-200 rounded-xl">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.Trial_Rules?.require_credit_card)}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          Trial_Rules: {
                            ...formData.Trial_Rules,
                            require_credit_card: e.target.checked,
                          },
                        })
                      }
                      className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">Require Credit Card on Signup</span>
                      <span className="text-[11px] text-slate-500">
                        Ask customer for payment method upfront before activating the trial.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.Trial_Rules?.api_access ?? true}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          Trial_Rules: {
                            ...formData.Trial_Rules,
                            api_access: e.target.checked,
                          },
                        })
                      }
                      className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">Allow Developer API Access</span>
                      <span className="text-[11px] text-slate-500">
                        Enable REST API keys and webhooks during the trial period.
                      </span>
                    </div>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Max Exports Per Day</label>
                      <Input
                        type="number"
                        value={formData.Trial_Rules?.max_exports_per_day ?? 50}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            Trial_Rules: {
                              ...formData.Trial_Rules,
                              max_exports_per_day: Number(e.target.value),
                            },
                          })
                        }
                        className="text-xs h-9"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Rate Limit (req/min)</label>
                      <Input
                        type="number"
                        value={formData.Trial_Rules?.rate_limit_per_minute ?? 100}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            Trial_Rules: {
                              ...formData.Trial_Rules,
                              rate_limit_per_minute: Number(e.target.value),
                            },
                          })
                        }
                        className="text-xs h-9"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 3: CONVERSION SETTINGS */}
            {activeTab === 'conversion' && (
              <div className="space-y-4 text-xs">
                <div>
                  <h4 className="font-bold text-xs text-[#6222cc] mb-1">Conversion &amp; Upsell Rules</h4>
                  <p className="text-slate-500 text-[11px]">
                    Define upgrade incentives, promotional discounts, and CTA text for converting trial tenants.
                  </p>
                </div>

                <div className="space-y-3 p-4 bg-slate-50/70 border border-slate-200 rounded-xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Discount Percentage (%)</label>
                      <Input
                        type="number"
                        value={formData.Conversion_Settings?.discount_percentage ?? 10}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            Conversion_Settings: {
                              ...formData.Conversion_Settings,
                              discount_percentage: Number(e.target.value),
                            },
                          })
                        }
                        className="text-xs h-9"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Discount Valid (Days)</label>
                      <Input
                        type="number"
                        value={formData.Conversion_Settings?.discount_valid_days ?? 7}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            Conversion_Settings: {
                              ...formData.Conversion_Settings,
                              discount_valid_days: Number(e.target.value),
                            },
                          })
                        }
                        className="text-xs h-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Upgrade Button CTA Text</label>
                    <Input
                      value={formData.Conversion_Settings?.conversion_cta ?? 'Upgrade to Enterprise Plan'}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          Conversion_Settings: {
                            ...formData.Conversion_Settings,
                            conversion_cta: e.target.value,
                          },
                        })
                      }
                      className="text-xs h-9"
                    />
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer pt-2">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.Conversion_Settings?.auto_convert)}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          Conversion_Settings: {
                            ...formData.Conversion_Settings,
                            auto_convert: e.target.checked,
                          },
                        })
                      }
                      className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                    />
                    <span className="text-slate-700 text-xs font-medium">
                      Auto-convert to paid plan on expiry (requires saved payment method)
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* TAB CONTENT 4: EMAIL & NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="space-y-4 text-xs">
                <div>
                  <h4 className="font-bold text-xs text-[#6222cc] mb-1">Trial Lifecycle Notifications</h4>
                  <p className="text-slate-500 text-[11px]">
                    Automate onboarding, reminder, and expiry warning emails sent to trial administrators.
                  </p>
                </div>

                <div className="space-y-3 p-4 bg-slate-50/70 border border-slate-200 rounded-xl">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.Email_Notifications?.welcome_email ?? true}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          Email_Notifications: {
                            ...formData.Email_Notifications,
                            welcome_email: e.target.checked,
                          },
                        })
                      }
                      className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">Welcome &amp; Setup Email</span>
                      <span className="text-[11px] text-slate-500">Sent immediately upon starting the trial.</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.Email_Notifications?.expiry_email ?? true}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          Email_Notifications: {
                            ...formData.Email_Notifications,
                            expiry_email: e.target.checked,
                          },
                        })
                      }
                      className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">Trial Expiry Warning</span>
                      <span className="text-[11px] text-slate-500">Sent before and at the time of deactivation.</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.Email_Notifications?.conversion_offer_email ?? true}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          Email_Notifications: {
                            ...formData.Email_Notifications,
                            conversion_offer_email: e.target.checked,
                          },
                        })
                      }
                      className="rounded border-slate-300 accent-[#6222cc] text-[#6222cc] h-3.5 w-3.5"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 block">Special Discount / Conversion Offer</span>
                      <span className="text-[11px] text-slate-500">
                        Include promotional discount code in the final days of the trial.
                      </span>
                    </div>
                  </label>
                </div>

                {/* Configuration Summary Card for Final Review */}
                <div className="p-3.5 bg-gradient-to-br from-purple-50/70 to-slate-50 border border-purple-100/90 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-[#6222cc]" />
                      <span className="font-bold text-xs text-slate-900">Configuration Overview</span>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-[#6222cc]">
                      {formData.Trial_Duration_Days ?? 14} Days Duration
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white/90 p-2 rounded-lg border border-purple-100/60 shadow-2xs">
                      <span className="text-slate-400 block text-[10px]">Plan Name</span>
                      <span className="font-semibold text-slate-800 truncate block">
                        {formData.Trial_Plan_Name || 'Untitled Plan'}
                      </span>
                    </div>
                    <div className="bg-white/90 p-2 rounded-lg border border-purple-100/60 shadow-2xs">
                      <span className="text-slate-400 block text-[10px]">Product & Edition</span>
                      <span className="font-semibold text-slate-800 truncate block">
                        {formData.product_name || `Product #${formData.Product_Id}`} &bull; {formData.edition_name || formData.Edition_Name || 'Standard'}
                      </span>
                    </div>
                    <div className="bg-white/90 p-2 rounded-lg border border-purple-100/60 shadow-2xs">
                      <span className="text-slate-400 block text-[10px]">User & Storage Limits</span>
                      <span className="font-semibold text-slate-800 block">
                        {formData.User_Limit ?? 10} Users &bull; {formData.Storage_Limit_GB ?? 5} GB
                      </span>
                    </div>
                    <div className="bg-white/90 p-2 rounded-lg border border-purple-100/60 shadow-2xs">
                      <span className="text-slate-400 block text-[10px]">Feature Scope</span>
                      <span className="font-semibold text-slate-800 block">
                        {formData.Feature_Scope || 'Selected Features'} ({formData.Enabled_Features?.length || 0} enabled)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Guided Step Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
              <div>
                {activeTab === 'plans' ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isFormSaving}
                    onClick={handleCancelForm}
                    className="text-xs h-9 cursor-pointer"
                  >
                    Cancel
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isFormSaving}
                    onClick={handlePrevTab}
                    className="text-xs h-9 cursor-pointer flex items-center gap-1.5 text-slate-700"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>
                      {activeTab === 'rules'
                        ? 'Back to Basics'
                        : activeTab === 'conversion'
                          ? 'Back to Rules'
                          : 'Back to Conversion'}
                    </span>
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {activeTab !== 'notifications' ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleJumpToSubmit}
                      className="text-xs h-9 px-2.5 text-purple-700 hover:text-purple-900 hover:bg-purple-50 cursor-pointer hidden sm:flex items-center gap-1 font-medium"
                    >
                      <span>Review & Submit</span>
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      onClick={handleNextTab}
                      className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-4 font-semibold cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <span>
                        {activeTab === 'plans'
                          ? 'Next: Trial Rules'
                          : activeTab === 'rules'
                            ? 'Next: Conversion'
                            : 'Next: Review & Submit'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    disabled={isFormSaving}
                    onClick={() => handleSaveTrial('Active')}
                    className="bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs h-9 px-5 font-semibold cursor-pointer flex items-center gap-1.5 shadow-sm"
                  >
                    {isFormSaving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>{isCreateMode ? 'Create Trial Plan' : 'Update Trial Plan'}</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDeleteDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Trial Plan?"
        description={`Are you sure you want to delete "${itemToDelete?.Trial_Plan_Name}"? This action will remove the trial configuration.`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
