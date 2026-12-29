'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { WritableSelect } from '@/components/ui/WritableSelect';
import { useGetLeadOwnersDropdownQuery } from '@/service/api/leadsApi';
import { useBulkAssignGrowthRecordsMutation, type AssignmentResource } from '@/service/api/growthBulkAssignmentApi';

export function useBulkAssignment(visibleIds: number[], scope: string, loading: boolean) {
  const [selection, setSelection] = useState<{ scope: string; ids: number[] }>({ scope, ids: [] });
  if (selection.scope !== scope) setSelection({ scope, ids: [] });

  const selected = selection.scope === scope ? new Set(selection.ids) : new Set<number>();
  const ids = visibleIds.filter((id) => selected.has(id));
  const allSelected = visibleIds.length > 0 && ids.length === visibleIds.length;

  return {
    ids,
    clear: () => setSelection({ scope, ids: [] }),
    row: (id: number, label: string) => ({
      'aria-label': `Select ${label}`,
      checked: selected.has(id),
      disabled: loading,
      onCheckedChange: (checked: boolean) => setSelection({
        scope,
        ids: checked ? [...new Set([...ids, id])] : ids.filter((value) => value !== id),
      }),
    }),
    all: {
      'aria-label': 'Select all visible records',
      checked: allSelected,
      indeterminate: ids.length > 0 && !allSelected,
      disabled: loading || !visibleIds.length,
      onCheckedChange: (checked: boolean) => setSelection({ scope, ids: checked ? visibleIds : [] }),
    },
  };
}

export function BulkAssignmentBar({
  resource, assigneeLabel, selection, assign, pending, disabled, showSelectAll,
}: {
  resource: AssignmentResource;
  assigneeLabel: string;
  selection: ReturnType<typeof useBulkAssignment>;
  assign: ReturnType<typeof useBulkAssignGrowthRecordsMutation>[0];
  pending: boolean;
  disabled: boolean;
  showSelectAll?: boolean;
}) {
  const [assignee, setAssignee] = useState('');
  const { data: users = [], isLoading, isError } = useGetLeadOwnersDropdownQuery(undefined, {
    skip: selection.ids.length === 0,
  });
  if (!selection.ids.length && !showSelectAll) return null;

  return (
    <form className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs"
      onSubmit={async (event) => {
        event.preventDefault();
        if (disabled || pending || !assignee || !selection.ids.length) return;
        try {
          const { updated_count } = await assign({ resource, ids: selection.ids, assignee_id: Number(assignee) }).unwrap();
          selection.clear();
          setAssignee('');
          toast.success(`Assigned ${updated_count} ${updated_count === 1 ? 'record' : 'records'}`);
        } catch (error) {
          const data = error && typeof error === 'object' && 'data' in error ? error.data : undefined;
          toast.error(data && typeof data === 'object' && 'Error' in data ? String(data.Error) : 'Could not assign selected records');
        }
      }}>
      {showSelectAll && <label className="flex items-center gap-2"><Checkbox {...selection.all} /> Select visible deals</label>}
      {selection.ids.length > 0 && <>
        <span className="font-semibold">{selection.ids.length} selected</span>
        <WritableSelect
          aria-label={assigneeLabel}
          value={assignee}
          onChange={setAssignee}
          allowCustom={false}
          disabled={pending || isLoading || isError}
          placeholder={isLoading ? 'Loading users…' : isError ? 'Could not load users' : `Select ${assigneeLabel.toLowerCase()}`}
          options={users.flatMap((user) => typeof user.id === 'number' ? [{ value: String(user.id), label: user.label }] : [])}
          className="w-48"
          inputClassName="h-8 rounded-md border-slate-200 bg-white px-2.5 text-xs"
        />
        <Button type="submit" size="sm" disabled={!assignee || disabled || pending || isLoading || isError}>
          {pending ? 'Assigning…' : 'Assign selected'}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => { selection.clear(); setAssignee(''); }}>
          Clear selection
        </Button>
      </>}
    </form>
  );
}
