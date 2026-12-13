'use client';

import { useRef, useState } from 'react';
import { Bell, Braces, CheckCircle2, ChevronLeft, ChevronRight, FilePenLine, Layers, Pencil, Plus, Search, Send, Settings, Trash2, Users, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { StatusPill, ToggleSwitch } from '@/components/integrations/IntegrationShared';
import { MasterKpiCard, SettingsMasterFooter, SettingsMasterHeader } from './SettingsMasterShared';
import { SettingsField, SettingsPanel, SettingsSelect, SettingsTransfer, WorkflowTabs } from './SettingsControls';
import { useSettingsDocument } from './SettingsTenant';
import { channelDetails, channels, initialNotificationSettings, recipients, templateSchema, type Channel, type NotificationTemplate } from './notificationSettingsData';

const PAGE_SIZE = 5;
const channelOrder: Channel[] = ['Email', 'WhatsApp', 'SMS', 'In-App', 'Push'];
const primary = 'bg-[#6222cc] text-white hover:bg-[#521bb0]';
const tableClass = 'w-full text-left text-xs [&_th]:bg-slate-50 [&_th]:font-semibold [&_th]:text-slate-600 [&_th]:p-2 [&_td]:p-2 [&_tbody_tr]:border-b [&_tbody_tr]:border-slate-100';

function toggleItem<T>(list: T[], item: T, on: boolean) {
  return on ? [...new Set([...list, item])] : list.filter(value => value !== item);
}

export function NotificationSettingsScreen() {
  const { value, update, setValue, save, reset } = useSettingsDocument('notifications', initialNotificationSettings);
  const { templates, events } = value;
  const [editingId, setEditingId] = useState('lead');
  const editing = templates.find(row => row.id === editingId) ?? templates[0];
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [eventOpen, setEventOpen] = useState(false);
  const [eventName, setEventName] = useState('');
  const [condition, setCondition] = useState('');
  const [configured, setConfigured] = useState<Channel | null>(null);
  const [senderName, setSenderName] = useState('');
  const [variablesOpen, setVariablesOpen] = useState(false);
  const [variableTarget, setVariableTarget] = useState<'subject' | 'message'>('message');
  const nameInput = useRef<HTMLInputElement>(null);
  const filtered = templates.filter(row =>
    [row.name, row.event, ...row.channels].join(' ').toLowerCase().includes(search.trim().toLowerCase()) &&
    (!eventFilter || row.event === eventFilter) && (!channelFilter || row.channels.some(channel => channel === channelFilter)) &&
    (!statusFilter || row.active === (statusFilter === 'Active'))
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  function edit(row: NotificationTemplate) {
    setEditingId(row.id);
    requestAnimationFrame(() => nameInput.current?.focus());
  }
  function change(fields: Partial<NotificationTemplate>) {
    update('templates', templates.map(row => row.id === editing.id ? { ...row, ...fields } : row));
  }
  function addTemplate() {
    const row: NotificationTemplate = { id: crypto.randomUUID(), name: '', event: events[0].name, channels: ['Email'], recipient: recipients[0], subject: '', message: '', active: false };
    update('templates', [row, ...templates]);
    setSearch(''); setEventFilter(''); setChannelFilter(''); setStatusFilter(''); setPage(1);
    edit(row);
  }
  function publish() {
    const invalid = templates.find(row => !templateSchema.safeParse(row).success);
    if (invalid) {
      edit(invalid);
      toast.error('Complete the template name, subject, message and at least one channel.');
      return;
    }
    save('published');
  }
  function filter(label: string, options: readonly string[], current: string, changeFilter: (next: string) => void) {
    return <select aria-label={`Filter by ${label}`} value={current} className="h-8 rounded-md border border-input bg-background px-2" onChange={e => { changeFilter(e.target.value); setPage(1); }}>
      <option value="">{label}: All</option>{options.map(option => <option key={option}>{option}</option>)}
    </select>;
  }

  return <div className="space-y-5 pb-8">
    <SettingsMasterHeader breadcrumbs={['Notifications']} icon={Bell} title="Notifications"
      subtitle="Create and manage notification templates, events, triggers, channels and user preferences across the platform." />
    <WorkflowTabs active="notifications" />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <MasterKpiCard icon={Bell} value={templates.length} label="Notification Templates" tone="purple" />
      <MasterKpiCard icon={Zap} value={events.length} label="Events & Triggers" tone="green" />
      <MasterKpiCard icon={Layers} value={channels.length} label="Notification Channels" tone="amber" />
      <MasterKpiCard icon={Send} value="12,540" label="Notifications (30 Days)" tone="sky" />
      <MasterKpiCard icon={CheckCircle2} value="98.6%" label="Delivery Success" tone="rose" />
    </div>
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-8">
        <SettingsPanel title={`Notification Templates (${templates.length})`} icon={Layers} actions={<div className="flex flex-wrap gap-2">
          <Button size="sm" className={primary} onClick={addTemplate}><Plus />Add Template</Button>
          <SettingsTransfer filename="notification-templates" rows={selected.length ? templates.filter(row => selected.includes(row.id)) : templates}
            parse={data => templateSchema.array().parse(data)} onImport={rows => {
              const merged = new Map(templates.map(row => [row.id, row]));
              rows.forEach(row => merged.set(row.id, row));
              const newEvents = [...new Set(rows.map(row => row.event))].filter(name => !events.some(event => event.name === name));
              setValue({ ...value, templates: Array.from(merged.values()), events: [...events, ...newEvents.map(name => ({ name, condition: name }))] });
            }} />
        </div>}>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-44 flex-1"><Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" /><Input aria-label="Search templates" placeholder="Search by template, event or channel…" className="pl-8" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></div>
            {filter('Event', events.map(event => event.name), eventFilter, setEventFilter)}{filter('Channel', channels, channelFilter, setChannelFilter)}{filter('Status', ['Active', 'Draft'], statusFilter, setStatusFilter)}
          </div>
          <div className="overflow-x-auto"><table className={tableClass}>
            <thead><tr><th><Checkbox aria-label="Select visible templates" checked={!!visible.length && visible.every(row => selected.includes(row.id))} onCheckedChange={on => setSelected(on ? [...new Set([...selected, ...visible.map(row => row.id)])] : selected.filter(id => !visible.some(row => row.id === id)))} /></th>
              {['Template Name', 'Event / Trigger', 'Channels', 'Recipients', 'Status', 'Actions'].map(title => <th key={title}>{title}</th>)}</tr></thead>
            <tbody>{visible.map(row => <tr key={row.id}>
              <td><Checkbox aria-label={`Select ${row.name || 'new template'}`} checked={selected.includes(row.id)} onCheckedChange={on => setSelected(toggleItem(selected, row.id, on))} /></td>
              <td className="font-semibold">{row.name || 'Untitled template'}</td><td>{row.event}</td>
              <td><div className="flex gap-1.5">{row.channels.map(channel => { const Icon = channelDetails[channel].icon; return <span title={channel} key={channel}><Icon aria-label={channel} className="size-4 text-[#6222cc]" /></span>; })}</div></td>
              <td>{row.recipient}</td><td><StatusPill active={row.active} activeLabel="Active" inactiveLabel="Draft" /></td>
              <td><div className="flex gap-2 text-[#6222cc]"><button aria-label={`Edit ${row.name}`} onClick={() => edit(row)}><Pencil className="size-4" /></button>
                <button aria-label={`Remove ${row.name}`} onClick={() => { update('templates', templates.filter(other => other.id !== row.id)); setSelected(selected.filter(id => id !== row.id)); }}><Trash2 className="size-4" /></button></div></td>
            </tr>)}{!visible.length && <tr><td colSpan={7} className="text-center text-muted-foreground">No matching templates.</td></tr>}</tbody>
          </table></div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
            Showing {filtered.length ? start + 1 : 0}–{start + visible.length} of {filtered.length} templates
            <div className="flex items-center gap-2"><Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></Button>
              <span>{currentPage} / {pages}</span><Button variant="outline" size="icon-sm" aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}><ChevronRight /></Button></div>
          </div>
        </SettingsPanel>
      </div>
      <div className="xl:col-span-4">
        <SettingsPanel title="Create / Edit Notification Template" icon={FilePenLine}>
          {editing ? <>
            <SettingsField label="Template Name" required><Input ref={nameInput} value={editing.name} onChange={e => change({ name: e.target.value })} /></SettingsField>
            <SettingsField label="Event / Trigger" required><SettingsSelect value={editing.event} options={events.map(event => event.name)} onChange={e => change({ event: e.target.value })} /></SettingsField>
            <fieldset className="flex flex-wrap items-center gap-3"><legend className="mb-1.5 font-semibold">Channels <span className="text-rose-600">*</span></legend>
              {channels.map(channel => <label key={channel} className="flex items-center gap-1"><Checkbox checked={editing.channels.includes(channel)} onCheckedChange={on => change({ channels: toggleItem(editing.channels, channel, on) })} />{channel}</label>)}
            </fieldset>
            <SettingsField label="Recipients" required><SettingsSelect options={Array.from(new Set([...recipients, editing.recipient]))} value={editing.recipient} onChange={e => change({ recipient: e.target.value })} /></SettingsField>
            <SettingsField label="Subject" required><Input value={editing.subject} onFocus={() => setVariableTarget('subject')} onChange={e => change({ subject: e.target.value })} /></SettingsField>
            <SettingsField label="Message (Template)" required><Textarea value={editing.message} maxLength={500} onFocus={() => setVariableTarget('message')} onChange={e => change({ message: e.target.value })} /></SettingsField>
            <div className="flex justify-end items-center gap-3 text-muted-foreground"><Button variant="outline" size="sm" onClick={() => setVariablesOpen(true)}><Braces />Use Variables</Button>{editing.message.length} / 500</div>
            <div className="flex items-center gap-3"><span className="font-semibold">Status</span><ToggleSwitch checked={editing.active} ariaLabel="Template active" onChange={active => change({ active })} />{editing.active ? 'Active' : 'Draft'}</div>
          </> : <Button variant="outline" onClick={addTemplate}><Plus />Create template</Button>}
        </SettingsPanel>
      </div>
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <SettingsPanel title={`Events & Triggers (${events.length})`} icon={Zap} actions={<Button size="sm" className={primary} onClick={() => { setEventName(''); setCondition(''); setEventOpen(true); }}><Plus />Add Event</Button>}>
        <div className="max-h-52 overflow-auto"><table className={tableClass}><thead><tr>{['#', 'Event Name', 'Trigger Condition', 'Status'].map(title => <th key={title}>{title}</th>)}</tr></thead>
          <tbody>{events.map((event, i) => <tr key={event.name}><td>{i + 1}</td><td>{event.name}</td><td>{event.condition}</td><td><StatusPill active activeLabel="Active" /></td></tr>)}</tbody></table></div>
      </SettingsPanel>
      <SettingsPanel title="Notification Channels" icon={Layers}>
        {channelOrder.map(channel => { const { icon: Icon, label } = channelDetails[channel]; return <div key={channel} className="flex flex-wrap items-center gap-2">
          <Icon className="size-4 text-[#6222cc]" /><span className="flex-1">{label}</span><ToggleSwitch checked={value.enabled.includes(channel)} ariaLabel={`Enable ${channel}`} onChange={on => update('enabled', toggleItem(value.enabled, channel, on))} />
          <Button size="sm" variant="outline" aria-label={`Configure ${channel}`} onClick={() => { setConfigured(channel); setSenderName(value.senderNames[channel] ?? ''); }}><Settings />Configure</Button>
        </div>; })}
      </SettingsPanel>
      <SettingsPanel title="User Notification Preferences" icon={Users}>
        {channelOrder.filter(channel => channel !== 'SMS').map(channel => { const Icon = channelDetails[channel].icon; return <div key={channel} className="flex items-center gap-2">
          <Icon className="size-4 text-[#6222cc]" /><span className="flex-1">Allow {channel} Notifications</span>
          <ToggleSwitch checked={value.preferences.includes(channel)} ariaLabel={`Allow ${channel} Notifications`} onChange={on => update('preferences', toggleItem(value.preferences, channel, on))} />
        </div>; })}
      </SettingsPanel>
    </div>
    <SettingsMasterFooter primaryLabel="Save & Publish" onCancel={() => { reset(); setSelected([]); }} onSaveDraft={() => save('draft')} onPrimary={publish} />

    <Dialog open={eventOpen} onOpenChange={setEventOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Add Event</DialogTitle></DialogHeader>
      <form className="space-y-4" onSubmit={e => {
        e.preventDefault();
        if (!eventName.trim() || !condition.trim()) return;
        if (events.some(event => event.name.toLowerCase() === eventName.trim().toLowerCase())) { toast.error('An event with this name already exists.'); return; }
        update('events', [...events, { name: eventName.trim(), condition: condition.trim() }]); setEventOpen(false);
      }}><SettingsField label="Event Name" required><Input required value={eventName} onChange={e => setEventName(e.target.value)} /></SettingsField>
        <SettingsField label="Trigger Condition" required><Input required value={condition} onChange={e => setCondition(e.target.value)} /></SettingsField>
        <DialogFooter><Button type="submit" className={primary}>Add Event</Button></DialogFooter></form>
    </DialogContent></Dialog>
    <Dialog open={!!configured} onOpenChange={open => { if (!open) setConfigured(null); }}><DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>Configure {configured}</DialogTitle></DialogHeader>
      <SettingsField label="Sender display name"><Input value={senderName} onChange={e => setSenderName(e.target.value)} /></SettingsField>
      <DialogFooter><Button className={primary} onClick={() => { if (configured) update('senderNames', { ...value.senderNames, [configured]: senderName.trim() }); setConfigured(null); }}>Apply Changes</Button></DialogFooter>
    </DialogContent></Dialog>
    <Dialog open={variablesOpen} onOpenChange={setVariablesOpen}><DialogContent className="sm:max-w-md">
      <DialogHeader><DialogTitle>Insert Template Variable</DialogTitle></DialogHeader>
      <SettingsField label="Insert into"><select value={variableTarget} className="h-8 rounded border px-2" onChange={e => setVariableTarget(e.target.value as typeof variableTarget)}><option value="message">Message</option><option value="subject">Subject</option></select></SettingsField>
      <div className="flex flex-wrap gap-2">{['LeadName', 'TaskName', 'UserName', 'ProjectName'].map(name => <Button key={name} variant="outline" size="sm" onClick={() => {
        const next = editing[variableTarget] + '{{' + name + '}}';
        if (variableTarget === 'message' && next.length > 500) { toast.error('The message is limited to 500 characters.'); return; }
        change({ [variableTarget]: next }); setVariablesOpen(false);
      }}>{'{{' + name + '}}'}</Button>)}</div>
    </DialogContent></Dialog>
  </div>;
}
