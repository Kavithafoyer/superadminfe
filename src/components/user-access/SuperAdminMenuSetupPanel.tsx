'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Edit2,
  FileText,
  Folder,
  FolderOpen,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog';
import { cn } from '@/lib/utils';
import { extractTicketApiError } from '@/service/api/ticketManagementApi';
import {
  MenuNodeType,
  SuperAdminMenuRecord,
  SuperAdminMenuTreeNode,
  useCreateSuperAdminMenuMutation,
  useDeleteSuperAdminMenuMutation,
  useGetSuperAdminMenusQuery,
  useGetSuperAdminMenuTreeQuery,
  useSeedSuperAdminMenusMutation,
  useUpdateSuperAdminMenuMutation,
} from '@/service/api/superAdminMenuRoleApi';

interface NodeFormState {
  id: number | null;
  name: string;
  code: string;
  menu_type: MenuNodeType;
  parent: string;
  route: string;
  icon: string;
  display_order: number;
  description: string;
  is_active: boolean;
}

const EMPTY_FORM: NodeFormState = {
  id: null,
  name: '',
  code: '',
  menu_type: 'module',
  parent: '',
  route: '',
  icon: '',
  display_order: 1,
  description: '',
  is_active: true,
};

export function SuperAdminMenuSetupPanel() {
  const { data: tree = [], isLoading: isTreeLoading } = useGetSuperAdminMenuTreeQuery();
  const { data: flatMenus = [] } = useGetSuperAdminMenusQuery();

  const [createMenu, { isLoading: isCreating }] = useCreateSuperAdminMenuMutation();
  const [updateMenu, { isLoading: isUpdating }] = useUpdateSuperAdminMenuMutation();
  const [deleteMenu, { isLoading: isDeleting }] = useDeleteSuperAdminMenuMutation();
  const [seedMenus, { isLoading: isSeeding }] = useSeedSuperAdminMenusMutation();

  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [form, setForm] = useState<NodeFormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<SuperAdminMenuRecord | null>(null);

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const parentOptions = useMemo(() => {
    if (form.menu_type === 'module') return [];
    if (form.menu_type === 'submodule') {
      return flatMenus.filter((m) => m.menu_type === 'module' && m.id !== form.id);
    }
    return flatMenus.filter(
      (m) => (m.menu_type === 'module' || m.menu_type === 'submodule') && m.id !== form.id,
    );
  }, [flatMenus, form.menu_type, form.id]);

  const handleAddTopModule = () => {
    setForm({
      ...EMPTY_FORM,
      menu_type: 'module',
      display_order: tree.length + 1,
    });
  };

  const handleAddChild = (parentNode: SuperAdminMenuTreeNode) => {
    const nextType: MenuNodeType = parentNode.menu_type === 'module' ? 'submodule' : 'form';
    setExpandedIds((prev) => ({ ...prev, [parentNode.id]: true }));
    setForm({
      ...EMPTY_FORM,
      menu_type: nextType,
      parent: String(parentNode.id),
      display_order: (parentNode.children?.length || 0) + 1,
    });
  };

  const handleEditNode = (node: SuperAdminMenuRecord) => {
    setForm({
      id: node.id,
      name: node.name || '',
      code: node.code || '',
      menu_type: node.menu_type,
      parent: node.parent ? String(node.parent) : '',
      route: node.route || '',
      icon: node.icon || '',
      display_order: node.display_order || 0,
      description: node.description || '',
      is_active: Boolean(node.is_active),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Display Name is required.');
      return;
    }
    if (form.menu_type !== 'module' && !form.parent) {
      toast.error('Parent Menu is required for Sub Module and Form.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      code: form.code.trim() || undefined,
      menu_type: form.menu_type,
      parent: form.menu_type === 'module' ? null : Number(form.parent),
      route: form.route.trim() || undefined,
      icon: form.icon.trim() || undefined,
      display_order: Number(form.display_order) || 0,
      description: form.description.trim() || undefined,
      is_active: form.is_active,
    };

    try {
      if (form.id) {
        await updateMenu({ id: form.id, ...payload }).unwrap();
        toast.success('Menu node updated.');
      } else {
        await createMenu(payload).unwrap();
        toast.success('Menu node created.');
      }
      setForm(EMPTY_FORM);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to save menu node.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMenu(deleteTarget.id).unwrap();
      toast.success('Menu node deleted.');
      if (form.id === deleteTarget.id) setForm(EMPTY_FORM);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to delete menu node.'));
    }
  };

  const handleSeedDefaults = async () => {
    try {
      const res = await seedMenus().unwrap();
      toast.success(res.seeded ? 'Default SuperAdmin menus loaded.' : 'Menus already configured.');
    } catch (err: any) {
      toast.error(extractTicketApiError(err, 'Failed to load default menus.'));
    }
  };

  const renderTreeNodes = (nodes: SuperAdminMenuTreeNode[], depth = 0) =>
    nodes.map((node) => {
      const hasChildren = (node.children || []).length > 0;
      const isExpanded = expandedIds[node.id] ?? true;
      const isSelected = form.id === node.id;

      return (
        <div key={node.id}>
          <div
            className={cn(
              'group flex items-center justify-between px-2.5 py-2 rounded-xl border transition-colors mb-1',
              isSelected
                ? 'bg-purple-50/90 border-purple-300'
                : 'bg-white border-slate-100 hover:bg-slate-50',
            )}
            style={{ marginLeft: depth * 16 }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggleExpand(node.id)}
                  className="p-0.5 text-slate-400 hover:text-slate-700"
                >
                  {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
              ) : (
                <span className="w-4" />
              )}

              {node.menu_type === 'module' ? (
                isExpanded ? (
                  <FolderOpen className="w-4 h-4 text-purple-600 shrink-0" />
                ) : (
                  <Folder className="w-4 h-4 text-purple-600 shrink-0" />
                )
              ) : node.menu_type === 'submodule' ? (
                <Layers className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              ) : (
                <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-800 truncate">{node.name}</span>
                  {!node.is_active && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px]">
                      Inactive
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 truncate">
                  {node.code} ({node.menu_type}){node.route ? ` • ${node.route}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {node.menu_type !== 'form' && (
                <button
                  type="button"
                  title={node.menu_type === 'module' ? 'Add Sub Module / Form' : 'Add Form'}
                  onClick={() => handleAddChild(node)}
                  className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                title="Edit Node"
                onClick={() => handleEditNode(node)}
                className="p-1 rounded-lg text-blue-600 hover:bg-blue-50"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Delete Node"
                onClick={() => setDeleteTarget(node)}
                className="p-1 rounded-lg text-rose-500 hover:bg-rose-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {hasChildren && isExpanded && renderTreeNodes(node.children, depth + 1)}
        </div>
      );
    });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT PANEL — MENU STRUCTURE */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">SuperAdmin Menu Structure</h3>
            <p className="text-[11px] text-slate-500">Nest modules, sub modules, and form pages.</p>
          </div>
          <Button
            size="sm"
            onClick={handleAddTopModule}
            className="h-8 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Top Module
          </Button>
        </div>

        {isTreeLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
            Loading menu hierarchy...
          </div>
        ) : tree.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 space-y-2.5">
            <p className="text-xs font-medium text-slate-600">No SuperAdmin menu nodes configured yet.</p>
            <Button
              size="sm"
              variant="outline"
              disabled={isSeeding}
              onClick={handleSeedDefaults}
              className="h-8 text-xs rounded-xl gap-1.5"
            >
              {isSeeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-purple-600" />}
              Load Default SuperAdmin Menus
            </Button>
          </div>
        ) : (
          <div className="max-h-[540px] overflow-y-auto pr-1">{renderTreeNodes(tree)}</div>
        )}
      </div>

      {/* RIGHT PANEL — ADD / EDIT MENU NODE */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
        <div className="pb-3 mb-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            {form.id ? `Edit Menu Node — ${form.name}` : 'Add New Menu Node'}
          </h3>
          <p className="text-xs text-slate-500">
            Configure SuperAdmin Modules, Sub Modules, and Forms for role-based permission assignment.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Display Name *</label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Ticket Management"
                required
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Menu Type *</label>
              <select
                value={form.menu_type}
                onChange={(e) => {
                  const nextType = e.target.value as MenuNodeType;
                  setForm((f) => ({
                    ...f,
                    menu_type: nextType,
                    parent: nextType === 'module' ? '' : f.parent,
                  }));
                }}
                className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="module">Module (Top level)</option>
                <option value="submodule">Sub Module</option>
                <option value="form">Form</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Parent Menu</label>
              <select
                value={form.parent}
                disabled={form.menu_type === 'module'}
                onChange={(e) => setForm((f) => ({ ...f, parent: e.target.value }))}
                className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="">
                  {form.menu_type === 'module' ? 'None (Top Level Module)' : 'Select parent menu...'}
                </option>
                {parentOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.menu_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Unique Key *</label>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="e.g. ticket_management"
                className="h-9 text-xs rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Display Order</label>
              <Input
                type="number"
                min={0}
                value={form.display_order}
                onChange={(e) => setForm((f) => ({ ...f, display_order: Number(e.target.value) }))}
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="pt-5">
              <div className="inline-flex items-center gap-3">
                <span className="font-semibold text-slate-700">Status</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.is_active}
                  onClick={() => setForm((f) => ({ ...f, is_active: !f.is_active }))}
                  className={cn(
                    'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                    form.is_active ? 'bg-purple-600' : 'bg-slate-300',
                  )}
                >
                  <span
                    className={cn(
                      'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition',
                      form.is_active ? 'translate-x-4' : 'translate-x-0',
                    )}
                  />
                </button>
                <span className="text-xs font-medium text-slate-600">
                  {form.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setForm(EMPTY_FORM)}
              className="h-9 px-4 rounded-xl text-xs gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </Button>
            <Button
              type="submit"
              disabled={isCreating || isUpdating}
              className="h-9 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold gap-1.5"
            >
              {(isCreating || isUpdating) ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {form.id ? 'Update Node' : 'Create Node'}
            </Button>
          </div>
        </form>
      </div>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Menu Node"
        description={`Are you sure you want to delete "${deleteTarget?.name || ''}"? Any child sub-modules or forms will also be removed.`}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
      />
    </div>
  );
}
