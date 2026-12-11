'use client';

import { useState } from 'react';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Layers,
  Loader2,
  PauseCircle,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { StatusPill } from '@/components/integrations/IntegrationShared';
import {
  useActivateWorkflowTemplateMutation,
  useArchiveWorkflowTemplateMutation,
  useDeactivateWorkflowTemplateMutation,
  useDeleteWorkflowTemplateMutation,
  useDuplicateWorkflowTemplateMutation,
  useFilterWorkflowTemplatesMutation,
  useGetWorkflowTemplatesPaginatedQuery,
  useLazyExportWorkflowStagesQuery,
  useLazyExportWorkflowTemplatesQuery,
  useLazySearchWorkflowTemplatesQuery,
  type WorkflowTemplateRecord,
} from '@/service/api/workflowTemplatesApi';

function downloadJson(data: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface WorkflowTemplatesListPanelProps {
  onNewTemplate: () => void;
  onEditTemplate: (tpl: WorkflowTemplateRecord) => void;
}

export function WorkflowTemplatesListPanel({
  onNewTemplate,
  onEditTemplate,
}: WorkflowTemplatesListPanelProps) {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [processFilter, setProcessFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [overrideRows, setOverrideRows] = useState<WorkflowTemplateRecord[] | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkflowTemplateRecord | null>(null);

  const { data: paginated, isLoading } = useGetWorkflowTemplatesPaginatedQuery(page);
  const [triggerSearch, { isFetching: searching }] = useLazySearchWorkflowTemplatesQuery();
  const [filterTemplates, { isLoading: filtering }] = useFilterWorkflowTemplatesMutation();
  const [activateTemplate] = useActivateWorkflowTemplateMutation();
  const [deactivateTemplate] = useDeactivateWorkflowTemplateMutation();
  const [archiveTemplate] = useArchiveWorkflowTemplateMutation();
  const [duplicateTemplate] = useDuplicateWorkflowTemplateMutation();
  const [deleteTemplate, { isLoading: deleting }] = useDeleteWorkflowTemplateMutation();
  const [exportTemplates, { isFetching: exportingTemplates }] = useLazyExportWorkflowTemplatesQuery();
  const [exportStages, { isFetching: exportingStages }] = useLazyExportWorkflowStagesQuery();

  const rows = overrideRows ?? paginated?.results ?? [];
  const totalPages = paginated?.total_pages ?? Math.max(1, Math.ceil((paginated?.count ?? rows.length) / 10));

  async function handleSearch(q: string) {
    setSearchQuery(q);
    if (!q.trim()) {
      setOverrideRows(null);
      return;
    }
    try {
      const res = await triggerSearch(q.trim()).unwrap();
      setOverrideRows(res);
    } catch {
      toast.error('Failed to search workflow templates.');
    }
  }

  async function handleFilter(nextProcess: string, nextStatus: string) {
    setProcessFilter(nextProcess);
    setStatusFilter(nextStatus);
    if (!nextProcess && !nextStatus) {
      setOverrideRows(null);
      return;
    }
    try {
      const res = await filterTemplates({
        Business_Process: nextProcess || undefined,
        Status: nextStatus || undefined,
        page: 1,
      }).unwrap();
      setOverrideRows(res.results);
    } catch {
      toast.error('Failed to filter workflow templates.');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteTemplate(deleteTarget.id).unwrap();
      toast.success(`Deleted "${deleteTarget.Template_Name}".`);
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete workflow template.');
    }
  }

  return (
    <>
      <Card className="border-slate-200/90 shadow-xs">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#6222cc]" />
            Workflow Templates ({paginated?.count ?? rows.length})
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={onNewTemplate}
              className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              New Template
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exportingTemplates}
              onClick={async () => {
                try {
                  const data = await exportTemplates().unwrap();
                  downloadJson(data, 'workflow-templates-export.json');
                  toast.success('Exported workflow templates.');
                } catch {
                  toast.error('Failed to export workflow templates.');
                }
              }}
              className="h-8 text-xs"
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              Export Templates
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exportingStages}
              onClick={async () => {
                try {
                  const data = await exportStages().unwrap();
                  downloadJson(data, 'workflow-stages-export.json');
                  toast.success('Exported workflow stages.');
                } catch {
                  toast.error('Failed to export workflow stages.');
                }
              }}
              className="h-8 text-xs"
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              Export Stages
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search templates..."
                className="pl-8 h-8 text-xs"
              />
            </div>
            <select
              aria-label="Filter by Business Process"
              value={processFilter}
              onChange={(e) => handleFilter(e.target.value, statusFilter)}
              className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
            >
              <option value="">Process: All</option>
              {['Procurement', 'HR', 'Sales', 'Projects', 'Support'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select
              aria-label="Filter by Status"
              value={statusFilter}
              onChange={(e) => handleFilter(processFilter, e.target.value)}
              className="h-8 rounded-md border border-input bg-white px-2.5 text-xs"
            >
              <option value="">Status: All</option>
              {['Draft', 'Active', 'Inactive', 'Archived'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {isLoading || searching || filtering ? (
            <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading workflow templates...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 px-2">Template Name</th>
                    <th className="py-2 px-2">Code</th>
                    <th className="py-2 px-2">Business Process</th>
                    <th className="py-2 px-2">Workflow Type</th>
                    <th className="py-2 px-2">Version</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((tpl) => (
                    <tr key={tpl.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-2 font-semibold text-slate-900">{tpl.Template_Name}</td>
                      <td className="py-2.5 px-2 text-slate-600">{tpl.Template_Code}</td>
                      <td className="py-2.5 px-2 text-slate-600">{tpl.Business_Process}</td>
                      <td className="py-2.5 px-2 text-slate-700">{tpl.Workflow_Type}</td>
                      <td className="py-2.5 px-2 text-slate-600">v{tpl.Version}</td>
                      <td className="py-2.5 px-2">
                        <StatusPill
                          active={tpl.Status === 'Active'}
                          activeLabel="Active"
                          inactiveLabel={tpl.Status || 'Draft'}
                        />
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTemplate(tpl)}
                            className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                            aria-label={`Edit ${tpl.Template_Name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await duplicateTemplate({
                                  id: tpl.id,
                                  Template_Name: `${tpl.Template_Name} v${(tpl.Version || 1) + 1}`,
                                }).unwrap();
                                toast.success('Duplicated workflow template.');
                              } catch {
                                toast.error('Failed to duplicate template.');
                              }
                            }}
                            className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"
                            aria-label={`Duplicate ${tpl.Template_Name}`}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {tpl.Status !== 'Active' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await activateTemplate({ id: tpl.id }).unwrap();
                                  toast.success('Template activated.');
                                } catch {
                                  toast.error('Failed to activate template.');
                                }
                              }}
                              className="p-1 text-slate-500 hover:text-emerald-600 cursor-pointer"
                              aria-label={`Activate ${tpl.Template_Name}`}
                            >
                              <Play className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await deactivateTemplate({ id: tpl.id }).unwrap();
                                  toast.success('Template deactivated.');
                                } catch {
                                  toast.error('Failed to deactivate template.');
                                }
                              }}
                              className="p-1 text-slate-500 hover:text-amber-600 cursor-pointer"
                              aria-label={`Deactivate ${tpl.Template_Name}`}
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await archiveTemplate({ id: tpl.id }).unwrap();
                                toast.success('Template archived.');
                              } catch {
                                toast.error('Failed to archive template.');
                              }
                            }}
                            className="p-1 text-slate-500 hover:text-slate-700 cursor-pointer"
                            aria-label={`Archive ${tpl.Template_Name}`}
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tpl)}
                            className="p-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                            aria-label={`Delete ${tpl.Template_Name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!rows.length && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-500">
                        No workflow templates found. Use the wizard below to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {!overrideRows && (
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Workflow Template</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.Template_Name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={deleting} onClick={handleConfirmDelete}>
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
