'use client';

import { useMemo, useRef, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FilePenLine,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { StatusPill, ToggleSwitch } from '@/components/integrations/IntegrationShared';
import { MasterKpiCard, SettingsMasterHeader } from './SettingsMasterShared';
import { SettingsField, SettingsPanel, SettingsSelect, SettingsTransfer, WorkflowTabs } from './SettingsControls';
import { useSettingsDocument } from './SettingsTenant';
import { channelDetails, channels, templateSchema, type Channel, type NotificationTemplate } from './notificationSettingsData';
import {
  useCreateNotificationEventMutation,
  useDeleteNotificationTemplateMutation,
  useGetNotificationEventsPageQuery,
  useGetNotificationEventsQuery,
  useGetNotificationEventsWithoutPaginationQuery,
  useGetNotificationRecipientGroupsQuery,
  useGetNotificationRecipientRolesQuery,
  useGetNotificationRecipientUsersQuery,
  useGetNotificationTemplatesPageQuery,
  useGetNotificationTemplatesQuery,
  useGetNotificationWorkflowsQuery,
  useSaveNotificationWorkflowMutation,
  useUpdateNotificationTemplateMutation,
} from '@/service/api/notificationsApi';

const PAGE_SIZE = 10;
const EVENT_PAGE_SIZE = 10;

function extractApiError(err: any, fallback: string): string {
  const data = err?.data ?? err;
  if (typeof data === 'string' && data.trim()) return data;
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string' && data.detail.trim()) return data.detail;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (typeof data.error === 'string' && data.error.trim()) return data.error;
    const fieldMessages = Object.entries(data)
      .flatMap(([key, val]) => {
        if (typeof val === 'string') return `${key}: ${val}`;
        if (Array.isArray(val)) return val.map((item) => `${key}: ${String(item)}`);
        return [];
      })
      .filter(Boolean);
    if (fieldMessages.length > 0) return fieldMessages.join(' | ');
  }
  return fallback;
}
const channelOrder: Channel[] = ['Email', 'WhatsApp', 'SMS', 'In-App', 'Push'];
const primary = 'bg-[#6222cc] text-white hover:bg-[#521bb0]';
const tableClass =
  'w-full text-left text-xs [&_th]:bg-slate-50 [&_th]:font-semibold [&_th]:text-slate-600 [&_th]:p-2 [&_td]:p-2 [&_tbody_tr]:border-b [&_tbody_tr]:border-slate-100';

const emptyNotificationSettings = {
  templates: [] as NotificationTemplate[],
  events: [] as { name: string; condition: string }[],
  enabled: [] as Channel[],
  preferences: [] as Channel[],
  senderNames: {} as Partial<Record<Channel, string>>,
};

type TemplateRow = NotificationTemplate & { apiId?: number; htmlEnabled?: boolean };

function toggleItem<T>(list: T[], item: T, on: boolean) {
  return on ? [...new Set([...list, item])] : list.filter((v) => v !== item);
}

