'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  CheckCircle2,
  Calendar,
  Handshake,
  Plus,
  Download,
  Search,
  Eye,
  Trash2,
  Edit3,
  UserPlus,
  CalendarPlus,
  GraduationCap,
  Monitor,
  ShoppingBag,
  Building2,
  Globe,
  Share2,
  Megaphone,
  Clock,
  RefreshCw,
  X,
  Briefcase,
  MoreVertical,
  PhoneCall,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ActionTooltip } from './ActionTooltip';
import { Checkbox } from '@/components/ui/checkbox';
import { BulkAssignmentBar, useBulkAssignment } from './BulkAssignment';
import { useBulkAssignGrowthRecordsMutation } from '@/service/api/growthBulkAssignmentApi';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  useGetLeadsKPIQuery,
  useGetLeadsChartsQuery,
  useGetLeadsPaginatedQuery,
  useGetPartnerLeadsPaginatedQuery,
  useGetLeadsListWithoutPaginationQuery,
  useSearchLeadsQuery,
  useFilterLeadsQuery,
  useGetLeadByIdQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useDeleteLeadMutation,
  useCreateDemoFromLeadMutation,
  useCreateDealFromLeadMutation,
  useGetLeadProductDropdownQuery,
  useGetLeadOwnersDropdownQuery,
  useGetLeadsLookupsQuery,
  downloadLeadsExportCsv,
  type LeadRecord,
  type LeadsFilterPayload,
} from '@/service/api/leadsApi';

type PanelMode = 'closed' | 'capture' | 'view' | 'edit' | 'assign' | 'demo' | 'deal';

const SOURCE_COLORS = ['#7c3aed', '#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#94a3b8'];

const FUNNEL_COLORS = [
  'bg-[#7c3aed] text-white',
  'bg-[#3b82f6] text-white',
  'bg-[#06b6d4] text-white',
  'bg-[#10b981] text-white',
  'bg-[#22c55e] text-white',
  'bg-[#4ade80] text-slate-900',
];

const PRODUCT_TONES: Record<string, string> = {
  'Pegatto Education': 'bg-purple-100 text-purple-700',
  'Pegatto IT': 'bg-sky-100 text-sky-700',
  'Pegatto Retail': 'bg-emerald-100 text-emerald-700',
  'Pegatto Real Estate': 'bg-amber-100 text-amber-700',
  'Pegatto People': 'bg-pink-100 text-pink-700',
};

function getOrgIcon(industry?: string | null) {
  const v = (industry || '').toLowerCase();
  if (v.includes('edu')) return GraduationCap;
  if (v.includes('it') || v.includes('soft')) return Monitor;
  if (v.includes('retail')) return ShoppingBag;
  if (v.includes('hr') || v.includes('people')) return Users;
  return Building2;
}

function getSourceIcon(source?: string | null) {
  const v = (source || '').toLowerCase();
  if (v.includes('refer')) return Users;
  if (v.includes('partner')) return Handshake;
  if (v.includes('camp')) return Megaphone;
  if (v.includes('social')) return Share2;
  return Globe;
}

function getLeadName(lead: LeadRecord) {
  const full = [lead.LeadFirstName, lead.LeadLastName].filter(Boolean).join(' ').trim();
  return full || lead.CompanyName || lead.LeadId || `Lead #${lead.id}`;
}

function getProductName(lead: LeadRecord) {
  if (lead.Product_Name) return lead.Product_Name;
  if (lead.Product_Id && typeof lead.Product_Id === 'object' && lead.Product_Id.Product_Name) {
    return lead.Product_Id.Product_Name;
  }
  return 'Pegatto CRM';
}

function getStatusLabel(lead: LeadRecord) {
  if (lead.Deal_Created) return 'Converted';
  if (lead.Lead_Stage) return lead.Lead_Stage;
  if (lead.Lead_Status) return lead.Lead_Status;
  if (lead.LeadQualifyStatus) return 'Qualified';
  return 'open';
}

const EMPTY_FORM = {
  company: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  industry: '',
  product: '',
  productId: undefined as number | undefined,
  source: '',
  ownerName: '',
  ownerId: undefined as number | undefined,
  status: 'open',
  stage: '',
  followUp: '',
  score: '',
  notes: '',
};

