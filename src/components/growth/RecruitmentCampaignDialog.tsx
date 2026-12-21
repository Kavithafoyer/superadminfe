'use client';

import { useCreateAndSend } from './useCreateAndSend';
import React, { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  type RecruitmentCampaign, type RecruitmentPayload, type RecruitmentStatus,
  useRecruitmentDetailQuery, useRecruitmentApplicantsQuery,
  useSaveRecruitmentCampaignMutation, useDeleteRecruitmentCampaignMutation,
} from '@/service/api/partnerRecruitmentApi';
import { ChannelTemplateSelectors } from './ChannelTemplateSelectors';

export type RecruitmentAction = { mode: 'create' } | { mode: 'edit' | 'view'; id: number };

const channelLabels: Record<string, string> = {
  linkedin: 'LinkedIn', facebook: 'Facebook', mail: 'Mail', instagram: 'Instagram', whatsapp: 'WhatsApp', youtube: 'YouTube',
};

function CampaignForm({ campaign, close, onOverlayChange }: { campaign?: RecruitmentCampaign; close: (reset?: boolean) => void; onOverlayChange?: (overlay: React.ReactNode | null) => void }) {
  const [form, setForm] = useState<RecruitmentPayload>({
    Campaign_Name: campaign?.Campaign_Name ?? '',
    Target_Region: campaign?.Target_Region ?? '',
    Period_Label: campaign?.Period_Label ?? '',
    Channels: campaign?.Channels ?? [],
    Start_Date: campaign?.Start_Date ?? null,
    End_Date: campaign?.End_Date ?? null,
    Reach: campaign?.Reach ?? 0,
    Status: campaign?.Status ?? 'Planned',
  });
  const [templateMappings, setTemplateMappings] = useState<Record<string, number>>(
    () => campaign?.template_mappings ?? campaign?.Channel_Templates ?? {}
  );
  const [save, saving] = useSaveRecruitmentCampaignMutation();
  const [remove, deleting] = useDeleteRecruitmentCampaignMutation();
  const delivery = useCreateAndSend(!campaign, form.Channels, templateMappings.Email,
    form.Status, form.Start_Date, form.End_Date);
  const busy = delivery.sending || saving.isLoading || deleting.isLoading;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const sendNow = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'send';
    if (busy || (sendNow && delivery.reason)) return;
    if (!form.Campaign_Name.trim()) return toast.error('Campaign name is required');
    try {
      const created = await save({ ...form, template_mappings: templateMappings, id: campaign?.id }).unwrap();
      if (sendNow) await delivery.deliver(created);
      else toast.success(campaign ? 'Campaign updated' : 'Campaign created');
      close(true);
    } catch (error) {
      const data = (error as { data?: Record<string, unknown> }).data;
      toast.error(data && typeof data === 'object'
        ? Object.entries(data).map(([k, v]) => k + ': ' + String(v)).join(' · ')
        : 'Could not save the campaign');
    }
  };

  const deleteCampaign = async () => {
    if (!campaign || !window.confirm('Delete ' + campaign.Campaign_Name + '?')) return;
    try {
      await remove(campaign.id).unwrap();
      toast.success('Campaign deleted');
      close(true);
    } catch {
      toast.error('Could not delete the campaign');
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 text-xs">
      <div className="space-y-1">
        <label className="font-semibold text-slate-700 block">Campaign Name *</label>
        <Input required maxLength={250} value={form.Campaign_Name} onChange={e => setForm({ ...form, Campaign_Name: e.target.value })} placeholder="e.g. Global Partner Drive" className="h-9 text-xs bg-white" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Target Region</label>
          <Input maxLength={250} value={form.Target_Region} onChange={e => setForm({ ...form, Target_Region: e.target.value })} placeholder="e.g. India, APAC, Global" className="h-9 text-xs bg-white" />
        </div>
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Campaign Period</label>
          <Input maxLength={100} value={form.Period_Label} onChange={e => setForm({ ...form, Period_Label: e.target.value })} placeholder="e.g. Q1 2027 or Jan–Mar 2027" className="h-9 text-xs bg-white" />
        </div>
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Start Date</label>
          <Input type="date" value={form.Start_Date ?? ''} onChange={e => setForm({ ...form, Start_Date: e.target.value || null })} className="h-9 text-xs bg-white" />
        </div>
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">End Date</label>
          <Input type="date" min={form.Start_Date ?? undefined} value={form.End_Date ?? ''} onChange={e => setForm({ ...form, End_Date: e.target.value || null })} className="h-9 text-xs bg-white" />
        </div>
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Target Reach</label>
          <Input type="number" min={0} value={form.Reach} onChange={e => setForm({ ...form, Reach: Number(e.target.value) })} className="h-9 text-xs bg-white" />
        </div>
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Status</label>
          <select className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]" value={form.Status} onChange={e => setForm({ ...form, Status: e.target.value as RecruitmentStatus })}>
            {['Planned', 'Running', 'Completed'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <label htmlFor="recruitment-channels" className="block font-semibold text-slate-700">Channels</label>
        <DropdownMenu>
          <DropdownMenuTrigger id="recruitment-channels" type="button" disabled={busy}
            className="flex min-h-9 w-full items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-left text-xs focus-visible:ring-2 focus-visible:ring-[#6222cc]/30">
            <span>{form.Channels.map(ch => channelLabels[ch] ?? ch).join(', ') || 'Select channels'}</span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-64 overflow-y-auto bg-white">
            {Array.from(new Set([...Object.keys(channelLabels), ...form.Channels])).map(ch => (
              <DropdownMenuCheckboxItem key={ch} checked={form.Channels.includes(ch)} closeOnClick={false}
                onCheckedChange={checked => setForm(prev => ({
                  ...prev, Channels: checked ? [...prev.Channels, ch] : prev.Channels.filter(item => item !== ch),
                }))}
                className="cursor-pointer py-2 text-xs data-highlighted:bg-purple-50 data-checked:text-[#6222cc]">
                {channelLabels[ch] ?? ch}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ChannelTemplateSelectors
        module="partner_recruitment"
        channels={form.Channels}
        mappings={templateMappings}
        disabled={busy}
        onChange={setTemplateMappings}
        onOverlayChange={onOverlayChange}
      />
      {delivery.summary}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
        {campaign && <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={deleteCampaign} className="h-8 text-xs mr-auto">Delete</Button>}
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => close()} className="h-8 text-xs">Cancel</Button>
        <Button disabled={busy} size="sm" type="submit" className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white">
          {saving.isLoading ? 'Saving...' : campaign ? 'Save Changes' : 'Create Campaign'}
        </Button>
        {delivery.button(busy)}
      </div>
    </form>
  );
}

export function RecruitmentCampaignDialog({ action, close }: { action: RecruitmentAction; close: (reset?: boolean) => void }) {
  const [page, setPage] = useState(1);
  const [templateOverlay, setTemplateOverlay] = useState<React.ReactNode | null>(null);
  const id = action.mode === 'create' ? 0 : action.id;
  const detail = useRecruitmentDetailQuery(id, { skip: !id, refetchOnMountOrArgChange: true });
  const campaign = detail.currentData;
  const applicants = useRecruitmentApplicantsQuery({ id, page }, {
    skip: action.mode !== 'view' || campaign?.Tracking_Mode !== 'Live',
    refetchOnMountOrArgChange: true,
  });
  const rows = applicants.currentData;

  return (
    <>
    {templateOverlay}
    <div className={templateOverlay ? 'hidden' : 'bg-white rounded-2xl border border-purple-200 shadow-2xs overflow-hidden'}>
      <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {action.mode === 'create' ? 'Create Recruitment Campaign' : action.mode === 'edit' ? 'Edit Campaign' : 'Campaign Details'}
          </h2>
          <p className="text-[11px] text-slate-500">Configure region, channels, schedule and reach</p>
        </div>
        <button
          type="button"
          onClick={() => close()}
          aria-label="Close campaign panel"
          className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 max-h-[75vh] overflow-y-auto">
        {action.mode === 'create' ? <CampaignForm close={close} onOverlayChange={setTemplateOverlay} /> : detail.isError ? <p role="alert" className="text-xs text-rose-600">Could not load campaign.</p>
          : !campaign || detail.isFetching ? <p className="text-xs text-slate-500">Loading campaign…</p>
          : action.mode === 'edit' ? <CampaignForm campaign={campaign} close={close} onOverlayChange={setTemplateOverlay} /> : (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-sm text-slate-900">{campaign.Campaign_Name}</strong>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#6222cc] text-white">{campaign.Status}</span>
              </div>
              <p className="break-all text-slate-500">Campaign ID: {campaign.Recruitment_Campaign_ID}</p>
              <p className="text-slate-700">{campaign.Target_Region} · {campaign.Channels.join(', ')}</p>
              <p className="text-slate-700">{campaign.Signups} sign-ups · {campaign.Onboarded} onboarded · {campaign.Certified} certified</p>
              <h3 className="font-semibold text-slate-900 pt-2 border-t border-slate-100">Applicants</h3>
              {campaign.Tracking_Mode === 'Manual' ? <p className="text-slate-500">Manual campaign with aggregate counts.</p>
                : applicants.isError ? <p role="alert" className="text-rose-600">Could not load applicants.</p>
                : !rows ? <p className="text-slate-500">Loading applicants…</p> : !rows.count ? <p className="text-slate-500">No applicants yet.</p>
                : rows.results.map(row => (
                  <div className="border-t border-slate-100 py-2" key={row.id}>
                    <p className="font-medium text-slate-800">{row.applicant_name || row.organisation_name || row.id} · {row.status}</p>
                    {row.partners.map(p => <p key={p.id} className="text-slate-500">{p.Legal_Name || p.Partner_Id} · {p.Status}</p>)}
                  </div>
                ))}
              {rows && rows.count > 10 && <div className="flex justify-between pt-2">
                <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <Button size="sm" variant="outline" disabled={page * 10 >= rows.count} onClick={() => setPage(page + 1)}>Next</Button>
              </div>}
            </div>
          )}
      </div>
    </div>
    </>
  );
}
