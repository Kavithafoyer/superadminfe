'use client';

import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Layers, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { StatusPill } from '@/components/integrations/IntegrationShared';
import { SettingsPanel, SettingsTransfer } from './SettingsControls';
import { useSettingsDocument } from './SettingsTenant';

export const recordSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1, 'Enter a name.'),
  active: z.boolean(),
});

type MasterRecord = z.infer<typeof recordSchema>;

export function useMasterRecords<T extends MasterRecord>(
  key: string, initial: T[], schema: z.ZodType<T>, initialId = initial[0]?.id,
) {
  const { value, setValue, save, reset } = useSettingsDocument(key, { records: initial });
  const [selectedId, select] = useState(initialId);
  const rows = value.records;
  const row = rows.find(record => record.id === selectedId) ?? rows[0];

  function change(fields: Partial<T>) {
    setValue(current => ({
      records: current.records.map(record => record.id === row.id ? { ...record, ...fields } : record),
    }));
  }
  function add(template: T) {
    const record = { ...template, id: crypto.randomUUID() };
    setValue(current => ({ records: [record, ...current.records] }));
    select(record.id);
  }
  function remove(id: string) {
    setValue(current => ({ records: current.records.filter(record => record.id !== id) }));
  }
  function merge(imported: T[]) {
    setValue(current => {
      const byId = new Map(current.records.map(record => [record.id, record]));
      imported.forEach(record => byId.set(record.id, record));
      return { records: Array.from(byId.values()) };
    });
  }
  function publish() {
    for (const record of rows) {
      const result = schema.safeParse(record);
      if (!result.success) {
        select(record.id);
        toast.error(`${record.name || 'New record'} — ${result.error.issues[0].message}`);
        return false;
      }
    }
    save('published');
    return true;
  }
  return { rows, row, select, change, add, remove, merge, publish, reset, draft: () => save('draft') };
}

type ListProps<T extends MasterRecord> = {
  title: string;
  noun: string;
  filename: string;
  rows: T[];
  schema: z.ZodType<T>;
  columns: { label: string; cell: (row: T) => ReactNode }[];
  filters: { label: string; get: (row: T) => string }[];
  searchText: (row: T) => string;
  placeholder: string;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
  onImport: (rows: T[]) => void;
  status?: (row: T) => string;
};

const pageSize = 5;
export const tableStyle = 'w-full text-left text-xs [&_th]:bg-slate-50 [&_th]:font-semibold [&_th]:px-2 [&_th]:py-2.5 [&_td]:p-2 [&_tbody_tr]:border-b [&_tbody_tr]:border-slate-100 dark:[&_th]:bg-muted dark:[&_tbody_tr]:border-border';

export function MasterRecordList<T extends MasterRecord>({
  title, noun, filename, rows, schema, columns, filters, placeholder, searchText,
  onAdd, onEdit, onRemove, onImport, status = row => row.active ? 'Active' : 'Inactive',
}: ListProps<T>) {
  const [query, setQuery] = useState('');
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const allFilters = [...filters, { label: 'Status', get: status }];
  const results = rows.filter(row => searchText(row).toLowerCase().includes(query.trim().toLowerCase()) &&
    allFilters.every(({ label, get }) => !choices[label] || get(row) === choices[label]));
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;
  const visible = results.slice(start, start + pageSize);
  const selectedRows = rows.filter(row => selectedIds.includes(row.id));

  function selectRows(ids: string[], checked: boolean) {
    setSelectedIds(previous => checked ? [...new Set([...previous, ...ids])] : previous.filter(id => !ids.includes(id)));
  }

  return <SettingsPanel title={title} icon={Layers} actions={
    <div className="flex flex-wrap gap-2">
      <Button size="sm" className="bg-[#6222cc] text-white hover:bg-[#511bae]" onClick={() => {
        setQuery(''); setChoices({}); setPage(1); onAdd();
      }}><Plus />Add {noun}</Button>
      <SettingsTransfer rows={selectedRows.length ? selectedRows : rows} filename={filename}
        parse={data => schema.array().parse(data)} onImport={onImport} />
    </div>
  }>
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-40 flex-1">
        <Search className="absolute left-2 top-2 size-4 text-[#6222cc]" />
        <Input className="pl-8" aria-label={`Search ${title}`} placeholder={placeholder} value={query}
          onChange={e => { setQuery(e.target.value); setPage(1); }} />
      </div>
      {allFilters.map(({ label, get }) => <select key={label} aria-label={`Filter by ${label}`}
        className="h-8 max-w-full rounded-md border bg-background px-2" value={choices[label] ?? ''}
        onChange={e => { setChoices({ ...choices, [label]: e.target.value }); setPage(1); }}>
        <option value="">{label}: All</option>
        {[...new Set([...rows.map(get), choices[label]].filter(Boolean))].map(option => <option key={option}>{option}</option>)}
      </select>)}
    </div>
    <div className="overflow-x-auto">
      <table className={tableStyle} aria-label={title}>
        <thead><tr>
          <th><Checkbox aria-label="Select visible records" checked={!!visible.length && visible.every(row => selectedIds.includes(row.id))}
            onCheckedChange={checked => selectRows(visible.map(row => row.id), checked)} /></th>
          {columns.map(column => <th key={column.label}>{column.label}</th>)}<th>Status</th><th>Actions</th>
        </tr></thead>
        <tbody>{visible.map(row => <tr key={row.id}>
          <td><Checkbox aria-label={`Select ${row.name}`} checked={selectedIds.includes(row.id)} onCheckedChange={on => selectRows([row.id], on)} /></td>
          {columns.map(column => <td key={column.label}>{column.cell(row)}</td>)}
          <td><StatusPill active={status(row) === 'Active'} activeLabel="Active" inactiveLabel={status(row)} /></td>
          <td><div className="flex gap-2 text-[#6222cc]">
            <button type="button" aria-label={`Edit ${row.name}`} onClick={() => onEdit(row.id)}><Pencil className="size-4" /></button>
            <button type="button" aria-label={`Delete ${row.name}`} onClick={() => { selectRows([row.id], false); onRemove(row.id); }}><Trash2 className="size-4" /></button>
          </div></td>
        </tr>)}
          {!visible.length && <tr><td colSpan={columns.length + 3} className="text-center text-muted-foreground">No matching records.</td></tr>}
        </tbody>
      </table>
    </div>
    <div className="flex items-center justify-between gap-2">
      <span>Showing {results.length ? start + 1 : 0}–{start + visible.length} of {results.length}</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon-sm" disabled={current === 1} aria-label="Previous page" onClick={() => setPage(current - 1)}><ChevronLeft /></Button>
        <span>{current} / {pages}</span>
        <Button variant="outline" size="icon-sm" disabled={current === pages} aria-label="Next page" onClick={() => setPage(current + 1)}><ChevronRight /></Button>
      </div>
    </div>
  </SettingsPanel>;
}
