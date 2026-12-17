'use client';

import Link from 'next/link';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import { Bell, CheckCircle2, ClipboardList, Clock, Download, GitBranch, Layers, Upload, Users, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const workflowTabs = [
  { id: 'workflow-defaults', label: 'Workflow Defaults', icon: GitBranch, href: '/settings-master/workflow-defaults' },
  { id: 'approval-rules', label: 'Approval Rules', icon: CheckCircle2, href: '/settings-master/approval-rules' },
  { id: 'task-defaults', label: 'Task Defaults', icon: ClipboardList, href: '/settings-master/task-defaults' },
  { id: 'assignment-rules', label: 'Assignment Rules', icon: Users, href: '/settings-master/assignment-rules' },
  { id: 'notifications', label: 'Notifications', icon: Bell, href: '/settings-master/notifications' },
  { id: 'slas', label: 'SLAs & Escalations', icon: Clock, href: '/settings-master/slas-escalations' },
  { id: 'workflow-templates', label: 'Workflow Templates', icon: Layers, href: '/settings-master/workflow-templates' },
];

export const tabStyle = (active: boolean) => cn(
  'inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors',
  active ? 'bg-[#6222cc] border-[#6222cc] text-white' : 'border-slate-200 bg-card hover:bg-purple-50 text-slate-700'
);

export function WorkflowTabs({ active }: { active: string }) {
  return <nav aria-label="Workflow settings" className="flex gap-1 overflow-x-auto pb-1">
    {workflowTabs.map(({ id, label, icon: Icon, href }) => {
      return (
        <Link key={id} href={href} aria-current={active === id ? 'page' : undefined} className={tabStyle(active === id)}>
          <Icon className={cn('size-4 shrink-0', active !== id && 'text-[#6222cc]')} />
          {label}
        </Link>
      );
    })}
  </nav>;
}

export function SettingsPanel({ title, icon: Icon, actions, className, children }: {
  title: string; icon: LucideIcon; actions?: ReactNode; className?: string; children: ReactNode;
}) {
  return <Card className={cn('min-w-0 gap-3 shadow-xs', className)}>
    <CardHeader className="flex flex-wrap items-center justify-between gap-2">
      <CardTitle className="flex items-center gap-2 text-sm font-bold"><Icon className="size-5 text-[#6222cc]" />{title}</CardTitle>
      {actions}
    </CardHeader>
    <CardContent className="space-y-3 text-xs">{children}</CardContent>
  </Card>;
}

export function SettingsField({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="grid gap-1.5 text-xs sm:grid-cols-[minmax(8rem,0.8fr)_minmax(0,1.4fr)] sm:items-center">
    <span className="font-semibold">{label}{required && <span className="ml-1 text-rose-600">*</span>}</span>
    {children}
  </label>;
}

export function SettingsSelect({ options, className, ...props }: ComponentProps<'select'> & { options: readonly string[] }) {
  return <select {...props} className={cn('h-8 min-w-0 rounded-md border border-input bg-background px-2 text-xs', className)}>
    {options.map(option => <option key={option}>{option}</option>)}
  </select>;
}

export function SettingsTransfer<T>({ rows, filename, parse, onImport }: {
  rows: T[]; filename: string; parse: (data: unknown) => T[]; onImport: (rows: T[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <>
    <input type="file" accept=".json,application/json" hidden ref={input} onChange={async e => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        onImport(parse(JSON.parse(await file.text())));
        toast.success('Imported into the current settings.');
      } catch {
        toast.error('Choose a valid settings JSON export.');
      }
    }} />
    <Button size="sm" variant="outline" onClick={() => input.current?.click()}><Download />Import</Button>
    <Button size="sm" variant="outline" onClick={download}><Upload />Export</Button>
  </>;
}
