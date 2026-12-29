'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  CheckCircle2,
  PlayCircle,
  Hourglass,
  Shield,
  Calendar,
  Plus,
  BarChart3,
  Search,
  XCircle,
  UserCog,
  Clock,
  AlertTriangle,
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  useGetAccessReviewDashboardQuery,
  useGetAccessReviewsListQuery,
  useCreateAccessReviewMutation,
  useDeleteAccessReviewMutation,
  useStartAccessReviewMutation,
  useCompleteAccessReviewMutation,
  useGetAccessReviewDetailsQuery,
  useSearchAccessReviewDetailsQuery,
  usePerformAccessReviewActionMutation,
  useGetAccessReviewHistoryQuery,
  AccessReviewCampaign,
  AccessReviewDetailRecord,
} from '@/service/api/accessReviewsApi';

const AVATAR_TONES = [
  'bg-sky-100 text-sky-700',
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
];

function formatDate(d?: string | null) {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function summarizeAccess(snapshot?: AccessReviewDetailRecord['Current_Access']) {
  if (!snapshot) return 'No Assignments';
  const parts: string[] = [];
  const prodCount = snapshot.Product_Admin_Access?.length || 0;
  const partCount = snapshot.Partner_Admin_Access?.length || 0;
  const grpCount = snapshot.Access_Groups?.length || 0;
  const roleCount = snapshot.Roles?.length || 0;
  if (prodCount) parts.push(`${prodCount} Product${prodCount > 1 ? 's' : ''}`);
  if (partCount) parts.push(`${partCount} Partner${partCount > 1 ? 's' : ''}`);
  if (grpCount) parts.push(`${grpCount} Group${grpCount > 1 ? 's' : ''}`);
  if (roleCount) parts.push(`${roleCount} Role${roleCount > 1 ? 's' : ''}`);
  return parts.length > 0 ? parts.join(', ') : 'Basic Access';
}

function summarizeScope(snapshot?: AccessReviewDetailRecord['Current_Access']) {
  if (!snapshot) return 'Standard';
  if ((snapshot.Product_Admin_Access?.length || 0) > 0 && (snapshot.Partner_Admin_Access?.length || 0) > 0) {
    return 'Product & Partner';
  }
  if ((snapshot.Product_Admin_Access?.length || 0) > 0) return 'Product Admin';
  if ((snapshot.Partner_Admin_Access?.length || 0) > 0) return 'Partner Admin';
  if ((snapshot.Access_Groups?.length || 0) > 0) return 'Access Group';
  return 'Internal User';
}

export function AccessReviewsScreen() {
  const { data: dashboard, isLoading: isDashLoading, refetch: refetchDash } = useGetAccessReviewDashboardQuery();
  const { data: listRaw, isLoading: isListLoading, refetch: refetchList } = useGetAccessReviewsListQuery({ page: 1 });

  const campaigns: AccessReviewCampaign[] = useMemo(() => {
    if (!listRaw) return [];
    return Array.isArray(listRaw) ? listRaw : listRaw.results || [];
  }, [listRaw]);

  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);

  useEffect(() => {
    if (campaigns.length > 0 && (selectedCampaignId === null || !campaigns.some((c) => c.id === selectedCampaignId))) {
      const inProgress = campaigns.find((c) => c.Status === 'In Progress');
      setSelectedCampaignId(inProgress ? inProgress.id : campaigns[0].id);
    }
  }, [campaigns, selectedCampaignId]);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || null,
    [campaigns, selectedCampaignId]
  );

  // Users in selected review
  const [userSearch, setUserSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [detailPage, setDetailPage] = useState(1);
  const [selectedDetailIds, setSelectedDetailIds] = useState<number[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(userSearch.trim());
      setDetailPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [userSearch]);

  useEffect(() => {
    setDetailPage(1);
    setSelectedDetailIds([]);
  }, [selectedCampaignId]);

  const { data: detailsPage, isLoading: isDetailsLoading, refetch: refetchDetails } = useGetAccessReviewDetailsQuery(
    { AccessReview_Id: selectedCampaignId ?? undefined, page: detailPage, page_size: 10 },
    { skip: !selectedCampaignId || Boolean(debouncedSearch) }
  );

  const { data: searchDetailsPage, isLoading: isSearchLoading } = useSearchAccessReviewDetailsQuery(
    { AccessReview_Id: selectedCampaignId ?? undefined, search: debouncedSearch, page: detailPage, page_size: 10 },
    { skip: !selectedCampaignId || !debouncedSearch }
  );

  const detailRows = debouncedSearch ? (searchDetailsPage?.results ?? []) : (detailsPage?.results ?? []);
  const detailTotalCount = debouncedSearch ? (searchDetailsPage?.count ?? 0) : (detailsPage?.count ?? 0);
  const detailTotalPages = Math.max(1, Math.ceil(detailTotalCount / 10));

  // Mutations
  const [createReview, { isLoading: isCreating }] = useCreateAccessReviewMutation();
  const [deleteReview] = useDeleteAccessReviewMutation();
  const [startReview, { isLoading: isStarting }] = useStartAccessReviewMutation();
  const [completeReview, { isLoading: isCompleting }] = useCompleteAccessReviewMutation();
  const [performAction, { isLoading: isActing }] = usePerformAccessReviewActionMutation();

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    Review_Name: '',
    Description: '',
    Scope: 'All Users',
    Frequency: 'Quarterly',
    Due_Date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });

  // Action Remarks Modal (for Revoke / Needs Action)
  const [actionModal, setActionModal] = useState<{
    action: 'Revoke' | 'Needs Action';
    title: string;
    targetIds: number[];
  } | null>(null);
  const [actionRemarks, setActionRemarks] = useState('');

  // History Modal
  const [historyOpen, setHistoryOpen] = useState(false);
  const { data: historyPage, isLoading: isHistoryLoading } = useGetAccessReviewHistoryQuery(
    { AccessReview_Id: selectedCampaignId ?? undefined, page: 1, page_size: 20 },
    { skip: !historyOpen }
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.Review_Name.trim()) return toast.error('Review name is required');
    try {
      const created = await createReview({
        Review_Name: form.Review_Name.trim(),
        Description: form.Description.trim() || undefined,
        Scope: form.Scope,
        Frequency: form.Frequency,
        Due_Date: form.Due_Date,
      }).unwrap();
      toast.success('Access review created');
      setSelectedCampaignId(created.id);
      setCreateOpen(false);
      setForm({
        Review_Name: '',
        Description: '',
        Scope: 'All Users',
        Frequency: 'Quarterly',
        Due_Date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      });
    } catch (err: any) {
      toast.error(err?.data?.Error || err?.data?.detail || 'Failed to create access review');
    }
  };

  const handleStartReview = async (reviewId: number) => {
    try {
      const res = await startReview({ AccessReview_Id: reviewId }).unwrap();
      toast.success(`Review started (${res?.Users_Added ?? 0} users added)`);
    } catch (err: any) {
      const msg = err?.data?.Message || err?.data?.detail || err?.data?.[0] || 'Unable to start review';
      toast.error(String(msg));
    }
  };

  const handleCompleteReview = async (reviewId: number) => {
    try {
      await completeReview({ AccessReview_Id: reviewId }).unwrap();
      toast.success('Access review completed');
    } catch (err: any) {
      const msg = err?.data?.detail || err?.data?.Message || err?.data?.[0] || 'Unable to complete review';
      toast.error(String(msg));
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    try {
      await deleteReview(reviewId).unwrap();
      toast.success('Access review deleted');
    } catch (err: any) {
      toast.error(err?.data?.Error || 'Failed to delete access review');
    }
  };

  const getTargetIds = () => {
    const actionable = detailRows.filter(
      (d) => !['Approved', 'Revoked', 'Modified'].includes(d.Review_Status)
    );
    if (selectedDetailIds.length > 0) return selectedDetailIds;
    return actionable.map((d) => d.id);
  };

  const handleApproveSelected = async () => {
    const targets = getTargetIds();
    if (targets.length === 0) {
      return toast.info('Select pending/in-review users to approve');
    }
    let success = 0;
    for (const id of targets) {
      try {
        await performAction({ AccessReviewDetail_Id: id, Action: 'Approve', Remarks: 'Approved via Access Review' }).unwrap();
        success++;
      } catch (err: any) {
        toast.error(String(err?.data?.detail || err?.data?.[0] || `Failed to approve user #${id}`));
      }
    }
    if (success > 0) {
      toast.success(`Approved access for ${success} user(s)`);
      setSelectedDetailIds([]);
    }
  };

  const openActionModal = (action: 'Revoke' | 'Needs Action', title: string) => {
    const targets = getTargetIds();
    if (targets.length === 0) {
      return toast.info('Select pending/in-review users first');
    }
    setActionRemarks('');
    setActionModal({ action, title, targetIds: targets });
  };

  const submitActionModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal) return;
    if (!actionRemarks.trim()) return toast.error('Remarks are required');

    let success = 0;
    for (const id of actionModal.targetIds) {
      try {
        await performAction({
          AccessReviewDetail_Id: id,
          Action: actionModal.action,
          Remarks: actionRemarks.trim(),
          ...(actionModal.action === 'Revoke' ? { Revoke_All: true } : {}),
        }).unwrap();
        success++;
      } catch (err: any) {
        toast.error(String(err?.data?.detail || err?.data?.[0] || `Action failed for #${id}`));
      }
    }
    if (success > 0) {
      toast.success(`${actionModal.title} applied to ${success} user(s)`);
      setSelectedDetailIds([]);
      setActionModal(null);
    }
  };

  // Progress Donut calculation
  const progress = dashboard?.Review_Progress;
  const completedPct = progress?.Completed_Percentage ?? 0;
  const inProgressPct = progress?.In_Progress_Percentage ?? 0;
  const pendingPct = progress?.Pending_Percentage ?? 0;
  const overduePct = progress?.Overdue_Percentage ?? 0;

  return (
    <UserAccessShell
      activeTab="access-reviews"
      title="Access Reviews"
      description="Periodically review and validate user access to ensure appropriate and secure access."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile label="Reviews Due" value={isDashLoading ? '—' : (dashboard?.Reviews_Due ?? 0)} icon={Calendar} tone="purple" />
        <KpiTile label="Completed" value={isDashLoading ? '—' : (dashboard?.Completed ?? 0)} icon={CheckCircle2} tone="green" />
        <KpiTile label="In Progress" value={isDashLoading ? '—' : (dashboard?.In_Progress ?? 0)} icon={PlayCircle} tone="blue" />
        <KpiTile label="Overdue" value={isDashLoading ? '—' : (dashboard?.Overdue ?? 0)} icon={Hourglass} tone="amber" />
        <KpiTile label="Users Under Review" value={isDashLoading ? '—' : (dashboard?.Users_Under_Review ?? 0)} icon={Users} tone="rose" />
        <KpiTile label="Exceptions" value={isDashLoading ? '—' : (dashboard?.Exceptions ?? 0)} icon={Shield} tone="indigo" />
      </div>

      {/* Top Row: Access Reviews + Review Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#6222cc]" /> Access Reviews
            </h2>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  refetchDash();
                  refetchList();
                  if (selectedCampaignId) refetchDetails();
                }}
                className="h-8 text-xs gap-1"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="h-8 bg-[#6222cc] hover:bg-[#521cb0] text-white text-xs gap-1">
                <Plus className="h-3.5 w-3.5" /> Create Review
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2">Review Name</th>
                  <th className="py-2.5 px-2">Scope</th>
                  <th className="py-2.5 px-2">Frequency</th>
                  <th className="py-2.5 px-2">Due Date</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isListLoading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" /> Loading reviews...</span>
                    </td>
                  </tr>
                ) : campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No access reviews found. Click <strong>+ Create Review</strong> to create one.
                    </td>
                  </tr>
                ) : (
                  campaigns.map((c) => {
                    const active = c.id === selectedCampaignId;
                    const canStart = c.Status === 'Pending' || c.Status === 'Not Started';
                    const canComplete = c.Status === 'In Progress';
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedCampaignId(c.id)}
                        className={cn('cursor-pointer transition-colors', active ? 'bg-purple-50/70' : 'hover:bg-slate-50/70')}
                      >
                        <td className="py-2.5 px-2 font-semibold text-slate-900">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => setSelectedCampaignId(c.id)}
                              className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc]"
                            />
                            <span>{c.Review_Name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-600">{c.Scope}</td>
                        <td className="py-2.5 px-2 text-slate-600">{c.Frequency}</td>
                        <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">{formatDate(c.Due_Date)}</td>
                        <td className="py-2.5 px-2">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap',
                              c.Status === 'Completed' && 'bg-emerald-50 text-emerald-700',
                              c.Status === 'In Progress' && 'bg-sky-50 text-sky-700',
                              c.Status === 'Overdue' && 'bg-rose-50 text-rose-700',
                              (c.Status === 'Pending' || c.Status === 'Not Started') && 'bg-slate-100 text-slate-600'
                            )}
                          >
                            {c.Status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            {canStart && (
                              <Button
                                type="button"
                                size="sm"
                                disabled={isStarting}
                                onClick={() => handleStartReview(c.id)}
                                className="h-6 px-2 text-[10px] bg-[#6222cc] hover:bg-[#521cb0] text-white"
                              >
                                Start
                              </Button>
                            )}
                            {canComplete && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isCompleting}
                                onClick={() => handleCompleteReview(c.id)}
                                className="h-6 px-2 text-[10px] border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                              >
                                Complete
                              </Button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(c.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                              title="Delete review"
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
        </div>

        {/* Review Progress Donut */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#6222cc]" /> Review Progress
          </h2>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 36 36" className="h-32 w-32 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#10b981" strokeWidth="4" strokeDasharray={`${completedPct} ${100 - completedPct}`} />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#3b82f6" strokeWidth="4" strokeDasharray={`${inProgressPct} ${100 - inProgressPct}`} strokeDashoffset={-completedPct} />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray={`${pendingPct} ${100 - pendingPct}`} strokeDashoffset={-(completedPct + inProgressPct)} />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#ef4444" strokeWidth="4" strokeDasharray={`${overduePct} ${100 - overduePct}`} strokeDashoffset={-(completedPct + inProgressPct + pendingPct)} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-slate-900">{Math.round(completedPct)}%</span>
                <span className="text-[10px] text-slate-500">Completed</span>
              </div>
            </div>
            <div className="flex-1 w-full space-y-2 text-xs">
              {[
                { label: `Completed (${progress?.Completed ?? 0})`, pct: `${progress?.Completed_Percentage ?? 0}%`, dot: 'bg-emerald-500' },
                { label: `In Progress (${progress?.In_Progress ?? 0})`, pct: `${progress?.In_Progress_Percentage ?? 0}%`, dot: 'bg-blue-500' },
                { label: `Pending (${progress?.Pending ?? 0})`, pct: `${progress?.Pending_Percentage ?? 0}%`, dot: 'bg-amber-500' },
                { label: `Overdue (${progress?.Overdue ?? 0})`, pct: `${progress?.Overdue_Percentage ?? 0}%`, dot: 'bg-rose-500' },
                { label: `Not Started (${progress?.Not_Started ?? 0})`, pct: `${progress?.Not_Started_Percentage ?? 0}%`, dot: 'bg-slate-400' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-700">
                    <span className={cn('h-2.5 w-2.5 rounded-full', item.dot)} />
                    {item.label}
                  </div>
                  <span className="font-semibold text-slate-900">{item.pct}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Users in Current Review + Review Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-4 w-4 text-[#6222cc]" />
              Users in Current Review ({detailTotalCount})
            </h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users..."
                  className="h-8 pl-8 text-xs w-44"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2 w-6" />
                  <th className="py-2.5 px-2">User</th>
                  <th className="py-2.5 px-2">Role</th>
                  <th className="py-2.5 px-2">Access Scope</th>
                  <th className="py-2.5 px-2">Current Access</th>
                  <th className="py-2.5 px-2">Reviewer</th>
                  <th className="py-2.5 px-2">Review Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isDetailsLoading || isSearchLoading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" /> Loading users...</span>
                    </td>
                  </tr>
                ) : !selectedCampaign ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      Select an access review above.
                    </td>
                  </tr>
                ) : detailRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      {selectedCampaign.Status === 'Pending' || selectedCampaign.Status === 'Not Started'
                        ? 'Click Start on this review to snapshot users and begin reviewing.'
                        : 'No users found in this review.'}
                    </td>
                  </tr>
                ) : (
                  detailRows.map((u, idx) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-2">
                        <input
                          type="checkbox"
                          checked={selectedDetailIds.includes(u.id)}
                          onChange={() =>
                            setSelectedDetailIds((prev) =>
                              prev.includes(u.id) ? prev.filter((x) => x !== u.id) : [...prev, u.id]
                            )
                          }
                          className="rounded border-slate-300 text-[#6222cc]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2">
                          <span className={cn('h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0', AVATAR_TONES[idx % AVATAR_TONES.length])}>
                            {u.User_Initials || 'U'}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">{u.User_Full_Name || u.User_Name}</div>
                            {u.User_Email && <div className="text-[10px] text-slate-400 truncate">{u.User_Email}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-purple-100 text-purple-700">
                          {u.User_Designation || 'User'}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-slate-600">{summarizeScope(u.Current_Access)}</td>
                      <td className="py-2.5 px-2 text-slate-600">{summarizeAccess(u.Current_Access)}</td>
                      <td className="py-2.5 px-2 font-semibold text-slate-700">{u.Reviewer_Initials || 'SA'}</td>
                      <td className="py-2.5 px-2">
                        <span
                          title={u.Remarks || undefined}
                          className={cn(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                            u.Review_Status === 'Approved' && 'bg-emerald-50 text-emerald-700',
                            u.Review_Status === 'In Review' && 'bg-sky-50 text-sky-700',
                            u.Review_Status === 'Pending' && 'bg-slate-100 text-slate-700',
                            u.Review_Status === 'Needs Action' && 'bg-amber-50 text-amber-700',
                            u.Review_Status === 'Revoked' && 'bg-rose-50 text-rose-700'
                          )}
                        >
                          {u.Review_Status === 'Needs Action' && <AlertTriangle className="h-3 w-3" />}
                          {u.Review_Status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {detailTotalCount > 10 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span>Page {detailPage} of {detailTotalPages}</span>
              <div className="flex items-center gap-1">
                <Button type="button" variant="outline" size="sm" disabled={detailPage <= 1} onClick={() => setDetailPage((p) => p - 1)} className="h-7 px-2">
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={detailPage >= detailTotalPages} onClick={() => setDetailPage((p) => p + 1)} className="h-7 px-2">
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#6222cc]" /> Review Actions
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isActing}
              onClick={handleApproveSelected}
              className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100 text-left hover:bg-emerald-50 transition cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-600 mb-2" />
              <div className="text-xs font-bold text-slate-900">Approve Access</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Confirm and retain user access</div>
            </button>
            <button
              type="button"
              disabled={isActing}
              onClick={() => openActionModal('Revoke', 'Revoke Access')}
              className="p-4 rounded-xl bg-rose-50/70 border border-rose-100 text-left hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
            >
              <XCircle className="h-5 w-5 text-rose-600 mb-2" />
              <div className="text-xs font-bold text-slate-900">Revoke Access</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Remove unnecessary access</div>
            </button>
            <button
              type="button"
              disabled={isActing}
              onClick={() => openActionModal('Needs Action', 'Flag Needs Action')}
              className="p-4 rounded-xl bg-sky-50/70 border border-sky-100 text-left hover:bg-sky-50 transition cursor-pointer disabled:opacity-50"
            >
              <UserCog className="h-5 w-5 text-sky-600 mb-2" />
              <div className="text-xs font-bold text-slate-900">Needs Action</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Flag roles or groups for update</div>
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="p-4 rounded-xl bg-purple-50/70 border border-purple-100 text-left hover:bg-purple-50 transition cursor-pointer"
            >
              <Clock className="h-5 w-5 text-purple-600 mb-2" />
              <div className="text-xs font-bold text-slate-900">Review History</div>
              <div className="text-[11px] text-slate-500 mt-0.5">View past reviews and actions</div>
            </button>
          </div>
        </div>
      </div>

      {/* Create Review Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Create Access Review</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Review Name *</label>
              <Input
                value={form.Review_Name}
                onChange={(e) => setForm((f) => ({ ...f, Review_Name: e.target.value }))}
                placeholder="e.g. Q1 Product Admin Review"
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Description</label>
              <Input
                value={form.Description}
                onChange={(e) => setForm((f) => ({ ...f, Description: e.target.value }))}
                placeholder="Optional description"
                className="h-9 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Scope</label>
                <select
                  value={form.Scope}
                  onChange={(e) => setForm((f) => ({ ...f, Scope: e.target.value }))}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                >
                  <option>All Users</option>
                  <option>Partners</option>
                  <option>Product Admins</option>
                  <option>Privileged Users</option>
                  <option>Inactive Users</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Frequency</label>
                <select
                  value={form.Frequency}
                  onChange={(e) => setForm((f) => ({ ...f, Frequency: e.target.value }))}
                  className="w-full h-9 rounded-md border border-slate-200 px-2.5 text-xs bg-white"
                >
                  <option>Monthly</option>
                  <option>Quarterly</option>
                  <option>Annually</option>
                </select>
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Due Date *</label>
              <Input
                type="date"
                value={form.Due_Date}
                onChange={(e) => setForm((f) => ({ ...f, Due_Date: e.target.value }))}
                className="h-9 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isCreating} className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                {isCreating ? 'Creating...' : 'Create Review'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Action Remarks Modal */}
      <Dialog open={Boolean(actionModal)} onOpenChange={(open) => !open && setActionModal(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">{actionModal?.title}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitActionModal} className="space-y-3 text-xs">
            <p className="text-slate-600">
              Applying <strong>{actionModal?.title}</strong> to <strong>{actionModal?.targetIds.length}</strong> selected user(s).
            </p>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Remarks *</label>
              <Input
                value={actionRemarks}
                onChange={(e) => setActionRemarks(e.target.value)}
                placeholder="Enter reason or audit remarks..."
                className="h-9 text-xs"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setActionModal(null)}>Cancel</Button>
              <Button type="submit" disabled={isActing} className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                {isActing ? 'Saving...' : 'Confirm'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review History Modal */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Access Review History</DialogTitle>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto text-xs">
            {isHistoryLoading ? (
              <div className="py-8 text-center text-slate-500">Loading history...</div>
            ) : (historyPage?.results?.length ?? 0) === 0 ? (
              <div className="py-8 text-center text-slate-500">No completed review actions recorded yet.</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                    <th className="py-2 px-2">User</th>
                    <th className="py-2 px-2">Review</th>
                    <th className="py-2 px-2">Action</th>
                    <th className="py-2 px-2">Remarks</th>
                    <th className="py-2 px-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyPage?.results.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2 px-2 font-semibold text-slate-900">{h.User_Full_Name || h.User_Name}</td>
                      <td className="py-2 px-2 text-slate-600">{h.Review_Name}</td>
                      <td className="py-2 px-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {h.Review_Status}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-slate-600">{h.Remarks || '—'}</td>
                      <td className="py-2 px-2 text-slate-500 whitespace-nowrap">{formatDate(h.Reviewed_Date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setHistoryOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </UserAccessShell>
  );
}
