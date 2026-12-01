'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  PauseCircle,
  PlayCircle,
  CheckCircle2,
  Clock,
  RotateCcw,
  Users,
  Search,
  Filter,
  Eye,
  MoreVertical,
  Plus,
  Building2,
  GraduationCap,
  Laptop,
  ShoppingCart,
  Calendar,
  Layers,
  AlertTriangle,
  RefreshCw,
  Hourglass,
  History,
  Check,
  X,
  FileText,
  ShieldAlert,
  ArrowRight,
  Download,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { INITIAL_SUSPENSION_TENANTS, SuspensionTenantRecord } from './tenantData';
import {
  useGetTenantSuspensionsQuery,
  useToggleTenantSuspensionMutation,
} from '@/service/api/superAdminService';

export function TenantSuspensionScreen() {
  const { data: apiSuspensions, refetch: refetchSuspensions } = useGetTenantSuspensionsQuery({});
  const [toggleSuspensionApi] = useToggleTenantSuspensionMutation();

  const [tenants, setTenants] = useState<SuspensionTenantRecord[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');

  React.useEffect(() => {
    if (apiSuspensions?.data && Array.isArray(apiSuspensions.data)) {
      const mapped: SuspensionTenantRecord[] = apiSuspensions.data.map((item: any, idx: number) => ({
        id: String(item.id || `susp-${idx + 1}`),
        tenantId: `CUST-${item.tenant_name?.slice(0, 3).toUpperCase() || 'TEN'}-${idx + 1}`,
        name: item.tenant_name,
        product: 'Education',
        productIcon: 'education' as const,
        plan: 'Standard',
        status: (item.status === 'Active' ? 'Active' : 'Suspended') as any,
        suspendedOn: item.suspended_on || '—',
        registeredDate: item.created_at ? new Date(item.created_at).toLocaleDateString('en-GB') : '—',
        activatedDate: item.reactivated_on || '—',
        suspensionReason: item.suspension_reason || '',
      }));
      setTenants(mapped);
      if (mapped.length > 0) {
        setSelectedTenantId((prev) => prev || mapped[0].id);
      }
    }
  }, [apiSuspensions]);
  const [subTab, setSubTab] = useState<'list' | 'suspension-requests' | 'reactivation-requests' | 'history'>('list');

  // Filters for Tenant Directory
  const [searchTerm, setSearchTerm] = useState('');
  const [productFilter, setProductFilter] = useState('All Products');
  const [statusFilter, setStatusFilter] = useState('All Status');

  // Filters for Requests & History
  const [requestSearch, setRequestSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilterType, setHistoryFilterType] = useState('All Events');

  // Modal states
  const [detailModalItem, setDetailModalItem] = useState<any>(null);
  const [proofModalItem, setProofModalItem] = useState<ReactivationRequestItem | null>(null);

  // Form states for manual suspend / reactivate
  const [suspendReason, setSuspendReason] = useState('Non-payment of subscription');
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [suspendDuration, setSuspendDuration] = useState<'until' | 'fixed'>('until');
  const [suspendRemarks, setSuspendRemarks] = useState('');

  const [reactivationType, setReactivationType] = useState('Immediate Reactivation');
  const [reactivationPlan, setReactivationPlan] = useState('Standard (Current)');
  const [reactivationRemarks, setReactivationRemarks] = useState('');

  const selectedTenant = tenants.find((t) => t.id === selectedTenantId) || tenants[0];

  const handleSuspend = async () => {
    if (!selectedTenant) {
      toast.error('Please select a tenant to suspend.');
      return;
    }
    try {
      await toggleSuspensionApi({
        tenant_name: selectedTenant.name,
        status: 'Suspended',
        reason: suspendReason,
      }).unwrap();
      refetchSuspensions();
    } catch (e) {
      console.warn('API suspension fallback:', e);
    }
    setTenants((prev) =>
      prev.map((t) =>
        t.id === selectedTenant.id
          ? {
            ...t,
            status: 'Suspended' as const,
            suspendedOn: new Date().toLocaleDateString('en-GB'),
            suspensionReason: suspendReason,
          }
          : t
      )
    );
    toast.error(`Tenant ${selectedTenant.name} has been suspended.`);
  };

  const handleReactivate = async () => {
    if (!selectedTenant) {
      toast.error('Please select a tenant to reactivate.');
      return;
    }
    try {
      await toggleSuspensionApi({
        tenant_name: selectedTenant.name,
        status: 'Active',
      }).unwrap();
      refetchSuspensions();
    } catch (e) {
      console.warn('API reactivation fallback:', e);
    }
    setTenants((prev) =>
      prev.map((t) =>
        t.name === targetName
          ? {
            ...t,
            status: 'Active' as const,
            suspendedOn: '—',
            suspensionReason: undefined,
          }
          : t
      )
    );
    toast.success(`Tenant ${targetName} has been successfully reactivated!`);
  };

  // Approve a pending suspension request
  const handleApproveSuspensionRequest = (req: SuspensionRequestItem) => {
    setSuspensionRequests((prev) => prev.filter((r) => r.id !== req.id));
    // Add to history
    setHistoryList((prev) => [
      {
        id: `hist-${Date.now()}`,
        dateTime: 'Just now',
        tenantName: req.tenantName,
        product: req.product,
        productIcon: req.productIcon,
        eventType: 'Suspension',
        reason: req.reason,
        initiatedBy: req.requestedBy,
        approvedBy: 'SuperAdmin (N. R. Patnaik)',
        downtime: 'Ongoing',
        status: 'Enforced',
      },
      ...prev,
    ]);
    toast.error(`Suspension approved for ${req.tenantName}`);
  };

  const handleRejectSuspensionRequest = (id: string, name: string) => {
    setSuspensionRequests((prev) => prev.filter((r) => r.id !== id));
    toast.info(`Suspension request rejected for ${name}`);
  };

  // Approve a pending reactivation request
  const handleApproveReactivationRequest = (req: ReactivationRequestItem) => {
    setReactivationRequests((prev) => prev.filter((r) => r.id !== req.id));
    handleReactivateTenant(req.tenantName);
    // Add to history
    setHistoryList((prev) => [
      {
        id: `hist-${Date.now()}`,
        dateTime: 'Just now',
        tenantName: req.tenantName,
        product: req.product,
        productIcon: req.productIcon,
        eventType: 'Reactivation',
        reason: `Clearance: ${req.clearanceRef}`,
        initiatedBy: req.requestedBy,
        approvedBy: 'SuperAdmin (N. R. Patnaik)',
        downtime: 'Restored',
        status: 'Resolved',
      },
      ...prev,
    ]);
  };

  const handleRejectReactivationRequest = (id: string, name: string) => {
    setReactivationRequests((prev) => prev.filter((r) => r.id !== id));
    toast.info(`Reactivation request rejected for ${name}`);
  };

  // Filtered lists
  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      const matchesSearch =
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.tenantId.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'All Status' || t.status === statusFilter;
      const matchesProduct = productFilter === 'All Products' || t.product === productFilter;
      return matchesSearch && matchesStatus && matchesProduct;
    });
  }, [tenants, searchTerm, statusFilter, productFilter]);

  const filteredSuspensionRequests = useMemo(() => {
    return suspensionRequests.filter((r) => {
      return (
        r.tenantName.toLowerCase().includes(requestSearch.toLowerCase()) ||
        r.requestId.toLowerCase().includes(requestSearch.toLowerCase()) ||
        r.reason.toLowerCase().includes(requestSearch.toLowerCase())
      );
    });
  }, [suspensionRequests, requestSearch]);

  const filteredHistory = useMemo(() => {
    return historyList.filter((h) => {
      const matchesSearch =
        h.tenantName.toLowerCase().includes(historySearch.toLowerCase()) ||
        h.reason.toLowerCase().includes(historySearch.toLowerCase());
      const matchesType =
        historyFilterType === 'All Events' ||
        (historyFilterType === 'Suspensions' && h.eventType === 'Suspension') ||
        (historyFilterType === 'Reactivations' && h.eventType === 'Reactivation');
      return matchesSearch && matchesType;
    });
  }, [historyList, historySearch, historyFilterType]);

  const renderProductIcon = (icon: string) => {
    switch (icon) {
      case 'education':
        return <GraduationCap className="h-4 w-4 text-[#6366f1]" />;
      case 'it':
        return <Laptop className="h-4 w-4 text-[#6366f1]" />;
      case 'retail':
        return <ShoppingCart className="h-4 w-4 text-[#6366f1]" />;
      case 'real-estate':
        return <Building2 className="h-4 w-4 text-[#6366f1]" />;
      default:
        return <Users className="h-4 w-4 text-[#6366f1]" />;
    }
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-10">
      {/* Header Bar matching Image 3 */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-xl shadow-xs">
          <PauseCircle className="h-7 w-7 text-indigo-600" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Tenant Suspension & Reactivation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Temporarily suspend tenant access, manage reasons, and reactivate with full control
          </p>
        </div>
      </div>

      {/* Top 4 KPI Metric Cards matching Image 3 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Metric 1: Active Tenants */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <CheckCircle2 className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Active Tenants</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5">274</div>
          </div>
        </div>

        {/* Metric 2: Suspended Tenants */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shrink-0">
            <PauseCircle className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Suspended Tenants</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5">4</div>
          </div>
        </div>

        {/* Metric 3: Reactivation Requests */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#6366f1] rounded-xl shrink-0">
            <RotateCcw className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Reactivation Requests</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{reactivationRequests.length}</div>
          </div>
        </div>

        {/* Metric 4: Pending Suspensions */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl shrink-0">
            <Hourglass className="h-5 w-5 stroke-[2.2]" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500">Pending Suspensions</span>
            <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{suspensionRequests.length}</div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          3. SUB-NAVIGATION TABS BAR
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { key: 'list', label: 'Tenant Directory', icon: Building2 },
          {
            key: 'suspension-requests',
            label: `Suspension Requests (${suspensionRequests.length})`,
            icon: Hourglass,
          },
          {
            key: 'reactivation-requests',
            label: `Reactivation Requests (${reactivationRequests.length})`,
            icon: RefreshCw,
          },
          { key: 'history', label: 'Suspension History', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={cn(
                'px-4 py-2 text-xs md:text-sm font-semibold rounded-xl flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap',
                isActive
                  ? 'bg-[#6366f1] text-white shadow-xs font-bold'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs'
              )}
            >
              <Icon className={cn('h-4 w-4', isActive ? 'text-white' : 'text-[#6366f1]')} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 1: TENANT DIRECTORY (MANUAL CONTROL VIEW)
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200/90 rounded-2xl p-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              {/* Search Box */}
              <div className="relative min-w-[240px] flex-1 max-w-sm">
                <Search className="h-4 w-4 text-slate-400 absolute left-2.5 top-2.5" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by tenant name or code..."
                  className="pl-8 h-9 text-xs focus-visible:ring-1 focus-visible:ring-[#6366f1]"
                />
              </div>

              {/* Product Filter */}
              <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50/50">
                <span className="text-slate-500 font-medium">Product</span>
                <select
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                  className="bg-transparent font-semibold text-slate-800 border-none outline-none cursor-pointer text-xs"
                >
                  <option value="All Products">All Products</option>
                  <option value="Education">Education</option>
                  <option value="IT">IT</option>
                  <option value="Retail">Retail</option>
                  <option value="Real Estate">Real Estate</option>
                  <option value="People">People (HRMS)</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50/50">
                <span className="text-slate-400 font-medium">Status</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent font-semibold text-slate-800 border-none outline-hidden cursor-pointer"
                >
                  <option value="All Status">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>

              {/* Plan Filter */}
              <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50/50">
                <span className="text-slate-400 font-medium">Plan</span>
                <select
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value)}
                  className="bg-transparent font-semibold text-slate-800 border-none outline-hidden cursor-pointer"
                >
                  <option value="All Plans">All Plans</option>
                  <option value="Standard">Standard</option>
                  <option value="Professional">Professional</option>
                </select>
              </div>
            </div>

            {/* Suspend Tenant Button */}
            <Button
              type="button"
              onClick={() => toast.info('Select a tenant from the table to suspend.')}
              className="bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold h-9 px-3.5 flex items-center gap-1.5 shrink-0 shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>Suspend Tenant</span>
            </Button>
          </div>

          <div className="border border-slate-200/90 rounded-xl overflow-hidden bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                  <th className="py-2.5 px-3 w-8 text-center font-bold text-slate-900">#</th>
                  <th className="py-2.5 px-3 font-bold text-slate-900">Tenant Name</th>
                  <th className="py-2.5 px-3 font-bold text-slate-900">Product</th>
                  <th className="py-2.5 px-3 font-bold text-slate-900">Plan</th>
                  <th className="py-2.5 px-3 text-center font-bold text-slate-900">Status</th>
                  <th className="py-2.5 px-3 text-center font-bold text-slate-900">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredTenants.map((t, idx) => (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedTenantId(t.id)}
                    className={cn(
                      'hover:bg-slate-50/80 transition-colors cursor-pointer',
                      selectedTenantId === t.id ? 'bg-purple-50/50' : ''
                    )}
                  >
                    <td className="py-2.5 px-3 text-center text-slate-500 font-semibold text-[11px]">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      <div>
                        <span>{t.name}</span>
                        <span className="block text-[10px] text-slate-400 font-mono font-normal">
                          {t.tenantId}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#ede9fe] text-[#6d28d9]">
                        {renderProductIcon(t.productIcon)}
                        <span>{t.product}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 font-medium">{t.plan}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={cn(
                          'inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold',
                          t.status === 'Active'
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#fef3c7] text-[#b45309]'
                        )}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTenantId(t.id);
                        }}
                        className="p-1 rounded-md text-[#6366f1] hover:bg-purple-50 transition-colors"
                        title="Select Tenant"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Details Panel (4 Cols) */}
      <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Building2 className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Selected Tenant – {selectedTenant?.name || 'None'}
          </h3>
        </div>

        {selectedTenant ? (
          <>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-500 font-medium">Tenant ID</span>
                <span className="font-bold text-slate-900">{selectedTenant.tenantId}</span>
              </div>

              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-500 font-medium">Product</span>
                <span className="font-semibold text-slate-800">Pegatto {selectedTenant.product}</span>
              </div>

              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-500 font-medium">Plan</span>
                <span className="font-semibold text-slate-800">{selectedTenant.plan}</span>
              </div>

              <div className="flex justify-between items-center py-0.5">
                <span className="text-slate-500 font-medium">Current Status</span>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[11px] font-bold border',
                    selectedTenant.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  )}
                >
                  {selectedTenant.status}
                </span>
              </div>
            </div>

            {/* Lifecycle Timeline */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5 mb-2.5 text-xs font-bold text-slate-900">
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
                <span>Lifecycle Timeline</span>
              </div>

              <div className="space-y-3 pl-1 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </div>
                    <span className="font-medium text-slate-700">Registered</span>
                  </div>
                  <span className="text-slate-500 text-[11px]">{selectedTenant.registeredDate}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </div>
                    <span className="font-medium text-slate-700">Activated</span>
                  </div>
                  <span className="text-slate-500 text-[11px]">{selectedTenant.activatedDate}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-[10px]">
                      ||
                    </div>
                    <span className="font-medium text-slate-700">Suspended</span>
                  </div>
                  <span className="text-slate-500 text-[11px]">
                    {selectedTenant.suspendedOn} ({selectedTenant.suspensionReason || 'Non-payment'})
                  </span>
                </div>

                <div className="flex items-center justify-between opacity-50">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full border-2 border-slate-300" />
                    <span className="font-medium text-slate-600">Reactivation</span>
                  </div>
                  <span className="text-slate-400 text-[11px]">—</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="py-8 text-center text-slate-400 text-xs font-medium">
            Select a tenant from the list to view details.
          </div>
        )}
      </div>
    </div>

      {/* Bottom Two Cards: Suspend Tenant & Reactivate Tenant */ }
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {/* Card 1: Suspend Tenant */}
    <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-3.5">
      <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
        <PauseCircle className="h-4 w-4 text-indigo-600" />
        <h3 className="text-sm font-bold text-slate-900">Suspend Tenant</h3>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Reason for Suspension <span className="text-red-500">*</span>
        </label>
        <select
          value={suspendReason}
          onChange={(e) => setSuspendReason(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium outline-hidden"
        >
          <option value="Non-payment of subscription">Non-payment of subscription</option>
          <option value="Terms of Service Violation">Terms of Service Violation</option>
          <option value="Tenant Requested Pause">Tenant Requested Pause</option>
          <option value="Security Audit Pending">Security Audit Pending</option>
        </select>
      </div>

      <div className="relative min-w-[260px]">
        <Search className="h-4 w-4 text-slate-400 absolute left-2.5 top-2.5" />
        <Input
          value={requestSearch}
          onChange={(e) => setRequestSearch(e.target.value)}
          placeholder="Search by tenant name or reason..."
          className="pl-8 h-9 text-xs focus-visible:ring-1 focus-visible:ring-[#6366f1]"
        />
      </div>
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
        Suspend Access For
      </label>
      <div className="space-y-1.5 text-xs text-slate-700 font-medium">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="suspDuration"
            checked={suspendDuration === 'until'}
            onChange={() => setSuspendDuration('until')}
            className="accent-indigo-600"
          />
          <span>Until Reactivation</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="suspDuration"
            checked={suspendDuration === 'fixed'}
            onChange={() => setSuspendDuration('fixed')}
            className="accent-indigo-600"
          />
          <span>For a Fixed Period</span>
        </label>

        {suspendDuration === 'fixed' && (
          <div className="pl-5 pt-1">
            <Input type="date" className="h-8 text-xs" />
          </div>
        )}
      </div>
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        Remarks (Optional)
      </label>
      <textarea
        rows={2}
        value={suspendRemarks}
        onChange={(e) => setSuspendRemarks(e.target.value)}
        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 outline-hidden resize-none"
      />
    </div>

    <div className="flex items-center justify-end gap-2 pt-1">
      <Button
        type="button"
        variant="outline"
        onClick={() => toast.info('Cancelled suspension')}
        className="text-xs font-semibold h-8 border-slate-300"
      >
        Cancel
      </Button>
      <Button
        type="button"
        onClick={handleSuspend}
        className="bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold h-8 shadow-xs"
      >
        Suspend Tenant
      </Button>
    </div>
  </div>

  {/* Card 2: Reactivate Tenant */ }
  <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-3.5">
    <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
      <RefreshCw className="h-4 w-4 text-indigo-600" />
      <h3 className="text-sm font-bold text-slate-900">Reactivate Tenant</h3>
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        Reactivation Type <span className="text-red-500">*</span>
      </label>
      <select
        value={reactivationType}
        onChange={(e) => setReactivationType(e.target.value)}
        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium outline-hidden"
      >
        <option value="Immediate Reactivation">Immediate Reactivation</option>
        <option value="Scheduled Reactivation">Scheduled Reactivation</option>
      </select>
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        New Plan (Optional)
      </label>
      <select
        value={reactivationPlan}
        onChange={(e) => setReactivationPlan(e.target.value)}
        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium outline-hidden"
      >
        <option value="Standard (Current)">Standard (Current)</option>
        <option value="Professional Upgrade">Professional Upgrade</option>
        <option value="Enterprise Upgrade">Enterprise Upgrade</option>
      </select>
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">
        Remarks (Optional)
      </label>
      <textarea
        rows={4}
        value={reactivationRemarks}
        onChange={(e) => setReactivationRemarks(e.target.value)}
        className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 outline-hidden resize-none"
      />
    </div>

    <div className="flex items-center justify-end gap-2 pt-1">
      <Button
        type="button"
        variant="outline"
        onClick={() => toast.info('Cancelled reactivation')}
        className="text-xs font-semibold h-8 border-slate-300"
      >
        Cancel
      </Button>
      <Button
        type="button"
        onClick={handleReactivate}
        className="bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold h-8 shadow-xs"
      >
        Reactivate Tenant
      </Button>
    </div>
  </div>
      </div >
    </div >
  );
}
