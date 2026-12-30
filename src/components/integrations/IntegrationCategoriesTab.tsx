'use client';

import React, { useState } from 'react';
import { Download, Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import {
  exportIntegrationCategoriesCsv,
  useIntegrationCategoryCreateMutation,
  useIntegrationCategoryDeleteMutation,
  useIntegrationCategoryFilterQuery,
  useIntegrationCategoryListQuery,
  useIntegrationCategorySearchQuery,
  useIntegrationCategoryUpdateMutation,
  type IntegrationCategoryRecord,
} from '@/service/api/integrationCategoryApi';
import { StatusPill } from './IntegrationShared';

const PAGE_SIZE = 10;

function extractError(err: unknown): string {
  if (!err || typeof err !== 'object') return 'Request failed. Please try again.';
  const data = (err as { data?: unknown }).data;
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.Error === 'string') return obj.Error;
    if (typeof obj.detail === 'string') return obj.detail;
    const parts = Object.entries(obj).map(([k, v]) =>
      `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`,
    );
    if (parts.length) return parts.join(' | ');
  }
  return 'Request failed. Please try again.';
}

export function IntegrationCategoriesTab() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);

  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState<IntegrationCategoryRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IntegrationCategoryRecord | null>(null);
  const [form, setForm] = useState({
    Category_Name: '',
    Category_Code: '',
    Description: '',
    Is_Active: true,
  });

  const hasSearch = search.trim().length > 0;
  const hasFilter = statusFilter !== 'all';

  const listQuery = useIntegrationCategoryListQuery(
    { page, page_size: PAGE_SIZE },
    { skip: hasSearch || hasFilter },
  );
  const searchQuery = useIntegrationCategorySearchQuery(
    { search: search.trim(), page },
    { skip: !hasSearch },
  );
  const filterQuery = useIntegrationCategoryFilterQuery(
    { Is_Active: statusFilter === 'active', page, page_size: PAGE_SIZE },
    { skip: !hasFilter || hasSearch },
  );

  const activeQuery = hasSearch ? searchQuery : hasFilter ? filterQuery : listQuery;
  const rows = activeQuery.data?.results ?? [];
  const totalCount = activeQuery.data?.count ?? 0;

  const [createCategory, createState] = useIntegrationCategoryCreateMutation();
  const [updateCategory, updateState] = useIntegrationCategoryUpdateMutation();
  const [deleteCategory] = useIntegrationCategoryDeleteMutation();
  const [exporting, setExporting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm({ Category_Name: '', Category_Code: '', Description: '', Is_Active: true });
    setPanelOpen(true);
  };

  const openEdit = (row: IntegrationCategoryRecord) => {
    setEditing(row);
    setForm({
      Category_Name: row.Category_Name || '',
      Category_Code: row.Category_Code || '',
      Description: row.Description || '',
      Is_Active: Boolean(row.Is_Active),
    });
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditing(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.Category_Name.trim()) {
      toast.error('Category Name is required.');
      return;
    }
    try {
      const payload = {
        Category_Name: form.Category_Name.trim(),
        Category_Code: form.Category_Code.trim() || null,
        Description: form.Description.trim() || null,
        Is_Active: form.Is_Active,
      };
      if (editing) {
        await updateCategory({ id: editing.id, ...payload }).unwrap();
        toast.success(`Updated category "${payload.Category_Name}".`);
      } else {
        await createCategory(payload).unwrap();
        toast.success(`Created category "${payload.Category_Name}".`);
      }
      closePanel();
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportIntegrationCategoriesCsv();
      toast.success('Integration categories exported.');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory(deleteTarget.id).unwrap();
      toast.success(`Deleted category "${deleteTarget.Category_Name}".`);
      if (editing?.id === deleteTarget.id) closePanel();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <Card className={panelOpen ? 'lg:col-span-8 border-slate-200/90 shadow-xs' : 'lg:col-span-12 border-slate-200/90 shadow-xs'}>
        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search categories..."
                className="pl-8 h-9 text-xs"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | 'active' | 'inactive');
                setPage(1);
              }}
              aria-label="Filter categories by status"
              className="h-9 rounded-md border border-input bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <Button
              type="button"
              variant="outline"
              onClick={handleExport}
              disabled={exporting}
              className="h-9 text-xs gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Exporting…' : 'Export'}
            </Button>

            <Button
              type="button"
              onClick={openCreate}
              className="h-9 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Category
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-2">Code</th>
                  <th className="py-2.5 px-2">Category Name</th>
                  <th className="py-2.5 px-2">Integrations</th>
                  <th className="py-2.5 px-2">Description</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeQuery.isFetching ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin inline mr-2 text-[#6222cc]" />
                      Loading categories...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No integration categories found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.id} className="hover:bg-purple-50/40 transition-colors">
                      <td className="py-3 px-2 font-semibold text-[#6222cc] whitespace-nowrap">
                        {row.Category_Code || row.Category_Id}
                      </td>
                      <td className="py-3 px-2 font-semibold text-slate-900">
                        {row.Category_Name}
                      </td>
                      <td className="py-3 px-2">
                        <span className="rounded-full bg-[#f3eafa] px-2 py-0.5 text-[11px] font-semibold text-[#6222cc]">
                          {row.Provider_Count ?? 0}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-slate-500 max-w-xs truncate">
                        {row.Description || '—'}
                      </td>
                      <td className="py-3 px-2">
                        <StatusPill
                          active={Boolean(row.Is_Active)}
                          activeLabel="Active"
                          inactiveLabel="Inactive"
                        />
                      </td>
                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            aria-label={`Edit ${row.Category_Name}`}
                            className="p-1 text-slate-500 hover:text-[#6222cc] rounded hover:bg-white cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            aria-label={`Delete ${row.Category_Name}`}
                            className="p-1 text-slate-500 hover:text-rose-600 rounded hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
            <span>Showing {rows.length} of {totalCount} categories (Page {page})</span>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={page * PAGE_SIZE >= totalCount} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {panelOpen && (
        <Card className="lg:col-span-4 border-slate-200/90 shadow-xs overflow-hidden py-0 gap-0">
          <div className="flex items-start justify-between gap-2 bg-[#f3eafa] px-5 py-4 border-b border-purple-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {editing ? 'Edit Category' : 'Add Category'}
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {editing ? `Update ${editing.Category_Id}.` : 'Create a new integration category.'}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close category panel"
              onClick={closePanel}
              className="p-1 text-slate-500 hover:text-slate-800 rounded hover:bg-white/70 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <CardContent className="p-5">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Category Code</Label>
                <Input
                  value={form.Category_Code}
                  onChange={(e) => setForm((f) => ({ ...f, Category_Code: e.target.value }))}
                  placeholder="e.g. COMM"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Category Name *</Label>
                <Input
                  required
                  value={form.Category_Name}
                  onChange={(e) => setForm((f) => ({ ...f, Category_Name: e.target.value }))}
                  placeholder="e.g. Communication"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Description</Label>
                <Input
                  value={form.Description}
                  onChange={(e) => setForm((f) => ({ ...f, Description: e.target.value }))}
                  placeholder="Short description"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Status</Label>
                <select
                  value={form.Is_Active ? 'Active' : 'Inactive'}
                  onChange={(e) => setForm((f) => ({ ...f, Is_Active: e.target.value === 'Active' }))}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-xs"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={closePanel}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={createState.isLoading || updateState.isLoading}
                  className="bg-[#6222cc] hover:bg-[#521bb0] text-white"
                >
                  {createState.isLoading || updateState.isLoading ? 'Saving…' : 'Save'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Integration Category"
        description={`Are you sure you want to delete "${deleteTarget?.Category_Name}"?`}
      />
    </div>
  );
}