export function NotificationSettingsScreen() {
  const { value, update, setValue } = useSettingsDocument('notifications', emptyNotificationSettings);
  const { templates: localTemplates } = value;

  const [eventPage, setEventPage] = useState(1);
  const [page, setPage] = useState(1);
  const { data: apiEvents = [], isLoading: eventsLoading } = useGetNotificationEventsQuery();
  const eventsWithoutPaginationResult = useGetNotificationEventsWithoutPaginationQuery?.();
  const dropdownEvents = eventsWithoutPaginationResult?.data ?? apiEvents;
  const dropdownEventsLoading = eventsWithoutPaginationResult?.isLoading ?? false;
  const dropdownEventsError = eventsWithoutPaginationResult?.isError ?? false;
  const eventsPageResult = useGetNotificationEventsPageQuery?.({
    page: eventPage,
    page_size: EVENT_PAGE_SIZE,
  });
  const eventsPageData = eventsPageResult?.data;
  const eventsPageLoading = eventsPageResult?.isLoading || eventsPageResult?.isFetching || false;
  const { data: apiWorkflows = [] } = useGetNotificationWorkflowsQuery();
  const { data: apiTemplates = [], isLoading: templatesLoading } = useGetNotificationTemplatesQuery();
  const templatesPageResult = useGetNotificationTemplatesPageQuery?.({
    page,
    page_size: PAGE_SIZE,
  });
  const templatesPageData = templatesPageResult?.data;
  const templatesPageLoading = templatesPageResult?.isLoading || templatesPageResult?.isFetching || false;

  const [createEvent, { isLoading: creatingEvent }] = useCreateNotificationEventMutation();
  const [saveWorkflow, { isLoading: savingWorkflow }] = useSaveNotificationWorkflowMutation();
  const [updateTemplate, { isLoading: updatingTemplate }] = useUpdateNotificationTemplateMutation();
  const [deleteTemplate, { isLoading: deletingTemplate }] = useDeleteNotificationTemplateMutation();

  const mappedApiTemplates = useMemo<TemplateRow[]>(() => {
    const workflowMap = new Map(apiWorkflows.map((wf) => [wf.id, wf]));
    const eventMap = new Map(dropdownEvents.map((ev) => [ev.id, ev.event_name]));
    const sourceTemplates = templatesPageData?.results ?? apiTemplates;
    return sourceTemplates.map((tpl) => {
      const wf = workflowMap.get(tpl.workflow);
      const evName = wf ? wf.event_name || eventMap.get(wf.event) || wf.workflow_name : '';
      return {
        id: String(tpl.id),
        apiId: tpl.id,
        name: wf?.workflow_name || tpl.subject || `Template #${tpl.id}`,
        event: evName || 'Workflow Event',
        channels: ['Email', 'In-App'],
        recipient: 'Workflow Recipients',
        subject: tpl.subject,
        message: tpl.body_template,
        active: wf?.is_active ?? true,
        htmlEnabled: tpl.html_enabled,
      };
    });
  }, [templatesPageData?.results, apiTemplates, apiWorkflows, dropdownEvents]);

  const templates = useMemo<TemplateRow[]>(() => {
    const byId = new Map(mappedApiTemplates.map((row) => [row.id, row]));
    localTemplates.forEach((row) => {
      if (!byId.has(row.id)) byId.set(row.id, row);
    });
    return Array.from(byId.values());
  }, [mappedApiTemplates, localTemplates]);

  const [creatingNew, setCreatingNew] = useState(false);
  const [newDraft, setNewDraft] = useState<TemplateRow>({
    id: 'new-draft',
    name: '',
    event: '',
    channels: ['Email'],
    recipient: 'Workflow Recipients',
    subject: '',
    message: '',
    active: true,
    htmlEnabled: true,
  });

  const [editingId, setEditingId] = useState('');
  const editing = creatingNew ? newDraft : (templates.find((row) => row.id === editingId) ?? templates[0] ?? null);

  const [recipientMode, setRecipientMode] = useState<'User' | 'Role' | 'Group'>('User');
  const [recipientUserId, setRecipientUserId] = useState('');
  const [recipientType, setRecipientType] = useState<'TO' | 'CC' | 'BCC'>('TO');
  const [htmlEnabled, setHtmlEnabled] = useState(true);
  const [eventError, setEventError] = useState('');
  const [templateError, setTemplateError] = useState('');

  const recipientUsersResult = useGetNotificationRecipientUsersQuery?.(
    recipientMode === 'User' ? undefined : skipToken,
  );
  const recipientRolesResult = useGetNotificationRecipientRolesQuery?.(
    recipientMode === 'Role' ? undefined : skipToken,
  );
  const recipientGroupsResult = useGetNotificationRecipientGroupsQuery?.(
    recipientMode === 'Group' ? undefined : skipToken,
  );
  const activeRecipientResult =
    recipientMode === 'User'
      ? recipientUsersResult
      : recipientMode === 'Role'
        ? recipientRolesResult
        : recipientGroupsResult;
  const recipientOptions = activeRecipientResult?.data ?? [];
  const recipientOptionsLoading = activeRecipientResult?.isLoading || activeRecipientResult?.isFetching || false;
  const recipientOptionsError = activeRecipientResult?.isError ?? false;

  const [deleteTarget, setDeleteTarget] = useState<TemplateRow | null>(null);

  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const [eventCode, setEventCode] = useState('');
  const [eventName, setEventName] = useState('');
  const [appName, setAppName] = useState('');
  const [modelName, setModelName] = useState('');
  const [eventActive, setEventActive] = useState(true);
  const eventCodeInput = useRef<HTMLInputElement>(null);

  const [configured, setConfigured] = useState<Channel | null>(null);
  const [senderName, setSenderName] = useState('');
  const nameInput = useRef<HTMLInputElement>(null);

  const totalEvents = eventsPageData?.count ?? apiEvents.length;
  const eventPages = Math.max(1, Math.ceil(totalEvents / EVENT_PAGE_SIZE));
  const currentEventPage = Math.min(eventPage, eventPages);
  const eventStart = (currentEventPage - 1) * EVENT_PAGE_SIZE;
  const visibleEvents = eventsPageData
    ? eventsPageData.results.slice(0, EVENT_PAGE_SIZE)
    : apiEvents.slice(eventStart, eventStart + EVENT_PAGE_SIZE);
  const hasNextEventPage = totalEvents > EVENT_PAGE_SIZE && (Boolean(eventsPageData?.next) || currentEventPage < eventPages);
  const hasPrevEventPage = currentEventPage > 1 || Boolean(eventsPageData?.previous);

  const eventNames = Array.from(new Set(dropdownEvents.map((ev) => ev.event_name).filter(Boolean)));
  const filtered = templates.filter(
    (row) =>
      [row.name, row.event, ...row.channels].join(' ').toLowerCase().includes(search.trim().toLowerCase()) &&
      (!eventFilter || row.event === eventFilter) &&
      (!channelFilter || row.channels.some((channel) => channel === channelFilter)) &&
      (!statusFilter || row.active === (statusFilter === 'Active')),
  );
  const hasTemplateFilter = Boolean(search.trim() || eventFilter || channelFilter || statusFilter);
  const totalTemplates = hasTemplateFilter ? filtered.length : (templatesPageData?.count ?? filtered.length);
  const pages = Math.max(1, Math.ceil(totalTemplates / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = !hasTemplateFilter && templatesPageData
    ? filtered.slice(0, PAGE_SIZE)
    : filtered.slice(start, start + PAGE_SIZE);
  const hasNextTemplatePage =
    totalTemplates > PAGE_SIZE && (!hasTemplateFilter && templatesPageData ? Boolean(templatesPageData.next) || currentPage < pages : currentPage < pages);
  const hasPrevTemplatePage =
    currentPage > 1 || (!hasTemplateFilter && Boolean(templatesPageData?.previous));
  const savingNotification = savingWorkflow || updatingTemplate;

  function edit(row: TemplateRow) {
    setCreatingNew(false);
    setEditingId(row.id);
    setHtmlEnabled(row.htmlEnabled ?? true);
    setTemplateError('');
    requestAnimationFrame(() => nameInput.current?.focus());
  }

  function change(fields: Partial<TemplateRow>) {
    setTemplateError('');
    if (creatingNew) {
      setNewDraft((prev) => ({ ...prev, ...fields }));
      return;
    }
    if (!editing) return;
    const existsLocally = localTemplates.some((row) => row.id === editing.id);
    if (existsLocally) {
      update('templates', localTemplates.map((row) => (row.id === editing.id ? { ...row, ...fields } : row)));
    } else {
      update('templates', [{ ...editing, ...fields }, ...localTemplates]);
    }
  }

  function startAddTemplate() {
    setNewDraft({
      id: 'new-draft',
      name: '',
      event: dropdownEvents[0]?.event_name ?? '',
      channels: ['Email'],
      recipient: 'Workflow Recipients',
      subject: '',
      message: '',
      active: true,
      htmlEnabled: true,
    });
    setHtmlEnabled(true);
    setTemplateError('');
    setCreatingNew(true);
    requestAnimationFrame(() => nameInput.current?.focus());
  }

  async function handleSaveNotification() {
    if (!editing) {
      const msg = 'Click Add Template or select a template first.';
      setTemplateError(msg);
      toast.error(msg);
      return;
    }
    if (!editing.name.trim()) {
      const msg = 'Template Name is required.';
      setTemplateError(msg);
      toast.error(msg);
      return;
    }
    if (!editing.event.trim()) {
      const msg = 'Event / Trigger is required.';
      setTemplateError(msg);
      toast.error(msg);
      return;
    }
    if (!editing.channels.length) {
      const msg = 'Select at least one notification channel.';
      setTemplateError(msg);
      toast.error(msg);
      return;
    }
    if (!editing.subject.trim()) {
      const msg = 'Subject is required.';
      setTemplateError(msg);
      toast.error(msg);
      return;
    }
    if (!editing.message.trim()) {
      const msg = 'Message (Template) is required.';
      setTemplateError(msg);
      toast.error(msg);
      return;
    }

    setTemplateError('');

    if (!creatingNew && editing.apiId) {
      try {
        await updateTemplate({
          id: editing.apiId,
          subject: editing.subject.trim(),
          body_template: editing.message.trim(),
          html_enabled: htmlEnabled,
        }).unwrap();
        toast.success('Notification template updated.');
      } catch (err) {
        const msg = extractApiError(err, 'Failed to update notification template.');
        setTemplateError(msg);
        toast.error(msg);
      }
      return;
    }

    const matchedEvent = dropdownEvents.find((ev) => ev.event_name === editing.event);
    if (!matchedEvent) {
      const msg = 'Select a valid Event / Trigger from the dropdown.';
      setTemplateError(msg);
      toast.error(msg);
      return;
    }

    const selectedRecipientId = Number(recipientUserId);
    if (!recipientUserId.trim() || !Number.isInteger(selectedRecipientId) || selectedRecipientId <= 0) {
      const msg = `Select a ${recipientMode} recipient.`;
      setTemplateError(msg);
      toast.error(msg);
      return;
    }

    const recipientEntry =
      recipientMode === 'User'
        ? {
            recipient_mode: 'User' as const,
            user: selectedRecipientId,
            recipient_type: recipientType,
            step_number: 1,
            is_active: true,
          }
        : recipientMode === 'Role'
          ? {
              recipient_mode: 'Role' as const,
              role: selectedRecipientId,
              recipient_type: recipientType,
              step_number: 1,
              is_active: true,
            }
          : {
              recipient_mode: 'Group' as const,
              group: selectedRecipientId,
              recipient_type: recipientType,
              step_number: 1,
              is_active: true,
            };

    try {
      await saveWorkflow({
        event: matchedEvent.id,
        workflow_name: editing.name.trim(),
        workflow_type: 'NOTIFICATION',
        priority: 1,
        stop_after_match: false,
        is_active: editing.active,
        conditions: [],
        recipients: [recipientEntry],
        subject: editing.subject.trim(),
        body_template: editing.message.trim(),
        html_enabled: htmlEnabled,
      }).unwrap();

      setCreatingNew(false);
      toast.success('Notification template saved.');
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save notification template.');
      setTemplateError(msg);
      toast.error(msg);
    }
  }

  async function confirmDeleteTemplate() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    if (target.apiId) {
      try {
        await deleteTemplate(target.apiId).unwrap();
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to delete notification template.'));
        return;
      }
    }
    update(
      'templates',
      localTemplates.filter((other) => other.id !== target.id),
    );
    setSelected(selected.filter((id) => id !== target.id));
    if (editingId === target.id) setEditingId('');
    setDeleteTarget(null);
    toast.success(`Deleted "${target.name}".`);
  }

  function filter(label: string, options: readonly string[], current: string, changeFilter: (next: string) => void) {
    return (
      <select
        aria-label={`Filter by ${label}`}
        value={current}
        className="h-8 rounded-md border border-input bg-background px-2"
        onChange={(e) => {
          changeFilter(e.target.value);
          setPage(1);
        }}
      >
        <option value="">{label}: All</option>
        {Array.from(new Set(options)).map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    );
  }

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Notifications']}
        icon={Bell}
        title="Notifications"
        subtitle="Create and manage notification templates, events, triggers, channels and user preferences across the platform."
      />
      <WorkflowTabs active="notifications" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MasterKpiCard icon={Bell} value={templates.length} label="Notification Templates" tone="purple" />
        <MasterKpiCard icon={Zap} value={totalEvents} label="Events & Triggers" tone="green" />
        <MasterKpiCard icon={Layers} value={apiWorkflows.length} label="Workflows" tone="amber" />
        <MasterKpiCard icon={Send} value={value.enabled.length} label="Enabled Channels" tone="sky" />
        <MasterKpiCard icon={CheckCircle2} value={templates.filter((t) => t.active).length} label="Active Templates" tone="rose" />
      </div>

      {/* Top: Events & Triggers + Create Event (inline 8/4 layout) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <SettingsPanel
            title={`Events & Triggers (${totalEvents})`}
            icon={Zap}
            actions={
              <Button
                size="sm"
                className={primary}
                onClick={() => {
                  setEventCode('');
                  setEventName('');
                  setAppName('');
                  setModelName('');
                  setEventActive(true);
                  requestAnimationFrame(() => eventCodeInput.current?.focus());
                }}
              >
                <Plus />
                Add Event
              </Button>
            }
          >
            {eventsLoading || eventsPageLoading ? (
              <div className="flex items-center gap-2 py-4 text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading events...
              </div>
            ) : (
              <div className="max-h-60 overflow-auto">
                <table className={tableClass}>
                  <thead>
                    <tr>
                      {['#', 'Event Name', 'Code / Model', 'Status'].map((title) => (
                        <th key={title}>{title}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleEvents.map((event, i) => (
                      <tr key={event.id}>
                        <td>{eventStart + i + 1}</td>
                        <td className="font-semibold">{event.event_name}</td>
                        <td>{event.event_code}</td>
                        <td>
                          <StatusPill active={event.is_active} activeLabel="Active" inactiveLabel="Inactive" />
                        </td>
                      </tr>
                    ))}
                    {!apiEvents.length && (
                      <tr>
                        <td colSpan={4} className="text-center text-muted-foreground">
                          No events found. Add an event to get started.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
            {!(eventsLoading || eventsPageLoading) && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                Showing {totalEvents ? eventStart + 1 : 0}–{eventStart + visibleEvents.length} of {totalEvents} events
                {totalEvents > EVENT_PAGE_SIZE && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label="Previous events page"
                      disabled={!hasPrevEventPage}
                      onClick={() => setEventPage(Math.max(1, currentEventPage - 1))}
                    >
                      <ChevronLeft />
                    </Button>
                    <span>
                      {currentEventPage} / {eventPages}
                    </span>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label="Next events page"
                      disabled={!hasNextEventPage}
                      onClick={() => setEventPage(currentEventPage + 1)}
                    >
                      <ChevronRight />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </SettingsPanel>
        </div>

        <div className="xl:col-span-4">
          <SettingsPanel title="Create Event" icon={FilePenLine}>
            <form
              className="space-y-3"
              noValidate
              onSubmit={async (e) => {
                e.preventDefault();
                if (!eventCode.trim() || !eventName.trim() || !appName.trim() || !modelName.trim()) {
                  const msg = 'Complete all required event fields (Event Code, Event Name, App Name, Model Name).';
                  setEventError(msg);
                  toast.error(msg);
                  return;
                }
                setEventError('');
                try {
                  await createEvent({
                    event_code: eventCode.trim(),
                    event_name: eventName.trim(),
                    app_name: appName.trim(),
                    model_name: modelName.trim(),
                    is_active: eventActive,
                  }).unwrap();
                  toast.success('Notification event created.');
                  setEventCode('');
                  setEventName('');
                  setAppName('');
                  setModelName('');
                } catch (err) {
                  const msg = extractApiError(err, 'Failed to create notification event.');
                  setEventError(msg);
                  toast.error(msg);
                }
              }}
            >
              {eventError && (
                <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
                  {eventError}
                </p>
              )}
              <SettingsField label="Event Code" required>
                <Input
                  ref={eventCodeInput}
                  required
                  placeholder="APPROVAL_INITIATED"
                  value={eventCode}
                  onChange={(e) => setEventCode(e.target.value)}
                />
              </SettingsField>
              <SettingsField label="Event Name" required>
                <Input
                  required
                  placeholder="Approval Request Initiated"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                />
              </SettingsField>
              <SettingsField label="App Name" required>
                <Input
                  required
                  placeholder="sa_notifications"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                />
              </SettingsField>
              <SettingsField label="Model Name" required>
                <Input
                  required
                  placeholder="WorkflowInstance"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                />
              </SettingsField>
              <div className="grid gap-1.5 text-xs sm:grid-cols-[minmax(8rem,0.8fr)_minmax(0,1.4fr)] sm:items-center">
                <span className="font-semibold">Status</span>
                <div className="flex items-center gap-2.5">
                  <ToggleSwitch
                    checked={eventActive}
                    ariaLabel="Event active"
                    onChange={setEventActive}
                  />
                  <span>{eventActive ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
              <Button type="submit" size="sm" className={primary} disabled={creatingEvent}>
                {creatingEvent ? <Loader2 className="animate-spin" /> : <Send />}
                {creatingEvent ? 'Creating...' : 'Create Event'}
              </Button>
            </form>
          </SettingsPanel>
        </div>
      </div>

      {/* Middle: Notification Templates + Create / Edit Notification Template */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <SettingsPanel
            title={`Notification Templates (${totalTemplates})`}
            icon={Layers}
            actions={
              <div className="flex flex-wrap gap-2">
                <Button size="sm" className={primary} onClick={startAddTemplate}>
                  <Plus />
                  Add Template
                </Button>
                <SettingsTransfer
                  filename="notification-templates"
                  rows={selected.length ? templates.filter((row) => selected.includes(row.id)) : templates}
                  parse={(data) => templateSchema.array().parse(data)}
                  onImport={(rows) => {
                    const merged = new Map(templates.map((row) => [row.id, row]));
                    rows.forEach((row) => merged.set(row.id, row));
                    setValue({ ...value, templates: Array.from(merged.values()) });
                  }}
                />
              </div>
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-44 flex-1">
                <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                <Input
                  aria-label="Search templates"
                  placeholder="Search by template, event or channel…"
                  className="pl-8"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              {filter('Event', eventNames, eventFilter, setEventFilter)}
              {filter('Channel', channels, channelFilter, setChannelFilter)}
              {filter('Status', ['Active', 'Draft'], statusFilter, setStatusFilter)}
            </div>
            {templatesLoading || templatesPageLoading ? (
              <div className="flex items-center gap-2 py-4 text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading templates...
              </div>
            ) : (
              <div className="max-h-60 overflow-auto">
                <table className={tableClass}>
                  <thead>
                    <tr>
                      <th>
                        <Checkbox
                          aria-label="Select visible templates"
                          checked={!!visible.length && visible.every((row) => selected.includes(row.id))}
                          onCheckedChange={(on) =>
                            setSelected(
                              on
                                ? [...new Set([...selected, ...visible.map((row) => row.id)])]
                                : selected.filter((id) => !visible.some((row) => row.id === id)),
                            )
                          }
                        />
                      </th>
                      {['Template Name', 'Event / Trigger', 'Channels', 'Recipients', 'Status', 'Actions'].map((title) => (
                        <th key={title}>{title}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <Checkbox
                            aria-label={`Select ${row.name}`}
                            checked={selected.includes(row.id)}
                            onCheckedChange={(on) => setSelected(toggleItem(selected, row.id, Boolean(on)))}
                          />
                        </td>
                        <td className="font-semibold">{row.name}</td>
                        <td>{row.event}</td>
                        <td>
                          <div className="flex gap-1.5">
                            {row.channels.map((channel) => {
                              const Icon = channelDetails[channel].icon;
                              return (
                                <span title={channel} key={channel}>
                                  <Icon aria-label={channel} className="size-4 text-[#6222cc]" />
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td>{row.recipient}</td>
                        <td>
                          <StatusPill active={row.active} activeLabel="Active" inactiveLabel="Draft" />
                        </td>
                        <td>
                          <div className="flex gap-2 text-[#6222cc]">
                            <button type="button" aria-label={`Edit ${row.name}`} onClick={() => edit(row)}>
                              <Pencil className="size-4" />
                            </button>
                            <button type="button" aria-label={`Delete ${row.name}`} onClick={() => setDeleteTarget(row)}>
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!visible.length && (
                      <tr>
                        <td colSpan={7} className="text-center text-muted-foreground">
                          No matching templates.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
            {!(templatesLoading || templatesPageLoading) && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                Showing {totalTemplates ? start + 1 : 0}–{start + visible.length} of {totalTemplates} templates
                {totalTemplates > PAGE_SIZE && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label="Previous page"
                      disabled={!hasPrevTemplatePage}
                      onClick={() => setPage(Math.max(1, currentPage - 1))}
                    >
                      <ChevronLeft />
                    </Button>
                    <span>
                      {currentPage} / {pages}
                    </span>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label="Next page"
                      disabled={!hasNextTemplatePage}
                      onClick={() => setPage(currentPage + 1)}
                    >
                      <ChevronRight />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </SettingsPanel>
        </div>

        <div className="xl:col-span-4">
          <SettingsPanel
            title={creatingNew ? 'Create Notification Template' : 'Create / Edit Notification Template'}
            icon={FilePenLine}
          >
            {editing ? (
              <>
                {templateError && (
                  <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">
                    {templateError}
                  </p>
                )}
                <SettingsField label="Template Name" required>
                  <Input
                    ref={nameInput}
                    placeholder="Approval Request Email & In-App Alert"
                    value={editing.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </SettingsField>
                <SettingsField label="Event / Trigger" required>
                  <div className="space-y-1">
                    <select
                      aria-label="Event / Trigger"
                      disabled={dropdownEventsLoading}
                      className="h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs"
                      value={editing.event}
                      onChange={(e) => change({ event: e.target.value })}
                    >
                      <option value="">
                        {dropdownEventsLoading
                          ? 'Loading events...'
                          : dropdownEventsError
                            ? 'Failed to load events'
                            : 'Select Event / Trigger'}
                      </option>
                      {Array.from(new Set([...eventNames, ...(editing.event ? [editing.event] : [])])).map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    {dropdownEventsError && (
                      <p role="alert" className="text-[11px] text-rose-600">
                        Could not load events.{' '}
                        <button
                          type="button"
                          className="underline"
                          onClick={() => void eventsWithoutPaginationResult?.refetch?.()}
                        >
                          Retry
                        </button>
                      </p>
                    )}
                  </div>
                </SettingsField>
                <fieldset className="flex flex-wrap items-center gap-3">
                  <legend className="mb-1.5 font-semibold">
                    Channels <span className="text-rose-600">*</span>
                  </legend>
                  {channels.map((channel) => (
                    <label key={channel} className="flex items-center gap-1">
                      <Checkbox
                        checked={editing.channels.includes(channel)}
                        onCheckedChange={(on) => change({ channels: toggleItem(editing.channels, channel, Boolean(on)) })}
                      />
                      {channel}
                    </label>
                  ))}
                </fieldset>
                <SettingsField label="Recipient Mode" required>
                  <select
                    aria-label="Recipient Mode"
                    className="h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs"
                    value={recipientMode}
                    onChange={(e) => {
                      setTemplateError('');
                      setRecipientMode(e.target.value as 'User' | 'Role' | 'Group');
                      setRecipientUserId('');
                    }}
                  >
                    <option value="User">User</option>
                    <option value="Role">Role</option>
                    <option value="Group">Group</option>
                  </select>
                </SettingsField>
                <SettingsField label="Recipients" required>
                  <div className="space-y-1">
                    <div className="grid grid-cols-[1fr_4.5rem] gap-1">
                      <select
                        aria-label={`Select ${recipientMode}`}
                        disabled={recipientOptionsLoading}
                        className="h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs"
                        value={recipientUserId}
                        onChange={(e) => {
                          setTemplateError('');
                          setRecipientUserId(e.target.value);
                        }}
                      >
                        <option value="">
                          {recipientOptionsLoading
                            ? `Loading ${recipientMode.toLowerCase()}s...`
                            : recipientOptionsError
                              ? `Failed to load ${recipientMode.toLowerCase()}s`
                              : `Select ${recipientMode}`}
                        </option>
                        {recipientOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Recipient Type"
                        className="h-8 rounded-md border border-input bg-background px-1.5 text-xs"
                        value={recipientType}
                        onChange={(e) => setRecipientType(e.target.value as 'TO' | 'CC' | 'BCC')}
                      >
                        <option value="TO">TO</option>
                        <option value="CC">CC</option>
                        <option value="BCC">BCC</option>
                      </select>
                    </div>
                    {recipientOptionsError && (
                      <p role="alert" className="text-[11px] text-rose-600">
                        Could not load {recipientMode.toLowerCase()} list.{' '}
                        <button
                          type="button"
                          className="underline"
                          onClick={() => void activeRecipientResult?.refetch?.()}
                        >
                          Retry
                        </button>
                      </p>
                    )}
                  </div>
                </SettingsField>
                <SettingsField label="Subject" required>
                  <Input
                    value={editing.subject}
                    onChange={(e) => change({ subject: e.target.value })}
                  />
                </SettingsField>
                <SettingsField label="Message (Template)" required>
                  <Textarea
                    value={editing.message}
                    maxLength={500}
                    onChange={(e) => change({ message: e.target.value })}
                  />
                </SettingsField>
                <div className="grid gap-1.5 text-xs sm:grid-cols-[minmax(8rem,0.8fr)_minmax(0,1.4fr)] sm:items-center">
                  <span className="font-semibold">Status</span>
                  <div className="flex items-center gap-2.5">
                    <ToggleSwitch
                      checked={editing.active}
                      ariaLabel="Template active"
                      onChange={(active) => change({ active })}
                    />
                    <span>{editing.active ? 'Active' : 'Draft'}</span>
                  </div>
                </div>
                <Button size="sm" className={primary} disabled={savingNotification} onClick={handleSaveNotification}>
                  {savingNotification ? <Loader2 className="animate-spin" /> : <Send />}
                  {creatingNew ? 'Create Template' : 'Save Template'}
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={startAddTemplate}>
                <Plus />
                Create template
              </Button>
            )}
          </SettingsPanel>
        </div>
      </div>

      {/* Bottom: Notification Channels & User Notification Preferences */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SettingsPanel title="Notification Channels" icon={Layers}>
          {channelOrder.map((channel) => {
            const { icon: Icon, label } = channelDetails[channel];
            return (
              <div key={channel} className="flex flex-wrap items-center gap-2">
                <Icon className="size-4 text-[#6222cc]" />
                <span className="flex-1">{label}</span>
                <ToggleSwitch
                  checked={value.enabled.includes(channel)}
                  ariaLabel={`Enable ${channel}`}
                  onChange={(on) => update('enabled', toggleItem(value.enabled, channel, on))}
                />
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`Configure ${channel}`}
                  onClick={() => {
                    setConfigured(channel);
                    setSenderName(value.senderNames[channel] ?? '');
                  }}
                >
                  <Settings />
                  Configure
                </Button>
              </div>
            );
          })}
        </SettingsPanel>
        <SettingsPanel title="User Notification Preferences" icon={Users}>
          {channelOrder
            .filter((channel) => channel !== 'SMS')
            .map((channel) => {
              const Icon = channelDetails[channel].icon;
              return (
                <div key={channel} className="flex items-center gap-2">
                  <Icon className="size-4 text-[#6222cc]" />
                  <span className="flex-1">Allow {channel} Notifications</span>
                  <ToggleSwitch
                    checked={value.preferences.includes(channel)}
                    ariaLabel={`Allow ${channel} Notifications`}
                    onChange={(on) => update('preferences', toggleItem(value.preferences, channel, on))}
                  />
                </div>
              );
            })}
        </SettingsPanel>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Notification Template</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingTemplate}
              onClick={confirmDeleteTemplate}
            >
              {deletingTemplate ? 'Deleting...' : 'Confirm Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!configured}
        onOpenChange={(open) => {
          if (!open) setConfigured(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Configure {configured}</DialogTitle>
          </DialogHeader>
          <SettingsField label="Sender display name">
            <Input value={senderName} onChange={(e) => setSenderName(e.target.value)} />
          </SettingsField>
          <DialogFooter>
            <Button
              className={primary}
              onClick={() => {
                if (configured) update('senderNames', { ...value.senderNames, [configured]: senderName.trim() });
                setConfigured(null);
              }}
            >
              Apply Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
