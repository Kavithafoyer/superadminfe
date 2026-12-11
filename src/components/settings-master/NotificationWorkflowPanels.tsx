'use client';

import { useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Filter,
  GitBranch,
  Loader2,
  Plus,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { StatusPill } from '@/components/integrations/IntegrationShared';
import { SettingsField, SettingsPanel } from './SettingsControls';
import {
  formatNotificationTime,
  useCreateNotificationConditionMutation,
  useCreateNotificationRecipientMutation,
  useCreateNotificationWorkflowMutation,
  useGetNotificationFeedQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  type NotificationEventItem,
  type NotificationWorkflowItem,
} from '@/service/api/notificationsApi';
import { useGetCRMUsersListQuery } from '@/service/api/superAdminService';

const primary = 'bg-[#6222cc] text-white hover:bg-[#521bb0]';
const tableClass =
  'w-full text-left text-xs [&_th]:bg-slate-50 [&_th]:font-semibold [&_th]:text-slate-600 [&_th]:p-2 [&_td]:p-2 [&_tbody_tr]:border-b [&_tbody_tr]:border-slate-100';

interface NotificationWorkflowPanelsProps {
  events: NotificationEventItem[];
  workflows: NotificationWorkflowItem[];
  workflowsLoading: boolean;
  selectedWorkflowId: number | null;
  onSelectWorkflow: (id: number) => void;
}

export function NotificationWorkflowPanels({
  events,
  workflows,
  workflowsLoading,
  selectedWorkflowId,
  onSelectWorkflow,
}: NotificationWorkflowPanelsProps) {
  const { data: users = [] } = useGetCRMUsersListQuery();
  const {
    data: feed,
    isLoading: feedLoading,
    isFetching: feedFetching,
    refetch: refetchFeed,
  } = useGetNotificationFeedQuery();

  const [createWorkflow, { isLoading: creatingWorkflow }] =
    useCreateNotificationWorkflowMutation();
  const [createCondition, { isLoading: creatingCondition }] =
    useCreateNotificationConditionMutation();
  const [createRecipient, { isLoading: creatingRecipient }] =
    useCreateNotificationRecipientMutation();
  const [markRead, { isLoading: markingRead }] =
    useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAllRead }] =
    useMarkAllNotificationsReadMutation();

  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [wfEventId, setWfEventId] = useState('');
  const [wfName, setWfName] = useState('');
  const [wfType, setWfType] = useState('NOTIFICATION');
  const [wfPriority, setWfPriority] = useState('1');
  const [wfActive, setWfActive] = useState(true);

  const [conditionOpen, setConditionOpen] = useState(false);
  const [condField, setCondField] = useState('Amount');
  const [condOperator, setCondOperator] = useState('>');
  const [condValue, setCondValue] = useState('');
  const [condLogical, setCondLogical] = useState('AND');
  const [condOrder, setCondOrder] = useState('1');

  const [recipientOpen, setRecipientOpen] = useState(false);
  const [recUserId, setRecUserId] = useState('');
  const [recType, setRecType] = useState('TO');
  const [recStep, setRecStep] = useState('1');
  const [recActive, setRecActive] = useState(true);

  const activeWorkflow =
    workflows.find((wf) => wf.id === selectedWorkflowId) ?? workflows[0] ?? null;

  const feedItems = feed?.items ?? [];
  const unreadCount = feed?.unreadCount ?? 0;

  async function handleCreateWorkflow(e: React.FormEvent) {
    e.preventDefault();
    const eventId = Number(wfEventId || events[0]?.id);
    if (!eventId || !wfName.trim()) {
      toast.error('Select an event and enter a workflow name.');
      return;
    }
    try {
      const created = await createWorkflow({
        event: eventId,
        workflow_name: wfName.trim(),
        workflow_type: wfType,
        priority: Number(wfPriority) || 1,
        is_active: wfActive,
      }).unwrap();
      if (created?.id) onSelectWorkflow(created.id);
      toast.success('Notification workflow created.');
      setWorkflowOpen(false);
    } catch {
      toast.error('Failed to create notification workflow.');
    }
  }

  async function handleCreateCondition(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkflow?.id || !condField.trim() || !condValue.trim()) {
      toast.error('Select a workflow and enter field, operator, and value.');
      return;
    }
    try {
      await createCondition({
        workflow: activeWorkflow.id,
        field_name: condField.trim(),
        operator: condOperator,
        value: condValue.trim(),
        logical_operator: condLogical,
        display_order: Number(condOrder) || 1,
      }).unwrap();
      toast.success('Notification condition added.');
      setConditionOpen(false);
    } catch {
      toast.error('Failed to add notification condition.');
    }
  }

  async function handleCreateRecipient(e: React.FormEvent) {
    e.preventDefault();
    const userId = Number(recUserId || users[0]?.id);
    if (!activeWorkflow?.id || !userId) {
      toast.error('Select a workflow and valid user.');
      return;
    }
    try {
      await createRecipient({
        workflow: activeWorkflow.id,
        user: userId,
        recipient_type: recType,
        step_number: Number(recStep) || 1,
        is_active: recActive,
      }).unwrap();
      toast.success('Notification recipient added.');
      setRecipientOpen(false);
    } catch {
      toast.error('Failed to add notification recipient.');
    }
  }

  async function handleMarkRead(id: number) {
    try {
      await markRead(id).unwrap();
      toast.success('Notification marked as read.');
    } catch {
      toast.error('Failed to mark notification as read.');
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllRead().unwrap();
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Failed to mark all notifications as read.');
    }
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <SettingsPanel
          title={`Notification Workflows (${workflows.length})`}
          icon={GitBranch}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                className={primary}
                onClick={() => {
                  setWfEventId(events[0]?.id ? String(events[0].id) : '');
                  setWfName('');
                  setWfType('NOTIFICATION');
                  setWfPriority('1');
                  setWfActive(true);
                  setWorkflowOpen(true);
                }}
              >
                <Plus />
                Add Workflow
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!activeWorkflow}
                onClick={() => {
                  setCondField('Amount');
                  setCondOperator('>');
                  setCondValue('100000');
                  setCondLogical('AND');
                  setCondOrder('1');
                  setConditionOpen(true);
                }}
              >
                <Filter />
                Add Condition
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!activeWorkflow}
                onClick={() => {
                  setRecUserId(users[0]?.id ? String(users[0].id) : '');
                  setRecType('TO');
                  setRecStep('1');
                  setRecActive(true);
                  setRecipientOpen(true);
                }}
              >
                <UserPlus />
                Add Recipient
              </Button>
            </div>
          }
        >
          {workflowsLoading ? (
            <div className="flex items-center gap-2 py-4 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Loading notification workflows...
            </div>
          ) : (
            <div className="max-h-60 overflow-auto">
              <table className={tableClass}>
                <thead>
                  <tr>
                    {['ID', 'Workflow Name', 'Type', 'Priority', 'Status'].map(
                      (col) => (
                        <th key={col}>{col}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {workflows.map((wf) => {
                    const isSelected = activeWorkflow?.id === wf.id;
                    return (
                      <tr
                        key={wf.id}
                        onClick={() => onSelectWorkflow(wf.id)}
                        className={
                          isSelected
                            ? 'cursor-pointer bg-purple-50/70'
                            : 'cursor-pointer hover:bg-slate-50'
                        }
                      >
                        <td>#{wf.id}</td>
                        <td className="font-semibold">{wf.workflow_name}</td>
                        <td>{wf.workflow_type}</td>
                        <td>{wf.priority}</td>
                        <td>
                          <StatusPill
                            active={wf.is_active}
                            activeLabel="Active"
                            inactiveLabel="Inactive"
                          />
                        </td>
                      </tr>
                    );
                  })}
                  {!workflows.length && (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-center text-muted-foreground"
                      >
                        No workflows found. Create one to attach conditions,
                        recipients, and templates.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </SettingsPanel>

        <SettingsPanel
          title={`Notification Feed (${unreadCount} unread)`}
          icon={Bell}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => refetchFeed()}
                disabled={feedFetching}
              >
                <RefreshCw
                  className={feedFetching ? 'animate-spin' : undefined}
                />
                Refresh
              </Button>
              <Button
                size="sm"
                className={primary}
                disabled={markingAllRead || unreadCount === 0}
                onClick={handleMarkAllRead}
              >
                <CheckCheck />
                Mark All Read
              </Button>
            </div>
          }
        >
          {feedLoading ? (
            <div className="flex items-center gap-2 py-4 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Loading notification feed...
            </div>
          ) : (
            <div className="max-h-60 space-y-2 overflow-auto">
              {feedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold">
                        {item.title}
                      </span>
                      <StatusPill
                        active={!item.is_read}
                        activeLabel="Unread"
                        inactiveLabel="Read"
                      />
                    </div>
                    {item.message && (
                      <p className="mt-0.5 text-muted-foreground">
                        {item.message}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatNotificationTime(item.created_at, item.time_ago)}
                    </p>
                  </div>
                  {!item.is_read && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={markingRead}
                      onClick={() => handleMarkRead(item.id)}
                    >
                      <Check />
                      Mark Read
                    </Button>
                  )}
                </div>
              ))}
              {!feedItems.length && (
                <p className="py-4 text-center text-muted-foreground">
                  No notifications in the feed.
                </p>
              )}
            </div>
          )}
        </SettingsPanel>
      </div>

      <Dialog open={workflowOpen} onOpenChange={setWorkflowOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Notification Workflow</DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleCreateWorkflow}>
            <SettingsField label="Event" required>
              {events.length > 0 ? (
                <select
                  aria-label="Workflow Event"
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  value={wfEventId || String(events[0].id)}
                  onChange={(e) => setWfEventId(e.target.value)}
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.event_name} ({ev.event_code})
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  type="number"
                  required
                  placeholder="Event ID"
                  value={wfEventId}
                  onChange={(e) => setWfEventId(e.target.value)}
                />
              )}
            </SettingsField>
            <SettingsField label="Workflow Name" required>
              <Input
                required
                placeholder="Approval Request Email & In-App Alert"
                value={wfName}
                onChange={(e) => setWfName(e.target.value)}
              />
            </SettingsField>
            <SettingsField label="Workflow Type" required>
              <select
                aria-label="Workflow Type"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={wfType}
                onChange={(e) => setWfType(e.target.value)}
              >
                <option value="NOTIFICATION">NOTIFICATION</option>
                <option value="APPROVAL">APPROVAL</option>
              </select>
            </SettingsField>
            <SettingsField label="Priority" required>
              <Input
                type="number"
                min={1}
                required
                value={wfPriority}
                onChange={(e) => setWfPriority(e.target.value)}
              />
            </SettingsField>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <Checkbox
                checked={wfActive}
                onCheckedChange={(on) => setWfActive(Boolean(on))}
              />
              Active
            </label>
            <DialogFooter>
              <Button
                type="submit"
                className={primary}
                disabled={creatingWorkflow}
              >
                {creatingWorkflow ? 'Creating...' : 'Create Workflow'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={conditionOpen} onOpenChange={setConditionOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Add Condition {activeWorkflow ? `(#${activeWorkflow.id})` : ''}
            </DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleCreateCondition}>
            <SettingsField label="Field Name" required>
              <Input
                required
                placeholder="Amount"
                value={condField}
                onChange={(e) => setCondField(e.target.value)}
              />
            </SettingsField>
            <SettingsField label="Operator" required>
              <select
                aria-label="Condition Operator"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={condOperator}
                onChange={(e) => setCondOperator(e.target.value)}
              >
                {['>', '>=', '<', '<=', '==', '!=', 'contains'].map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
            </SettingsField>
            <SettingsField label="Value" required>
              <Input
                required
                placeholder="100000"
                value={condValue}
                onChange={(e) => setCondValue(e.target.value)}
              />
            </SettingsField>
            <SettingsField label="Logical Operator" required>
              <select
                aria-label="Logical Operator"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={condLogical}
                onChange={(e) => setCondLogical(e.target.value)}
              >
                <option value="AND">AND</option>
                <option value="OR">OR</option>
              </select>
            </SettingsField>
            <SettingsField label="Display Order" required>
              <Input
                type="number"
                min={1}
                required
                value={condOrder}
                onChange={(e) => setCondOrder(e.target.value)}
              />
            </SettingsField>
            <DialogFooter>
              <Button
                type="submit"
                className={primary}
                disabled={creatingCondition}
              >
                {creatingCondition ? 'Saving...' : 'Add Condition'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={recipientOpen} onOpenChange={setRecipientOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Add Recipient {activeWorkflow ? `(#${activeWorkflow.id})` : ''}
            </DialogTitle>
          </DialogHeader>
          <form className="space-y-3" onSubmit={handleCreateRecipient}>
            <SettingsField label="User" required>
              {users.length > 0 ? (
                <select
                  aria-label="Recipient User"
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  value={recUserId || String(users[0].id)}
                  onChange={(e) => setRecUserId(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} (#{u.id})
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  type="number"
                  required
                  placeholder="User ID"
                  value={recUserId}
                  onChange={(e) => setRecUserId(e.target.value)}
                />
              )}
            </SettingsField>
            <SettingsField label="Recipient Type" required>
              <select
                aria-label="Recipient Type"
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={recType}
                onChange={(e) => setRecType(e.target.value)}
              >
                <option value="TO">TO</option>
                <option value="CC">CC</option>
                <option value="BCC">BCC</option>
              </select>
            </SettingsField>
            <SettingsField label="Step Number" required>
              <Input
                type="number"
                min={1}
                required
                value={recStep}
                onChange={(e) => setRecStep(e.target.value)}
              />
            </SettingsField>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <Checkbox
                checked={recActive}
                onCheckedChange={(on) => setRecActive(Boolean(on))}
              />
              Active
            </label>
            <DialogFooter>
              <Button
                type="submit"
                className={primary}
                disabled={creatingRecipient}
              >
                {creatingRecipient ? 'Saving...' : 'Add Recipient'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
