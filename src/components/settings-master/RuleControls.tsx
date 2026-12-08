'use client';

import { useState, type ReactNode } from 'react';
import { ArrowRight, Plus, X, type LucideIcon } from 'lucide-react';
import { ToggleSwitch } from '@/components/integrations/IntegrationShared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export const metricsGrid = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5';
export const editorGrid = 'grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]';

export function ChoiceField<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly T[]; value: T; onChange: (value: T) => void;
}) {
  return <div role="radiogroup" aria-label={label} className="grid items-center gap-2 sm:grid-cols-[minmax(8rem,0.8fr)_minmax(0,1.4fr)]">
    <span className="font-semibold">{label} <span className="text-rose-600">*</span></span>
    <div className="flex flex-wrap gap-x-3 gap-y-1">{options.map(option => <label key={option} className="flex items-center gap-1">
      <input type="radio" name={label} value={option} checked={option === value} onChange={() => onChange(option)} className="accent-[#6222cc]" />{option}
    </label>)}</div>
  </div>;
}

export function SwitchRow({ label, checked, onChange, children }: {
  label: string; checked: boolean; onChange: (next: boolean) => void; children?: ReactNode;
}) {
  return <div className="flex items-center justify-between gap-3">
    <span className="font-medium">{label}</span>
    <div className="flex items-center gap-2"><ToggleSwitch checked={checked} onChange={onChange} ariaLabel={label} />{children}</div>
  </div>;
}

export function CriteriaField({ label, values, onChange }: { label: string; values: string[]; onChange: (values: string[]) => void }) {
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  function add() {
    if (!input.trim()) return;
    onChange([...new Set([...values, input.trim()])]);
    setInput('');
    setOpen(false);
  }
  return <div className="space-y-2">
    <span className="font-semibold">{label} <span className="text-rose-600">*</span></span>
    <div className="flex flex-wrap items-center gap-1.5">
      {values.map(value => <span key={value} className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-1 text-purple-900">
        {value}<button type="button" aria-label={`Remove ${value}`} onClick={() => onChange(values.filter(item => item !== value))}><X className="size-3" /></button>
      </span>)}
      {!open && <Button size="sm" variant="outline" onClick={() => setOpen(true)}><Plus />Add condition</Button>}
    </div>
    {open && <form className="flex gap-2" onSubmit={e => { e.preventDefault(); add(); }}>
      <Input autoFocus aria-label="New condition" placeholder="e.g. Region = Chennai" value={input} onChange={e => setInput(e.target.value)} />
      <Button type="submit" size="sm" disabled={!input.trim()}>Add</Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
    </form>}
  </div>;
}

const flowColors = ['bg-purple-50 border-purple-200', 'bg-sky-50 border-sky-200', 'bg-amber-50 border-amber-200'];
export function RuleFlow({ steps, outcomes }: {
  steps: { label: string; detail?: string; icon: LucideIcon }[];
  outcomes?: { label: string; detail?: string; color?: string }[];
}) {
  return <div className="flex items-center gap-1 overflow-x-auto py-3">
    {steps.map(({ label, detail, icon: Icon }, index) => <div key={index} className="flex min-w-fit flex-1 items-center gap-1">
      {index > 0 && <ArrowRight aria-hidden className="size-4 shrink-0 text-[#6222cc]" />}
      <div className={cn('flex min-h-24 flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center text-slate-900', flowColors[index % flowColors.length])}>
        <Icon className="size-5 text-[#6222cc]" /><strong>{label}</strong>{detail && <span className="max-w-24 text-[11px]">{detail}</span>}
      </div>
    </div>)}
    {!!outcomes?.length && <><ArrowRight aria-hidden className="size-4 shrink-0 text-[#6222cc]" />
      <div className="grid min-w-fit gap-1">{outcomes.map(item => <div key={item.label} className={cn('rounded-md px-2 py-1 text-center text-slate-900', item.color ?? 'bg-purple-100')}>
        <strong>{item.label}</strong>{item.detail && <div className="text-[10px]">{item.detail}</div>}
      </div>)}</div></>}
  </div>;
}
