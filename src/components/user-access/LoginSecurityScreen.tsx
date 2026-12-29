'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  CheckCircle2,
  UserX,
  LogIn,
  ShieldCheck,
  XCircle,
  Lock,
  Pencil,
  Shield,
  Monitor,
  Bell,
  KeyRound,
  Clock,
  BarChart3,
  Laptop,
  AlertTriangle,
  Search,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  Save,
  Loader2,
} from 'lucide-react';
import { UserAccessShell, KpiTile } from './UserAccessShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  useGetLoginSecurityDashboardQuery,
  useGetLoginSecuritySummaryQuery,
  useGetLoginPolicyQuery,
  useUpdateLoginPolicyMutation,
  useGetSecuritySettingsQuery,
  useUpdateSecuritySettingsMutation,
  useGetRecentLoginActivityQuery,
  useGetLoginActivityListQuery,
  useSearchLoginActivityQuery,
  useFilterLoginActivityMutation,
  LoginActivityRecord,
  LoginPolicyRecord,
  SecuritySettingsRecord,
} from '@/service/api/loginSecurityApi';

const AVATAR_TONES = [
  'bg-sky-100 text-sky-700',
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
  'bg-rose-100 text-rose-700',
];

function formatLoginDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getToneForRecord(idx: number, status?: string | null) {
  if ((status || '').toLowerCase() === 'failed') return 'bg-rose-100 text-rose-700';
  return AVATAR_TONES[idx % AVATAR_TONES.length];
}

