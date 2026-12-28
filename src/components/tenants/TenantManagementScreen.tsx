'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Users,
  Settings,
  Database,
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Search,
  Filter,
  Eye,
  Check,
  X,
  Clock,
  ArrowRight,
  Sparkles,
  Rocket,
  Globe,
  Upload,
  Download,
  Trash2,
  RotateCcw,
  RefreshCw,
  Edit2,
  MoreVertical,
  GraduationCap,
  Laptop,
  ShoppingCart,
  Calendar,
  Layers,
  Shield,
  Hourglass,
  Pause,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Mail,
  Phone,
  User,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  INITIAL_PENDING_TENANTS,
  INITIAL_TENANTS_LIFECYCLE,
  INITIAL_EXPORT_HISTORY,
  PendingTenant,
  TenantRecord,
  ExportHistoryRecord,
} from './tenantData';
import { TenantRetentionPolicyScreen } from './TenantRetentionPolicyScreen';
import {
  useGetTenantApplicationsQuery,
  useCreateTenantApplicationMutation,
  useUpdateTenantApplicationMutation,
  useReviewTenantApplicationMutation,
  useGetTenantOnboardingListQuery,
  useAdvanceTenantOnboardingMutation,
  useGetTenantLifecycleListQuery,
  useGetTenantExportDeletionJobsQuery,
  useCreateTenantExportDeletionJobMutation,
  useUpdateTenantExportDeletionJobMutation,
  useDeleteTenantExportDeletionJobMutation,
  useGetTenantDashboardSummaryQuery,
  useGetProductDropdownQuery,
  useGetPlanListQuery,
  useGetProductSqlBackupsQuery,
  useUploadProductSqlBackupMutation,
  useDeleteProductSqlBackupMutation,
} from '@/service/api/superAdminService';
import { BASE_URL, getTenantName } from '@/service/apiClient';

export interface TenantManagementScreenProps {
  initialTab?: 'registration' | 'onboarding' | 'lifecycle' | 'export-deletion' | 'settings';
  initialSubTab?: string;
}

