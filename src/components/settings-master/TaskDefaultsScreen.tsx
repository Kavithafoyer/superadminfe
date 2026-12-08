'use client';

import React, { useState } from 'react';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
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
import { Label } from '@/components/ui/label';
import { SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';

interface TaskDefaultItem {
  id: string;
  taskType: string;
  defaultOwner: string;
  dueIn: string;
  priority: 'High' | 'Medium' | 'Normal';
}

const INITIAL_TASK_DEFAULTS: TaskDefaultItem[] = [
  { id: 'td-1', taskType: 'Approval Task', defaultOwner: 'Approver (Role)', dueIn: '3 Days', priority: 'High' },
  { id: 'td-2', taskType: 'Review Task', defaultOwner: 'Assigned User', dueIn: '2 Days', priority: 'Medium' },
  { id: 'td-3', taskType: 'Implementation Task', defaultOwner: 'Project Manager', dueIn: '5 Days', priority: 'Normal' },
];

const PRIORITY_STYLES: Record<TaskDefaultItem['priority'], string> = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Normal: 'bg-sky-50 text-sky-700 border-sky-200',
};

export function TaskDefaultsScreen() {
  const [tasks, setTasks] = useState<TaskDefaultItem[]>(INITIAL_TASK_DEFAULTS);
  const [modalOpen, setModalOpen] = useState(false);
  const [taskType, setTaskType] = useState('');
  const [defaultOwner, setDefaultOwner] = useState('Approver (Role)');
  const [dueIn, setDueIn] = useState('3 Days');
  const [priority, setPriority] = useState<TaskDefaultItem['priority']>('High');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskType.trim()) {
      toast.error('Task Type is required.');
      return;
    }
    setTasks((prev) => [
      ...prev,
      {
        id: `td-${Date.now()}`,
        taskType: taskType.trim(),
        defaultOwner,
        dueIn,
        priority,
      },
    ]);
    setModalOpen(false);
    setTaskType('');
    toast.success(`Task default "${taskType.trim()}" added.`);
  };

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Task Defaults']}
        icon={ClipboardList}
        title="Task Defaults"
        subtitle="Configure default owners, due dates, and priorities for auto-generated workflow tasks."
      />

      <Card className="border-slate-200/90 shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-sm font-bold text-slate-900">
            Task Defaults ({tasks.length})
          </CardTitle>
          <Button
            type="button"
            size="sm"
            onClick={() => setModalOpen(true)}
            className="h-8 bg-[#6222cc] hover:bg-[#521bb0] text-white text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Task
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-3 w-10">#</th>
                  <th className="py-2 px-3">Task Type</th>
                  <th className="py-2 px-3">Default Owner</th>
                  <th className="py-2 px-3">Due In</th>
                  <th className="py-2 px-3">Priority</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t, idx) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{t.taskType}</td>
                    <td className="py-2.5 px-3 text-slate-700">{t.defaultOwner}</td>
                    <td className="py-2.5 px-3 text-slate-600">{t.dueIn}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={cn(
                          'inline-flex rounded px-2 py-0.5 text-[11px] font-semibold border',
                          PRIORITY_STYLES[t.priority]
                        )}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setTasks((prev) => prev.filter((item) => item.id !== t.id));
                          toast.success(`Removed "${t.taskType}".`);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label={`Delete ${t.taskType}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <SettingsMasterFooter
        primaryLabel="Save & Publish"
        onPrimary={() => toast.success('Task defaults saved.')}
      />

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Task Default</DialogTitle>
            <DialogDescription>
              Configure default owner, SLA, and priority for auto-generated tasks.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Task Type *</Label>
              <Input
                value={taskType}
                onChange={(e) => setTaskType(e.target.value)}
                placeholder="e.g. Compliance Check"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Default Owner</Label>
                <Input value={defaultOwner} onChange={(e) => setDefaultOwner(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Due In</Label>
                <Input value={dueIn} onChange={(e) => setDueIn(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Priority</Label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskDefaultItem['priority'])}
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Normal">Normal</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#6222cc] hover:bg-[#521bb0] text-white">
                Add Task
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