export function LoginSecurityScreen() {
  // Dashboard & Summary queries
  const {
    data: dashboard,
    isLoading: isDashboardLoading,
    refetch: refetchDashboard,
  } = useGetLoginSecurityDashboardQuery();
  const {
    data: summary,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useGetLoginSecuritySummaryQuery();

  // Policy & Settings queries
  const {
    data: policy,
    isLoading: isPolicyLoading,
    refetch: refetchPolicy,
  } = useGetLoginPolicyQuery();
  const [updateLoginPolicy, { isLoading: isSavingPolicy }] = useUpdateLoginPolicyMutation();

  const {
    data: secSettings,
    isLoading: isSettingsLoading,
    refetch: refetchSettings,
  } = useGetSecuritySettingsQuery();
  const [updateSecuritySettings, { isLoading: isSavingSettings }] = useUpdateSecuritySettingsMutation();

  // Recent & Full Activity state
  const {
    data: recentActivity = [],
    isLoading: isRecentLoading,
    refetch: refetchRecent,
  } = useGetRecentLoginActivityQuery();

  const [showAllActivity, setShowAllActivity] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [ipFilter, setIpFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filteredResult, setFilteredResult] = useState<{
    count: number;
    results: LoginActivityRecord[];
  } | null>(null);
  const [filterLoginActivity, { isLoading: isFiltering }] = useFilterLoginActivityMutation();

  const hasActiveFilter = Boolean(statusFilter || ipFilter.trim() || fromDate || toDate);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const {
    data: activityListPage,
    isLoading: isListLoading,
    refetch: refetchList,
  } = useGetLoginActivityListQuery(
    { page, page_size: pageSize },
    { skip: !showAllActivity || Boolean(debouncedSearch) || hasActiveFilter }
  );

  const {
    data: searchPage,
    isLoading: isSearchLoading,
  } = useSearchLoginActivityQuery(
    { search: debouncedSearch, page, page_size: pageSize },
    { skip: !showAllActivity || !debouncedSearch || hasActiveFilter }
  );

  // Policy Editor Modal State
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [policyForm, setPolicyForm] = useState<Partial<LoginPolicyRecord>>({});

  const openPolicyEditor = () => {
    setPolicyForm({
      id: policy?.id,
      Organization_Id: policy?.Organization_Id,
      Min_Password_Length: policy?.Min_Password_Length ?? 10,
      Require_Uppercase: policy?.Require_Uppercase ?? true,
      Require_Lowercase: policy?.Require_Lowercase ?? true,
      Require_Number: policy?.Require_Number ?? true,
      Require_Special_Character: policy?.Require_Special_Character ?? true,
      Password_Expiry_Days: policy?.Password_Expiry_Days ?? 90,
      Max_Login_Attempts: policy?.Max_Login_Attempts ?? 5,
      Account_Lockout_Minutes: policy?.Account_Lockout_Minutes ?? 30,
      Idle_Timeout_Minutes: policy?.Idle_Timeout_Minutes ?? 30,
      Max_Concurrent_Sessions: policy?.Max_Concurrent_Sessions ?? 2,
    });
    setIsPolicyModalOpen(true);
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateLoginPolicy(policyForm).unwrap();
      if (typeof window !== 'undefined' && policyForm.Idle_Timeout_Minutes) {
        localStorage.setItem('idle_timeout_minutes', String(policyForm.Idle_Timeout_Minutes));
        window.dispatchEvent(new Event('idle-policy-updated'));
      }
      toast.success('Login policy updated successfully');
      setIsPolicyModalOpen(false);
      refetchPolicy();
      refetchSummary();
    } catch (err: any) {
      const msg =
        err?.data?.Error ||
        err?.data?.detail ||
        Object.values(err?.data || {}).flat().join(', ') ||
        'Failed to update login policy';
      toast.error(String(msg));
    }
  };

  const handleToggleSetting = async (
    key: keyof Pick<
      SecuritySettingsRecord,
      'Enforce_HTTPS' | 'Remember_Me' | 'Device_Tracking' | 'Login_Notifications'
    >,
    label: string
  ) => {
    if (!secSettings) return;
    const nextValue = !secSettings[key];
    try {
      await updateSecuritySettings({
        id: secSettings.id,
        Organization_Id: secSettings.Organization_Id,
        [key]: nextValue,
      }).unwrap();
      toast.success(`${label} ${nextValue ? 'enabled' : 'disabled'}`);
      refetchSettings();
      refetchSummary();
    } catch (err: any) {
      toast.error(err?.data?.Error || `Failed to update ${label}`);
    }
  };

  const handleApplyFilter = async (targetPage = 1) => {
    try {
      const res = await filterLoginActivity({
        Login_Status: statusFilter || undefined,
        IP_Address: ipFilter.trim() || undefined,
        From_Date: fromDate || undefined,
        To_Date: toDate || undefined,
        page: targetPage,
        page_size: pageSize,
      }).unwrap();
      setFilteredResult({ count: res.count, results: res.results });
      setPage(targetPage);
    } catch (err: any) {
      const msg = err?.data?.Error || Object.values(err?.data || {}).flat().join(', ') || 'Filter failed';
      toast.error(String(msg));
    }
  };

  const handleClearFilters = () => {
    setStatusFilter('');
    setIpFilter('');
    setFromDate('');
    setToDate('');
    setFilteredResult(null);
    setPage(1);
  };

  const policyRows = useMemo(() => {
    const reqs: string[] = [];
    if (policy?.Require_Uppercase) reqs.push('upper');
    if (policy?.Require_Lowercase) reqs.push('lower');
    if (policy?.Require_Number) reqs.push('number');
    if (policy?.Require_Special_Character) reqs.push('special');
    const reqText = reqs.length > 0 ? ` (${reqs.join(', ')})` : '';

    return [
      {
        label: 'Password Policy',
        value: `Min ${policy?.Min_Password_Length ?? 10} characters${reqText}`,
      },
      {
        label: 'Password Expiry',
        value:
          (policy?.Password_Expiry_Days ?? 0) > 0
            ? `Change every ${policy?.Password_Expiry_Days} days`
            : 'No expiry configured',
      },
      {
        label: 'Login Attempt Limit',
        value: `Max ${policy?.Max_Login_Attempts ?? 5} failed attempts`,
      },
      {
        label: 'Account Lockout',
        value: `Lock for ${policy?.Account_Lockout_Minutes ?? 30} minutes after limit`,
      },
      {
        label: 'Idle Session Timeout',
        value: `${policy?.Idle_Timeout_Minutes ?? 30} minutes (auto logout)`,
      },
      {
        label: 'Concurrent Sessions',
        value: `Max ${policy?.Max_Concurrent_Sessions ?? 2} active sessions per user`,
      },
    ];
  }, [policy]);

  const settingsList = useMemo(
    () => [
      {
        key: 'Enforce_HTTPS' as const,
        label: 'Enforce HTTPS (SSL)',
        desc: 'Secure and encrypted access to the application',
        icon: Lock,
        enabled: secSettings?.Enforce_HTTPS ?? true,
      },
      {
        key: 'Remember_Me' as const,
        label: 'Remember Me',
        desc: 'Allow users to stay logged in on trusted devices',
        icon: Monitor,
        enabled: secSettings?.Remember_Me ?? true,
      },
      {
        key: 'Device_Tracking' as const,
        label: 'Device Tracking',
        desc: 'Track and manage user devices and locations',
        icon: Laptop,
        enabled: secSettings?.Device_Tracking ?? true,
      },
      {
        key: 'Login_Notifications' as const,
        label: 'Login Notifications',
        desc: 'Email alert on new device or suspicious login',
        icon: Bell,
        enabled: secSettings?.Login_Notifications ?? true,
      },
    ],
    [secSettings]
  );

  // Determine displayed activity rows
  const displayedActivities: LoginActivityRecord[] = useMemo(() => {
    if (!showAllActivity) return recentActivity;
    if (hasActiveFilter && filteredResult) return filteredResult.results;
    if (debouncedSearch && searchPage) return searchPage.results;
    return activityListPage?.results ?? [];
  }, [showAllActivity, recentActivity, hasActiveFilter, filteredResult, debouncedSearch, searchPage, activityListPage]);

  const totalCount = useMemo(() => {
    if (!showAllActivity) return recentActivity.length;
    if (hasActiveFilter && filteredResult) return filteredResult.count;
    if (debouncedSearch && searchPage) return searchPage.count;
    return activityListPage?.count ?? 0;
  }, [showAllActivity, recentActivity.length, hasActiveFilter, filteredResult, debouncedSearch, searchPage, activityListPage]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const isActivityLoading =
    (!showAllActivity && isRecentLoading) ||
    (showAllActivity && (isListLoading || isSearchLoading || isFiltering));

  const handleRefreshAll = () => {
    refetchDashboard();
    refetchSummary();
    refetchPolicy();
    refetchSettings();
    refetchRecent();
    if (showAllActivity && !hasActiveFilter && !debouncedSearch) {
      refetchList();
    }
    toast.success('Login & Security data refreshed');
  };

  return (
    <UserAccessShell
      activeTab="login-security"
      title="Login & Security"
      description="Manage login controls, password policies, session settings and security configurations."
    >
      {/* KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiTile
          label="Total Users"
          value={isDashboardLoading ? '—' : (dashboard?.Total_Users ?? 0)}
          icon={Users}
          tone="purple"
        />
        <KpiTile
          label="Active Users"
          value={isDashboardLoading ? '—' : (dashboard?.Active_Users ?? 0)}
          icon={CheckCircle2}
          tone="green"
        />
        <KpiTile
          label="Inactive Users"
          value={isDashboardLoading ? '—' : (dashboard?.Inactive_Users ?? 0)}
          icon={UserX}
          tone="rose"
        />
        <KpiTile
          label="Login Attempts"
          value={isDashboardLoading ? '—' : (dashboard?.Login_Attempts ?? 0).toLocaleString()}
          icon={LogIn}
          tone="blue"
        />
        <KpiTile
          label="Successful Logins"
          value={isDashboardLoading ? '—' : (dashboard?.Successful_Logins ?? 0).toLocaleString()}
          subBadge={dashboard ? `(${dashboard.Successful_Login_Percentage ?? 0}%)` : undefined}
          icon={ShieldCheck}
          tone="indigo"
        />
        <KpiTile
          label="Failed Logins"
          value={isDashboardLoading ? '—' : (dashboard?.Failed_Logins ?? 0).toLocaleString()}
          subBadge={dashboard ? `(${dashboard.Failed_Login_Percentage ?? 0}%)` : undefined}
          icon={XCircle}
          tone="rose"
        />
      </div>

      {/* Top Row: Login Policies + Security Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#6222cc]" /> Login Policies
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openPolicyEditor}
              disabled={isPolicyLoading}
              className="h-8 text-xs gap-1"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit Policies
            </Button>
          </div>
          {isPolicyLoading ? (
            <div className="py-8 flex items-center justify-center text-xs text-slate-500 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" /> Loading login policies...
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {policyRows.map((p) => (
                <div key={p.label} className="flex items-center justify-between py-2.5 gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-slate-900 w-44 shrink-0">{p.label}</span>
                    <span className="text-slate-600 truncate">{p.value}</span>
                  </div>
                  <button
                    type="button"
                    onClick={openPolicyEditor}
                    className="text-slate-400 hover:text-[#6222cc] cursor-pointer"
                    title={`Edit ${p.label}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#6222cc]" /> Security Settings
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              className="h-8 text-xs gap-1"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </div>
          {isSettingsLoading ? (
            <div className="py-8 flex items-center justify-center text-xs text-slate-500 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" /> Loading security settings...
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {settingsList.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.key} className="flex items-center justify-between py-3 gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-indigo-50 text-[#6222cc] flex items-center justify-center shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{s.label}</div>
                        <div className="text-[11px] text-slate-500">{s.desc}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isSavingSettings}
                        onClick={() => handleToggleSetting(s.key, s.label)}
                        className={cn(
                          'w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer disabled:opacity-50',
                          s.enabled ? 'bg-[#6222cc]' : 'bg-slate-300'
                        )}
                      >
                        <div
                          className={cn(
                            'h-4 w-4 rounded-full bg-white transition-transform',
                            s.enabled ? 'translate-x-5' : 'translate-x-0'
                          )}
                        />
                      </button>
                      <span className="text-[11px] font-semibold text-slate-700 w-12">
                        {s.enabled ? 'Enabled' : 'Off'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Recent Login Activity + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className={cn(
            'bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3',
            showAllActivity ? 'lg:col-span-12' : 'lg:col-span-8'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#6222cc]" />
              {showAllActivity ? 'All Login Activity' : 'Recent Login Activity'}
            </h2>
            <div className="flex items-center gap-2">
              {showAllActivity && (
                <>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      value={searchInput}
                      onChange={(e) => {
                        setSearchInput(e.target.value);
                        if (hasActiveFilter) setFilteredResult(null);
                      }}
                      placeholder="Search user, IP, device..."
                      className="h-8 pl-8 text-xs w-52"
                    />
                  </div>
                  <Button
                    type="button"
                    variant={showFilters || hasActiveFilter ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setShowFilters((v) => !v)}
                    className={cn(
                      'h-8 text-xs gap-1',
                      (showFilters || hasActiveFilter) && 'bg-[#6222cc] hover:bg-[#531db0]'
                    )}
                  >
                    <Filter className="h-3.5 w-3.5" /> Filter
                  </Button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowAllActivity((v) => !v);
                  setPage(1);
                }}
                className="text-xs font-semibold text-[#6222cc] hover:underline cursor-pointer"
              >
                {showAllActivity ? '← Back to Recent' : 'View All →'}
              </button>
            </div>
          </div>

          {showAllActivity && showFilters && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"
                >
                  <option value="">All</option>
                  <option value="Success">Success</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">IP Address</label>
                <Input
                  value={ipFilter}
                  onChange={(e) => setIpFilter(e.target.value)}
                  placeholder="e.g. 127.0.0.1"
                  className="h-8 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">From Date</label>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">To Date</label>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleApplyFilter(1)}
                  disabled={isFiltering}
                  className="h-8 text-xs bg-[#6222cc] hover:bg-[#531db0] flex-1"
                >
                  Apply
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearFilters}
                  className="h-8 text-xs"
                >
                  Clear
                </Button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-2">Date &amp; Time</th>
                  <th className="py-2.5 px-2">User</th>
                  <th className="py-2.5 px-2">IP Address</th>
                  <th className="py-2.5 px-2">Location</th>
                  <th className="py-2.5 px-2">Device / Browser</th>
                  <th className="py-2.5 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isActivityLoading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-[#6222cc]" /> Loading login activity...
                      </span>
                    </td>
                  </tr>
                ) : displayedActivities.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No login activity records found.
                    </td>
                  </tr>
                ) : (
                  displayedActivities.map((l, idx) => {
                    const isSuccess = (l.Login_Status || '').toLowerCase() === 'success';
                    const displayUser = l.User_Name || l.Login_Identifier || 'Unknown';
                    const initials = l.User_Initials || displayUser.slice(0, 2).toUpperCase();
                    const deviceBrowser = [l.Device, l.Browser].filter(Boolean).join(' / ') || '—';
                    return (
                      <tr key={l.id ?? idx} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                          {formatLoginDate(l.Login_Date)}
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                'h-6 w-6 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0',
                                getToneForRecord(idx, l.Login_Status)
                              )}
                            >
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate">{displayUser}</div>
                              {l.User_Email && (
                                <div className="text-[10px] text-slate-400 truncate">{l.User_Email}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-600">{l.IP_Address || '—'}</td>
                        <td className="py-2.5 px-2 text-slate-600">{l.Location || '—'}</td>
                        <td className="py-2.5 px-2 text-slate-600">{deviceBrowser}</td>
                        <td className="py-2.5 px-2">
                          <span
                            title={l.Failure_Reason || undefined}
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                              isSuccess ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                            )}
                          >
                            {isSuccess ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                            {l.Login_Status || 'Unknown'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {showAllActivity && totalCount > pageSize && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Total: <strong className="text-slate-900">{totalCount}</strong> records (Page {page} of {totalPages})
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => {
                    const next = page - 1;
                    if (hasActiveFilter) handleApplyFilter(next);
                    else setPage(next);
                  }}
                  className="h-7 px-2"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => {
                    const next = page + 1;
                    if (hasActiveFilter) handleApplyFilter(next);
                    else setPage(next);
                  }}
                  className="h-7 px-2"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>

        <div
          className={cn(
            'bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3',
            showAllActivity ? 'lg:col-span-12' : 'lg:col-span-4'
          )}
        >
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#6222cc]" /> Login Security Summary
          </h2>
          <div className={cn('grid gap-3', showAllActivity ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2')}>
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Security Score
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {isSummaryLoading ? '—' : `${summary?.Security_Score ?? 0}%`}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-100">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <KeyRound className="h-4 w-4 text-purple-600" /> Policy Compliance
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {isSummaryLoading ? '—' : `${summary?.Policy_Compliance ?? 0}%`}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-100">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Laptop className="h-4 w-4 text-sky-600" /> Active Devices
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {isSummaryLoading ? '—' : (summary?.Active_Devices ?? 0)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <AlertTriangle className="h-4 w-4 text-amber-600" /> Accounts Locked
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {isSummaryLoading ? '—' : (summary?.Accounts_Locked ?? 0)}
              </div>
            </div>
          </div>
          {summary && (
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
              <span>Unique Users (30d): <strong className="text-slate-700">{summary.Unique_Logged_In_Users}</strong></span>
              <span>Unique IPs (30d): <strong className="text-slate-700">{summary.Unique_IP_Addresses}</strong></span>
            </div>
          )}
        </div>
      </div>

      {/* Edit Login Policy Modal */}
      {isPolicyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#6222cc]" />
                <h3 className="text-sm font-bold text-slate-900">Edit Login Policies</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPolicyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSavePolicy} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Min Password Length</label>
                  <Input
                    type="number"
                    min={8}
                    value={policyForm.Min_Password_Length ?? 10}
                    onChange={(e) =>
                      setPolicyForm((p) => ({ ...p, Min_Password_Length: Number(e.target.value) }))
                    }
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Password Expiry (Days)</label>
                  <Input
                    type="number"
                    min={0}
                    value={policyForm.Password_Expiry_Days ?? 90}
                    onChange={(e) =>
                      setPolicyForm((p) => ({ ...p, Password_Expiry_Days: Number(e.target.value) }))
                    }
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Max Failed Attempts</label>
                  <Input
                    type="number"
                    min={1}
                    value={policyForm.Max_Login_Attempts ?? 5}
                    onChange={(e) =>
                      setPolicyForm((p) => ({ ...p, Max_Login_Attempts: Number(e.target.value) }))
                    }
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Lockout Duration (Min)</label>
                  <Input
                    type="number"
                    min={1}
                    value={policyForm.Account_Lockout_Minutes ?? 30}
                    onChange={(e) =>
                      setPolicyForm((p) => ({ ...p, Account_Lockout_Minutes: Number(e.target.value) }))
                    }
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Idle Timeout (Min)</label>
                  <Input
                    type="number"
                    min={1}
                    value={policyForm.Idle_Timeout_Minutes ?? 30}
                    onChange={(e) =>
                      setPolicyForm((p) => ({ ...p, Idle_Timeout_Minutes: Number(e.target.value) }))
                    }
                    className="h-8 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Max Concurrent Sessions</label>
                  <Input
                    type="number"
                    min={1}
                    value={policyForm.Max_Concurrent_Sessions ?? 2}
                    onChange={(e) =>
                      setPolicyForm((p) => ({ ...p, Max_Concurrent_Sessions: Number(e.target.value) }))
                    }
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="font-semibold text-slate-700 mb-2">Password Complexity Rules</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'Require_Uppercase' as const, label: 'Require Uppercase (A-Z)' },
                    { key: 'Require_Lowercase' as const, label: 'Require Lowercase (a-z)' },
                    { key: 'Require_Number' as const, label: 'Require Number (0-9)' },
                    { key: 'Require_Special_Character' as const, label: 'Require Special Char' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2 cursor-pointer text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(policyForm[item.key])}
                        onChange={(e) =>
                          setPolicyForm((p) => ({ ...p, [item.key]: e.target.checked }))
                        }
                        className="rounded border-slate-300 accent-[#6222cc]"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsPolicyModalOpen(false)}
                  className="h-8 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingPolicy}
                  className="h-8 text-xs bg-[#6222cc] hover:bg-[#531db0] gap-1"
                >
                  {isSavingPolicy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save Policies
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </UserAccessShell>
  );
}
