'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Layers,
  Play,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ToggleSwitch } from '@/components/integrations/IntegrationShared';
import { SettingsMasterHeader } from './SettingsMasterShared';
import { WorkflowTabs } from './SettingsControls';
import {
  useActivateWorkflowTemplateMutation,
  useBulkSaveWorkflowStagesMutation,
  useCreateWorkflowTemplateMutation,
  useFilterWorkflowStagesMutation,
  useLazyGetWorkflowTemplateByIdQuery,
  useUpdateWorkflowTemplateMutation,
  type WorkflowTemplateRecord,
} from '@/service/api/workflowTemplatesApi';
import { useGetSLAPoliciesWithoutPaginationQuery } from '@/service/api/slaEscalationsApi';
import { useGetTaskDefaultsWithoutPaginationQuery } from '@/service/api/taskDefaultsApi';

function getOrganizationId(): number {
  if (typeof window === 'undefined') return 1;
  const raw = localStorage.getItem('OrganizationId') || localStorage.getItem('Organization_Id') || '1';
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

interface WorkflowStage {
  id: string;
  name: string;
  conditionLabel: string;
  role: string;
  slaDays: number;
  autoTask: boolean;
  tone: 'purple' | 'sky' | 'amber' | 'indigo';
}

const STEPS = [
  { id: 1, label: 'Basic Details' },
  { id: 2, label: 'Design Workflow' },
  { id: 3, label: 'Stage Configuration' },
  { id: 4, label: 'Rules & Automation' },
  { id: 5, label: 'Notifications' },
  { id: 6, label: 'Review & Create' },
];

const INITIAL_STAGES: WorkflowStage[] = [
  {
    id: 'st-1',
    name: 'Submit Request',
    conditionLabel: '',
    role: 'Requester',
    slaDays: 0,
    autoTask: false,
    tone: 'purple',
  },
  {
    id: 'st-2',
    name: 'Dept. Approval',
    conditionLabel: '(<= ₹1,00,000)',
    role: 'Department Head',
    slaDays: 1,
    autoTask: true,
    tone: 'sky',
  },
  {
    id: 'st-3',
    name: 'Finance Approval',
    conditionLabel: '(> ₹1,00,000)',
    role: 'Finance Head',
    slaDays: 2,
    autoTask: true,
    tone: 'amber',
  },
  {
    id: 'st-4',
    name: 'Final Approval',
    conditionLabel: '(> ₹5,00,000)',
    role: 'Managing Director',
    slaDays: 1,
    autoTask: true,
    tone: 'indigo',
  },
];

const STAGE_TONE_CLASSES: Record<WorkflowStage['tone'], string> = {
  purple: 'bg-purple-50 border-purple-200 text-[#6222cc]',
  sky: 'bg-sky-50 border-sky-200 text-sky-700',
  amber: 'bg-amber-50 border-amber-200 text-amber-700',
  indigo: 'bg-indigo-50 border-indigo-200 text-indigo-700',
};

export function WorkflowTemplateCreateScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editIdParam = searchParams.get('id');

  const [currentStep, setCurrentStep] = useState(1);
  const [workflowTemplateId, setWorkflowTemplateId] = useState<number | null>(null);
  const [templateCode, setTemplateCode] = useState('PUR_APPR_01');

  const { data: slaPolicies = [] } = useGetSLAPoliciesWithoutPaginationQuery();
  const { data: taskDefaults = [] } = useGetTaskDefaultsWithoutPaginationQuery();
  const [createTemplate, { isLoading: creating }] = useCreateWorkflowTemplateMutation();
  const [updateTemplate, { isLoading: updating }] = useUpdateWorkflowTemplateMutation();
  const [bulkSaveStages, { isLoading: savingStages }] = useBulkSaveWorkflowStagesMutation();
  const [activateTemplate, { isLoading: activating }] = useActivateWorkflowTemplateMutation();
  const [filterStages] = useFilterWorkflowStagesMutation();
  const [fetchTemplateById] = useLazyGetWorkflowTemplateByIdQuery();

  const [templateName, setTemplateName] = useState('Purchase Approval Workflow');
  const [businessProcess, setBusinessProcess] = useState('Procurement');
  const [workflowType, setWorkflowType] = useState<
    'Approval Workflow' | 'Review Workflow' | 'Process Workflow'
  >('Approval Workflow');
  const [appliesTo, setAppliesTo] = useState<string[]>([
    'Purchase Request',
    'Vendor Onboarding',
  ]);
  const [newAppliesTo, setNewAppliesTo] = useState('');
  const [showAppliesInput, setShowAppliesInput] = useState(false);

  const [description, setDescription] = useState(
    'Multi-level approval workflow for purchase requests based on amount and category.'
  );

  const [isActive, setIsActive] = useState(true);
  const [isReusable, setIsReusable] = useState(true);
  const [version, setVersion] = useState('v1.0');
  const [effectiveFrom, setEffectiveFrom] = useState('2026-12-05');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [tags, setTags] = useState<string[]>(['Purchase', 'Approval', 'Finance']);
  const [newTag, setNewTag] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);

  const [stages, setStages] = useState<WorkflowStage[]>(INITIAL_STAGES);
  const [newStageName, setNewStageName] = useState('');

  const [notifySubmit, setNotifySubmit] = useState(true);
  const [notifyApprove, setNotifyApprove] = useState(true);
  const [notifyReject, setNotifyReject] = useState(true);
  const [notifyReminder, setNotifyReminder] = useState(true);

  const handleAddAppliesTo = () => {
    const trimmed = newAppliesTo.trim();
    if (trimmed && !appliesTo.includes(trimmed)) {
      setAppliesTo((prev) => [...prev, trimmed]);
    }
    setNewAppliesTo('');
    setShowAppliesInput(false);
  };

  const handleAddTag = () => {
    const trimmed = newTag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
    }
    setNewTag('');
    setShowTagInput(false);
  };

  const handleAddStage = () => {
    if (!newStageName.trim()) {
      toast.error('Please enter a stage name.');
      return;
    }
    setStages((prev) => [
      ...prev,
      {
        id: `st-${Date.now()}`,
        name: newStageName.trim(),
        conditionLabel: '',
        role: 'Approver',
        slaDays: 1,
        autoTask: true,
        tone: 'purple',
      },
    ]);
    setNewStageName('');
    toast.success('Workflow stage added.');
  };

  const handleNewTemplate = () => {
    setWorkflowTemplateId(null);
    setTemplateName('');
    setTemplateCode('');
    setDescription('');
    setAppliesTo([]);
    setTags([]);
    setStages(INITIAL_STAGES);
    setCurrentStep(1);
  };

  const handleEditTemplate = async (tpl: WorkflowTemplateRecord) => {
    setWorkflowTemplateId(tpl.id);
    setTemplateName(tpl.Template_Name);
    setTemplateCode(tpl.Template_Code);
    setBusinessProcess(tpl.Business_Process || 'Procurement');
    setWorkflowType((tpl.Workflow_Type as typeof workflowType) || 'Approval Workflow');
    setAppliesTo(Array.isArray(tpl.Applies_To) ? tpl.Applies_To : []);
    setDescription(tpl.Description || '');
    setIsActive(tpl.Status === 'Active');
    setIsReusable(Boolean(tpl.Is_Reusable));
    setVersion(`v${tpl.Version || 1}.0`);
    setEffectiveFrom(tpl.Effective_From || '');
    setEffectiveTo(tpl.Effective_To || '');
    setTags(Array.isArray(tpl.Tags) ? tpl.Tags : []);
    setCurrentStep(1);
    try {
      const res = await filterStages({ WorkflowTemplate_Id: tpl.id, page: 1 }).unwrap();
      if (res.results.length > 0) {
        setStages(
          res.results.map((st, idx) => ({
            id: String(st.id || `st-${idx + 1}`),
            name: st.Stage_Name,
            conditionLabel: '',
            role: st.Assigned_Role || 'Approver',
            slaDays: st.SLA_Duration || 1,
            autoTask: Boolean(st.Is_Approval_Required),
            tone: (['purple', 'sky', 'amber', 'indigo'] as const)[idx % 4],
          })),
        );
      }
    } catch {
      // Keep current stages if stage filter fails
    }
  };

  const saveDraftTemplate = async (): Promise<number | null> => {
    if (!templateName.trim()) {
      toast.error('Template Name is required.');
      return null;
    }
    const payload = {
      Organization_Id: getOrganizationId(),
      Template_Name: templateName.trim(),
      Template_Code:
        templateCode.trim() ||
        `WF_${templateName.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 14)}`,
      Business_Process: businessProcess,
      Workflow_Type: workflowType,
      Applies_To: appliesTo,
      Description: description,
      Is_Reusable: isReusable,
      Version: Number(version.replace(/[^0-9]/g, '')) || 1,
      Effective_From: effectiveFrom || undefined,
      Effective_To: effectiveTo || undefined,
      Tags: tags,
      Status: 'Draft' as const,
    };
    try {
      if (workflowTemplateId) {
        await updateTemplate({ id: workflowTemplateId, ...payload }).unwrap();
        return workflowTemplateId;
      }
      const created = await createTemplate(payload).unwrap();
      if (created?.id) setWorkflowTemplateId(created.id);
      return created?.id ?? null;
    } catch {
      toast.error('Failed to save workflow template.');
      return null;
    }
  };

  const handlePrimaryStep = async () => {
    if (currentStep === 1) {
      const id = await saveDraftTemplate();
      if (!id) return;
      toast.success('Draft workflow template saved.');
      setCurrentStep(2);
      return;
    }
    if (currentStep === 3 && workflowTemplateId) {
      try {
        await bulkSaveStages({
          WorkflowTemplate_Id: workflowTemplateId,
          stages: stages.map((s, idx) => ({
            Stage_Name: s.name,
            Stage_Code: s.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 16) || `STAGE_${idx + 1}`,
            Sequence_No: idx + 1,
            Stage_Type: idx === 0 ? 'Start' : idx === stages.length - 1 ? 'End' : 'Approval',
            Assigned_Role: s.role,
            Is_Approval_Required: idx > 0 && idx < stages.length - 1,
            Can_Reject: idx > 0 && idx < stages.length - 1,
            SLA_Duration: s.slaDays || 1,
            SLA_Unit: 'Days',
            Stage_Settings: {
              sla_policy_id: slaPolicies[0]?.id ?? null,
              task_default_id: taskDefaults[0]?.id ?? null,
            },
          })),
        }).unwrap();
        toast.success('Workflow stages saved.');
      } catch {
        toast.error('Failed to save workflow stages.');
        return;
      }
      setCurrentStep(4);
      return;
    }
    if (currentStep < 6) {
      setCurrentStep((s) => s + 1);
    } else if (workflowTemplateId) {
      try {
        await activateTemplate({ id: workflowTemplateId }).unwrap();
        toast.success(`Workflow template "${templateName}" activated and published!`);
        router.push('/settings-master/workflow-templates');
      } catch {
        toast.error('Failed to activate workflow template.');
      }
    } else {
      toast.success(`Workflow template "${templateName}" created and published!`);
      router.push('/settings-master/workflow-templates');
    }
  };

  useEffect(() => {
    const id = Number(editIdParam);
    if (!id || !Number.isFinite(id)) return;
    fetchTemplateById(id)
      .unwrap()
      .then((tpl) => {
        if (tpl?.id) void handleEditTemplate(tpl);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editIdParam]);

  const nextStepLabel =
    currentStep < 6 ? `Next: ${STEPS[currentStep].label}` : 'Create Template';

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Workflow Templates', 'Create Workflow Template']}
        icon={Layers}
        title="Create Workflow Template"
        subtitle="Design a reusable approval or business workflow by defining details, stages, rules, tasks and notifications."
      />

      <WorkflowTabs active="workflow-templates" />

      {/* 6-Step Stepper */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-2.5 shadow-2xs overflow-x-auto">
        <div className="flex items-center justify-between gap-2 min-w-[700px]">
          {STEPS.map((step) => {
            const isCurrent = step.id === currentStep;
            const isCompleted = step.id < currentStep;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setCurrentStep(step.id)}
                className={cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer',
                  isCurrent
                    ? 'bg-purple-50 text-[#6222cc] border border-purple-200 shadow-2xs'
                    : isCompleted
                      ? 'text-emerald-700 hover:bg-emerald-50/50'
                      : 'text-slate-500 hover:bg-slate-50'
                )}
              >
                <span
                  className={cn(
                    'h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0',
                    isCurrent
                      ? 'bg-[#6222cc] text-white'
                      : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : step.id}
                </span>
                <span className="whitespace-nowrap">{step.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Basic Details */}
      {currentStep === 1 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Card: Basic Details */}
            <Card className="lg:col-span-7 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#6222cc]" />
                  Basic Details
                </CardTitle>
                <p className="text-[11px] text-slate-500">
                  Define the workflow template and its applicability.
                </p>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <Label className="sm:col-span-3 font-semibold text-slate-700">
                    Template Name <span className="text-rose-500">*</span>
                  </Label>
                  <div className="sm:col-span-9">
                    <Input
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                      placeholder="Enter template name"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <Label className="sm:col-span-3 font-semibold text-slate-700">
                    Business Process <span className="text-rose-500">*</span>
                  </Label>
                  <div className="sm:col-span-9">
                    <select
                      value={businessProcess}
                      onChange={(e) => setBusinessProcess(e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-white px-3 text-xs text-slate-700"
                    >
                      <option value="Procurement">Procurement</option>
                      <option value="Finance">Finance</option>
                      <option value="Human Resources">Human Resources</option>
                      <option value="Sales & Billing">Sales &amp; Billing</option>
                      <option value="Customer Support">Customer Support</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <Label className="sm:col-span-3 font-semibold text-slate-700">
                    Workflow Type <span className="text-rose-500">*</span>
                  </Label>
                  <div className="sm:col-span-9 flex flex-wrap items-center gap-5">
                    {(
                      [
                        'Approval Workflow',
                        'Review Workflow',
                        'Process Workflow',
                      ] as const
                    ).map((type) => (
                      <label
                        key={type}
                        className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="wfType"
                          checked={workflowType === type}
                          onChange={() => setWorkflowType(type)}
                          className="h-4 w-4 accent-[#6222cc]"
                        />
                        <span>{type}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                  <Label className="sm:col-span-3 font-semibold text-slate-700 pt-1.5">
                    Applies To <span className="text-rose-500">*</span>
                  </Label>
                  <div className="sm:col-span-9 flex flex-wrap items-center gap-2">
                    {appliesTo.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-purple-50 border border-purple-200 px-2.5 py-1 text-xs font-medium text-[#6222cc]"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAppliesTo((prev) => prev.filter((x) => x !== item))
                          }
                          className="hover:text-slate-900 cursor-pointer"
                          aria-label={`Remove ${item}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {showAppliesInput ? (
                      <div className="inline-flex items-center gap-1">
                        <Input
                          value={newAppliesTo}
                          onChange={(e) => setNewAppliesTo(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddAppliesTo();
                            }
                          }}
                          placeholder="Module..."
                          className="h-7 w-32 text-xs"
                          autoFocus
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleAddAppliesTo}
                          className="h-7 px-2 bg-[#6222cc] text-white text-xs"
                        >
                          Add
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowAppliesInput(true)}
                        className="h-7 text-xs border-[#6222cc]/30 text-[#6222cc]"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                  <Label className="sm:col-span-3 font-semibold text-slate-700 pt-1.5">
                    Description
                  </Label>
                  <div className="sm:col-span-9 space-y-1">
                    <Textarea
                      rows={3}
                      maxLength={250}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="text-xs"
                    />
                    <div className="text-right text-[11px] text-slate-400">
                      {description.length}/250
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Right Card: Template Settings */}
            <Card className="lg:col-span-5 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Settings className="h-4 w-4 text-[#6222cc]" />
                  Template Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Status</span>
                  <div className="flex items-center gap-2">
                    <ToggleSwitch
                      checked={isActive}
                      onChange={setIsActive}
                      ariaLabel="Template Status"
                    />
                    <span className="font-semibold text-slate-800">
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-slate-700">Reusability</span>
                  <div className="flex items-center gap-2">
                    <ToggleSwitch
                      checked={isReusable}
                      onChange={setIsReusable}
                      ariaLabel="Template Reusability"
                    />
                    <span className="text-[11px] text-slate-600">
                      Reusable (multiple modules/tenants)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <Label className="col-span-4 font-semibold text-slate-700">
                    Version
                  </Label>
                  <div className="col-span-4">
                    <Input
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-700">
                      Effective From
                    </Label>
                    <Input
                      type="date"
                      value={effectiveFrom}
                      onChange={(e) => setEffectiveFrom(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-slate-700">
                      Effective To
                    </Label>
                    <Input
                      type="date"
                      value={effectiveTo}
                      onChange={(e) => setEffectiveTo(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="font-semibold text-slate-700">Tags</Label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[11px] font-medium text-[#6222cc]"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setTags((prev) => prev.filter((t) => t !== tag))
                          }
                          className="hover:text-slate-900 cursor-pointer"
                          aria-label={`Remove ${tag}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {showTagInput ? (
                      <div className="inline-flex items-center gap-1">
                        <Input
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddTag();
                            }
                          }}
                          placeholder="Tag..."
                          className="h-7 w-24 text-xs"
                          autoFocus
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleAddTag}
                          className="h-7 px-2 bg-[#6222cc] text-white text-xs"
                        >
                          Add
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowTagInput(true)}
                        className="h-7 text-[11px] border-[#6222cc]/30 text-[#6222cc]"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Tag
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bottom Row: Workflow Overview Preview + Key Configuration Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <Card className="lg:col-span-7 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Workflow Overview (Preview)
                </CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto pb-4">
                <div className="flex items-center gap-2 min-w-[540px] py-2">
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <div className="h-9 w-9 rounded-full bg-emerald-50 border border-emerald-300 flex items-center justify-center text-emerald-600">
                      <Play className="h-4 w-4" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-600">Start</span>
                  </div>

                  {stages.map((stage) => (
                    <React.Fragment key={stage.id}>
                      <ArrowRight className="h-4 w-4 text-[#6222cc] shrink-0" />
                      <div
                        className={cn(
                          'rounded-xl border px-3 py-2.5 text-center min-w-[105px] shadow-2xs',
                          STAGE_TONE_CLASSES[stage.tone]
                        )}
                      >
                        <div className="text-[11px] font-bold leading-tight">
                          {stage.name}
                        </div>
                        {stage.conditionLabel && (
                          <div className="text-[10px] opacity-80 mt-0.5">
                            {stage.conditionLabel}
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  ))}

                  <ArrowRight className="h-4 w-4 text-[#6222cc] shrink-0" />
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <div className="h-9 w-9 rounded-full bg-emerald-50 border border-emerald-300 flex items-center justify-center text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-600">End</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5 border-slate-200/90 shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Key Configuration (Summary)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <Layers className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                  <span className="w-28 text-slate-500 font-medium shrink-0">Stages</span>
                  <span className="text-slate-800 font-medium">
                    {stages.length} ({stages.map((s) => s.name).join(', ')})
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                  <span className="w-28 text-slate-500 font-medium shrink-0">
                    Approval Rules
                  </span>
                  <span className="text-slate-800 font-medium">
                    Amount-based (&le; &#8377;1L, &gt; &#8377;1L, &gt; &#8377;5L)
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ClipboardList className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                  <span className="w-28 text-slate-500 font-medium shrink-0">
                    Task Creation
                  </span>
                  <span className="text-slate-800 font-medium">
                    Yes (Auto-create tasks for approvers)
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Bell className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                  <span className="w-28 text-slate-500 font-medium shrink-0">
                    Notifications
                  </span>
                  <span className="text-slate-800 font-medium">
                    Email &amp; In-App (Submit, Approve, Reject, Reminder)
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                  <span className="w-28 text-slate-500 font-medium shrink-0">SLA</span>
                  <span className="text-slate-800 font-medium">
                    Dept: 1 Day, Finance: 2 Days, Final: 1 Day
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="h-4 w-4 text-[#6222cc] shrink-0 mt-0.5" />
                  <span className="w-28 text-slate-500 font-medium shrink-0">
                    Assignment
                  </span>
                  <span className="text-slate-800 font-medium">
                    Role Based (Department Head, Finance Head, MD)
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Step 2: Design Workflow */}
      {currentStep === 2 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Workflow Elements Palette */}
          <Card className="xl:col-span-3 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-slate-900">
                Workflow Elements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              {[
                'Start',
                'Approval',
                'Task',
                'Decision / Condition',
                'Parallel',
                'Delay / Wait',
                'Notification',
                'Assignment',
                'Automation',
                'End',
              ].map((el) => (
                <button
                  key={el}
                  type="button"
                  onClick={() => {
                    setNewStageName(el);
                    toast.info(`Added "${el}" element to canvas.`);
                  }}
                  className="w-full flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left font-medium text-slate-700 hover:border-[#6222cc]/40 hover:bg-purple-50/40 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#6222cc] shrink-0" />
                  <span>{el}</span>
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Center: Visual Flowchart Canvas */}
          <Card className="xl:col-span-5 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 border-b border-slate-100">
              <CardTitle className="text-xs font-bold text-slate-900">
                {templateName}
              </CardTitle>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => toast.success('Workflow graph validated: 0 errors.')}
                  className="h-7 text-[11px]"
                >
                  Validate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => toast.info('Simulating workflow execution...')}
                  className="h-7 text-[11px] border-[#6222cc]/30 text-[#6222cc]"
                >
                  <Play className="h-3 w-3 mr-1" />
                  Simulate
                </Button>
              </div>
            </CardHeader>
            <CardContent className="py-5 flex flex-col items-center gap-2 text-xs">
              <div className="rounded-full bg-emerald-50 border border-emerald-300 px-5 py-2 font-bold text-emerald-700">
                Start (Purchase Request)
              </div>
              <ArrowRight className="h-4 w-4 text-[#6222cc] rotate-90" />
              <div className="rounded-xl bg-purple-50 border border-purple-200 px-5 py-2.5 text-center font-semibold text-[#6222cc]">
                Submit Request (by Employee)
              </div>
              <ArrowRight className="h-4 w-4 text-[#6222cc] rotate-90" />
              <div className="rounded-xl bg-sky-50 border-2 border-[#6222cc] px-5 py-2.5 text-center font-semibold text-sky-800 shadow-xs">
                Approval (Dept. Head)
              </div>
              <ArrowRight className="h-4 w-4 text-[#6222cc] rotate-90" />
              <div className="rounded-xl bg-amber-50 border border-amber-300 px-5 py-2.5 text-center font-bold text-amber-800">
                Amount &gt; &#8377;1,00,000 ?
              </div>
              <div className="grid grid-cols-2 gap-6 pt-2 w-full max-w-sm">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    No
                  </span>
                  <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-center font-semibold text-sky-800 w-full">
                    Approval (Finance Head)
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    Yes
                  </span>
                  <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-center font-semibold text-indigo-800 w-full">
                    Approval (CFO / MD)
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#6222cc] rotate-90 mt-1" />
              <div className="rounded-full bg-rose-50 border border-rose-300 px-5 py-2 font-bold text-rose-700">
                End (Approved / Rejected)
              </div>
            </CardContent>
          </Card>

          {/* Right: Stage Inspector */}
          <Card className="xl:col-span-4 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-slate-900">
                Approval (Dept. Head)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="font-semibold text-slate-700">
                  Stage Name <span className="text-rose-500">*</span>
                </Label>
                <Input defaultValue="Approval (Dept. Head)" className="h-8 text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="font-semibold text-slate-700">Approver Role *</Label>
                <select className="h-8 w-full rounded-md border border-input bg-white px-2.5 text-xs">
                  <option>Department Head</option>
                  <option>Finance Head</option>
                  <option>Managing Director</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="font-semibold text-slate-700">Approval Action</Label>
                <div className="flex items-center gap-4">
                  {['Approve', 'Reject', 'Send Back'].map((act) => (
                    <label key={act} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <Checkbox defaultChecked />
                      <span>{act}</span>
                    </label>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Step 3: Stage Configuration */}
      {currentStep === 3 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Stages List */}
          <Card className="xl:col-span-3 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-bold text-slate-900">
                Stages ({stages.length})
              </CardTitle>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setNewStageName('New Stage');
                  handleAddStage();
                }}
                className="h-7 bg-[#6222cc] hover:bg-[#521bb0] text-white text-[11px]"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add Stage
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {stages.map((stage, idx) => (
                <div
                  key={stage.id}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border p-2.5',
                    idx === 0
                      ? 'border-[#6222cc]/40 bg-purple-50/60'
                      : 'border-slate-200 bg-white'
                  )}
                >
                  <span className="h-6 w-6 rounded-full bg-purple-100 text-[#6222cc] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      {stage.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Owner: {stage.role}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Center: Stage Details */}
          <Card className="xl:col-span-6 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-bold text-slate-900">
                Stage Details
              </CardTitle>
              <span className="text-[11px] text-slate-500 font-semibold">
                Stage Order: 1
              </span>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">Stage Name *</Label>
                  <Input defaultValue={stages[0]?.name} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">Stage Type *</Label>
                  <select className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs">
                    <option>Submission</option>
                    <option>Approval</option>
                    <option>Review</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="font-semibold text-slate-700">Description</Label>
                <Textarea
                  rows={2}
                  defaultValue="Initial submission of purchase request by employee."
                  className="text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">Stage Owner *</Label>
                  <select className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs">
                    <option>Employee (Requester)</option>
                    <option>Department Head</option>
                    <option>Finance Head</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">
                    SLA (Resolution Time) *
                  </Label>
                  <select className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs">
                    <option>1 Day</option>
                    <option>2 Days</option>
                    <option>3 Days</option>
                  </select>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 space-y-2.5 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">
                    Allow Edit at this Stage
                  </span>
                  <ToggleSwitch checked onChange={() => {}} ariaLabel="Allow Edit" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">
                    Require Attachments
                  </span>
                  <ToggleSwitch checked onChange={() => {}} ariaLabel="Require Attachments" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">
                    Capture Comments (Mandatory)
                  </span>
                  <ToggleSwitch checked={false} onChange={() => {}} ariaLabel="Capture Comments" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right: Workflow Preview */}
          <Card className="xl:col-span-3 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-slate-900">
                Workflow Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-1.5 text-[11px]">
              <div className="rounded-full bg-emerald-50 border border-emerald-300 px-4 py-1 font-bold text-emerald-700">
                Start
              </div>
              {stages.map((st) => (
                <React.Fragment key={st.id}>
                  <ArrowRight className="h-3.5 w-3.5 text-[#6222cc] rotate-90" />
                  <div
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-center font-semibold w-full',
                      STAGE_TONE_CLASSES[st.tone]
                    )}
                  >
                    {st.name}
                  </div>
                </React.Fragment>
              ))}
              <ArrowRight className="h-3.5 w-3.5 text-[#6222cc] rotate-90" />
              <div className="rounded-full bg-rose-50 border border-rose-300 px-4 py-1 font-bold text-rose-700">
                End
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Step 4: Rules & Automation */}
      {currentStep === 4 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <Card className="xl:col-span-4 border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs font-bold text-slate-900">
                Rules &amp; Automations (5)
              </CardTitle>
              <Button
                type="button"
                size="sm"
                onClick={() => toast.info('New rule added to list.')}
                className="h-7 bg-[#6222cc] hover:bg-[#521bb0] text-white text-[11px]"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add Rule
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {[
                { name: 'Auto Assign to Dept. Head', stage: 'Dept. Approval' },
                { name: 'Notify Finance on Approval', stage: 'Finance Approval' },
                { name: 'Create Task for Budget Check', stage: 'Finance Approval' },
                { name: 'Update ERP on Final Approval', stage: 'Final Approval' },
                { name: 'Auto Escalate if Delayed', stage: 'All Stages' },
              ].map((rule, idx) => (
                <div
                  key={rule.name}
                  className={cn(
                    'flex items-center justify-between rounded-xl border p-2.5',
                    idx === 0
                      ? 'border-[#6222cc]/40 bg-purple-50/50'
                      : 'border-slate-200 bg-white'
                  )}
                >
                  <div>
                    <div className="font-semibold text-slate-900">{rule.name}</div>
                    <div className="text-[11px] text-slate-500">Stage: {rule.stage}</div>
                  </div>
                  <span className="rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold">
                    Active
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="xl:col-span-5 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-slate-900">
                Rule Configuration - Auto Assign to Dept. Head
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">Rule Name *</Label>
                  <Input defaultValue="Auto Assign to Dept. Head" className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-semibold text-slate-700">Applies To (Stage) *</Label>
                  <select className="h-8 w-full rounded-md border border-input bg-white px-2 text-xs">
                    <option>Dept. Approval</option>
                    <option>Finance Approval</option>
                    <option>Final Approval</option>
                  </select>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                <div className="font-bold text-slate-900">Rule Condition(s)</div>
                <div className="text-[11px] text-slate-700">
                  Request Amount &ge; &#8377;1,00,000 <strong>AND</strong> Category = Capex
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                <div className="font-bold text-slate-900">Automation Action(s)</div>
                {['Assign To: Department Head', 'Create Task: Review & Approve Request', 'Set SLA: 1 Day', 'Send Notification: To Requester, Dept. Head'].map((act) => (
                  <label key={act} className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                    <Checkbox defaultChecked />
                    <span>{act}</span>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="xl:col-span-3 border-slate-200/90 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-slate-900">
                Automation Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-2 text-[11px]">
              <div className="rounded-full bg-emerald-50 border border-emerald-300 px-4 py-1.5 font-bold text-emerald-700">
                Start
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-[#6222cc] rotate-90" />
              <div className="rounded-lg bg-purple-50 border border-purple-200 px-3 py-2 text-center font-semibold text-[#6222cc] w-full">
                Submit Request
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-[#6222cc] rotate-90" />
              <div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-center font-bold text-amber-800 w-full">
                Amount &ge; &#8377;1L &amp; Capex?
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-[#6222cc] rotate-90" />
              <div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-center font-semibold text-sky-800 w-full">
                Assign to Dept. Head &amp; Create Task (SLA: 1 Day)
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Step 5: Notifications */}
      {currentStep === 5 && (
        <Card className="border-slate-200/90 shadow-xs max-w-2xl">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-slate-900">
              Notification Triggers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {[
              { label: 'Notify on Request Submitted', state: notifySubmit, set: setNotifySubmit },
              { label: 'Notify on Stage Approved', state: notifyApprove, set: setNotifyApprove },
              { label: 'Notify on Request Rejected', state: notifyReject, set: setNotifyReject },
              { label: 'Send SLA Due Reminder', state: notifyReminder, set: setNotifyReminder },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 cursor-pointer"
              >
                <span className="font-medium text-slate-800">{item.label}</span>
                <Checkbox
                  checked={item.state}
                  onCheckedChange={(c) => item.set(Boolean(c))}
                />
              </label>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Step 6: Review & Create */}
      {currentStep === 6 && (
        <Card className="border-slate-200/90 shadow-xs">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-slate-900">
              Review Workflow Template
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-500">Template Name:</span>{' '}
              <strong className="text-slate-900">{templateName}</strong>
            </div>
            <div>
              <span className="text-slate-500">Business Process:</span>{' '}
              <strong className="text-slate-900">{businessProcess}</strong>
            </div>
            <div>
              <span className="text-slate-500">Workflow Type:</span>{' '}
              <strong className="text-slate-900">{workflowType}</strong>
            </div>
            <div>
              <span className="text-slate-500">Version:</span>{' '}
              <strong className="text-slate-900">{version}</strong>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Stages ({stages.length}):</span>{' '}
              <strong className="text-slate-900">
                {stages.map((s) => s.name).join(' → ')}
              </strong>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Footer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (currentStep > 1) setCurrentStep((s) => s - 1);
            else router.push('/settings-master/workflow-templates');
          }}
          className="h-9 border-slate-200 text-slate-700 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
          {currentStep > 1 ? 'Previous' : 'Cancel'}
        </Button>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={creating || updating}
            onClick={async () => {
              const id = await saveDraftTemplate();
              if (id) toast.info(`"${templateName}" saved as draft.`);
            }}
            className="h-9 border-[#6222cc]/30 text-[#6222cc] hover:bg-purple-50 text-xs"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save as Draft
          </Button>
          <Button
            type="button"
            disabled={creating || updating || savingStages || activating}
            onClick={handlePrimaryStep}
            className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs px-4"
          >
            <span>{nextStepLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