export function LeadEnquiryManagementScreen() {
  const [activeTab, setActiveTab] = useState('All Leads');
  const [recordToDelete, setRecordToDelete] = useState<LeadRecord>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [panelMode, setPanelMode] = useState<PanelMode>('closed');
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Quick action forms
  const [assignOwner, setAssignOwner] = useState('');
  const [demoForm, setDemoForm] = useState({ date: '', time: '', mode: 'Online Video Call', notes: '', email: '', phone: '' });
  const [dealForm, setDealForm] = useState({ dealName: '', amount: '', stage: '' });
  const [isExporting, setIsExporting] = useState(false);

  // Backend Dropdown Queries (needed before building filterPayload with Product_Id)
  const productDropdownQuery = useGetLeadProductDropdownQuery();
  const ownersDropdownQuery = useGetLeadOwnersDropdownQuery();
  const leadsLookupsQuery = useGetLeadsLookupsQuery();
  const growthLookups = leadsLookupsQuery.data?.growth;
  const lookupDefaults = leadsLookupsQuery.data?.defaults;
  const demoModes = growthLookups?.demo_modes ?? ['Online Video Call', 'On-Site Visit', 'Recorded Walkthrough'];
  const demoSlots = growthLookups?.demo_slots ?? ['10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'];
  const openPipelineStages = (growthLookups?.pipeline_stages ?? ['Qualified', 'Proposal', 'Negotiation'])
    .filter((stage) => !['won', 'lost'].includes(stage.toLowerCase()));

  const allLeadsForOptionsQuery = useGetLeadsListWithoutPaginationQuery();

  const dropdownFilterParams: LeadsFilterPayload | undefined = useMemo(() => {
    const payload: LeadsFilterPayload = {};
    if (productFilter !== 'All') {
      const matchedProduct = (productDropdownQuery.data ?? []).find((p) => p.label === productFilter);
      if (matchedProduct?.id) payload.Product_Id = matchedProduct.id;
      else payload.Product_Name = productFilter;
    }
    if (industryFilter !== 'All') payload.Lead_Industry = industryFilter;
    if (sourceFilter !== 'All') payload.LeadSource = sourceFilter;
    if (statusFilter !== 'All') payload.Lead_Status = statusFilter;
    if (fromDate && toDate) {
      payload.fromdate = fromDate;
      payload.todate = toDate;
    }
    return Object.keys(payload).length > 0 ? payload : undefined;
  }, [productFilter, productDropdownQuery.data, industryFilter, sourceFilter, statusFilter, fromDate, toDate]);

  const filterPayload: LeadsFilterPayload = useMemo(() => {
    const payload: LeadsFilterPayload = { page, ...(dropdownFilterParams || {}) };
    if (activeTab === 'Qualified') payload.LeadQualifyStatus = true;
    if (activeTab === 'Unassigned') payload.Unassigned = true;
    if (activeTab === 'Converted') payload.Lead_Stage = 'Converted';
    if (activeTab === 'Partner Leads') payload.Partner_Or_Customer_Leads = 'Partner';
    if (search.trim()) payload.search = search.trim();
    return payload;
  }, [page, dropdownFilterParams, activeTab, search]);

  const hasSearch = search.trim().length > 0;
  const hasDropdownFilter = Boolean(dropdownFilterParams);
  const usePartnerPaginatedApi = !hasSearch && !hasDropdownFilter && activeTab === 'Partner Leads';
  const useFilterApi = !usePartnerPaginatedApi && (hasDropdownFilter || activeTab !== 'All Leads');
  const useSearchApi = hasSearch && !useFilterApi;

  // Backend Queries
  const kpiQuery = useGetLeadsKPIQuery(dropdownFilterParams);
  const chartsQuery = useGetLeadsChartsQuery(dropdownFilterParams);
  const paginatedQuery = useGetLeadsPaginatedQuery({ page }, { skip: hasSearch || useFilterApi || usePartnerPaginatedApi });
  const partnerPaginatedQuery = useGetPartnerLeadsPaginatedQuery({ page }, { skip: !usePartnerPaginatedApi });
  const searchQuery = useSearchLeadsQuery({ search: search.trim(), page }, { skip: !useSearchApi });
  const filterQuery = useFilterLeadsQuery(filterPayload, { skip: !useFilterApi });
  const detailQuery = useGetLeadByIdQuery(selectedLeadId!, { skip: !selectedLeadId || panelMode === 'closed' || panelMode === 'capture' });

  // Backend Mutations
  const [createLead, { isLoading: isCreating }] = useCreateLeadMutation();
  const [updateLead, { isLoading: isUpdating }] = useUpdateLeadMutation();
  const [deleteLead, { isLoading: isDeleting }] = useDeleteLeadMutation();
  const [createDemoFromLead, { isLoading: isSchedulingDemo }] = useCreateDemoFromLeadMutation();
  const [createDealFromLead, { isLoading: isConvertingDeal }] = useCreateDealFromLeadMutation();

  const activeListQuery = useSearchApi
    ? searchQuery
    : useFilterApi
      ? filterQuery
      : usePartnerPaginatedApi
        ? partnerPaginatedQuery
        : paginatedQuery;

  const unassignedCount = useMemo(
    () => (allLeadsForOptionsQuery.data ?? []).filter((l) => !l.Lead_Owner && !l.Lead_Owner_Id).length,
    [allLeadsForOptionsQuery.data]
  );

  const rawLeads: LeadRecord[] = activeListQuery.currentData?.results ?? [];

  const totalCount = activeListQuery.currentData?.count ?? rawLeads.length;
  const optionLeads = allLeadsForOptionsQuery.data ?? rawLeads;

  const productOptions = useMemo(() => {
    const apiProducts = productDropdownQuery.data ?? [];
    const seen = new Map<string, number | undefined>();
    for (const p of apiProducts) {
      seen.set(p.label, typeof p.id === 'number' ? p.id : undefined);
    }
    for (const l of optionLeads) {
      const name = l.Product_Name || (typeof l.Product_Id === 'object' ? l.Product_Id?.Product_Name : undefined);
      if (name && !seen.has(name)) {
        seen.set(name, typeof l.Product_Id === 'number' ? l.Product_Id : l.Product_Id?.id);
      }
    }
    return Array.from(seen.entries()).map(([label, id]) => ({ label, id }));
  }, [productDropdownQuery.data, optionLeads]);

  const industryOptions = useMemo(() => {
    const fromLeadsLookups = leadsLookupsQuery.data?.industries ?? [];
    const fromLeads = optionLeads.map((l) => l.Lead_Industry).filter(Boolean) as string[];
    return Array.from(new Set([...fromLeadsLookups, ...fromLeads]));
  }, [leadsLookupsQuery.data, optionLeads]);

  const sourceOptions = useMemo(() => {
    const fromLeadsLookups = leadsLookupsQuery.data?.sources ?? [];
    const fromCharts = (chartsQuery.data?.leads_by_source ?? []).map((s) => s.source).filter((s) => s && s !== 'Other');
    const fromLeads = optionLeads.map((l) => l.LeadSource).filter(Boolean) as string[];
    return Array.from(new Set([...fromLeadsLookups, ...fromCharts, ...fromLeads]));
  }, [leadsLookupsQuery.data, chartsQuery.data, optionLeads]);

  const ownerOptions = useMemo(() => {
    const apiOwners = ownersDropdownQuery.data ?? [];
    const seen = new Map<string, number | undefined>();
    for (const o of apiOwners) {
      seen.set(o.label, typeof o.id === 'number' ? o.id : undefined);
    }
    for (const l of optionLeads) {
      if (l.Lead_Owner && !seen.has(l.Lead_Owner)) {
        seen.set(l.Lead_Owner, typeof l.Lead_Owner_Id === 'number' ? l.Lead_Owner_Id : l.Lead_Owner_Id?.id);
      }
    }
    return Array.from(seen.entries()).map(([label, id]) => ({ label, id }));
  }, [ownersDropdownQuery.data, optionLeads]);

  const stageOptions = useMemo(() => {
    const fromLeadsLookups = leadsLookupsQuery.data?.stages ?? [];
    const fromCharts = (chartsQuery.data?.stage_counts ?? []).map((s) => s.stage).filter((s) => s && s !== 'Unspecified');
    const fromLeads = optionLeads.map((l) => l.Lead_Stage).filter(Boolean) as string[];
    return Array.from(new Set([...fromLeadsLookups, ...fromCharts, ...fromLeads]));
  }, [leadsLookupsQuery.data, chartsQuery.data, optionLeads]);

  const statusOptions = useMemo(() => {
    const fromLeadsLookups = leadsLookupsQuery.data?.statuses ?? [];
    const fromLeads = optionLeads.map((l) => l.Lead_Status).filter(Boolean) as string[];
    return Array.from(new Set([...fromLeadsLookups, ...fromLeads]));
  }, [leadsLookupsQuery.data, optionLeads]);

  const hasNextPage = Boolean(activeListQuery.currentData?.next) || (rawLeads.length > 0 && page * 10 < totalCount);

  const filteredLeads = rawLeads;
  const [bulkAssign, { isLoading: assigning }] = useBulkAssignGrowthRecordsMutation();
  const bulkLoading = activeListQuery.isFetching || activeListQuery.isError;
  const bulkSelection = useBulkAssignment(filteredLeads.map((record) => record.id),
    JSON.stringify([page, activeTab, filterPayload]), bulkLoading || assigning);
  const selectedLead = detailQuery.currentData ?? rawLeads.find((lead) => lead.id === selectedLeadId) ?? null;

  const kpi = kpiQuery.data;
  const funnelItems = chartsQuery.data?.lead_funnel ?? kpi?.lead_funnel ?? [];
  const sourceItems = chartsQuery.data?.leads_by_source ?? kpi?.leads_by_source ?? [];

  const totalSourceCount = sourceItems.reduce((acc, s) => acc + s.count, 0) || kpi?.total_leads || 0;
  const donutGradient = useMemo(() => {
    if (!sourceItems.length) return '#e2e8f0 0% 100%';
    let acc = 0;
    return sourceItems
      .slice(0, 6)
      .map((s, idx) => {
        const start = acc;
        acc += s.percentage;
        return `${SOURCE_COLORS[idx % SOURCE_COLORS.length]} ${start.toFixed(1)}% ${acc.toFixed(1)}%`;
      })
      .join(', ');
  }, [sourceItems]);

  const openCapturePanel = () => {
    setForm({
      ...EMPTY_FORM,
      industry: lookupDefaults?.lead_industries ?? industryOptions[0] ?? '',
      product: productOptions[0]?.label || '',
      productId: productOptions[0]?.id,
      source: lookupDefaults?.lead_sources ?? sourceOptions[0] ?? '',
      ownerName: '',
      ownerId: undefined,
      stage: lookupDefaults?.lead_stages ?? stageOptions[0] ?? '',
      status: lookupDefaults?.lead_statuses ?? statusOptions[0] ?? 'open',
    });
    setPanelMode('capture');
  };

  const openViewPanel = (lead: LeadRecord) => {
    setSelectedLeadId(lead.id);
    setPanelMode('view');
  };

  const openEditPanel = (lead: LeadRecord) => {
    setSelectedLeadId(lead.id);
    const prodName = lead.Product_Name || (typeof lead.Product_Id === 'object' ? lead.Product_Id?.Product_Name : '') || '';
    const prodId = typeof lead.Product_Id === 'number' ? lead.Product_Id : lead.Product_Id?.id;
    const ownerId = typeof lead.Lead_Owner_Id === 'number' ? lead.Lead_Owner_Id : lead.Lead_Owner_Id?.id;
    setForm({
      company: lead.CompanyName || '',
      firstName: lead.LeadFirstName || '',
      lastName: lead.LeadLastName || '',
      email: lead.EmailId || '',
      phone: lead.Mobile_No || lead.PhoneNo || '',
      industry: lead.Lead_Industry || '',
      product: prodName,
      productId: prodId,
      source: lead.LeadSource || '',
      ownerName: lead.Lead_Owner || '',
      ownerId,
      status: lead.Lead_Status || '',
      stage: lead.Lead_Stage || '',
      followUp: lead.Next_Followup_Date ? String(lead.Next_Followup_Date).split('T')[0] : '',
      score: lead.LeadScore != null ? String(lead.LeadScore) : '',
      notes: lead.Notes || lead.LeadDescription || '',
    });
    setPanelMode('edit');
  };

  const openQuickAction = (mode: 'assign' | 'demo' | 'deal', lead?: LeadRecord) => {
    const target = lead || selectedLead || filteredLeads[0];
    if (!target) return toast.error('Select or create a lead first');
    setSelectedLeadId(target.id);
    if (mode === 'demo') {
      setDemoForm({ date: '', time: lookupDefaults?.demo_slots ?? '', mode: lookupDefaults?.demo_modes ?? demoModes[0] ?? '', notes: '', email: target.EmailId || '', phone: target.Mobile_No || target.PhoneNo || '' });
    }
    if (mode === 'assign') setAssignOwner(target.Lead_Owner || ownerOptions[0]?.label || '');
    if (mode === 'deal') {
      setDealForm({
        dealName: `${target.CompanyName || getLeadName(target)} - ${getProductName(target)}`,
        amount: '',
        stage: openPipelineStages.find((stage) => stage === lookupDefaults?.pipeline_stages) ?? openPipelineStages[0] ?? 'Qualified',
      });
    }
    setPanelMode(mode);
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() && !form.firstName.trim()) {
      return toast.error('Company or First Name is required');
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return toast.error('Please enter a valid email address');
    }
    try {
      const matchedProduct = productOptions.find((p) => p.label === form.product);
      const matchedOwner = ownerOptions.find((o) => o.label === form.ownerName);
      const stageLower = form.stage.toLowerCase();
      const isContactedOrBeyond =
        stageLower.includes('contact') ||
        stageLower.includes('qualif') ||
        stageLower.includes('demo') ||
        stageLower.includes('proposal') ||
        stageLower.includes('convert');
      const isQualifiedOrBeyond =
        stageLower.includes('qualif') ||
        stageLower.includes('proposal') ||
        stageLower.includes('convert');
      const payload = {
        CompanyName: form.company.trim() || undefined,
        LeadFirstName: form.firstName.trim() || undefined,
        LeadLastName: form.lastName.trim() || undefined,
        EmailId: form.email.trim() || undefined,
        PhoneNo: form.phone.trim() || undefined,
        Mobile_No: form.phone.trim() || undefined,
        Lead_Industry: form.industry || undefined,
        Product_Name: form.product || null,
        Product_Id: form.productId ?? matchedProduct?.id ?? null,
        LeadSource: form.source || undefined,
        Lead_Owner: form.ownerName || null,
        Lead_Owner_Id: form.ownerId ?? matchedOwner?.id ?? null,
        Lead_Status: form.status || undefined,
        Lead_Stage: form.stage || undefined,
        Callconnected: isContactedOrBeyond,
        LeadQualifyStatus: isQualifiedOrBeyond,
        LeadScore: form.score ? Number(form.score) : undefined,
        Next_Followup_Date: form.followUp || null,
        LeadDescription: form.notes.trim() || null,
        Notes: form.notes.trim() || null,
        Partner_Or_Customer_Leads: panelMode === 'capture' ? 'Lead' : undefined,
      };

      if (panelMode === 'edit' && selectedLeadId) {
        await updateLead({ id: selectedLeadId, ...payload }).unwrap();
        toast.success('Lead updated successfully');
      } else {
        await createLead(payload).unwrap();
        toast.success('Lead captured via LeadsCRUD API');
      }
      setPanelMode('closed');
      setForm(EMPTY_FORM);
    } catch (err: any) {
      const detail = err?.data ? JSON.stringify(err.data) : 'Failed to save lead';
      toast.error(detail);
    }
  };

  const handleQuickStageUpdate = async (
    lead: LeadRecord,
    stage: 'Contacted' | 'Qualified' | 'Proposal Sent'
  ) => {
    try {
      const updates: Record<string, any> = {
        id: lead.id,
        Lead_Stage: stage,
        Callconnected: true,
      };
      if (stage === 'Contacted') {
        updates.Lead_Status = 'Contacted';
      } else if (stage === 'Qualified') {
        updates.Lead_Status = 'Qualified';
        updates.LeadQualifyStatus = true;
      } else if (stage === 'Proposal Sent') {
        updates.Lead_Status = 'Proposal';
        updates.LeadQualifyStatus = true;
      }
      await updateLead(updates as any).unwrap();
      toast.success(`${getLeadName(lead)} moved to "${stage}"`);
    } catch {
      toast.error(`Failed to update lead stage to ${stage}`);
    }
  };

  const handleFunnelClick = (key: string) => {
    setPage(1);
    setStatusFilter('All');
    if (key === 'total_leads' || key === 'total') {
      setActiveTab('All Leads');
    } else if (key === 'new') {
      setActiveTab('All Leads');
      setStatusFilter('open');
    } else if (key === 'contacted') {
      setActiveTab('All Leads');
      setStatusFilter('Contacted');
    } else if (key === 'qualified') {
      setActiveTab('Qualified');
    } else if (key === 'proposal_sent' || key === 'proposal') {
      setActiveTab('All Leads');
      setStatusFilter('Proposal');
    } else if (key === 'converted') {
      setActiveTab('Converted');
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    try {
      const matchedOwner = ownerOptions.find((o) => o.label === assignOwner);
      await updateLead({
        id: selectedLead.id,
        Lead_Owner: assignOwner || null,
        Lead_Owner_Id: matchedOwner?.id ?? null,
      }).unwrap();
      toast.success(`Assigned ${getLeadName(selectedLead)} to ${assignOwner}`);
      setPanelMode('closed');
    } catch {
      toast.error('Failed to assign lead');
    }
  };

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    try {
      await createDemoFromLead({
        leadId: selectedLead.id,
        Contact_Email: demoForm.email.trim(),
        Phone_Number: demoForm.phone.trim(),
        Demo_Mode: demoForm.mode,
        Preferred_Demo_Date: demoForm.date,
        Preferred_Time_Slot: demoForm.time,
        Demo_Notes: demoForm.notes || undefined,
      }).unwrap();
      toast.success('Demo scheduled');
      setPanelMode('closed');
    } catch (err: any) {
      toast.error(err?.data ? JSON.stringify(err.data) : 'Failed to schedule demo');
    }
  };

  const handleConvertDealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !dealForm.dealName.trim()) return toast.error('Deal name is required');
    try {
      const amount = Number(dealForm.amount);
      if (!Number.isInteger(amount) || amount < 0 || amount > 2147483647) {
        return toast.error('Enter a whole deal amount between 0 and 2,147,483,647');
      }
      await createDealFromLead({
        leadId: selectedLead.id,
        Deal_Name: dealForm.dealName.trim(),
        Deal_Stage: dealForm.stage,
        Amount: amount,
      }).unwrap();
      toast.success('Lead converted to a deal');
      setPanelMode('closed');
    } catch (err: any) {
      toast.error(err?.data ? JSON.stringify(err.data) : 'Failed to convert to deal');
    }
  };

  const handleDelete = async (lead: LeadRecord) => {
    try {
      await deleteLead(lead.id).unwrap();
      toast.success(`Deleted ${lead.LeadId || getLeadName(lead)}`);
      if (selectedLeadId === lead.id) setPanelMode('closed');
      if (rawLeads.length === 1 && page > 1) setPage(page - 1);
    } catch {
      toast.error('Failed to delete lead');
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await downloadLeadsExportCsv({
        ...filterPayload,
        search: search.trim() || undefined,
      });
      toast.success('Exported leads CSV from LeadsExport API');
    } catch {
      toast.error('Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefreshAll = () => {
    kpiQuery.refetch();
    chartsQuery.refetch();
    activeListQuery.refetch();
    toast.success('Refreshed leads data');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Lead &amp; Enquiry Management</h1>
            <p className="text-xs text-slate-500">Capture, track, qualify and convert leads and enquiries across all products and industries.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={openCapturePanel} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Capture Lead
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleExport} disabled={isExporting} className="h-9 text-xs gap-1.5 bg-white">
            <Download className="h-3.5 w-3.5" /> {isExporting ? 'Exporting...' : 'Export Leads'}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleRefreshAll} className="h-9 text-xs gap-1.5 bg-white">
            <RefreshCw className={cn('h-3.5 w-3.5', activeListQuery.isFetching && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {/* 5 Live KPI Cards from LeadsKPIAPI */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Leads / Enquiries', value: kpi?.total_leads ?? totalCount, icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Qualified Leads', value: kpi?.qualified_leads ?? 0, icon: CheckCircle2, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Open / Active Pipeline', value: kpi?.open_leads ?? 0, icon: Calendar, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Converted (Deals)', value: kpi?.deal_created ?? 0, icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Partner Leads', value: kpi?.partner_leads ?? 0, icon: Briefcase, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
        ].map((k) => (
          <div key={k.label} className={cn('rounded-[20px] border border-white/90 bg-gradient-to-br p-4 flex items-center gap-3.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]', k.bg)}>
            <div className={cn('h-11 w-11 rounded-full bg-white/85 flex items-center justify-center shrink-0', k.iconText)}>
              <k.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[22px] font-bold text-slate-900 leading-none">
                {kpiQuery.isLoading ? '—' : Number(k.value).toLocaleString()}
              </div>
              <div className="text-[11px] font-semibold text-slate-600 mt-1">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Middle 2 Cards: Live Funnel (LeadsChartsAPI) + Live Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold text-slate-900">Lead Funnel</div>
            <span className="text-[11px] text-slate-400">Click a stage to filter</span>
          </div>
          <div className="space-y-1.5 pt-1">
            {(funnelItems.length ? funnelItems : [
              { key: 'total_leads', label: 'Total Leads', count: 0, percentage: 100 },
              { key: 'new', label: 'New / Open', count: 0, percentage: 0 },
              { key: 'contacted', label: 'Contacted', count: 0, percentage: 0 },
              { key: 'qualified', label: 'Qualified', count: 0, percentage: 0 },
              { key: 'proposal_sent', label: 'Proposal Sent', count: 0, percentage: 0 },
              { key: 'converted', label: 'Converted / Deal Created', count: 0, percentage: 0 },
            ]).map((s, idx) => {
              const widthPct = Math.max(32, Math.min(100, s.percentage || (100 - idx * 12)));
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => handleFunnelClick(s.key)}
                  className="w-full flex items-center gap-2 rounded-lg hover:bg-slate-50 p-0.5 text-left transition-colors cursor-pointer"
                >
                  <div
                    className={cn('h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 mx-auto', FUNNEL_COLORS[idx % FUNNEL_COLORS.length])}
                    style={{ width: `${widthPct}%`, maxWidth: '140px' }}
                  >
                    {s.count.toLocaleString()}
                  </div>
                  <span className="flex items-center gap-1.5 text-xs text-slate-700 font-medium flex-1 truncate">
                    {s.label} ({s.percentage}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-2">
          <div className="text-sm font-bold text-slate-900">Leads by Source</div>
          <div className="flex items-center gap-4 pt-1">
            <div
              className="relative h-28 w-28 rounded-full shrink-0"
              style={{ background: `conic-gradient(${donutGradient})` }}
            >
              <div className="absolute inset-3.5 rounded-full bg-white flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-slate-900">{totalSourceCount.toLocaleString()}</span>
                <span className="text-[10px] text-slate-500">Leads</span>
              </div>
            </div>
            <div className="flex-1 space-y-1 text-xs">
              {(sourceItems.length ? sourceItems : [{ source: 'No data yet', count: 0, percentage: 0 }]).slice(0, 6).map((item, idx) => (
                <div key={item.source} className="flex items-center justify-between gap-2 text-slate-700 font-medium">
                  <span className="flex items-center gap-2 truncate">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length] }} />
                    <span className="truncate">{item.source}</span>
                  </span>
                  <span className="text-slate-900 font-semibold">{item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Table Card + Right Side Panel */}
      <div className={cn(panelMode !== 'closed' ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
        <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', panelMode !== 'closed' && 'lg:col-span-7')}>
          <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 pb-2.5 text-xs font-semibold">
            {[
              { key: 'All Leads', label: `All Leads (${kpi?.total_leads ?? totalCount})` },
              { key: 'Qualified', label: `Qualified (${kpi?.qualified_leads ?? 0})` },
              { key: 'Unassigned', label: `Unassigned (${unassignedCount})` },
              { key: 'Partner Leads', label: `Partner Leads (${kpi?.partner_leads ?? 0})` },
              { key: 'Converted', label: `Converted (${kpi?.deal_created ?? 0})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => { setActiveTab(t.key); setPage(1); }}
                className={cn('pb-2 -mb-2.5 border-b-2 cursor-pointer', activeTab === t.key ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800')}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by Lead ID, Company, Name, Email or Phone..."
                className="pl-8 h-9 text-xs bg-slate-50/70"
              />
            </div>
            <select value={productFilter} onChange={(e) => { setProductFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
              <option value="All">Product: All</option>
              {productOptions.map((p) => <option key={p.label} value={p.label}>{p.label}</option>)}
            </select>
            <select value={industryFilter} onChange={(e) => { setIndustryFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
              <option value="All">Industry: All</option>
              {industryOptions.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
            <select value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
              <option value="All">Lead Source: All</option>
              {sourceOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
              <option value="All">Status: All</option>
              {statusOptions.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
            <Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} title="From date" className="h-9 w-36 text-xs bg-white" />
            <Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} title="To date" className="h-9 w-36 text-xs bg-white" />
            {(hasDropdownFilter || hasSearch || activeTab !== 'All Leads') && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setProductFilter('All');
                  setIndustryFilter('All');
                  setSourceFilter('All');
                  setStatusFilter('All');
                  setFromDate('');
                  setToDate('');
                  setActiveTab('All Leads');
                  setPage(1);
                }}
                className="h-9 text-xs"
              >
                Reset
              </Button>
            )}
          </div>

          <BulkAssignmentBar resource="leads" assigneeLabel="Lead owner" selection={bulkSelection} assign={bulkAssign} pending={assigning} disabled={bulkLoading} />

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th scope="col" className="px-2"><Checkbox {...bulkSelection.all} /></th>
                  <th className="py-2.5 px-2">#</th>
                  <th className="py-2.5 px-2">Lead ID</th>
                  <th className="py-2.5 px-2">Lead / Organization</th>
                  <th className="py-2.5 px-2">Industry</th>
                  <th className="py-2.5 px-2">Product Interest</th>
                  <th className="py-2.5 px-2">Source</th>
                  <th className="py-2.5 px-2">Owner</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2">Follow-up</th>
                  <th className="py-2.5 px-2 text-center">Score</th>
                  <th className="py-2.5 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeListQuery.isLoading ? (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-slate-500">Loading leads from backend...</td>
                  </tr>
                ) : filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-slate-500">
                      {activeListQuery.isError ? 'Unable to load leads. Check backend connection/auth.' : 'No leads found matching current filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((l, idx) => {
                    const OrgIcon = getOrgIcon(l.Lead_Industry);
                    const SrcIcon = getSourceIcon(l.LeadSource);
                    const product = getProductName(l);
                    const statusText = getStatusLabel(l);
                    const ownerName = l.Lead_Owner || 'Unassigned';
                    const initials = ownerName.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();

                    return (
                      <tr
                        key={l.id}
                        onClick={() => openViewPanel(l)}
                        className={cn('hover:bg-slate-50/70 cursor-pointer', selectedLeadId === l.id && panelMode !== 'closed' && 'bg-purple-50/60')}
                      >
                        <td className="px-2" onClick={(event) => event.stopPropagation()}><Checkbox {...bulkSelection.row(l.id, l.LeadId || getLeadName(l))} /></td>
                        <td className="py-3 px-2 text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-2 font-semibold text-[#521cb0] whitespace-nowrap">{l.LeadId || `LD-${l.id}`}</td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <span className="h-7 w-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                              <OrgIcon className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="font-semibold text-slate-900">{l.CompanyName || getLeadName(l)}</div>
                              <div className="text-[11px] text-slate-500">{l.EmailId || l.Mobile_No || l.PhoneNo || '—'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-slate-700">{l.Lead_Industry || 'General'}</td>
                        <td className="py-3 px-2">
                          <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', PRODUCT_TONES[product] || 'bg-indigo-100 text-indigo-700')}>
                            {product}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                            <SrcIcon className="h-3.5 w-3.5 text-[#6222cc]" /> {l.LeadSource || 'Direct'}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-1.5">
                            <span className="h-6 w-6 rounded-full bg-indigo-100 text-[#521cb0] text-[10px] font-bold flex items-center justify-center shrink-0">
                              {initials}
                            </span>
                            <span className="text-slate-700 font-medium whitespace-nowrap">{ownerName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap bg-emerald-50 text-emerald-700">
                            <Clock className="h-3 w-3" /> {statusText}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{l.Next_Followup_Date || '—'}</td>
                        <td className="py-3 px-2 text-center">
                          <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-bold', (l.LeadScore ?? 0) >= 70 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
                            {l.LeadScore ?? 0}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <ActionTooltip label="View Lead">
                              <button type="button" onClick={() => openViewPanel(l)} aria-label="View Lead" className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"><Eye className="h-3.5 w-3.5" /></button>
                            </ActionTooltip>
                            <ActionTooltip label="Edit Lead">
                              <button type="button" onClick={() => openEditPanel(l)} aria-label="Edit Lead" className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"><Edit3 className="h-3.5 w-3.5" /></button>
                            </ActionTooltip>
                            <DropdownMenu>
                              <ActionTooltip label="Quick Actions">
                                <DropdownMenuTrigger
                                  render={
                                    <button
                                      type="button"
                                      aria-label="Quick Actions"
                                      className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer rounded"
                                    />
                                  }
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </DropdownMenuTrigger>
                              </ActionTooltip>
                              <DropdownMenuContent align="end" className="w-48 text-xs">
                                <DropdownMenuItem onClick={() => handleQuickStageUpdate(l, 'Contacted')} disabled={isUpdating} className="cursor-pointer gap-2">
                                  <PhoneCall className="h-3.5 w-3.5 text-sky-600" /> Mark Contacted
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleQuickStageUpdate(l, 'Qualified')} disabled={isUpdating} className="cursor-pointer gap-2">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Mark Qualified
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleQuickStageUpdate(l, 'Proposal Sent')} disabled={isUpdating} className="cursor-pointer gap-2">
                                  <Send className="h-3.5 w-3.5 text-amber-600" /> Mark Proposal Sent
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => openQuickAction('assign', l)} className="cursor-pointer gap-2">
                                  <UserPlus className="h-3.5 w-3.5 text-blue-600" /> Assign Lead
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openQuickAction('demo', l)} className="cursor-pointer gap-2">
                                  <CalendarPlus className="h-3.5 w-3.5 text-indigo-600" /> Schedule Demo
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openQuickAction('deal', l)} className="cursor-pointer gap-2">
                                  <Handshake className="h-3.5 w-3.5 text-purple-600" /> Convert to Deal
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => setRecordToDelete(l)} disabled={isDeleting} className="cursor-pointer gap-2 text-rose-600 focus:text-rose-600">
                                  <Trash2 className="h-3.5 w-3.5" /> Delete Lead
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span>Showing {filteredLeads.length} of {totalCount} leads (Page {page})</span>
            <div className="flex items-center gap-1.5">
              <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="h-7 text-xs px-2.5">
                Prev
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={!hasNextPage} onClick={() => setPage((p) => p + 1)} className="h-7 text-xs px-2.5">
                Next
              </Button>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE PANEL */}
        {panelMode !== 'closed' && (
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {panelMode === 'capture' && 'Capture Lead / Enquiry'}
                  {panelMode === 'edit' && 'Edit Lead'}
                  {panelMode === 'view' && (selectedLead?.CompanyName || getLeadName(selectedLead || { id: 0 }))}
                  {panelMode === 'assign' && 'Assign Lead Owner'}
                  {panelMode === 'demo' && 'Schedule Product Demo'}
                  {panelMode === 'deal' && 'Convert Lead to Deal'}
                </h2>
                <p className="text-xs text-slate-500">
                  {panelMode === 'capture' && 'Creates a new record via superadmin/LeadsCRUD/'}
                  {panelMode === 'edit' && `Updating ${selectedLead?.LeadId || `#${selectedLeadId}`}`}
                  {panelMode === 'view' && `${selectedLead?.LeadId || ''} • Details & Quick Actions`}
                  {panelMode === 'assign' && `Assign owner for ${selectedLead?.LeadId || ''}`}
                  {panelMode === 'demo' && 'Creates a scheduled demo via DemoRequestCRUD/'}
                  {panelMode === 'deal' && 'Creates a deal and marks the lead converted'}
                </p>
              </div>
              <button type="button" onClick={() => setPanelMode('closed')} aria-label="Close panel" className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            {(panelMode === 'capture' || panelMode === 'edit') && (
              <form onSubmit={handleSaveLead} className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="font-semibold text-slate-700 block mb-1">Company / Organization *</label>
                    <Input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="e.g. ABC Public School" className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">First Name</label>
                    <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="e.g. Priya" className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Last Name</label>
                    <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="e.g. Sharma" className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Email</label>
                    <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="principal@abcschool.in" className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Phone / Mobile</label>
                    <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Industry</label>
                    <Input
                      value={form.industry}
                      onChange={(e) => setForm({ ...form, industry: e.target.value })}
                      list="lead-industry-suggestions"
                      placeholder="e.g. Education, IT / Software, Retail"
                      className="h-9 text-xs"
                    />
                    <datalist id="lead-industry-suggestions">
                      {industryOptions.map((ind) => (
                        <option key={ind} value={ind} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Product Interest</label>
                    <select
                      value={form.product}
                      onChange={(e) => {
                        const matched = productOptions.find((p) => p.label === e.target.value);
                        setForm({ ...form, product: e.target.value, productId: matched?.id });
                      }}
                      className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="">{productDropdownQuery.isLoading ? 'Loading products...' : 'Select product'}</option>
                      {Array.from(new Set([...productOptions.map((p) => p.label), form.product].filter(Boolean))).map((prod) => (
                        <option key={prod} value={prod}>{prod}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Lead Source</label>
                    <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                      <option value="">{leadsLookupsQuery.isLoading ? 'Loading sources...' : 'Select source'}</option>
                      {Array.from(new Set([...sourceOptions, form.source].filter(Boolean))).map((src) => (
                        <option key={src} value={src}>{src}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Assigned Owner</label>
                    <select
                      value={form.ownerName}
                      onChange={(e) => {
                        const matched = ownerOptions.find((o) => o.label === e.target.value);
                        setForm({ ...form, ownerName: e.target.value, ownerId: matched?.id });
                      }}
                      className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      <option value="">{ownersDropdownQuery.isLoading ? 'Loading owners...' : 'Select owner'}</option>
                      {Array.from(new Set([...ownerOptions.map((o) => o.label), form.ownerName].filter(Boolean))).map((own) => (
                        <option key={own} value={own}>{own}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Lead Stage</label>
                    <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                      <option value="">{leadsLookupsQuery.isLoading ? 'Loading stages...' : 'Select stage'}</option>
                      {Array.from(new Set([...stageOptions, form.stage].filter(Boolean))).map((stg) => (
                        <option key={stg} value={stg}>{stg}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Follow-up Date</label>
                    <Input type="date" value={form.followUp} onChange={(e) => setForm({ ...form, followUp: e.target.value })} className="h-9 text-xs" />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Enquiry Notes / Description</label>
                  <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Requirements, team size, timeline..." className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20" />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button type="button" variant="outline" size="sm" onClick={() => setPanelMode('closed')} className="border-purple-200 text-[#6222cc]">Cancel</Button>
                  <Button type="submit" size="sm" disabled={isCreating || isUpdating} className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                    {isCreating || isUpdating ? 'Saving...' : panelMode === 'edit' ? 'Update Lead' : 'Capture Lead'}
                  </Button>
                </div>
              </form>
            )}

            {panelMode === 'view' && selectedLead && (
              <div className="p-4 space-y-3 text-xs">
                <div className="space-y-2">
                  {[
                    ['Lead ID', selectedLead.LeadId || `LD-${selectedLead.id}`],
                    ['Company', selectedLead.CompanyName || '—'],
                    ['Contact', getLeadName(selectedLead)],
                    ['Email', selectedLead.EmailId || '—'],
                    ['Phone', selectedLead.Mobile_No || selectedLead.PhoneNo || '—'],
                    ['Industry', selectedLead.Lead_Industry || '—'],
                    ['Product', getProductName(selectedLead)],
                    ['Source', selectedLead.LeadSource || '—'],
                    ['Owner', selectedLead.Lead_Owner || 'Unassigned'],
                    ['Status / Stage', getStatusLabel(selectedLead)],
                    ['Next Follow-up', selectedLead.Next_Followup_Date || '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                      <span className="text-slate-500">{k}</span>
                      <span className="font-semibold text-slate-900 text-right">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button size="sm" variant="outline" onClick={() => openEditPanel(selectedLead)} className="text-xs border-purple-200 text-[#6222cc]">Edit Lead</Button>
                  <Button size="sm" variant="outline" disabled={isUpdating} onClick={() => handleQuickStageUpdate(selectedLead, 'Contacted')} className="text-xs">Mark Contacted</Button>
                  <Button size="sm" variant="outline" disabled={isUpdating} onClick={() => handleQuickStageUpdate(selectedLead, 'Qualified')} className="text-xs">Mark Qualified</Button>
                  <Button size="sm" variant="outline" disabled={isUpdating} onClick={() => handleQuickStageUpdate(selectedLead, 'Proposal Sent')} className="text-xs">Mark Proposal Sent</Button>
                  <Button size="sm" variant="outline" onClick={() => openQuickAction('assign')} className="text-xs">Assign</Button>
                  <Button size="sm" variant="outline" onClick={() => openQuickAction('demo')} className="text-xs">Schedule Demo</Button>
                  <Button size="sm" onClick={() => openQuickAction('deal')} className="text-xs bg-[#6222cc] text-white">Convert to Deal</Button>
                </div>
              </div>
            )}

            {panelMode === 'assign' && selectedLead && (
              <form onSubmit={handleAssignSubmit} className="p-4 space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Assign Lead Owner *</label>
                  <select value={assignOwner} onChange={(e) => setAssignOwner(e.target.value)} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                    <option value="">{ownersDropdownQuery.isLoading ? 'Loading owners...' : 'Select owner'}</option>
                    {Array.from(new Set([...ownerOptions.map((o) => o.label), assignOwner].filter(Boolean))).map((own) => (
                      <option key={own} value={own}>{own}</option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button type="button" variant="outline" size="sm" onClick={() => setPanelMode('closed')}>Cancel</Button>
                  <Button type="submit" size="sm" disabled={isUpdating} className="bg-[#6222cc] text-white">{isUpdating ? 'Assigning...' : 'Assign Owner'}</Button>
                </div>
              </form>
            )}

            {panelMode === 'demo' && selectedLead && (
              <form onSubmit={handleDemoSubmit} className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1 font-semibold">Contact email
                    <Input type="email" required value={demoForm.email} onChange={(e) => setDemoForm({ ...demoForm, email: e.target.value })} className="h-9 text-xs" />
                  </label>
                  <label className="space-y-1 font-semibold">Contact phone
                    <Input type="tel" required value={demoForm.phone} onChange={(e) => setDemoForm({ ...demoForm, phone: e.target.value })} className="h-9 text-xs" />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Preferred Date *</label>
                    <Input type="date" required value={demoForm.date} onChange={(e) => setDemoForm({ ...demoForm, date: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Time Slot *</label>
                    <select required value={demoForm.time} onChange={(e) => setDemoForm({ ...demoForm, time: e.target.value })} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                      {demoSlots.map((value) => <option key={value} value={value}>{value}</option>)}
</select>
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Demo Mode</label>
                  <select value={demoForm.mode} onChange={(e) => setDemoForm({ ...demoForm, mode: e.target.value })} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                    {[...new Set([...demoModes, demoForm.mode].filter(Boolean))].map((value) => <option key={value} value={value}>{value}</option>)}
</select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Demo Notes</label>
                  <textarea value={demoForm.notes} onChange={(e) => setDemoForm({ ...demoForm, notes: e.target.value })} className="w-full rounded-md border border-slate-200 p-2 text-xs h-20" />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button type="button" variant="outline" size="sm" onClick={() => setPanelMode('closed')}>Cancel</Button>
                  <Button type="submit" size="sm" disabled={isSchedulingDemo} className="bg-[#6222cc] text-white">{isSchedulingDemo ? 'Scheduling...' : 'Schedule Demo'}</Button>
                </div>
              </form>
            )}

            {panelMode === 'deal' && selectedLead && (
              <form onSubmit={handleConvertDealSubmit} className="p-4 space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Deal Name *</label>
                  <Input required value={dealForm.dealName} onChange={(e) => setDealForm({ ...dealForm, dealName: e.target.value })} className="h-9 text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Deal Amount</label>
                    <Input type="number" min={0} value={dealForm.amount} onChange={(e) => setDealForm({ ...dealForm, amount: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Initial Stage</label>
                    <select value={dealForm.stage} onChange={(e) => setDealForm({ ...dealForm, stage: e.target.value })} className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs">
                      {[...new Set([...openPipelineStages, dealForm.stage].filter(Boolean))].map((value) => <option key={value} value={value}>{value}</option>)}
</select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button type="button" variant="outline" size="sm" onClick={() => setPanelMode('closed')}>Cancel</Button>
                  <Button type="submit" size="sm" disabled={isConvertingDeal} className="bg-[#6222cc] text-white">{isConvertingDeal ? 'Converting...' : 'Convert to Deal'}</Button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
      <ConfirmDeleteDialog
        isOpen={Boolean(recordToDelete)}
        onClose={() => setRecordToDelete(undefined)}
        onConfirm={() => { if (recordToDelete) void handleDelete(recordToDelete); }}
        loading={isDeleting}
        title="Delete Lead"
        description={recordToDelete ? `Are you sure you want to delete lead "${recordToDelete.LeadId || getLeadName(recordToDelete)}"? This action cannot be undone.` : undefined}
      />
    </div>
  );
}
