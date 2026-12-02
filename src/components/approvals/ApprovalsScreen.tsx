'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  X,
  ArrowRight,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  useGetApprovalInboxQuery,
  type ApprovalRequestItem,
} from '@/service/api/notificationsApi';
import {
  formatApprovalDateTime,
  getApprovalReferenceCode,
  getApprovalRequesterLabel,
} from './approvalUtils';

type StatusTab = 'PENDING' | 'ALL' | 'APPROVED' | 'REJECTED';

function getInitial(name: string): string {
  const cleaned = name.trim();
  return cleaned ? cleaned.charAt(0).toUpperCase() : 'S';
}

function getStatusBadge(status: string) {
  const s = status.toUpperCase();
  if (s === 'APPROVED') {
    return {
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
      icon: CheckCircle2,
      label: 'APPROVED',
    };
  }
  if (s === 'REJECTED') {
    return {
      cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
      icon: XCircle,
      label: 'REJECTED',
    };
  }
  if (s === 'CANCELLED') {
    return {
      cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      icon: X,
      label: 'CANCELLED',
    };
  }
  return {
    cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    icon: Clock,
    label: 'PENDING',
  };
}

export function ApprovalsScreen() {
  const router = useRouter();
  const [statusTab, setStatusTab] = useState<StatusTab>('PENDING');
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: approvals = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetApprovalInboxQuery(
    { status: statusTab, scope },
    { refetchOnMountOrArgChange: true },
  );

  const filteredApprovals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvals.filter((item) => {
      if (statusTab !== 'ALL' && item.status.toUpperCase() !== statusTab) {
        return false;
      }
      if (!q) return true;
      const refCode = getApprovalReferenceCode(item).toLowerCase();
      const wf = (item.workflow_name || '').toLowerCase();
      const requester = getApprovalRequesterLabel(item).toLowerCase();
      const customer = String(item.extra_data?.customer_name || '').toLowerCase();
      const product = String(item.extra_data?.product_name || '').toLowerCase();
      const eventCode = (item.event_code || '').toLowerCase();
      return (
        refCode.includes(q) ||
        wf.includes(q) ||
        requester.includes(q) ||
        customer.includes(q) ||
        product.includes(q) ||
        eventCode.includes(q)
      );
    });
  }, [approvals, statusTab, searchQuery]);

  const openApprovalDetail = (item: ApprovalRequestItem) => {
    router.push(`/approvals/${item.id}`);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1600px] mx-auto w-full pb-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>Administration</span>
        <span className="text-slate-400">&rsaquo;</span>
        <span className="text-slate-800 dark:text-slate-200 font-semibold">
          Approvals
        </span>
      </div>

      {/* Header Card (SuperAdmin Standard matching Document Approvals) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/50 border border-purple-200/70 dark:border-purple-800/60 flex items-center justify-center text-[#6222cc] dark:text-purple-300 shrink-0">
            <ShieldCheck className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                Document Approvals
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#f3e8ff] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800">
                Workflow Center
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Review, track, and act on multi-level SuperAdmin approval requests across your platform.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={cn(
                'px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer',
                scope === 'all'
                  ? 'bg-[#6222cc] text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900',
              )}
            >
              All Inbox
            </button>
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={cn(
                'px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer',
                scope === 'mine'
                  ? 'bg-[#6222cc] text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900',
              )}
            >
              Assigned to Me
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 px-3.5 text-xs font-semibold border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Filter Tabs & Search Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-xl w-fit">
          {(
            [
              { key: 'PENDING', label: 'Pending' },
              { key: 'ALL', label: 'All' },
              { key: 'APPROVED', label: 'Approved' },
              { key: 'REJECTED', label: 'Rejected' },
            ] as const
          ).map((tab) => {
            const isActive = statusTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-[#6222cc] dark:text-purple-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-96">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search document #, workflow, initiator..."
            className="pl-9 h-9 text-xs bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 focus-visible:ring-[#6222cc]"
          />
        </div>
      </div>

      {/* Approvals Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Document Number</th>
                <th className="py-3.5 px-4">Workflow Name</th>
                <th className="py-3.5 px-4">Created By</th>
                <th className="py-3.5 px-4">Level / Step</th>
                <th className="py-3.5 px-4">Applied Date</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" />
                      <span>Loading approval requests...</span>
                    </div>
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center space-y-2">
                    <p className="text-slate-500">Unable to load approval requests.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => refetch()}
                      className="text-xs cursor-pointer"
                    >
                      Retry
                    </Button>
                  </td>
                </tr>
              ) : filteredApprovals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400">
                    No approval requests found for this filter.
                  </td>
                </tr>
              ) : (
                filteredApprovals.map((item) => {
                  const refCode = getApprovalReferenceCode(item);
                  const requester = getApprovalRequesterLabel(item);
                  const statusMeta = getStatusBadge(item.status);
                  const StatusIcon = statusMeta.icon;
                  const customer = item.extra_data?.customer_name;
                  const product = item.extra_data?.product_name;
                  const plan = item.extra_data?.plan_edition_name;
                  const subtitle = [customer, product, plan].filter(Boolean).join(' • ');

                  return (
                    <tr
                      key={item.id}
                      onClick={() => openApprovalDetail(item)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold font-mono bg-[#f3e8ff] text-[#6222cc] dark:bg-purple-950/60 dark:text-purple-300">
                          {refCode}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 text-[13px]">
                          {item.workflow_name || 'Approval Workflow'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {subtitle ||
                            item.event_code ||
                            item.content_type_label ||
                            `Object #${item.object_id}`}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[11px] flex items-center justify-center border border-slate-200 dark:border-slate-700">
                            {getInitial(requester)}
                          </span>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {requester}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          Level {item.current_step}
                          {item.history.length > 0 && (
                            <span className="text-slate-400 font-normal ml-1">
                              ({item.history.length} logged)
                            </span>
                          )}
                        </div>
                        {item.status === 'PENDING' && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                            Your Approval Required
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {formatApprovalDateTime(item.created_at)}
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border',
                            statusMeta.cls,
                          )}
                        >
                          <StatusIcon className="h-3 w-3" />
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>

                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.status === 'PENDING' ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => openApprovalDetail(item)}
                            className="h-8 px-3.5 bg-[#6222cc] hover:bg-[#5219b0] text-white text-xs font-semibold rounded-lg gap-1.5 shadow-xs cursor-pointer"
                          >
                            <span>Approve</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openApprovalDetail(item)}
                            className="h-8 px-3 text-xs font-semibold border-slate-200 dark:border-slate-700 gap-1.5 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Details</span>
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ApprovalsScreen;