export function TenantManagementScreen({ initialTab = 'onboarding', initialSubTab }: TenantManagementScreenProps) {
  const router = useRouter();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<
    'registration' | 'onboarding' | 'lifecycle' | 'export-deletion' | 'settings'
  >(initialTab);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleTabClick = (key: 'registration' | 'onboarding' | 'lifecycle' | 'export-deletion' | 'settings') => {
    setActiveTab(key);
    const routeMap: Record<string, string> = {
      registration: '/tenant-management/registration',
      onboarding: '/tenant-management/onboarding',
      lifecycle: '/tenant-management/all',
      'export-deletion': '/tenant-management/export-deletion',
      settings: '/tenant-management/all',
    };
    router.push(routeMap[key] || '/tenant-management/onboarding');
  };

  // API Integration Hooks
  const { data: apiApps, refetch: refetchApps } = useGetTenantApplicationsQuery({});
  const [createApplicationApi, { isLoading: isCreatingApp }] = useCreateTenantApplicationMutation();
  const [updateApplicationApi, { isLoading: isUpdatingApp }] = useUpdateTenantApplicationMutation();
  const [reviewApplicationApi] = useReviewTenantApplicationMutation();
  const { data: apiProducts } = useGetProductDropdownQuery();
  const { data: apiPlansRes } = useGetPlanListQuery({});
  const dynamicPlanOptions = React.useMemo(() => {
    const raw = Array.isArray(apiPlansRes)
      ? apiPlansRes
      : ((apiPlansRes as any)?.results || (apiPlansRes as any)?.data || []);
    const names = Array.from(
      new Set(
        raw
          .filter((p: any) => p && p.Is_Active !== false && p.Status !== 'Inactive')
          .map((p: any) => String(p.Plan_Name || p.plan_name || p.name || '').trim())
          .filter(Boolean)
      )
    ) as string[];
    return names;
  }, [apiPlansRes]);
  const { data: apiProductSqlBackups, refetch: refetchSqlBackups } = useGetProductSqlBackupsQuery();
  const [uploadProductSqlApi, { isLoading: isUploadingProductSql }] = useUploadProductSqlBackupMutation();
  const [deleteProductSqlApi] = useDeleteProductSqlBackupMutation();
  const { data: apiOnboarding, refetch: refetchOnboarding } = useGetTenantOnboardingListQuery({});
  const { data: apiTenants } = useGetTenantLifecycleListQuery({});
  const { data: apiExports, refetch: refetchExports } = useGetTenantExportDeletionJobsQuery({});
  const { data: apiSummary } = useGetTenantDashboardSummaryQuery();
  const [createExportJobApi, { isLoading: isCreatingExportJob }] = useCreateTenantExportDeletionJobMutation();
  const [updateExportJobApi] = useUpdateTenantExportDeletionJobMutation();
  const [deleteExportJobApi] = useDeleteTenantExportDeletionJobMutation();

  // Shared Data States - Dynamic and initialized empty
  const [pendingTenants, setPendingTenants] = useState<PendingTenant[]>([]);
  const [selectedPendingTenantId, setSelectedPendingTenantId] = useState<string>('');
  const [tenantsLifecycle, setTenantsLifecycle] = useState<TenantRecord[]>([]);
  const [exportHistory, setExportHistory] = useState<ExportHistoryRecord[]>([]);

  // Step-by-Step Onboarding Pipeline States
  const [advanceOnboardingApi, { isLoading: isAdvancingOnboarding }] = useAdvanceTenantOnboardingMutation();
  const [selectedOnboardingId, setSelectedOnboardingId] = useState<number | string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('pegatto_selected_onboarding_id') || '';
    }
    return '';
  });
  const [subdomainInput, setSubdomainInput] = useState('');
  const [customDomainInput, setCustomDomainInput] = useState('');
  const [godaddyIpInput, setGodaddyIpInput] = useState('69.30.247.77');
  const [godaddyPortInput, setGodaddyPortInput] = useState('3000');
  const [godaddyProductType, setGodaddyProductType] = useState<'DEFAULT' | 'HR' | 'QINTRA'>('DEFAULT');
  const [dbNameInput, setDbNameInput] = useState('');
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminUsernameInput, setAdminUsernameInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [migrationSqlFile, setMigrationSqlFile] = useState<File | null>(null);
  const [liveMigrationJob, setLiveMigrationJob] = useState<any>(null);
  const migrationLogRef = React.useRef<HTMLDivElement | null>(null);
  const [isSqlBackupModalOpen, setIsSqlBackupModalOpen] = useState(false);
  const [sqlBackupProductName, setSqlBackupProductName] = useState('CRM education');
  const [sqlBackupFile, setSqlBackupFile] = useState<File | null>(null);
  const [searchOnboarding, setSearchOnboarding] = useState('');

  const productSqlBackups = Array.isArray(apiProductSqlBackups?.data) ? apiProductSqlBackups.data : [];

  const openSqlBackupModal = (preferredProduct?: string) => {
    const firstProd = preferredProduct || productSqlBackups[0]?.product_name || 'CRM education';
    setSqlBackupProductName(firstProd);
    setSqlBackupFile(null);
    setIsSqlBackupModalOpen(true);
  };

  const handleUploadProductSql = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sqlBackupFile) {
      toast.error('Please select a .sql backup file');
      return;
    }
    const fd = new FormData();
    fd.append('product_name', sqlBackupProductName);
    fd.append('sql_file', sqlBackupFile);
    try {
      const res = await uploadProductSqlApi(fd).unwrap();
      toast.success(res?.message || `SQL backup saved for ${sqlBackupProductName}`);
      setSqlBackupFile(null);
      refetchSqlBackups();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to upload SQL backup');
    }
  };

  const handleDeleteProductSql = async (prodName: string) => {
    try {
      await deleteProductSqlApi({ product_name: prodName }).unwrap();
      toast.success(`Removed SQL backup for ${prodName}`);
      refetchSqlBackups();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to remove SQL backup');
    }
  };

  const onboardingList = Array.isArray(apiOnboarding?.data) ? apiOnboarding.data : [];
  const selectedOnboarding =
    onboardingList.find((p: any) => String(p.id) === String(selectedOnboardingId)) ||
    onboardingList[0] ||
    null;

  const resolveProductServerIp = (productName: string): string => {
    const lower = String(productName || '').toLowerCase();
    if (lower.includes('hrm') || lower.includes('people')) return '69.197.176.205';
    if (lower.includes('bolt') || lower === 'mm') return '209.209.40.238';
    if (lower.includes('qintra') || lower.includes('quality') || lower.includes('qualiy')) return '163.123.181.180';
    return '69.30.247.77';
  };

  const step1Ref = React.useRef<HTMLDivElement | null>(null);
  const step2Ref = React.useRef<HTMLDivElement | null>(null);
  const step3Ref = React.useRef<HTMLDivElement | null>(null);
  const step4Ref = React.useRef<HTMLDivElement | null>(null);
  const step5Ref = React.useRef<HTMLDivElement | null>(null);
  const isSyncingDraftRef = React.useRef(false);

  const activeStepNumber: 1 | 2 | 3 | 4 | 5 | 'done' = React.useMemo(() => {
    if (!selectedOnboarding) return 1;
    const cl = selectedOnboarding.checklist_data || {};
    if (!cl.subdomain_created) return 1;
    if (!cl.database_created) return 2;
    if (!cl.migrations_completed) return 3;
    if (!cl.credentials_created) return 4;
    if (selectedOnboarding.provisioning_status !== 'Activated') return 5;
    return 'done';
  }, [selectedOnboarding]);

  const scrollToActiveStep = (step: 1 | 2 | 3 | 4 | 5 | 'done' = activeStepNumber) => {
    const map: Record<number, React.RefObject<HTMLDivElement | null>> = {
      1: step1Ref,
      2: step2Ref,
      3: step3Ref,
      4: step4Ref,
      5: step5Ref,
    };
    const targetRef = typeof step === 'number' ? map[step] : step5Ref;
    targetRef?.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const syncOnboardingInputs = (item: any) => {
    isSyncingDraftRef.current = true;
    let draft: any = {};
    if (typeof window !== 'undefined' && item?.id) {
      try {
        const raw = localStorage.getItem(`pegatto_onboarding_draft_${item.id}`);
        if (raw) draft = JSON.parse(raw) || {};
      } catch { }
    }

    const prodUpper = String(item.product_name || '').toUpperCase();
    const inferredType: 'DEFAULT' | 'HR' | 'QINTRA' =
      prodUpper.includes('QINTRA') || prodUpper.includes('QUALI')
        ? 'QINTRA'
        : prodUpper.includes('HR') || prodUpper.includes('PEOPLE')
          ? 'HR'
          : 'DEFAULT';
    const inferredIp = resolveProductServerIp(item.product_name || '');

    setSubdomainInput(
      draft.subdomainInput ??
      (item.subdomain ||
        item.tenant_name?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
        '')
    );
    setCustomDomainInput(draft.customDomainInput ?? (item.custom_domain || ''));
    setGodaddyIpInput(draft.godaddyIpInput ?? (item.checklist_data?.godaddy_ip || inferredIp));
    setGodaddyPortInput(draft.godaddyPortInput ?? String(item.checklist_data?.godaddy_port || '3000'));
    setGodaddyProductType(draft.godaddyProductType ?? inferredType);
    setDbNameInput(
      draft.dbNameInput ??
      (item.database_name ||
        `tenant_${item.tenant_name?.toLowerCase().replace(/[^a-z0-9]/g, '_')}` ||
        '')
    );
    setAdminEmailInput(draft.adminEmailInput ?? (item.admin_email || ''));
    setAdminUsernameInput(
      draft.adminUsernameInput ??
      (item.admin_username ||
        `admin_${item.subdomain || 'tenant'}`)
    );
    setMigrationSqlFile(null);
    setTimeout(() => {
      isSyncingDraftRef.current = false;
    }, 0);
  };

  React.useEffect(() => {
    if (selectedOnboarding) {
      if (String(selectedOnboardingId) !== String(selectedOnboarding.id)) {
        setSelectedOnboardingId(selectedOnboarding.id);
      }
      if (typeof window !== 'undefined') {
        localStorage.setItem('pegatto_selected_onboarding_id', String(selectedOnboarding.id));
      }
      syncOnboardingInputs(selectedOnboarding);
    }
  }, [selectedOnboarding?.id, selectedOnboarding?.updated_at]);

  React.useEffect(() => {
    if (!selectedOnboarding?.id || isSyncingDraftRef.current || typeof window === 'undefined') return;
    const draftPayload = {
      subdomainInput,
      customDomainInput,
      godaddyIpInput,
      godaddyPortInput,
      godaddyProductType,
      dbNameInput,
      adminEmailInput,
      adminUsernameInput,
    };
    try {
      localStorage.setItem(`pegatto_onboarding_draft_${selectedOnboarding.id}`, JSON.stringify(draftPayload));
    } catch { }
  }, [
    selectedOnboarding?.id,
    subdomainInput,
    customDomainInput,
    godaddyIpInput,
    godaddyPortInput,
    godaddyProductType,
    dbNameInput,
    adminEmailInput,
    adminUsernameInput,
  ]);

  const handleSelectOnboardingTenant = (item: any) => {
    setSelectedOnboardingId(item.id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('pegatto_selected_onboarding_id', String(item.id));
    }
    syncOnboardingInputs(item);
  };

  const selectedProductBackup = React.useMemo(() => {
    if (!selectedOnboarding?.product_name) return null;
    const target = String(selectedOnboarding.product_name).trim().toLowerCase();
    return (
      productSqlBackups.find(
        (b: any) =>
          String(b.product_name || '').trim().toLowerCase() === target ||
          String(b.product_code || '').trim().toLowerCase() === target
      ) || null
    );
  }, [selectedOnboarding?.product_name, productSqlBackups]);

  // Connect / reconnect to live SSE migration stream when a migration job is running
  const activeMigrationStatus =
    liveMigrationJob?.pipeline_id === selectedOnboarding?.id
      ? liveMigrationJob?.status
      : selectedOnboarding?.checklist_data?.migration_job?.status;

  React.useEffect(() => {
    if (!selectedOnboarding?.id) {
      setLiveMigrationJob(null);
      return;
    }
    const persistedJob = selectedOnboarding.checklist_data?.migration_job || null;
    setLiveMigrationJob((prev: any) =>
      prev?.pipeline_id === selectedOnboarding.id && prev?.status === 'running' ? prev : persistedJob
    );

    const shouldStream =
      persistedJob?.status === 'running' ||
      (liveMigrationJob?.pipeline_id === selectedOnboarding.id && liveMigrationJob?.status === 'running');

    if (!shouldStream || typeof window === 'undefined') return;

    const tenantName = getTenantName() || 'pegatto_superadmin';
    const primaryHost = (BASE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');
    const streamUrl = `${primaryHost}/${tenantName}/tenant-management/onboarding/${selectedOnboarding.id}/migration-stream/`;

    const es = new EventSource(streamUrl);
    let closed = false;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (!data || data.status === 'idle') return;
        setLiveMigrationJob(data);
        if (data.status === 'completed' && !closed) {
          closed = true;
          es.close();
          refetchOnboarding();
          toast.success(`SQL migration completed for ${selectedOnboarding.tenant_name}!`);
        } else if (data.status === 'failed' && !closed) {
          closed = true;
          es.close();
          refetchOnboarding();
          toast.error(`SQL migration failed: ${data.error || 'Unknown error'}`);
        } else if (data.status === 'cancelled' && !closed) {
          closed = true;
          es.close();
          refetchOnboarding();
          toast.info('SQL migration cancelled.');
        }
      } catch { }
    };

    es.onerror = () => {
      // Fallback: if SSE disconnects, refresh onboarding state from API
      if (!closed) {
        refetchOnboarding();
      }
    };

    return () => {
      closed = true;
      es.close();
    };
  }, [selectedOnboarding?.id, activeMigrationStatus]);

  React.useEffect(() => {
    if (migrationLogRef.current) {
      migrationLogRef.current.scrollTop = migrationLogRef.current.scrollHeight;
    }
  }, [liveMigrationJob?.seq, liveMigrationJob?.logs?.length]);

  const handleStepAction = async (action: string) => {
    if (!selectedOnboarding) {
      toast.error('Please select a tenant from the onboarding list');
      return;
    }
    try {
      let payload: any = { id: selectedOnboarding.id, action };
      if (action === 'create_subdomain') {
        const portNum = Number(godaddyPortInput);
        if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
          toast.error('Port must be a valid integer between 1 and 65535');
          return;
        }
        payload = {
          ...payload,
          subdomain: subdomainInput,
          custom_domain: customDomainInput,
          ip_address: godaddyIpInput,
          port: portNum,
          product_type: godaddyProductType,
        };
      } else if (action === 'create_database') {
        payload = {
          ...payload,
          database_name: dbNameInput,
        };
      } else if (action === 'run_migrations' || action === 'redo_migration') {
        if (!migrationSqlFile && !selectedProductBackup?.has_backup) {
          toast.error(`No .sql backup found for ${selectedOnboarding.product_name}. Please upload one in Product SQL Backups.`);
          openSqlBackupModal(selectedOnboarding.product_name);
          return;
        }
        if (migrationSqlFile) {
          const formData = new FormData();
          formData.append('action', action);
          formData.append('sql_file', migrationSqlFile);
          payload = {
            id: selectedOnboarding.id,
            formData,
          };
        }
      } else if (action === 'create_credentials') {
        if (!adminEmailInput.trim() || !adminEmailInput.includes('@')) {
          toast.error('Please enter a valid admin email');
          return;
        }
        if (!adminUsernameInput.trim()) {
          toast.error('Please enter an admin username');
          return;
        }
        if (adminPasswordInput.length < 6) {
          toast.error('Admin password must be at least 6 characters');
          return;
        }
        payload = {
          ...payload,
          admin_email: adminEmailInput.trim(),
          admin_username: adminUsernameInput.trim(),
          admin_password: adminPasswordInput,
        };
      } else if (action === 'provision_all') {
        payload = {
          ...payload,
          subdomain: subdomainInput,
          custom_domain: customDomainInput,
          database_name: dbNameInput,
          admin_email: adminEmailInput,
          admin_username: adminUsernameInput,
        };
      }

      const res = await advanceOnboardingApi(payload).unwrap();
      if (action === 'create_credentials') {
        setAdminPasswordInput('');
      }
      if (res?.in_progress && res?.migration_job) {
        setLiveMigrationJob(res.migration_job);
      } else if (res?.cancelled) {
        setLiveMigrationJob(res.migration_job || null);
        refetchOnboarding();
      }
      toast.success(res?.message || 'Step action completed successfully!');
    } catch (e: any) {
      toast.error(`Step action failed: ${e?.data?.message || e?.data?.error || 'Server error'}`);
    }
  };

  // Sync API Data into local state
  React.useEffect(() => {
    if (apiApps?.data && Array.isArray(apiApps.data)) {
      const mapped: PendingTenant[] = apiApps.data.map((item: any) => ({
        id: String(item.application_no || item.id),
        dbId: item.id,
        name: item.organization_name,
        product: item.product_name,
        productIcon: item.product_icon || 'education',
        productId: item.product ?? null,
        plan: item.plan_name,
        planId: item.plan ?? null,
        requestedOn: item.created_at ? new Date(item.created_at).toLocaleDateString('en-GB') : '—',
        status: item.status || 'Pending',
        contactPerson: item.contact_person,
        email: item.email,
        mobile: item.mobile,
        expectedUsers: item.expected_users || 10,
        urlName: item.url_name || '',
        instanceName: item.instance_name || '',
        reviewNotes: item.review_notes || '',
      }));
      setPendingTenants(mapped);
      if (mapped.length > 0) {
        setSelectedPendingTenantId((prev) => prev || mapped[0].id);
      }
    }
  }, [apiApps]);

  React.useEffect(() => {
    if (apiTenants?.data && Array.isArray(apiTenants.data)) {
      const mapped: TenantRecord[] = apiTenants.data.map((item: any) => ({
        id: String(item.tenant_code || item.id),
        name: item.tenant_name,
        product: item.product_name,
        productIcon: item.product_icon || 'education',
        plan: item.plan_name || 'Standard',
        status: (item.status || 'Active') as any,
        since: item.since_date || '',
        nextRenewal: item.next_renewal_date || '—',
        lifecycleStage: item.lifecycle_stage || 1,
      }));
      setTenantsLifecycle(mapped);
    }
  }, [apiTenants]);

  React.useEffect(() => {
    if (apiExports?.data && Array.isArray(apiExports.data)) {
      const mapped: (ExportHistoryRecord & { dbId?: number })[] = apiExports.data.map((job: any) => ({
        dbId: job.id,
        id: String(job.job_id || job.id),
        tenant: job.tenant_name,
        action: (job.action || 'Export') as any,
        dataScope: job.data_scope || 'All Data',
        dateTime: job.completed_at
          ? new Date(job.completed_at).toLocaleString()
          : job.created_at
            ? new Date(job.created_at).toLocaleString()
            : '—',
        status: (job.status || 'Completed') as any,
        initiatedBy: job.initiated_by || 'Super Admin',
        fileSize: job.file_size || '—',
      }));
      setExportHistory(mapped);
    }
  }, [apiExports]);

  // Filters & Sub-Tabs
  const [selectedProductFilter, setSelectedProductFilter] = useState('All Products');
  const [selectedEditionFilter, setSelectedEditionFilter] = useState('Standard');
  const [searchPending, setSearchPending] = useState('');
  const [searchLifecycle, setSearchLifecycle] = useState('');

  // Export & Deletion Sub-Tab (Image 3 vs 4)
  const [exportSubTab, setExportSubTab] = useState<'export' | 'deletion' | 'history' | 'data-retention' | 'policy'>(
    (initialSubTab as any) || 'deletion'
  );

  React.useEffect(() => {
    if (initialSubTab) {
      setExportSubTab(initialSubTab as any);
    }
  }, [initialSubTab]);

  // Export form state
  const [exportTenant, setExportTenant] = useState('');
  const [exportFormat, setExportFormat] = useState('ZIP (CSV + JSON + Attachments)');
  const [exportScope, setExportScope] = useState('All Data (Recommended)');
  const [exportDateRange, setExportDateRange] = useState('All Dates');

  // Deletion form state
  const [deleteTenant, setDeleteTenant] = useState('');

  // History filter & pagination state
  const [historyTenantFilter, setHistoryTenantFilter] = useState('All Tenants');
  const [historyActionFilter, setHistoryActionFilter] = useState('All');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('All Status');
  const [historyPage, setHistoryPage] = useState(1);
  const [selectedJobLog, setSelectedJobLog] = useState<any | null>(null);

  React.useEffect(() => {
    if (tenantsLifecycle.length > 0) {
      setExportTenant((prev) => prev || tenantsLifecycle[0].name);
      setDeleteTenant((prev) => prev || tenantsLifecycle[0].name);
    }
  }, [tenantsLifecycle]);

  const rawTenantsList = React.useMemo(
    () => (Array.isArray(apiTenants?.data) ? apiTenants.data : []),
    [apiTenants]
  );

  const selectedExportTenantObj = React.useMemo(
    () => rawTenantsList.find((t: any) => t.tenant_name === exportTenant) || null,
    [rawTenantsList, exportTenant]
  );

  const selectedDeleteTenantObj = React.useMemo(
    () => rawTenantsList.find((t: any) => t.tenant_name === deleteTenant) || null,
    [rawTenantsList, deleteTenant]
  );

  const latestExportJobForTenant = React.useMemo(
    () => exportHistory.find((j) => j.action === 'Export' && j.tenant === exportTenant) || null,
    [exportHistory, exportTenant]
  );

  const latestDeletionJobForTenant = React.useMemo(
    () => exportHistory.find((j) => j.action === 'Deletion' && j.tenant === deleteTenant) || null,
    [exportHistory, deleteTenant]
  );

  const filteredExportHistory = React.useMemo(() => {
    return exportHistory.filter((row) => {
      if (historyTenantFilter !== 'All Tenants' && row.tenant !== historyTenantFilter) return false;
      if (historyActionFilter !== 'All' && row.action !== historyActionFilter) return false;
      if (historyStatusFilter !== 'All Status' && row.status !== historyStatusFilter) return false;
      return true;
    });
  }, [exportHistory, historyTenantFilter, historyActionFilter, historyStatusFilter]);

  const historyPageSize = 10;
  const historyTotalPages = Math.max(1, Math.ceil(filteredExportHistory.length / historyPageSize));
  const paginatedExportHistory = React.useMemo(() => {
    const safePage = Math.min(historyPage, historyTotalPages);
    const start = (safePage - 1) * historyPageSize;
    return filteredExportHistory.slice(start, start + historyPageSize);
  }, [filteredExportHistory, historyPage, historyTotalPages]);

  const downloadExportZip = async (jobDbId: number, tenantName: string, jobCode?: string) => {
    const tenantHeader = getTenantName() || 'pegatto_superadmin';
    const host = (BASE_URL || '').replace(/\/+$/, '');
    const url = `${host}/${tenantHeader}/tenant-management/export-deletion-jobs/${jobDbId}/download/`;
    const dbName = (typeof window !== 'undefined' && localStorage.getItem('DBName')) || 'crmuseradmin1';
    const token =
      (typeof window !== 'undefined' &&
        (localStorage.getItem('token') ||
          localStorage.getItem('accesstoken') ||
          localStorage.getItem('access_token'))) ||
      '';

    const headers: Record<string, string> = {
      db: dbName,
      Db: dbName,
    };
    if (token && token !== 'null' && token !== 'undefined') {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url, { method: 'GET', headers });
    if (!res.ok) {
      throw new Error(`Download failed (${res.status})`);
    }
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const fallbackName = `${(tenantName || 'tenant').replace(/[^A-Za-z0-9_-]+/g, '_')}_export_${jobCode || jobDbId}.zip`;
    const filename = match?.[1] || fallbackName;

    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
    refetchExports();
  };

  const [isStreamingExport, setIsStreamingExport] = useState(false);
  const [exportStreamProgress, setExportStreamProgress] = useState<number | null>(null);
  const [exportStreamMessage, setExportStreamMessage] = useState('');
  const [exportStreamLogs, setExportStreamLogs] = useState<string[]>([]);

  const streamExportJob = async (jobDbId: number) => {
    const tenantHeader = getTenantName() || 'pegatto_superadmin';
    const host = (BASE_URL || '').replace(/\/+$/, '');
    const url = `${host}/${tenantHeader}/tenant-management/export-deletion-jobs/${jobDbId}/stream/`;
    const dbName = (typeof window !== 'undefined' && localStorage.getItem('DBName')) || 'crmuseradmin1';
    const token =
      (typeof window !== 'undefined' &&
        (localStorage.getItem('token') ||
          localStorage.getItem('accesstoken') ||
          localStorage.getItem('access_token'))) ||
      '';

    const headers: Record<string, string> = { db: dbName, Db: dbName };
    if (token && token !== 'null' && token !== 'undefined') {
      headers.Authorization = `Bearer ${token}`;
    }

    setIsStreamingExport(true);
    setExportStreamProgress(5);
    setExportStreamMessage('Connecting to export stream...');
    setExportStreamLogs([]);

    try {
      const res = await fetch(url, { method: 'GET', headers });
      if (!res.ok || !res.body) {
        throw new Error(`Stream failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const evt of events) {
          const line = evt
            .split('\n')
            .find((l) => l.startsWith('data:'));
          if (!line) continue;
          try {
            const parsed = JSON.parse(line.replace(/^data:\s*/, ''));
            if (typeof parsed.progress === 'number') {
              setExportStreamProgress(parsed.progress);
            }
            if (parsed.message) {
              setExportStreamMessage(parsed.message);
              setExportStreamLogs((prev) => [...prev.slice(-4), `${parsed.progress ?? ''}% — ${parsed.message}`]);
            }
          } catch {
            // ignore partial SSE JSON
          }
        }
      }
    } finally {
      setIsStreamingExport(false);
    }
  };
  const [deletionType, setDeletionType] = useState<'soft' | 'permanent'>('soft');
  const [deleteReason, setDeleteReason] = useState('Client requested permanent deletion after contract closure.');
  const [confirmDelete, setConfirmDelete] = useState(true);
  const [deleteScopeAll, setDeleteScopeAll] = useState(true);
  const [deleteScopeItems, setDeleteScopeItems] = useState({
    users: false,
    business: false,
    docs: false,
    config: false,
    audit: false,
  });

  // Selected Pending Tenant object
  const selectedPendingTenant =
    pendingTenants.find((t) => t.id === selectedPendingTenantId) || pendingTenants[0];

  // Product Icon Helper
  const renderProductIcon = (icon: string) => {
    switch (icon) {
      case 'education':
        return <GraduationCap className="h-4 w-4 text-purple-600" />;
      case 'it':
        return <Laptop className="h-4 w-4 text-[#6222cc]" />;
      case 'retail':
        return <ShoppingCart className="h-4 w-4 text-rose-600" />;
      case 'real-estate':
        return <Building2 className="h-4 w-4 text-[#6222cc]" />;
      case 'people':
      default:
        return <Users className="h-4 w-4 text-purple-600" />;
    }
  };

  // Actions
  const handleApproveTenant = async (id: string, name: string) => {
    try {
      await reviewApplicationApi({ id, status: 'Approved' }).unwrap();
      setPendingTenants((prev) => prev.filter((t) => t.id !== id));
      toast.success(`${name} has been approved and moved to Onboarding!`);
    } catch (e: any) {
      toast.error(`Failed to approve ${name}: ${e?.data?.message || 'Server error'}`);
    }
  };

  const handleRejectTenant = async (id: string, name: string) => {
    try {
      await reviewApplicationApi({ id, status: 'Rejected' }).unwrap();
      setPendingTenants((prev) => prev.filter((t) => t.id !== id));
      toast.error(`${name} registration has been rejected.`);
    } catch (e: any) {
      toast.error(`Failed to reject ${name}: ${e?.data?.message || 'Server error'}`);
    }
  };

  // Create & Edit Application Modal State
  type AppFormState = {
    organization_name: string;
    contact_person: string;
    email: string;
    mobile: string;
    product_name: string;
    product_icon: PendingTenant['productIcon'];
    product: number | null;
    plan_name: string;
    expected_users: number | string;
    url_name: string;
    instance_name: string;
    review_notes: string;
    status: PendingTenant['status'];
  };

  const DEFAULT_PRODUCT_OPTIONS: Array<{ label: string; icon: PendingTenant['productIcon'] }> = [
    { label: 'CRM education', icon: 'education' },
    { label: 'CRM Realestate', icon: 'real-estate' },
    { label: 'CRM Retails', icon: 'retail' },
    { label: 'CRM IT', icon: 'it' },
    { label: 'HRM', icon: 'people' },
    { label: 'BoltMM', icon: 'retail' },
    { label: 'Qintra', icon: 'it' },
  ];

  const inferProductIcon = (name: string): PendingTenant['productIcon'] => {
    const lower = (name || '').toLowerCase();
    if (lower.includes('hr') || lower.includes('people')) return 'people';
    if (lower.includes('retail') || lower.includes('shop') || lower.includes('erp')) return 'retail';
    if (lower.includes('real') || lower.includes('estate')) return 'real-estate';
    if (lower.includes('it') || lower.includes('tech')) return 'it';
    return 'education';
  };

  const emptyAppForm: AppFormState = {
    organization_name: '',
    contact_person: '',
    email: '',
    mobile: '',
    product_name: 'Education',
    product_icon: 'education',
    product: null,
    plan_name: 'Standard',
    expected_users: 25,
    url_name: '',
    instance_name: '',
    review_notes: '',
    status: 'Pending',
  };

  const [isAppModalOpen, setIsAppModalOpen] = useState(false);
  const [appModalMode, setAppModalMode] = useState<'create' | 'edit'>('create');
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [appForm, setAppForm] = useState<AppFormState>(emptyAppForm);
  const [appFormErrors, setAppFormErrors] = useState<Record<string, string>>({});

  const productOptions = React.useMemo(() => {
    const apiList = Array.isArray(apiProducts) ? apiProducts : [];
    if (apiList.length === 0) {
      return DEFAULT_PRODUCT_OPTIONS.map((p) => ({ id: null as number | null, name: p.label, icon: p.icon }));
    }
    return apiList.map((p: any) => {
      const label = p.product_name || p.name || p.product_code || 'Education';
      return {
        id: typeof p.id === 'number' ? p.id : Number(p.id) || null,
        name: label,
        icon: inferProductIcon(label),
      };
    });
  }, [apiProducts]);

  const openCreateAppModal = () => {
    const firstProd = productOptions[0];
    setAppModalMode('create');
    setEditingAppId(null);
    setAppForm({
      ...emptyAppForm,
      product_name: firstProd?.name || 'Education',
      product_icon: firstProd?.icon || 'education',
      product: firstProd?.id ?? null,
    });
    setAppFormErrors({});
    setIsAppModalOpen(true);
  };

  const openEditAppModal = (tenant: PendingTenant) => {
    setAppModalMode('edit');
    setEditingAppId(tenant.id);
    setAppForm({
      organization_name: tenant.name || '',
      contact_person: tenant.contactPerson || '',
      email: tenant.email || '',
      mobile: tenant.mobile || '',
      product_name: tenant.product || 'Education',
      product_icon: tenant.productIcon || inferProductIcon(tenant.product),
      product: tenant.productId ?? null,
      plan_name: tenant.plan || 'Standard',
      expected_users: tenant.expectedUsers ?? 10,
      url_name: tenant.urlName || '',
      instance_name: tenant.instanceName || '',
      review_notes: tenant.reviewNotes || '',
      status: tenant.status || 'Pending',
    });
    setAppFormErrors({});
    setIsAppModalOpen(true);
  };

  const validateAppForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (!appForm.organization_name.trim()) errs.organization_name = 'Organization name is required';
    if (!appForm.contact_person.trim()) errs.contact_person = 'Contact person is required';
    if (!appForm.email.trim()) {
      errs.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(appForm.email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    if (!appForm.mobile.trim()) errs.mobile = 'Mobile number is required';
    const usersNum = Number(appForm.expected_users);
    if (!Number.isFinite(usersNum) || usersNum < 1) {
      errs.expected_users = 'Expected users must be at least 1';
    }
    setAppFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAppForm()) return;

    const cleanSlug = (appForm.url_name || appForm.organization_name)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .slice(0, 50);

    const payload = {
      organization_name: appForm.organization_name.trim(),
      contact_person: appForm.contact_person.trim(),
      email: appForm.email.trim(),
      mobile: appForm.mobile.trim(),
      product_name: appForm.product_name,
      product_icon: appForm.product_icon,
      product: appForm.product,
      plan_name: appForm.plan_name,
      expected_users: Number(appForm.expected_users) || 10,
      url_name: cleanSlug,
      instance_name: (appForm.instance_name || cleanSlug).trim(),
      review_notes: appForm.review_notes.trim(),
    };

    try {
      if (appModalMode === 'create') {
        const res = await createApplicationApi(payload).unwrap();
        const createdId = res?.data?.application_no || res?.data?.id;
        if (createdId) {
          setSelectedPendingTenantId(String(createdId));
        }
        toast.success('Tenant application created successfully!');
      } else if (editingAppId) {
        await updateApplicationApi({
          id: editingAppId,
          data: payload,
        }).unwrap();
        toast.success('Tenant application updated successfully!');
      }
      setIsAppModalOpen(false);
      refetchApps();
    } catch (err: any) {
      const apiErrors = err?.data?.errors;
      const errMsg =
        err?.data?.message ||
        (apiErrors ? Object.entries(apiErrors).map(([k, v]) => `${k}: ${v}`).join(', ') : null) ||
        'Failed to save application';
      toast.error(errMsg);
    }
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-8">
      {/* ==============================================================
          SCREEN 1: APPROVAL & ONBOARDING (Image 1)
         ============================================================== */}
      {activeTab === 'onboarding' && (
        <div className="space-y-4">
          {/* Header Bar matching Image 1 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-0.5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-xl shadow-xs">
                <Settings className="h-7 w-7 text-[#6222cc]" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Approval & Onboarding
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Review, approve and onboard new tenants to Pegatto
                </p>
              </div>
            </div>

            {/* Top Right Controls */}
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs shadow-xs">
                <span className="text-slate-400 font-medium">Product</span>
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <GraduationCap className="h-4 w-4 text-[#6222cc]" />
                  <select
                    value={selectedProductFilter}
                    onChange={(e) => setSelectedProductFilter(e.target.value)}
                    className="bg-transparent border-none outline-hidden cursor-pointer"
                  >
                    <option value="ALL">All Products</option>
                    {productOptions.map((opt) => (
                      <option key={`${opt.id ?? 'p'}-${opt.name}`} value={opt.name}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs shadow-xs">
                <span className="text-slate-400 font-medium">Edition</span>
                <select
                  value={selectedEditionFilter}
                  onChange={(e) => setSelectedEditionFilter(e.target.value)}
                  className="bg-transparent border-none outline-hidden font-semibold text-slate-800 cursor-pointer"
                >
                  <option value="ALL">All Editions</option>
                  {dynamicPlanOptions.map((planName) => (
                    <option key={planName} value={planName}>
                      {planName}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => openSqlBackupModal()}
                className="bg-white border-slate-200 hover:bg-slate-50 text-slate-800 font-medium text-xs sm:text-sm px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Database className="h-4 w-4 text-indigo-600" />
                <span>Product SQL Backups</span>
              </Button>

              <Button
                onClick={() => toast.success('Onboarding wizard launched')}
                className="bg-[#6222cc] hover:bg-[#521cb0] text-white font-medium text-xs sm:text-sm px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Onboard Tenant</span>
              </Button>
            </div>
          </div>

          {/* 5 KPI Metric Cards matching Image 1 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Pending Approvals</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">
                  {apiSummary?.summary?.pending_applications ?? pendingTenants.length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-slate-500">Approved</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-2xl font-bold text-slate-900">
                    {apiSummary?.summary?.active_tenants ?? tenantsLifecycle.filter((t) => t.status === 'Active').length}
                  </span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                    Active
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 text-[#6222cc] rounded-xl shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">In Onboarding</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">
                  {apiOnboarding?.count ?? apiOnboarding?.data?.length ?? 0}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl shrink-0">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Total Tenants</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">
                  {apiSummary?.summary?.total_tenants ?? tenantsLifecycle.length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3 col-span-2 sm:col-span-1">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Avg. Progress</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">
                  {onboardingList.length > 0
                    ? `${Math.round(
                        onboardingList.reduce((sum: number, t: any) => sum + (Number(t?.step_progress) || 0), 0) /
                          onboardingList.length
                      )}%`
                    : '0%'}
                </p>
              </div>
            </div>
          </div>

          {/* Flow Diagram: Approval & Onboarding Flow */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Layers className="h-4.5 w-4.5 text-[#6222cc]" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">Approval & Onboarding Flow</h3>
                <p className="text-xs text-slate-500">From registration to go-live in a few simple steps</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-200/60 overflow-x-auto">
              <div className="flex items-center justify-between min-w-[850px] gap-2">
                {[
                  {
                    step: '1. Registration',
                    sub: '(Tenant Request)',
                    icon: FileText,
                    bg: 'bg-purple-50/80 border-purple-200 text-purple-900',
                    iconColor: 'text-purple-600',
                  },
                  {
                    step: '2. Verification',
                    sub: '(Business & Contact Check)',
                    icon: Search,
                    bg: 'bg-blue-50/80 border-blue-200 text-blue-900',
                    iconColor: 'text-[#6222cc]',
                  },
                  {
                    step: '3. Approval',
                    sub: '(Admin Review)',
                    icon: CheckCircle2,
                    bg: 'bg-purple-50/80 border-purple-200 text-purple-900',
                    iconColor: 'text-purple-600',
                  },
                  {
                    step: '4. Tenant Setup',
                    sub: '(Create Tenant, Assign Product & Plan)',
                    icon: Settings,
                    bg: 'bg-blue-50/80 border-blue-200 text-blue-900',
                    iconColor: 'text-[#6222cc]',
                  },
                  {
                    step: '5. Onboarding',
                    sub: '(Configuration, Users, Training)',
                    icon: GraduationCap,
                    bg: 'bg-purple-50/80 border-purple-200 text-purple-900',
                    iconColor: 'text-purple-600',
                  },
                  {
                    step: '6. Go-Live',
                    sub: '(Activate & Notify)',
                    icon: Rocket,
                    bg: 'bg-emerald-50/80 border-emerald-200 text-emerald-900',
                    iconColor: 'text-emerald-600',
                  },
                ].map((s, idx, arr) => {
                  const SIcon = s.icon;
                  return (
                    <React.Fragment key={s.step}>
                      <div
                        className={cn(
                          'flex-1 p-3 rounded-xl border text-center shadow-xs space-y-1',
                          s.bg
                        )}
                      >
                        <SIcon className={cn('h-5 w-5 mx-auto', s.iconColor)} />
                        <p className="text-xs font-bold leading-tight">{s.step}</p>
                        <p className="text-[10px] opacity-80 leading-tight">{s.sub}</p>
                      </div>
                      {idx < arr.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Grid: Active Onboarding Pipelines + Interactive Step-by-Step Setup */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 6 cols: Active Onboarding Pipelines Table */}
            <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Rocket className="h-4.5 w-4.5 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Approved Tenants in Onboarding ({onboardingList.length})
                  </h3>
                </div>

                <div className="flex items-center gap-2 max-w-xs ml-auto">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      value={searchOnboarding}
                      onChange={(e) => setSearchOnboarding(e.target.value)}
                      placeholder="Search onboarding tenants..."
                      className="pl-8 pr-3 py-1 text-xs h-8 bg-white border-slate-200 rounded-lg placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* Onboarding Table */}
              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[500px]">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                      <th className="py-2.5 px-2.5 w-7 text-center">#</th>
                      <th className="py-2.5 px-3">Organization</th>
                      <th className="py-2.5 px-3">Current Step</th>
                      <th className="py-2.5 px-3 text-center">Progress</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-center w-20">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {onboardingList
                      .filter((p: any) =>
                        !searchOnboarding ||
                        p.tenant_name?.toLowerCase().includes(searchOnboarding.toLowerCase()) ||
                        p.subdomain?.toLowerCase().includes(searchOnboarding.toLowerCase())
                      )
                      .map((p: any, idx: number) => {
                        const isSelected = String(selectedOnboarding?.id) === String(p.id);
                        return (
                          <tr
                            key={p.id}
                            onClick={() => handleSelectOnboardingTenant(p)}
                            className={cn(
                              'hover:bg-indigo-50/40 transition-colors cursor-pointer',
                              isSelected ? 'bg-indigo-50/70 border-l-4 border-l-indigo-600 font-medium' : ''
                            )}
                          >
                            <td className="py-2.5 px-2 text-center text-slate-500 font-semibold text-[11px]">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <p className="font-semibold text-slate-900 leading-tight">{p.tenant_name}</p>
                              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                                {p.subdomain ? `${p.subdomain}.crm.pegatto.com` : 'Subdomain pending'}
                              </p>
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">
                              <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-800">
                                {p.current_step || 'Subdomain Creation'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <div className="w-16 mx-auto bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className="bg-emerald-500 h-1.5 rounded-full transition-all"
                                  style={{ width: `${p.step_progress || 25}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-bold text-slate-600 mt-0.5 block">
                                {p.step_progress || 25}%
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={cn(
                                  'inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold',
                                  p.provisioning_status === 'Activated'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : p.provisioning_status === 'Ready to Activate'
                                      ? 'bg-purple-100 text-purple-800'
                                      : 'bg-blue-100 text-blue-800'
                                )}
                              >
                                {p.provisioning_status || 'Configuring'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <Button
                                size="sm"
                                variant={isSelected ? 'default' : 'outline'}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectOnboardingTenant(p);
                                }}
                                className={cn(
                                  'h-7 px-2 text-[11px] rounded-md gap-1',
                                  isSelected
                                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                                )}
                              >
                                <Settings className="h-3 w-3" />
                                <span>Setup</span>
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    {onboardingList.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                          No approved tenants currently in onboarding pipeline.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right 6 cols: Step-by-Step Guided Tenant Provisioning Workspace */}
            <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-4">
              {selectedOnboarding ? (
                <>
                  {/* Active Tenant Header Banner */}
                  <div className="flex items-center justify-between gap-3 p-3.5 bg-slate-50/80 border border-slate-200 rounded-xl">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4.5 w-4.5 text-indigo-600" />
                        <h4 className="text-sm font-bold text-slate-900">{selectedOnboarding.tenant_name}</h4>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700">
                          {selectedOnboarding.product_name || 'Education'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap">
                        <span>
                          Current Step: <strong className="text-slate-800">{selectedOnboarding.current_step || 'Subdomain Creation'}</strong> | Status:{' '}
                          <strong className="text-slate-800">{selectedOnboarding.provisioning_status || 'Configuring'}</strong>
                        </span>
                        {activeStepNumber !== 'done' && (
                          <button
                            type="button"
                            onClick={() => scrollToActiveStep()}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-semibold hover:bg-indigo-700"
                          >
                            <span>Continue Step {activeStepNumber}</span>
                            <ArrowRight className="h-2.5 w-2.5" />
                          </button>
                        )}
                      </p>
                    </div>

                    {/* Donut Gauge */}
                    <div className="relative w-14 h-14 shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <path
                          className="text-slate-200"
                          strokeWidth="3.8"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                        <path
                          className="text-emerald-500"
                          strokeDasharray={`${selectedOnboarding.step_progress || 25}, 100`}
                          strokeWidth="3.8"
                          strokeLinecap="round"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-[11px] font-extrabold text-slate-900 leading-none">
                          {selectedOnboarding.step_progress || 25}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 1-Click Fast Track Button */}
                  <div className="flex items-center justify-between gap-3 p-3 bg-indigo-50/60 border border-indigo-200/80 rounded-xl">
                    <div>
                      <p className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                        <Zap className="h-4 w-4 text-indigo-600" />
                        <span>Automated 1-Click Provisioning</span>
                      </p>
                      <p className="text-[11px] text-indigo-700/90 mt-0.5">
                        Instantly creates subdomain, database, runs migrations and activates Go-Live.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      disabled={isAdvancingOnboarding}
                      onClick={() => handleStepAction('provision_all')}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0 shadow-xs gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{isAdvancingOnboarding ? 'Provisioning...' : 'Provision All'}</span>
                    </Button>
                  </div>

                  {/* Step-by-Step Provisioning Cards */}
                  <div className="space-y-3">
                    {/* STEP 1: SUBDOMAIN CREATION */}
                    <div
                      ref={step1Ref}
                      className={cn(
                        "p-3.5 border rounded-xl bg-white space-y-2.5 shadow-2xs transition-all",
                        activeStepNumber === 1 ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                            selectedOnboarding.checklist_data?.subdomain_created ? "bg-emerald-100 text-emerald-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {selectedOnboarding.checklist_data?.subdomain_created ? <Check className="h-3.5 w-3.5" /> : '1'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">Step 1: Subdomain Configuration</p>
                            <p className="text-[10px] text-slate-500">Route and map incoming tenant web requests</p>
                          </div>
                        </div>
                        {selectedOnboarding.checklist_data?.subdomain_created ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> Configured
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Pending
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Subdomain Prefix</label>
                          <div className="flex items-center">
                            <Input
                              value={subdomainInput}
                              onChange={(e) => setSubdomainInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                              placeholder="acmecorp"
                              className="text-xs h-8 rounded-r-none font-mono"
                            />
                            <span className="text-[10px] bg-slate-100 border border-l-0 border-slate-200 px-2 h-8 flex items-center text-slate-500 font-mono rounded-r-md">
                              .{godaddyProductType === 'QINTRA' ? 'qintra.in' : godaddyProductType === 'HR' ? 'pegattopeople.com' : 'pegatto.com'}
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Custom Domain (Optional)</label>
                          <Input
                            value={customDomainInput}
                            onChange={(e) => setCustomDomainInput(e.target.value)}
                            placeholder="e.g. crm.acme.com"
                            className="text-xs h-8 font-mono"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Frontend Server IP (GoDaddy A Record)</label>
                          <Input
                            list="godaddy-ip-suggestions"
                            value={godaddyIpInput}
                            onChange={(e) => setGodaddyIpInput(e.target.value)}
                            placeholder="Enter server IP..."
                            className="w-full h-8 text-xs font-mono"
                          />
                          <datalist id="godaddy-ip-suggestions">
                            <option value="69.30.247.77">69.30.247.77 (CRM)</option>
                            <option value="69.197.176.205">69.197.176.205 (HRM)</option>
                            <option value="209.209.40.238">209.209.40.238 (BoltMM)</option>
                            <option value="163.123.181.180">163.123.181.180 (Qintra)</option>
                          </datalist>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Port</label>
                            <Input
                              type="number"
                              min={1}
                              max={65535}
                              value={godaddyPortInput}
                              onChange={(e) => setGodaddyPortInput(e.target.value)}
                              placeholder="3000"
                              className="text-xs h-8 font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">DNS Zone</label>
                            <select
                              value={godaddyProductType}
                              onChange={(e) => setGodaddyProductType(e.target.value as 'DEFAULT' | 'HR' | 'QINTRA')}
                              className="w-full h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                            >
                              <option value="DEFAULT">pegatto.com</option>
                              <option value="HR">pegattopeople.com (HR)</option>
                              <option value="QINTRA">qintra.in (Qintra)</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {selectedOnboarding.checklist_data?.godaddy_domain && (
                        <p className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2.5 py-1 font-mono">
                          GoDaddy DNS: {selectedOnboarding.checklist_data.godaddy_domain} → {selectedOnboarding.checklist_data.godaddy_ip}:{selectedOnboarding.checklist_data.godaddy_port}
                        </p>
                      )}

                      <div className="flex justify-end pt-1">
                        <Button
                          size="sm"
                          disabled={
                            isAdvancingOnboarding ||
                            !subdomainInput ||
                            Boolean(selectedOnboarding.checklist_data?.subdomain_created)
                          }
                          onClick={() => handleStepAction('create_subdomain')}
                          className="h-7 text-xs bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white rounded-md px-3 gap-1"
                        >
                          <Globe className="h-3 w-3" />
                          <span>
                            {selectedOnboarding.checklist_data?.subdomain_created
                              ? 'Subdomain Configured'
                              : 'Save & Create Subdomain'}
                          </span>
                        </Button>
                      </div>
                    </div>

                    {/* STEP 2: DATABASE CREATION */}
                    <div
                      ref={step2Ref}
                      className={cn(
                        "p-3.5 border rounded-xl bg-white space-y-2.5 shadow-2xs transition-all",
                        activeStepNumber === 2 ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                            selectedOnboarding.checklist_data?.database_created ? "bg-emerald-100 text-emerald-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {selectedOnboarding.checklist_data?.database_created ? <Check className="h-3.5 w-3.5" /> : '2'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">Step 2: Database Provisioning</p>
                            <p className="text-[10px] text-slate-500">Dedicated PostgreSQL schema / database identifier</p>
                          </div>
                        </div>
                        {selectedOnboarding.checklist_data?.database_created ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> Provisioned
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Pending
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Database Name</label>
                          <Input
                            value={dbNameInput}
                            onChange={(e) => setDbNameInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                            placeholder="tenant_acme"
                            className="text-xs h-8 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Database Engine</label>
                          <div className="h-8 px-2.5 bg-slate-100 border border-slate-200 rounded-md text-xs font-medium text-slate-700 flex items-center gap-1.5">
                            <Database className="h-3.5 w-3.5 text-indigo-600" />
                            <span>PostgreSQL 15 (Multi-Tenant Schema)</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 gap-2">
                        {!selectedOnboarding.checklist_data?.subdomain_created ? (
                          <span className="text-[10px] font-medium text-amber-700">
                            Locked — Complete Step 1 (Subdomain) first.
                          </span>
                        ) : (
                          <span />
                        )}
                        <Button
                          size="sm"
                          disabled={
                            isAdvancingOnboarding ||
                            !dbNameInput ||
                            !selectedOnboarding.checklist_data?.subdomain_created ||
                            Boolean(selectedOnboarding.checklist_data?.database_created)
                          }
                          onClick={() => handleStepAction('create_database')}
                          className="h-7 text-xs bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white rounded-md px-3 gap-1"
                        >
                          <Database className="h-3 w-3" />
                          <span>
                            {selectedOnboarding.checklist_data?.database_created
                              ? 'Database Provisioned'
                              : 'Provision Database'}
                          </span>
                        </Button>
                      </div>
                    </div>

                    {/* STEP 3: SCHEMA MIGRATIONS (BACKUP SQL) */}
                    <div
                      ref={step3Ref}
                      className={cn(
                        "p-3.5 border rounded-xl bg-white space-y-2.5 shadow-2xs transition-all",
                        activeStepNumber === 3 ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                            selectedOnboarding.checklist_data?.migrations_completed ? "bg-emerald-100 text-emerald-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {selectedOnboarding.checklist_data?.migrations_completed ? <Check className="h-3.5 w-3.5" /> : '3'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">Step 3: Schema Migrations (Backup SQL)</p>
                            <p className="text-[10px] text-slate-500">Restore product tables &amp; schema into the tenant database</p>
                          </div>
                        </div>
                        {selectedOnboarding.checklist_data?.migrations_completed ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> Migrated
                          </span>
                        ) : liveMigrationJob?.status === 'running' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200 animate-pulse">
                            <RefreshCw className="h-3 w-3 animate-spin" /> Running ({liveMigrationJob.progress_pct ?? 0}%)
                          </span>
                        ) : liveMigrationJob?.status === 'failed' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                            <XCircle className="h-3 w-3" /> Failed
                          </span>
                        ) : liveMigrationJob?.status === 'cancelled' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-300">
                            <XCircle className="h-3 w-3" /> Cancelled
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Pending
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-semibold text-slate-600 block">
                            Product SQL Backup ({selectedOnboarding.product_name || 'Product'})
                          </label>
                          <button
                            type="button"
                            onClick={() => openSqlBackupModal(selectedOnboarding.product_name)}
                            className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 underline"
                          >
                            Manage Product SQL Backups
                          </button>
                        </div>

                        {selectedProductBackup?.has_backup ? (
                          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                            <div className="flex items-center gap-2 min-w-0">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate font-mono text-[11px]">
                                Saved: <strong>{selectedProductBackup.original_filename}</strong> ({(Number(selectedProductBackup.size_bytes || 0) / 1024).toFixed(1)} KB)
                              </span>
                            </div>
                            <span className="text-[10px] font-semibold text-emerald-700 shrink-0">Ready</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                            <span className="text-[11px]">
                              No saved .sql backup for <strong>{selectedOnboarding.product_name}</strong> yet.
                            </span>
                            <button
                              type="button"
                              onClick={() => openSqlBackupModal(selectedOnboarding.product_name)}
                              className="px-2 py-0.5 rounded bg-amber-600 text-white text-[10px] font-semibold hover:bg-amber-700"
                            >
                              Upload SQL
                            </button>
                          </div>
                        )}

                        <label className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 hover:bg-indigo-50/40 hover:border-indigo-300 cursor-pointer transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <Upload className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                            <span className="text-[11px] text-slate-600 truncate font-mono">
                              {migrationSqlFile
                                ? `Override file: ${migrationSqlFile.name} (${(migrationSqlFile.size / 1024).toFixed(1)} KB)`
                                : 'Optional: choose a one-off .sql file override'}
                            </span>
                          </div>
                          <span className="text-[10px] font-semibold text-indigo-600 shrink-0">Browse</span>
                          <input
                            type="file"
                            accept=".sql,application/sql,text/plain"
                            className="hidden"
                            onChange={(e) => setMigrationSqlFile(e.target.files?.[0] || null)}
                          />
                        </label>
                      </div>

                      {liveMigrationJob && liveMigrationJob.status !== 'idle' && (
                        <div className="rounded-lg border border-slate-200 bg-slate-950 text-slate-100 p-2.5 space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <div className="flex items-center gap-2 min-w-0">
                              {liveMigrationJob.status === 'running' ? (
                                <RefreshCw className="h-3.5 w-3.5 text-indigo-400 animate-spin shrink-0" />
                              ) : liveMigrationJob.status === 'completed' ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                              )}
                              <span className="font-semibold truncate">
                                {liveMigrationJob.status === 'running'
                                  ? 'Streaming migration in background...'
                                  : liveMigrationJob.status === 'completed'
                                    ? 'Migration Completed'
                                    : liveMigrationJob.status === 'cancelled'
                                      ? 'Migration Cancelled'
                                      : 'Migration Failed'}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-slate-300 shrink-0">
                              {liveMigrationJob.total_objects
                                ? `${liveMigrationJob.restored_count || 0}/${liveMigrationJob.total_objects} (${liveMigrationJob.progress_pct ?? 0}%)`
                                : `${liveMigrationJob.progress_pct ?? 0}%`}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={cn(
                                "h-full transition-all duration-300",
                                liveMigrationJob.status === 'failed'
                                  ? "bg-rose-500"
                                  : liveMigrationJob.status === 'completed'
                                    ? "bg-emerald-500"
                                    : "bg-indigo-500"
                              )}
                              style={{ width: `${Math.min(100, Math.max(0, liveMigrationJob.progress_pct || 0))}%` }}
                            />
                          </div>
                          {liveMigrationJob.current_object && (
                            <div className="text-[10px] font-mono text-indigo-300 truncate">
                              {liveMigrationJob.current_object}
                            </div>
                          )}
                          {Array.isArray(liveMigrationJob.logs) && liveMigrationJob.logs.length > 0 && (
                            <div
                              ref={migrationLogRef}
                              className="max-h-36 overflow-y-auto rounded bg-black/50 p-2 font-mono text-[10px] leading-relaxed text-slate-300 space-y-0.5"
                            >
                              {liveMigrationJob.logs.map((line: string, idx: number) => (
                                <div key={idx} className="whitespace-pre-wrap break-all">
                                  {line}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1 gap-2">
                        {!selectedOnboarding.checklist_data?.database_created ? (
                          <span className="text-[10px] font-medium text-amber-700">
                            Locked — Complete Step 2 (Database) first.
                          </span>
                        ) : (
                          <span />
                        )}
                        <div className="flex items-center gap-1.5">
                          {liveMigrationJob?.status === 'running' && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isAdvancingOnboarding}
                              onClick={() => handleStepAction('cancel_migration')}
                              className="h-7 text-xs border-rose-300 text-rose-700 hover:bg-rose-50 rounded-md px-2.5 gap-1"
                            >
                              <XCircle className="h-3 w-3" />
                              <span>Cancel</span>
                            </Button>
                          )}
                          {(liveMigrationJob?.status === 'running' ||
                            liveMigrationJob?.status === 'failed' ||
                            liveMigrationJob?.status === 'cancelled' ||
                            Boolean(selectedOnboarding.checklist_data?.migrations_completed)) &&
                            Boolean(selectedOnboarding.checklist_data?.database_created) && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={
                                  isAdvancingOnboarding ||
                                  (!migrationSqlFile && !selectedProductBackup?.has_backup)
                                }
                                onClick={() => handleStepAction('redo_migration')}
                                className="h-7 text-xs border-indigo-300 text-indigo-700 hover:bg-indigo-50 rounded-md px-2.5 gap-1"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Redo</span>
                              </Button>
                            )}
                          <Button
                            size="sm"
                            disabled={
                              isAdvancingOnboarding ||
                              liveMigrationJob?.status === 'running' ||
                              !selectedOnboarding.checklist_data?.database_created ||
                              Boolean(selectedOnboarding.checklist_data?.migrations_completed) ||
                              (!migrationSqlFile && !selectedProductBackup?.has_backup)
                            }
                            onClick={() => handleStepAction('run_migrations')}
                            className="h-7 text-xs bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white rounded-md px-3 gap-1"
                          >
                            {liveMigrationJob?.status === 'running' ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <Layers className="h-3 w-3" />
                            )}
                            <span>
                              {selectedOnboarding.checklist_data?.migrations_completed
                                ? 'Migrations Completed'
                                : liveMigrationJob?.status === 'running'
                                  ? `Migrating... (${liveMigrationJob.progress_pct ?? 0}%)`
                                  : 'Run SQL Migrations'}
                            </span>
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* STEP 4: CREATE ADMIN CREDENTIALS */}
                    <div
                      ref={step4Ref}
                      className={cn(
                        "p-3.5 border rounded-xl bg-white space-y-2.5 shadow-2xs transition-all",
                        activeStepNumber === 4 ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                            selectedOnboarding.checklist_data?.credentials_created ? "bg-emerald-100 text-emerald-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {selectedOnboarding.checklist_data?.credentials_created ? <Check className="h-3.5 w-3.5" /> : '4'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">Step 4: Create Admin Credentials</p>
                            <p className="text-[10px] text-slate-500">Set up the initial tenant superuser login</p>
                          </div>
                        </div>
                        {selectedOnboarding.checklist_data?.credentials_created ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> Created
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Pending
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Admin Email</label>
                          <Input
                            value={adminEmailInput}
                            onChange={(e) => setAdminEmailInput(e.target.value)}
                            placeholder="admin@company.com"
                            className="text-xs h-8"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Admin Username</label>
                          <Input
                            value={adminUsernameInput}
                            onChange={(e) => setAdminUsernameInput(e.target.value)}
                            placeholder="admin_company"
                            className="text-xs h-8 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 mb-0.5 block">Admin Password</label>
                          <div className="relative">
                            <Input
                              type={showAdminPassword ? 'text' : 'password'}
                              value={adminPasswordInput}
                              onChange={(e) => setAdminPasswordInput(e.target.value)}
                              placeholder={selectedOnboarding.checklist_data?.credentials_created ? '••••••••' : 'Min 6 characters'}
                              className="text-xs h-8 pr-12"
                            />
                            <button
                              type="button"
                              onClick={() => setShowAdminPassword((prev) => !prev)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-500 hover:text-indigo-600"
                            >
                              {showAdminPassword ? 'Hide' : 'Show'}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 gap-2">
                        {!selectedOnboarding.checklist_data?.migrations_completed ? (
                          <span className="text-[10px] font-medium text-amber-700">
                            Locked — Complete Step 3 (SQL Migrations) first.
                          </span>
                        ) : (
                          <span />
                        )}
                        <Button
                          size="sm"
                          disabled={
                            isAdvancingOnboarding ||
                            !selectedOnboarding.checklist_data?.migrations_completed ||
                            Boolean(selectedOnboarding.checklist_data?.credentials_created) ||
                            !adminEmailInput.trim() ||
                            !adminUsernameInput.trim() ||
                            adminPasswordInput.length < 6
                          }
                          onClick={() => handleStepAction('create_credentials')}
                          className="h-7 text-xs bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white rounded-md px-3 gap-1"
                        >
                          <Shield className="h-3 w-3" />
                          <span>
                            {selectedOnboarding.checklist_data?.credentials_created
                              ? 'Credentials Created'
                              : 'Create Credentials'}
                          </span>
                        </Button>
                      </div>
                    </div>

                    {/* STEP 5: GO-LIVE & ACTIVATION */}
                    <div
                      ref={step5Ref}
                      className={cn(
                        "p-3.5 border rounded-xl bg-white space-y-2.5 shadow-2xs transition-all",
                        activeStepNumber === 5 ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                            selectedOnboarding.provisioning_status === 'Activated' ? "bg-emerald-100 text-emerald-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {selectedOnboarding.provisioning_status === 'Activated' ? <Check className="h-3.5 w-3.5" /> : '5'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">Step 5: Go-Live & Tenant Activation</p>
                            <p className="text-[10px] text-slate-500">Publish tenant live into global directory & start monitoring</p>
                          </div>
                        </div>
                        {selectedOnboarding.provisioning_status === 'Activated' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> Live & Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Ready to Launch
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1 gap-2">
                        <p className="text-[11px] text-slate-500">
                          {selectedOnboarding.provisioning_status === 'Activated'
                            ? 'Tenant is fully activated and running in production.'
                            : !selectedOnboarding.checklist_data?.credentials_created
                              ? 'Locked — Complete Steps 1, 2, 3, and 4 before activation.'
                              : 'All prerequisites verified. Click Activate to launch tenant.'}
                        </p>
                        <Button
                          size="sm"
                          disabled={
                            isAdvancingOnboarding ||
                            !selectedOnboarding.checklist_data?.credentials_created ||
                            selectedOnboarding.provisioning_status === 'Activated'
                          }
                          onClick={() => handleStepAction('activate')}
                          className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-semibold rounded-lg px-4 gap-1.5 shadow-xs"
                        >
                          <Rocket className="h-3.5 w-3.5" />
                          <span>{selectedOnboarding.provisioning_status === 'Activated' ? 'Activated' : 'Activate Tenant'}</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <Rocket className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold">Select an onboarding tenant from the list to view its setup workspace.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          SCREEN 2: TENANT REGISTRATION & APPROVAL (Image 2)
         ============================================================== */}
      {activeTab === 'registration' && (
        <div className="space-y-4">
          {/* Header Bar matching Image 2 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-0.5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 border border-purple-100 rounded-xl shadow-xs">
                <Users className="h-7 w-7 text-[#6222cc]" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Tenant Registration &amp; Approval
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Register new tenants, review details, approve and activate
                </p>
              </div>
            </div>

            <Button
              onClick={openCreateAppModal}
              className="bg-[#521cb0] hover:bg-[#4338CA] text-white font-medium text-xs sm:text-sm px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Tenant Manually</span>
            </Button>
          </div>

          {/* 4 Metric Cards matching Image 2 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 text-[#6222cc] rounded-xl shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">New Registrations</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-2xl font-bold text-slate-900">
                    {pendingTenants.filter((t) => t.status !== 'Approved' && t.status !== 'Rejected').length}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#ede9fe] text-[#6d28d9]">
                    Pending Approval
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Approved Tenants</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-2xl font-bold text-slate-900">
                    {pendingTenants.filter((t) => t.status === 'Approved').length}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 text-[#6222cc] rounded-xl shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Active Tenants</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">
                  {tenantsLifecycle.filter((t) => t.status === 'Active').length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl shrink-0">
                <XCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Rejected / On Hold</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">
                  {pendingTenants.filter((t) => t.status === 'Rejected').length}
                </p>
              </div>
            </div>
          </div>

          {/* Registration Flow & Sources matching Image 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left 8 cols: Registration Flow */}
            <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Layers className="h-4.5 w-4.5 text-[#6222cc]" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Registration Flow</h3>
                  <p className="text-xs text-slate-500">How a tenant gets onboarded</p>
                </div>
              </div>

              <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-200/60 overflow-x-auto">
                <div className="flex items-center justify-between min-w-[650px] gap-2">
                  {[
                    { step: '1. Register', sub: '(Online Form)', icon: FileText, color: 'text-[#6222cc]' },
                    { step: '2. Verify', sub: 'Email / Mobile', icon: Mail, color: 'text-blue-500' },
                    { step: '3. Admin', sub: 'Review', icon: Search, color: 'text-[#6222cc]' },
                    { step: '4. Approve', sub: 'or Reject', icon: CheckCircle2, color: 'text-emerald-700', isHighlighted: true },
                    { step: '5. Tenant', sub: 'Activated (Access & Setup)', icon: Building2, color: 'text-[#6222cc]' },
                  ].map((s, idx, arr) => {
                    const SIcon = s.icon;
                    return (
                      <React.Fragment key={s.step}>
                        <div
                          className={cn(
                            'flex-1 p-2.5 rounded-xl border text-center shadow-2xs space-y-1',
                            s.isHighlighted
                              ? 'bg-emerald-50/80 border-emerald-300 text-emerald-800'
                              : 'bg-white border-slate-200'
                          )}
                        >
                          <SIcon className={cn('h-4 w-4 mx-auto', s.color)} />
                          <p className="text-xs font-bold text-slate-900">{s.step}</p>
                          <p className="text-[10px] text-slate-500">{s.sub}</p>
                        </div>
                        {idx < arr.length - 1 && (
                          <ArrowRight className="h-4 w-4 text-[#6222cc]/60 shrink-0" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right 4 cols: Registration Sources */}
            <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Zap className="h-4.5 w-4.5 text-[#6222cc]" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Registration Sources</h3>
                </div>
              </div>

              <div className="space-y-2.5 pt-1 text-xs">
                {[
                  { label: 'pegatto.in (Customer Sign-up)', checked: true },
                  { label: 'Partner Portal (Partner Onboarding)', checked: true },
                  { label: 'Referral / Invite Link', checked: true },
                  { label: 'Manual Registration (by Admin)', checked: false },
                ].map((src, i) => (
                  <label key={i} className="flex items-center gap-2 text-slate-800 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked={src.checked}
                      className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-4 w-4 accent-[#6222cc]"
                    />
                    <span>{src.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Pending Tenant Approvals + Tenant Details (Selected) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 7 cols: Table */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Clock className="h-4.5 w-4.5 text-[#6222cc]" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Tenant Applications ({pendingTenants.length})
                  </h3>
                </div>

                <div className="flex items-center gap-2 max-w-xs ml-auto">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      value={searchPending}
                      onChange={(e) => setSearchPending(e.target.value)}
                      placeholder="Search tenant..."
                      className="pl-8 pr-3 py-1 text-xs h-8 bg-white border-slate-200 rounded-lg placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-[#6222cc]"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2.5 text-xs bg-white border-slate-200 hover:bg-purple-50 text-[#6222cc] hover:border-purple-200 gap-1 rounded-lg font-semibold"
                  >
                    <Filter className="h-3 w-3 text-[#6222cc]" />
                    <span>Filters</span>
                  </Button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                      <th className="py-2.5 px-3 w-8 text-center">
                        <input type="checkbox" className="rounded border-slate-300 accent-[#6222cc]" />
                      </th>
                      <th className="py-2.5 px-2 w-8 text-center">#</th>
                      <th className="py-2.5 px-3">Organization / Tenant Name</th>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">Requested On</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-center w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingTenants.map((pt, idx) => (
                      <tr
                        key={pt.id}
                        onClick={() => setSelectedPendingTenantId(pt.id)}
                        className={cn(
                          'hover:bg-slate-50/80 transition-colors cursor-pointer',
                          selectedPendingTenantId === pt.id ? 'bg-purple-50/40' : ''
                        )}
                      >
                        <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" className="rounded border-slate-300 accent-[#6222cc]" />
                        </td>
                        <td className="py-2.5 px-2 text-center text-slate-500 font-semibold text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{pt.name}</td>
                        <td className="py-2.5 px-3 text-slate-700">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#ede9fe] text-[#6d28d9]">
                            {renderProductIcon(pt.productIcon)}
                            <span>{pt.product}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 text-[11px]">{pt.requestedOn}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#fef3c7] text-[#b45309]">
                            {pt.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedPendingTenantId(pt.id)}
                              className="p-1 text-[#6222cc] hover:bg-purple-50 rounded"
                              title="View"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditAppModal(pt)}
                              className="p-1 text-slate-500 hover:text-indigo-600"
                              title="Edit Application"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            {pt.status !== 'Approved' && pt.status !== 'Rejected' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveTenant(pt.id, pt.name)}
                                  className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                                  title="Approve"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectTenant(pt.id, pt.name)}
                                  className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                                  title="Reject"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pendingTenants.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                          No pending applications found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right 5 cols: Tenant Details (Selected) */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Building2 className="h-4.5 w-4.5 text-[#6222cc]" />
                <h3 className="text-sm font-bold text-slate-900">Tenant Details (Selected)</h3>
              </div>

              {selectedPendingTenant ? (
                <>
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-medium">Organization Name</span>
                      <span className="col-span-2 font-bold text-slate-900">{selectedPendingTenant.name}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-medium">Contact Person</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{selectedPendingTenant.contactPerson}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-medium">Email</span>
                      <span className="col-span-2 text-indigo-600 font-medium">{selectedPendingTenant.email}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-medium">Mobile</span>
                      <span className="col-span-2 text-slate-800">{selectedPendingTenant.mobile}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-medium">Product (Edition)</span>
                      <span className="col-span-2 font-semibold text-slate-900">
                        {selectedPendingTenant.product.toLowerCase().startsWith('pegatto')
                          ? selectedPendingTenant.product
                          : `Pegatto ${selectedPendingTenant.product}`}{' '}
                        ({selectedPendingTenant.plan})
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-medium">Expected Users</span>
                      <span className="col-span-2 text-slate-800 font-bold">{selectedPendingTenant.expectedUsers}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-medium">Registered On</span>
                      <span className="col-span-2 text-slate-600">{selectedPendingTenant.requestedOn}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    {selectedPendingTenant.status !== 'Approved' && selectedPendingTenant.status !== 'Rejected' && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleApproveTenant(selectedPendingTenant.id, selectedPendingTenant.name)}
                          className="flex-1 h-8.5 text-xs font-semibold text-emerald-700 border-emerald-500 hover:bg-emerald-50 gap-1 rounded-lg"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleRejectTenant(selectedPendingTenant.id, selectedPendingTenant.name)}
                          className="flex-1 h-8.5 text-xs font-semibold text-rose-700 border-rose-300 hover:bg-rose-50 gap-1 rounded-lg"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </Button>
                      </>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openEditAppModal(selectedPendingTenant)}
                      className="flex-1 h-8.5 text-xs font-semibold text-slate-700 border-slate-200 hover:bg-slate-50 gap-1 rounded-lg"
                    >
                      <FileText className="h-3.5 w-3.5 text-indigo-600" />
                      <span>View & Edit</span>
                    </Button>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-slate-500 space-y-2">
                  <Building2 className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">No application selected</p>
                  <p className="text-[11px] text-slate-400">Select an application from the table to view its details.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          SCREEN 3: TENANT STATUS & LIFECYCLE (Image 5)
         ============================================================== */}
      {activeTab === 'lifecycle' && (
        <div className="space-y-4">
          {/* Header Bar matching Image 5 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-0.5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-xl shadow-xs">
                <Building2 className="h-7 w-7 text-[#6222cc]" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Tenant Status & Lifecycle
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Track, manage and control the complete tenant lifecycle from registration to offboarding
                </p>
              </div>
            </div>

            {/* Top Right Controls */}
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs shadow-xs">
                <span className="text-slate-400 font-medium">Product</span>
                <select className="bg-transparent border-none outline-hidden font-semibold text-slate-800 cursor-pointer">
                  <option value="All Products">All Products</option>
                  <option value="Education">Education</option>
                  <option value="IT">IT</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs shadow-xs">
                <span className="text-slate-400 font-medium">Plan</span>
                <select className="bg-transparent border-none outline-hidden font-semibold text-slate-800 cursor-pointer">
                  <option value="All Plans">All Plans</option>
                  <option value="Standard">Standard</option>
                  <option value="Professional">Professional</option>
                </select>
              </div>

              <Button
                onClick={() => toast.success('Register Tenant modal')}
                className="bg-[#6222cc] hover:bg-[#521cb0] text-white font-medium text-xs sm:text-sm px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Register Tenant</span>
              </Button>
            </div>
          </div>

          {/* 6 Metric Cards matching Image 5 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-3.5 flex items-center gap-2.5">
              <div className="p-2 bg-purple-50 text-purple-600 rounded-xl shrink-0">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Total Tenants</p>
                <p className="text-xl font-bold text-slate-900">{tenantsLifecycle.length}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-3.5 flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="text-[11px] font-semibold text-slate-500">Active</p>
                <div className="flex items-center gap-1">
                  <span className="text-xl font-bold text-slate-900">
                    {tenantsLifecycle.filter((t) => t.status === 'Active').length}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-3.5 flex items-center gap-2.5">
              <div className="p-2 bg-blue-50 text-[#6222cc] rounded-xl shrink-0">
                <Hourglass className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Trial</p>
                <p className="text-xl font-bold text-slate-900">
                  {tenantsLifecycle.filter((t) => t.status === 'Trial').length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-3.5 flex items-center gap-2.5">
              <div className="p-2 bg-purple-50 text-purple-600 rounded-xl shrink-0">
                <Settings className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Onboarding</p>
                <p className="text-xl font-bold text-slate-900">
                  {tenantsLifecycle.filter((t) => t.status === 'Onboarding').length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-3.5 flex items-center gap-2.5">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl shrink-0">
                <Pause className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Suspended</p>
                <p className="text-xl font-bold text-slate-900">
                  {tenantsLifecycle.filter((t) => t.status === 'Suspended').length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-3.5 flex items-center gap-2.5">
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl shrink-0">
                <XCircle className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Terminated</p>
                <p className="text-xl font-bold text-slate-900">2</p>
              </div>
            </div>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200/80">
            {['Tenant Lifecycle', 'Tenant List', 'Lifecycle History', 'Plan & Subscription', 'Renewals & Expiry'].map(
              (t, i) => (
                <button
                  key={t}
                  type="button"
                  className={cn(
                    'px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap',
                    i === 0
                      ? 'bg-[#6222cc] text-white shadow-xs font-bold'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                  )}
                >
                  {t}
                </button>
              )
            )}
          </div>

          {/* Tenant Lifecycle (End-to-End) Flow Canvas matching Image 5 */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <RefreshCw className="h-4.5 w-4.5 text-[#6222cc]" />
              <h3 className="text-sm font-bold text-slate-900">Tenant Lifecycle (End-to-End)</h3>
            </div>

            <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-200/60 overflow-x-auto">
              <div className="flex items-center justify-between min-w-[900px] gap-3">
                {/* 5 Main Flow Steps */}
                {[
                  { step: '1. Registration', sub: '(Tenant Request)', icon: FileText, color: 'purple' },
                  { step: '2. Approval', sub: '(Admin Review)', icon: CheckCircle2, color: 'blue' },
                  { step: '3. Provisioning', sub: '(Create Tenant, Assign Plan)', icon: Layers, color: 'purple' },
                  { step: '4. Onboarding', sub: '(Configuration, Users, Training)', icon: Users, color: 'blue' },
                  { step: '5. Active', sub: '(Live & In Use)', icon: CheckCircle2, color: 'emerald' },
                ].map((s, idx, arr) => {
                  const SIcon = s.icon;
                  return (
                    <React.Fragment key={s.step}>
                      <div className="flex-1 p-3 rounded-xl border border-slate-200 bg-white text-center shadow-2xs space-y-1">
                        <SIcon className="h-5 w-5 text-[#6222cc] mx-auto" />
                        <p className="text-xs font-bold text-slate-900 leading-tight">{s.step}</p>
                        <p className="text-[10px] text-slate-500 leading-tight">{s.sub}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                    </React.Fragment>
                  );
                })}

                {/* 3 State Branches */}
                <div className="flex flex-col gap-1.5 shrink-0 pl-1 border-l border-dashed border-slate-300">
                  <div className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50/80 flex items-center gap-1.5 text-[11px] font-semibold text-blue-900">
                    <Hourglass className="h-3 w-3 text-[#6222cc] shrink-0" />
                    <span>Trial (Time-bound)</span>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50/80 flex items-center gap-1.5 text-[11px] font-semibold text-amber-900">
                    <Pause className="h-3 w-3 text-amber-600 shrink-0" />
                    <span>Suspended (Temporarily Disabled)</span>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50/80 flex items-center gap-1.5 text-[11px] font-semibold text-rose-900">
                    <XCircle className="h-3 w-3 text-rose-600 shrink-0" />
                    <span>Terminated (Deactivated & Archived)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Tenants (286) Table + Lifecycle Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 9 cols: Tenants Table */}
            <div className="lg:col-span-9 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4.5 w-4.5 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">Tenants ({tenantsLifecycle.length})</h3>
                </div>

                <div className="flex items-center gap-2 max-w-sm ml-auto">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      value={searchLifecycle}
                      onChange={(e) => setSearchLifecycle(e.target.value)}
                      placeholder="Search by tenant name, domain, or ID..."
                      className="pl-8 pr-3 py-1 text-xs h-8 bg-white border-slate-200 rounded-lg placeholder:text-slate-400"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2.5 text-xs bg-white border-slate-200 hover:bg-slate-50 text-slate-700 gap-1 rounded-lg"
                  >
                    <Filter className="h-3 w-3 text-[#6222cc]" />
                    <span>Filters</span>
                  </Button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                      <th className="py-2.5 px-3 w-8 text-center">
                        <input type="checkbox" className="rounded border-slate-300" />
                      </th>
                      <th className="py-2.5 px-2 w-8 text-center">#</th>
                      <th className="py-2.5 px-3">Tenant Name</th>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">Plan</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3">Since</th>
                      <th className="py-2.5 px-3">Next Renewal</th>
                      <th className="py-2.5 px-3 text-center">Lifecycle</th>
                      <th className="py-2.5 px-3 text-center w-20">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tenantsLifecycle.map((t, idx) => (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 text-center">
                          <input type="checkbox" className="rounded border-slate-300" />
                        </td>
                        <td className="py-2.5 px-2 text-center text-slate-500 font-semibold text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{t.name}</td>
                        <td className="py-2.5 px-3 text-slate-700">
                          <div className="flex items-center gap-1.5">
                            {renderProductIcon(t.productIcon)}
                            <span>{t.product}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{t.plan}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={cn(
                              'inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold',
                              t.status === 'Active'
                                ? 'bg-emerald-100 text-emerald-700'
                                : t.status === 'Onboarding'
                                  ? 'bg-purple-100 text-purple-700'
                                  : t.status === 'Trial'
                                    ? 'bg-blue-100 text-[#6222cc]'
                                    : t.status === 'Suspended'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-rose-100 text-rose-700'
                            )}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 text-[11px]">{t.since}</td>
                        <td className="py-2.5 px-3 text-slate-600 text-[11px]">{t.nextRenewal}</td>
                        <td className="py-2.5 px-3 text-center">
                          {/* Dot chain */}
                          <div className="flex items-center justify-center gap-1">
                            {[1, 2, 3, 4].map((dot) => (
                              <span
                                key={dot}
                                className={cn(
                                  'w-2 h-2 rounded-full',
                                  dot <= t.lifecycleStage
                                    ? t.status === 'Active'
                                      ? 'bg-emerald-500'
                                      : t.status === 'Onboarding'
                                        ? 'bg-purple-500'
                                        : t.status === 'Trial'
                                          ? 'bg-blue-500'
                                          : t.status === 'Suspended'
                                            ? 'bg-amber-500'
                                            : 'bg-rose-500'
                                    : 'bg-slate-200'
                                )}
                              />
                            ))}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => router.push('/customer/overview')}
                              className="p-1 text-slate-500 hover:text-[#6222cc]"
                              title="View"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toast.info(`Editing ${t.name}`)}
                              className="p-1 text-slate-500 hover:text-[#6222cc]"
                              title="Edit"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toast.info(`More options for ${t.name}`)}
                              className="p-1 text-slate-400 hover:text-slate-700"
                              title="More"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right 3 cols: Lifecycle Actions */}
            <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Settings className="h-4.5 w-4.5 text-[#6222cc]" />
                <h3 className="text-sm font-bold text-slate-900">Lifecycle Actions</h3>
              </div>

              <div className="space-y-2">
                {[
                  { label: 'Change Status', icon: RefreshCw },
                  { label: 'Extend Trial', icon: Calendar },
                  { label: 'Upgrade / Downgrade Plan', icon: Layers },
                  { label: 'Suspend Tenant', icon: Pause },
                  { label: 'Terminate Tenant', icon: XCircle },
                  { label: 'View Lifecycle History', icon: Clock },
                ].map((act) => {
                  const AIcon = act.icon;
                  return (
                    <Button
                      key={act.label}
                      type="button"
                      variant="outline"
                      onClick={() => toast.info(`${act.label} action triggered`)}
                      className="w-full h-8.5 text-xs font-semibold border-slate-200 hover:bg-slate-50 text-slate-800 justify-start gap-2 rounded-lg"
                    >
                      <AIcon className="h-3.5 w-3.5 text-[#6222cc]" />
                      <span>{act.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          SCREEN 4: TENANT DATA EXPORT & DELETION (Images 3 & 4)
         ============================================================== */}
      {activeTab === 'export-deletion' && (
        <div className="space-y-4">
          {/* Header Bar matching Images 3 & 4 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-0.5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 border border-purple-100 rounded-xl shadow-xs">
                <Database className="h-7 w-7 text-[#6222cc]" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Tenant Data Export &amp; Deletion
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Export tenant data for backup, migration or compliance, and securely delete tenant data when required
                </p>
              </div>
            </div>
          </div>

          {/* 4 Metric Cards matching Images 3 & 4 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-purple-50 text-[#6222cc] rounded-xl shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Total Tenants</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">{tenantsLifecycle.length}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 text-[#6222cc] rounded-xl shrink-0">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Total Exports</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">
                  {apiExports?.kpis?.total_exports ?? exportHistory.filter((j) => j.action === 'Export').length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Total Deletions</p>
                <p className="text-2xl font-bold text-slate-900 mt-0.5">
                  {apiExports?.kpis?.total_deletions ?? exportHistory.filter((j) => j.action === 'Deletion').length}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Retention Policies</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {apiExports?.kpis?.retention_policies_count ?? 0} Active
                </p>
              </div>
            </div>
          </div>

          {/* Sub Navigation Tabs Bar matching Image 1 */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { key: 'export', label: 'Data Export', icon: Download },
              { key: 'deletion', label: 'Data Deletion', icon: Trash2 },
              { key: 'history', label: 'Export & Deletion History', icon: Clock },
              { key: 'policy', label: 'Retention & Policy', icon: Shield },
            ].map((st) => {
              const SIcon = st.icon;
              const isSelected = exportSubTab === st.key;
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => {
                    setExportSubTab(st.key as any);
                    router.push(`/tenant-management/export-deletion?tab=${st.key}`);
                  }}
                  className={cn(
                    'px-4 py-2 text-xs md:text-sm font-semibold rounded-xl flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer',
                    isSelected
                      ? 'bg-[#6222cc] text-white shadow-xs font-bold'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-2xs'
                  )}
                >
                  <SIcon className={cn('h-4 w-4', isSelected ? 'text-white' : 'text-slate-700')} />
                  <span>{st.label}</span>
                </button>
              );
            })}
          </div>

          {/* VIEW A1: Data Export Form */}
          {exportSubTab === 'export' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Top-Left 8 cols: Export Tenant Data Form */}
                <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Download className="h-4.5 w-4.5 text-[#6222cc]" />
                    <h3 className="text-sm font-bold text-slate-900">Export Tenant Data</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="text-slate-700 font-semibold block mb-1">
                        Select Tenant <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={exportTenant}
                        onChange={(e) => setExportTenant(e.target.value)}
                        className="w-full h-8.5 px-2.5 border border-slate-200 rounded-lg bg-white text-slate-800 outline-hidden font-medium"
                      >
                        {tenantsLifecycle.length > 0 ? (
                          tenantsLifecycle.map((t) => (
                            <option key={t.id} value={t.name}>
                              {t.name} ({t.id})
                            </option>
                          ))
                        ) : (
                          <option value="">No tenants available</option>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-700 font-semibold block mb-1">
                        Data Format <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={exportFormat}
                        onChange={(e) => setExportFormat(e.target.value)}
                        className="w-full h-8.5 px-2.5 border border-slate-200 rounded-lg bg-white text-slate-800 outline-hidden font-medium"
                      >
                        <option value="ZIP (CSV + JSON + Attachments)">ZIP (CSV + JSON + Attachments)</option>
                        <option value="JSON Only">JSON Only</option>
                        <option value="CSV Flat Tables">CSV Flat Tables</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-700 font-semibold block mb-1">
                        Data Scope <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={exportScope}
                        onChange={(e) => setExportScope(e.target.value)}
                        className="w-full h-8.5 px-2.5 border border-slate-200 rounded-lg bg-white text-slate-800 outline-hidden font-medium"
                      >
                        <option value="All Data (Recommended)">All Data (Recommended)</option>
                        <option value="Business Data Only">Business Data Only</option>
                        <option value="User & Role Manifests">User & Role Manifests</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-700 font-semibold block mb-1">Date Range</label>
                      <Input
                        value={exportDateRange}
                        onChange={(e) => setExportDateRange(e.target.value)}
                        className="h-8.5 text-xs bg-white border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 bg-purple-50/70 border border-purple-200 rounded-lg text-xs text-purple-900 flex items-center gap-2">
                    <Database className="h-4 w-4 text-[#6222cc] shrink-0" />
                    <span>The export will include master data, transactions, documents and configuration settings.</span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setExportFormat('ZIP (CSV + JSON + Attachments)');
                        setExportScope('All Data (Recommended)');
                        setExportDateRange('All Dates');
                        toast.info('Export settings reset');
                      }}
                      className="h-8.5 px-4 text-xs bg-white border-slate-200"
                    >
                      Reset
                    </Button>
                    <Button
                      type="button"
                      disabled={isCreatingExportJob || isStreamingExport || !exportTenant}
                      onClick={async () => {
                        const fmt = exportFormat.startsWith('JSON')
                          ? 'JSON'
                          : exportFormat.startsWith('CSV')
                            ? 'CSV'
                            : 'ZIP';
                        try {
                          const created: any = await createExportJobApi({
                            tenant_name: exportTenant,
                            action: 'Export',
                            data_scope: exportScope,
                            file_format: fmt,
                            status: 'Processing',
                          }).unwrap();
                          if (created?.data?.id) {
                            await streamExportJob(created.data.id);
                            await downloadExportZip(created.data.id, exportTenant, created.data.job_id);
                          }
                          toast.success(`Exported & downloaded Excel ZIP for ${exportTenant}!`);
                          refetchExports();
                        } catch (err: any) {
                          toast.error(err?.data?.message || err?.message || 'Failed to export tenant data.');
                        }
                      }}
                      className="h-8.5 px-4 text-xs font-semibold bg-[#6366f1] hover:bg-[#5046e5] text-white gap-1.5 rounded-lg"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isStreamingExport || isCreatingExportJob ? 'Streaming Export...' : 'Export Data'}</span>
                    </Button>
                  </div>
                </div>

                {/* Top-Right 4 cols: Live Streaming Export Progress */}
                <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-3.5">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <RefreshCw
                      className={cn(
                        'h-4.5 w-4.5 text-[#6366f1]',
                        (isStreamingExport || isCreatingExportJob) && 'animate-spin'
                      )}
                    />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Export Status</h3>
                      <p className="text-xs text-slate-500">
                        Tenant: {exportTenant || '—'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-700">
                        {isStreamingExport
                          ? 'Streaming Export...'
                          : latestExportJobForTenant
                            ? `Latest Job (${latestExportJobForTenant.id})`
                            : 'Ready to Export'}
                      </span>
                      <span className="text-[#6366f1]">
                        {exportStreamProgress !== null
                          ? `${exportStreamProgress}%`
                          : latestExportJobForTenant?.status === 'Completed'
                            ? '100%'
                            : '0%'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          latestExportJobForTenant?.status === 'Failed' && !isStreamingExport
                            ? 'bg-rose-500'
                            : 'bg-[#6366f1]'
                        )}
                        style={{
                          width: `${exportStreamProgress !== null
                              ? exportStreamProgress
                              : latestExportJobForTenant?.status === 'Completed'
                                ? 100
                                : 0
                            }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                    <span>
                      Active Users:{' '}
                      <strong className="text-slate-900">
                        {selectedExportTenantObj?.active_users ?? 0} / {selectedExportTenantObj?.total_seats ?? 0}
                      </strong>
                    </span>
                    <span>
                      Size:{' '}
                      <strong className="text-slate-900">
                        {latestExportJobForTenant?.fileSize || `${selectedExportTenantObj?.storage_gb ?? 0} GB`}
                      </strong>
                    </span>
                  </div>

                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-800 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>
                      {exportStreamMessage
                        ? exportStreamMessage
                        : latestExportJobForTenant
                          ? `Last ${latestExportJobForTenant.status}: ${latestExportJobForTenant.dateTime}`
                          : 'No export job executed yet for this tenant.'}
                    </span>
                  </div>

                  {exportStreamLogs.length > 0 && (
                    <div className="bg-slate-900 text-slate-100 rounded-lg p-2.5 font-mono text-[11px] space-y-1 max-h-28 overflow-y-auto">
                      {exportStreamLogs.map((line, i) => (
                        <div key={i} className="truncate">
                          {line}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* VIEW A2: Data Deletion Form (Exact Match with Image media_1795282323413_111e096f.jpg) */}
          {exportSubTab === 'deletion' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start font-sans">
              {/* Left Column: Delete Tenant Data Form (6 cols) */}
              <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Trash2 className="h-5 w-5 text-[#6222cc]" />
                  <h3 className="text-sm font-bold text-slate-900">Delete Tenant Data</h3>
                </div>

                <div className="space-y-3.5 text-xs">
                  {/* Select Tenant */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Select Tenant <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="h-4 w-4 text-[#6222cc] absolute left-3 top-2.5" />
                      <select
                        value={deleteTenant}
                        onChange={(e) => setDeleteTenant(e.target.value)}
                        className="w-full h-9 pl-9 pr-8 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-900 outline-none cursor-pointer appearance-none"
                      >
                        {tenantsLifecycle.length > 0 ? (
                          tenantsLifecycle.map((t) => (
                            <option key={t.id} value={t.name}>
                              {t.name} ({t.id})
                            </option>
                          ))
                        ) : (
                          <option value="">No tenants available</option>
                        )}
                      </select>
                      <ChevronDown className="h-4 w-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  {/* Deletion Type */}
                  <div className="space-y-1.5 pt-0.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Deletion Type <span className="text-red-500">*</span>
                    </label>
                    <div className="space-y-2">
                      <label
                        onClick={() => setDeletionType('soft')}
                        className="flex items-start gap-2.5 cursor-pointer"
                      >
                        <div className="pt-0.5">
                          <div
                            className={cn(
                              'w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all',
                              deletionType === 'soft'
                                ? 'border-[#6222cc]'
                                : 'border-slate-300'
                            )}
                          >
                            {deletionType === 'soft' && (
                              <div className="w-2 h-2 rounded-full bg-[#6222cc]" />
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-900">
                            Soft Delete (Recommended)
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            Disables tenant access and retains data for the retention period (e.g., 5 years).
                          </p>
                        </div>
                      </label>

                      <label
                        onClick={() => setDeletionType('permanent')}
                        className="flex items-start gap-2.5 cursor-pointer pt-1"
                      >
                        <div className="pt-0.5">
                          <div
                            className={cn(
                              'w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all',
                              deletionType === 'permanent'
                                ? 'border-[#6222cc]'
                                : 'border-slate-300'
                            )}
                          >
                            {deletionType === 'permanent' && (
                              <div className="w-2 h-2 rounded-full bg-[#6222cc]" />
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-900">
                            Permanent Delete
                          </span>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            Permanently and irreversibly removes all tenant data (not recoverable).
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Data Scope */}
                  <div className="space-y-1.5 pt-0.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Data Scope <span className="text-red-500">*</span>
                    </label>
                    <div className="space-y-1.5 pl-0.5 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-900">
                        <input
                          type="checkbox"
                          checked={deleteScopeAll}
                          onChange={(e) => {
                            setDeleteScopeAll(e.target.checked);
                            if (e.target.checked) {
                              setDeleteScopeItems({
                                users: false,
                                business: false,
                                docs: false,
                                config: false,
                                audit: false,
                              });
                            }
                          }}
                          className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-4 w-4"
                        />
                        <span>All Tenant Data</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium pl-2">
                        <input
                          type="checkbox"
                          checked={deleteScopeItems.users || deleteScopeAll}
                          disabled={deleteScopeAll}
                          onChange={(e) =>
                            setDeleteScopeItems({ ...deleteScopeItems, users: e.target.checked })
                          }
                          className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5"
                        />
                        <span>Users &amp; Roles</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium pl-2">
                        <input
                          type="checkbox"
                          checked={deleteScopeItems.business || deleteScopeAll}
                          disabled={deleteScopeAll}
                          onChange={(e) =>
                            setDeleteScopeItems({ ...deleteScopeItems, business: e.target.checked })
                          }
                          className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5"
                        />
                        <span>Business Data (Leads, Deals, Projects etc.)</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium pl-2">
                        <input
                          type="checkbox"
                          checked={deleteScopeItems.docs || deleteScopeAll}
                          disabled={deleteScopeAll}
                          onChange={(e) =>
                            setDeleteScopeItems({ ...deleteScopeItems, docs: e.target.checked })
                          }
                          className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5"
                        />
                        <span>Documents &amp; Attachments</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium pl-2">
                        <input
                          type="checkbox"
                          checked={deleteScopeItems.config || deleteScopeAll}
                          disabled={deleteScopeAll}
                          onChange={(e) =>
                            setDeleteScopeItems({ ...deleteScopeItems, config: e.target.checked })
                          }
                          className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5"
                        />
                        <span>Configurations &amp; Settings</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium pl-2">
                        <input
                          type="checkbox"
                          checked={deleteScopeItems.audit || deleteScopeAll}
                          disabled={deleteScopeAll}
                          onChange={(e) =>
                            setDeleteScopeItems({ ...deleteScopeItems, audit: e.target.checked })
                          }
                          className="rounded border-slate-300 text-[#6222cc] focus:ring-[#6222cc] h-3.5 w-3.5"
                        />
                        <span>Audit Logs</span>
                      </label>
                    </div>
                  </div>

                  {/* Reason for Deletion */}
                  <div className="space-y-1 pt-0.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Reason for Deletion <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={2}
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 outline-none focus:border-[#6222cc] resize-none"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => toast.info('Deletion action cancelled')}
                      className="h-9 px-5 text-xs font-semibold text-[#6222cc] border-purple-200 hover:bg-purple-50 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      disabled={isCreatingExportJob || !deleteTenant}
                      onClick={async () => {
                        const selectedScopes = deleteScopeAll
                          ? 'All Tenant Data'
                          : Object.entries(deleteScopeItems)
                            .filter(([, checked]) => checked)
                            .map(([key]) => key)
                            .join(', ') || 'All Tenant Data';
                        try {
                          await createExportJobApi({
                            tenant_name: deleteTenant,
                            action: 'Deletion',
                            data_scope: selectedScopes,
                            deletion_type: deletionType === 'soft' ? 'Soft Delete' : 'Permanent Purge',
                            reason: deleteReason,
                            status: 'Completed',
                          }).unwrap();
                          toast.success(`Tenant deletion job recorded for ${deleteTenant}`);
                          refetchExports();
                        } catch (err: any) {
                          toast.error(err?.data?.message || 'Failed to submit deletion job.');
                        }
                      }}
                      className="h-9 px-4 text-xs font-semibold bg-[#dc2626] hover:bg-[#b91c1c] text-white gap-1.5 rounded-lg shadow-xs cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{isCreatingExportJob ? 'Submitting...' : 'Delete Tenant Data'}</span>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Right Column: Deletion Preview & Policy/Lifecycle (6 cols) */}
              <div className="lg:col-span-6 space-y-4">
                {/* Top Card: Deletion Preview */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Search className="h-4.5 w-4.5 text-[#6222cc]" />
                    <h3 className="text-sm font-bold text-slate-900">Deletion Preview</h3>
                  </div>

                  <div className="overflow-hidden border border-slate-100 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50/80 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                          <th className="py-2.5 px-3 font-bold">Data Category</th>
                          <th className="py-2.5 px-3 font-bold text-right">Records</th>
                          <th className="py-2.5 px-3 font-bold text-right">Size</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        <tr className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 flex items-center gap-2 text-slate-800">
                            <Users className="h-4 w-4 text-[#6366f1]" />
                            <span>Active Users &amp; Seats</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                            {selectedDeleteTenantObj?.active_users ?? 0} / {selectedDeleteTenantObj?.total_seats ?? 0}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">Core</td>
                        </tr>
                        <tr className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 flex items-center gap-2 text-slate-800">
                            <Database className="h-4 w-4 text-[#6366f1]" />
                            <span>Tenant Domain &amp; Product</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                            {selectedDeleteTenantObj?.product_name || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                            {selectedDeleteTenantObj?.plan_name || 'Standard'}
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 flex items-center gap-2 text-slate-800">
                            <FileText className="h-4 w-4 text-[#6366f1]" />
                            <span>Provisioned Storage</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">Quota Limit</td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                            {selectedDeleteTenantObj?.storage_gb ?? 0} GB
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 flex items-center gap-2 text-slate-800">
                            <Settings className="h-4 w-4 text-[#6366f1]" />
                            <span>Database / Status</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                            {selectedDeleteTenantObj?.domain || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                            {selectedDeleteTenantObj?.status || '—'}
                          </td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr className="bg-[#f5f3ff] text-slate-900 font-bold border-t border-purple-200">
                          <td className="py-2.5 px-3">Selected Tenant ({selectedDeleteTenantObj?.tenant_code || '—'})</td>
                          <td className="py-2.5 px-3 text-right font-mono">
                            {selectedDeleteTenantObj?.active_users ?? 0} users
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-purple-900">
                            {selectedDeleteTenantObj?.storage_gb ?? 0} GB
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Bottom Row: Deletion Policy & Deletion Lifecycle (2 cards side by side) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Card 1: Deletion Policy */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4.5 space-y-3">
                    <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                      <Shield className="h-4 w-4 text-[#6222cc]" />
                      <h4 className="text-xs font-bold text-slate-900">Deletion Policy</h4>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-slate-700 leading-tight">Data is retained for 5 years (after soft delete).</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-slate-700 leading-tight">Permanent deletion is irreversible and cannot be undone.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-slate-700 leading-tight">A full deletion log is maintained for compliance (GDPR/DPDP).</span>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Deletion Lifecycle */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4.5 space-y-3">
                    <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                      <Clock className="h-4 w-4 text-[#6222cc]" />
                      <h4 className="text-xs font-bold text-slate-900">Deletion Lifecycle</h4>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            className={cn(
                              'h-4 w-4 shrink-0',
                              latestDeletionJobForTenant ? 'text-emerald-600' : 'text-slate-300'
                            )}
                          />
                          <span className="font-semibold text-slate-800">
                            {latestDeletionJobForTenant
                              ? `Job ${latestDeletionJobForTenant.id}`
                              : 'Request Submission'}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-600">
                          {latestDeletionJobForTenant ? latestDeletionJobForTenant.dateTime : 'Pending'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            className={cn(
                              'h-4 w-4 shrink-0',
                              latestDeletionJobForTenant?.status === 'Completed'
                                ? 'text-emerald-600'
                                : 'text-slate-300'
                            )}
                          />
                          <span className="font-semibold text-slate-800">Execution Status</span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-600">
                          {latestDeletionJobForTenant?.status || 'Not Submitted'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW B: Export & Deletion History Table (Image 3) */}
          {exportSubTab === 'history' && (
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Clock className="h-4.5 w-4.5 text-[#6222cc]" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Export & Deletion History</h3>
                  <p className="text-xs text-slate-500">
                    Track all tenant data export and deletion activities with status, details and downloadable logs.
                  </p>
                </div>
              </div>

              {/* Filters Bar matching Image 3 */}
              <div className="flex flex-wrap items-center gap-3 p-3 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Tenant</span>
                  <select
                    value={historyTenantFilter}
                    onChange={(e) => setHistoryTenantFilter(e.target.value)}
                    className="h-8 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-800 font-medium outline-hidden"
                  >
                    <option value="All Tenants">All Tenants</option>
                    {tenantsLifecycle.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Action</span>
                  <select
                    value={historyActionFilter}
                    onChange={(e) => setHistoryActionFilter(e.target.value)}
                    className="h-8 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-800 font-medium outline-hidden"
                  >
                    <option value="All">All (Export & Deletion)</option>
                    <option value="Export">Export Only</option>
                    <option value="Deletion">Deletion Only</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Status</span>
                  <select
                    value={historyStatusFilter}
                    onChange={(e) => setHistoryStatusFilter(e.target.value)}
                    className="h-8 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-800 font-medium outline-hidden"
                  >
                    <option value="All Status">All Status</option>
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Failed">Failed</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Date Range</span>
                  <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>All Dates</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <Button
                    size="sm"
                    onClick={() => refetchExports()}
                    className="h-8 px-4 text-xs font-semibold bg-[#6366f1] hover:bg-[#5046e5] text-white rounded-lg shadow-xs cursor-pointer"
                  >
                    Refresh
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setHistoryTenantFilter('All Tenants');
                      setHistoryActionFilter('All');
                      setHistoryStatusFilter('All Status');
                    }}
                    className="h-8 px-3 text-xs bg-white border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg cursor-pointer"
                  >
                    Reset
                  </Button>
                </div>
              </div>

              {/* History Records Table */}
              <div className="border border-slate-200/90 rounded-xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 text-[11px]">
                      <th className="py-2.5 px-3 w-8 text-center font-bold text-slate-900">#</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Date &amp; Time ⇅</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Tenant ⇅</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Action ⇅</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Data Scope</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Initiated By</th>
                      <th className="py-2.5 px-3 font-bold text-slate-900">Status</th>
                      <th className="py-2.5 px-3 text-center font-bold text-slate-900">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {paginatedExportHistory.length > 0 ? (
                      paginatedExportHistory.map((row: any, idx) => (
                        <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-3 text-center text-slate-500 font-semibold text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 font-mono text-[11px]">{row.dateTime}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-900">{row.tenant}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold',
                                row.action === 'Export'
                                  ? 'bg-[#ede9fe] text-[#6d28d9]'
                                  : 'bg-[#fee2e2] text-[#b91c1c]'
                              )}
                            >
                              {row.action === 'Export' ? (
                                <Upload className="h-3 w-3" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                              <span>{row.action}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{row.dataScope}</td>
                          <td className="py-2.5 px-3 text-slate-600">{row.initiatedBy}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold',
                                row.status === 'Completed'
                                  ? 'bg-[#dcfce7] text-[#15803d]'
                                  : 'bg-[#fee2e2] text-[#b91c1c]'
                              )}
                            >
                              {row.status === 'Completed' ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 text-rose-600" />
                              )}
                              <span>{row.status}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {row.status === 'Completed' && row.action === 'Export' && row.dbId && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    try {
                                      await downloadExportZip(row.dbId, row.tenant, row.id);
                                      toast.success(`Downloaded Excel ZIP archive for ${row.tenant}`);
                                    } catch (err: any) {
                                      toast.error(err?.message || `Failed to download archive for ${row.tenant}`);
                                    }
                                  }}
                                  className="h-6.5 text-[11px] px-2 bg-white border-purple-200 text-[#6366f1] hover:bg-purple-50 gap-1 rounded font-semibold cursor-pointer"
                                >
                                  <Download className="h-3 w-3 text-[#6222cc]" />
                                  <span>Download</span>
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedJobLog(row)}
                                className="h-6.5 text-[11px] px-2 bg-white border-slate-200 text-slate-700 hover:bg-slate-50 gap-1 rounded font-medium cursor-pointer"
                              >
                                <FileText className="h-3 w-3 text-slate-500" />
                                <span>Log</span>
                              </Button>
                              {row.status === 'Failed' && row.dbId && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    try {
                                      await updateExportJobApi({
                                        id: row.dbId,
                                        data: { status: 'Completed' },
                                      }).unwrap();
                                      toast.success(`Retried and completed job ${row.id}`);
                                      refetchExports();
                                    } catch {
                                      toast.error(`Failed to retry job ${row.id}`);
                                    }
                                  }}
                                  className="h-6.5 text-[11px] px-2 bg-white border-purple-200 text-[#6366f1] hover:bg-purple-50 gap-1 rounded font-semibold cursor-pointer"
                                >
                                  <RefreshCw className="h-3 w-3 text-[#6222cc]" />
                                  <span>Retry</span>
                                </Button>
                              )}
                              {row.dbId && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    try {
                                      await deleteExportJobApi(row.dbId).unwrap();
                                      toast.success(`Deleted job ${row.id}`);
                                      refetchExports();
                                    } catch {
                                      toast.error(`Failed to delete job ${row.id}`);
                                    }
                                  }}
                                  className="h-6.5 text-[11px] px-2 bg-white border-rose-200 text-rose-600 hover:bg-rose-50 gap-1 rounded font-medium cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3 text-rose-600" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                          No export or deletion jobs found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Live Pagination */}
              <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                <span>
                  Showing {filteredExportHistory.length === 0 ? 0 : (Math.min(historyPage, historyTotalPages) - 1) * historyPageSize + 1} –{' '}
                  {Math.min(Math.min(historyPage, historyTotalPages) * historyPageSize, filteredExportHistory.length)} of{' '}
                  {filteredExportHistory.length} records
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={historyPage <= 1}
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    className="p-1 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  {Array.from({ length: historyTotalPages }, (_, i) => i + 1).map((pg) => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => setHistoryPage(pg)}
                      className={cn(
                        'w-6 h-6 rounded text-xs cursor-pointer',
                        Math.min(historyPage, historyTotalPages) === pg
                          ? 'bg-[#6366f1] text-white font-bold'
                          : 'border border-slate-200 hover:bg-slate-50'
                      )}
                    >
                      {pg}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={historyPage >= historyTotalPages}
                    onClick={() => setHistoryPage((p) => Math.min(historyTotalPages, p + 1))}
                    className="p-1 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {selectedJobLog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h4 className="text-sm font-bold text-slate-900">
                        Job Execution Log ({selectedJobLog.id})
                      </h4>
                      <button
                        type="button"
                        onClick={() => setSelectedJobLog(null)}
                        className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="space-y-1.5 text-slate-700">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Tenant:</span>
                        <span className="font-bold text-slate-900">{selectedJobLog.tenant}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Action:</span>
                        <span className="font-semibold">{selectedJobLog.action}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Data Scope:</span>
                        <span className="font-semibold">{selectedJobLog.dataScope}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">File Size:</span>
                        <span className="font-mono">{selectedJobLog.fileSize}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Initiated By:</span>
                        <span>{selectedJobLog.initiatedBy}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Status:</span>
                        <span className="font-bold">{selectedJobLog.status}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Timestamp:</span>
                        <span className="font-mono">{selectedJobLog.dateTime}</span>
                      </div>
                    </div>
                    <div className="flex justify-end pt-2">
                      <Button
                        size="sm"
                        onClick={() => setSelectedJobLog(null)}
                        className="h-8 px-4 text-xs bg-[#6366f1] hover:bg-[#5046e5] text-white rounded-lg"
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VIEW C: Retention & Policy (Image 1) */}
          {(exportSubTab === 'policy' || exportSubTab === 'data-retention') && (
            <TenantRetentionPolicyScreen />
          )}
        </div>
      )}

      {/* ==============================================================
          SCREEN 5: TENANT SETTINGS
         ============================================================== */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Tenant Operational Settings</h3>
          <p className="text-xs text-slate-500">
            Configure global quotas, isolation profiles, default domain configurations and tenant lifecycle thresholds.
          </p>
        </div>
      )}

      {/* ==============================================================
          PRODUCT SQL BACKUP UPLOAD MODAL (Per-Product .sql Storage)
         ============================================================== */}
      {isSqlBackupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-xl">
                  <Database className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Product SQL Backup Repository</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload and store a backup .sql file per product. Step 3 onboarding will automatically migrate tables from it.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSqlBackupModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-5">
              {/* Upload Form */}
              <form onSubmit={handleUploadProductSql} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Select Product</label>
                    <select
                      value={sqlBackupProductName}
                      onChange={(e) => setSqlBackupProductName(e.target.value)}
                      className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    >
                      {(productSqlBackups.length > 0
                        ? productSqlBackups.map((p: any) => p.product_name)
                        : DEFAULT_PRODUCT_OPTIONS.map((p) => p.label)
                      ).map((name: string) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Backup SQL File (.sql)</label>
                    <label className="flex items-center justify-between gap-2 h-9 px-3 rounded-md border border-slate-200 bg-white hover:border-indigo-400 cursor-pointer">
                      <span className="text-xs text-slate-700 truncate font-mono">
                        {sqlBackupFile ? `${sqlBackupFile.name} (${(sqlBackupFile.size / 1024).toFixed(1)} KB)` : 'Choose .sql file...'}
                      </span>
                      <Upload className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                      <input
                        type="file"
                        accept=".sql,application/sql,text/plain"
                        className="hidden"
                        onChange={(e) => setSqlBackupFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={isUploadingProductSql || !sqlBackupFile}
                    className="h-8.5 px-4 text-xs font-semibold bg-[#521cb0] hover:bg-[#4338CA] text-white rounded-lg gap-1.5"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{isUploadingProductSql ? 'Uploading...' : 'Save SQL Backup for Product'}</span>
                  </Button>
                </div>
              </form>

              {/* Saved SQL Backups List */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">Target DB Server</th>
                      <th className="py-2.5 px-3">Saved SQL File</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {productSqlBackups.map((row: any) => (
                      <tr key={row.product_id || row.product_name} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {row.product_name}
                          <span className="ml-1.5 text-[10px] font-normal text-slate-400">({row.category || 'Product'})</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">{row.server_ip}</td>
                        <td className="py-2.5 px-3">
                          {row.has_backup ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                              <CheckCircle2 className="h-3 w-3" />
                              {row.original_filename} ({(Number(row.size_bytes || 0) / 1024).toFixed(1)} KB)
                            </span>
                          ) : (
                            <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                              Not uploaded
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setSqlBackupProductName(row.product_name)}
                            className="text-[11px] font-semibold text-indigo-600 hover:underline"
                          >
                            {row.has_backup ? 'Replace' : 'Select'}
                          </button>
                          {row.has_backup && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProductSql(row.product_name)}
                              className="text-[11px] font-semibold text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          CREATE / EDIT TENANT APPLICATION MODAL
         ============================================================== */}
      {isAppModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-xl">
                  <Building2 className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {appModalMode === 'create' ? 'Create Tenant Application' : 'Edit Tenant Application'}
                    </h2>
                    {appModalMode === 'edit' && editingAppId && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {editingAppId}
                      </span>
                    )}
                    {appModalMode === 'edit' && (
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[11px] font-bold',
                          appForm.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : appForm.status === 'Rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                        )}
                      >
                        {appForm.status}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {appModalMode === 'create'
                      ? 'Submit a new tenant application for review and onboarding.'
                      : 'Update organization, contact, product, or provisioning preferences.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAppModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveApplication} className="overflow-y-auto px-6 py-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Organization Name */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Organization Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={appForm.organization_name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAppForm((prev) => ({
                        ...prev,
                        organization_name: val,
                        url_name:
                          appModalMode === 'create' && !prev.url_name
                            ? val.toLowerCase().replace(/[^a-z0-9]/g, '')
                            : prev.url_name,
                      }));
                      if (appFormErrors.organization_name) {
                        setAppFormErrors((prev) => ({ ...prev, organization_name: '' }));
                      }
                    }}
                    placeholder="e.g. Bright Future Academy"
                    className={cn(
                      'h-9 text-xs',
                      appFormErrors.organization_name && 'border-rose-400 focus-visible:ring-rose-400'
                    )}
                  />
                  {appFormErrors.organization_name && (
                    <p className="text-[11px] text-rose-600 mt-1">{appFormErrors.organization_name}</p>
                  )}
                </div>

                {/* Contact Person */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Person <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={appForm.contact_person}
                    onChange={(e) => {
                      setAppForm((prev) => ({ ...prev, contact_person: e.target.value }));
                      if (appFormErrors.contact_person) {
                        setAppFormErrors((prev) => ({ ...prev, contact_person: '' }));
                      }
                    }}
                    placeholder="e.g. Dr. Ramesh Nair"
                    className={cn(
                      'h-9 text-xs',
                      appFormErrors.contact_person && 'border-rose-400 focus-visible:ring-rose-400'
                    )}
                  />
                  {appFormErrors.contact_person && (
                    <p className="text-[11px] text-rose-600 mt-1">{appFormErrors.contact_person}</p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Work Email <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="email"
                    value={appForm.email}
                    onChange={(e) => {
                      setAppForm((prev) => ({ ...prev, email: e.target.value }));
                      if (appFormErrors.email) {
                        setAppFormErrors((prev) => ({ ...prev, email: '' }));
                      }
                    }}
                    placeholder="admin@organization.com"
                    className={cn(
                      'h-9 text-xs',
                      appFormErrors.email && 'border-rose-400 focus-visible:ring-rose-400'
                    )}
                  />
                  {appFormErrors.email && (
                    <p className="text-[11px] text-rose-600 mt-1">{appFormErrors.email}</p>
                  )}
                </div>

                {/* Mobile */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    value={appForm.mobile}
                    onChange={(e) => {
                      setAppForm((prev) => ({ ...prev, mobile: e.target.value }));
                      if (appFormErrors.mobile) {
                        setAppFormErrors((prev) => ({ ...prev, mobile: '' }));
                      }
                    }}
                    placeholder="+91 98765 43210"
                    className={cn(
                      'h-9 text-xs',
                      appFormErrors.mobile && 'border-rose-400 focus-visible:ring-rose-400'
                    )}
                  />
                  {appFormErrors.mobile && (
                    <p className="text-[11px] text-rose-600 mt-1">{appFormErrors.mobile}</p>
                  )}
                </div>

                {/* Expected Users */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expected Users <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={appForm.expected_users}
                    onChange={(e) => {
                      setAppForm((prev) => ({ ...prev, expected_users: e.target.value }));
                      if (appFormErrors.expected_users) {
                        setAppFormErrors((prev) => ({ ...prev, expected_users: '' }));
                      }
                    }}
                    className={cn(
                      'h-9 text-xs',
                      appFormErrors.expected_users && 'border-rose-400 focus-visible:ring-rose-400'
                    )}
                  />
                  {appFormErrors.expected_users && (
                    <p className="text-[11px] text-rose-600 mt-1">{appFormErrors.expected_users}</p>
                  )}
                </div>

                {/* Product */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product</label>
                  <select
                    value={appForm.product_name}
                    onChange={(e) => {
                      const selectedName = e.target.value;
                      const match = productOptions.find((p) => p.name === selectedName);
                      setAppForm((prev) => ({
                        ...prev,
                        product_name: selectedName,
                        product: match?.id ?? null,
                        product_icon: match?.icon || inferProductIcon(selectedName),
                      }));
                    }}
                    className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  >
                    {productOptions.map((opt) => (
                      <option key={`${opt.id ?? 'def'}-${opt.name}`} value={opt.name}>
                        {opt.name}
                      </option>
                    ))}
                    {!productOptions.some((o) => o.name === appForm.product_name) && appForm.product_name && (
                      <option value={appForm.product_name}>{appForm.product_name}</option>
                    )}
                  </select>
                </div>

                {/* Plan / Edition */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Plan / Edition</label>
                  <select
                    value={appForm.plan_name}
                    onChange={(e) => setAppForm((prev) => ({ ...prev, plan_name: e.target.value }))}
                    className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  >
                    {dynamicPlanOptions.length === 0 ? (
                      <option value={appForm.plan_name}>{appForm.plan_name || 'Select Plan'}</option>
                    ) : (
                      dynamicPlanOptions.map((planName) => (
                        <option key={planName} value={planName}>
                          {planName}
                        </option>
                      ))
                    )}
                    {appForm.plan_name &&
                      dynamicPlanOptions.length > 0 &&
                      !dynamicPlanOptions.includes(appForm.plan_name) && (
                        <option value={appForm.plan_name}>{appForm.plan_name}</option>
                      )}
                  </select>
                </div>

                {/* Preferred Subdomain / URL Slug */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Preferred Subdomain
                  </label>
                  <div className="flex items-center">
                    <Input
                      value={appForm.url_name}
                      onChange={(e) =>
                        setAppForm((prev) => ({
                          ...prev,
                          url_name: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                        }))
                      }
                      placeholder="e.g. brightfuture"
                      className="h-9 text-xs rounded-r-none"
                    />
                    <span className="h-9 px-2.5 flex items-center bg-slate-100 border border-l-0 border-slate-200 rounded-r-md text-[11px] font-medium text-slate-500">
                      .pegatto.app
                    </span>
                  </div>
                </div>

                {/* Instance Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Instance Name</label>
                  <Input
                    value={appForm.instance_name}
                    onChange={(e) => setAppForm((prev) => ({ ...prev, instance_name: e.target.value }))}
                    placeholder="e.g. brightfuture-prod"
                    className="h-9 text-xs"
                  />
                </div>

                {/* Notes */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Notes / Remarks
                  </label>
                  <textarea
                    rows={3}
                    value={appForm.review_notes}
                    onChange={(e) => setAppForm((prev) => ({ ...prev, review_notes: e.target.value }))}
                    placeholder="Optional onboarding requirements, custom domain notes, or approval comments..."
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAppModalOpen(false)}
                  className="h-9 px-4 text-xs font-semibold text-slate-700 border-slate-200 hover:bg-slate-50 rounded-lg"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCreatingApp || isUpdatingApp}
                  className="h-9 px-5 text-xs font-semibold bg-[#521cb0] hover:bg-[#4338CA] text-white rounded-lg shadow-xs"
                >
                  {isCreatingApp || isUpdatingApp
                    ? 'Saving...'
                    : appModalMode === 'create'
                      ? 'Create Application'
                      : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
