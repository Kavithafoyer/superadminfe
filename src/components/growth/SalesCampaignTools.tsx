'use client';

import { sendingWindow } from './campaignEmail';
import React, { useState } from 'react';
import { CheckCircle2, Download, Search, TrendingUp, UserCheck, Users, X, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import {
  type Campaign, type Registration,
  useCampaignEmployeesQuery,
  useSalesRegistrationsQuery, useEditSalesRegistrationMutation, useExportSalesRegistrationsMutation,
} from '@/service/api/campaignApi';

const stages = ['New', 'Contacted', 'Interested', 'Qualified', 'Rejected'];

function problem(error: unknown, fallback: string) {
  const body = (error as { data?: { Error?: string; detail?: string } })?.data;
  return body?.Error || body?.detail || fallback;
}

export function getCampaignEmailHint(campaign: Campaign, channels: string[]): string {
  if (!channels.some(ch => ['email', 'mail'].includes(ch.trim().toLowerCase()))) return 'Enable Email channel to send';
  return sendingWindow(campaign);
}

export function SalesLeadsPanel({ campaigns }: { campaigns: Campaign[] }) {
  const [filters, setFilters] = useState({ search: '', stage: '', campaign: '', product: '', fromdate: '', todate: '' });
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<Registration | null>(null);
  const params = { ...filters, page, fromdate: filters.fromdate || undefined, todate: filters.todate || undefined };
  const query = useSalesRegistrationsQuery(params, { refetchOnMountOrArgChange: true });
  const [download, exporting] = useExportSalesRegistrationsMutation();
  const stats = query.currentData?.stats;
  const rows = query.currentData?.results ?? [];
  const count = query.currentData?.count ?? 0;
  function field(key: keyof typeof filters) {
    return { value: filters[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setFilters({ ...filters, [key]: e.target.value }); setPage(1);
    }};
  }
  async function exportRows() {
    try {
      const csv = await download(params).unwrap();
      const anchor = document.createElement('a');
      anchor.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      anchor.download = 'campaign-leads.csv';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
    } catch { toast.error('Could not export campaign leads'); }
  }
  const statusTone = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'qualified' || s === 'converted') return 'bg-emerald-50 text-emerald-700';
    if (s === 'rejected') return 'bg-rose-50 text-rose-700';
    if (s === 'contacted' || s === 'interested') return 'bg-indigo-50 text-indigo-700';
    return 'bg-purple-50 text-[#6222cc]';
  };

  return (
    <section className="space-y-4 text-xs">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { label: 'Registrations', value: stats?.total ?? '—', icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Qualified', value: stats?.qualified ?? '—', icon: UserCheck, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Converted', value: stats?.converted ?? '—', icon: CheckCircle2, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Rejected', value: stats?.rejected ?? '—', icon: XCircle, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
          { label: 'Conversion', value: stats ? `${stats.total ? ((100 * stats.converted) / stats.total).toFixed(1) : 0}%` : '—', icon: TrendingUp, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
        ].map((k) => (
          <div key={k.label} className={cn('rounded-[20px] border border-white/90 bg-gradient-to-br p-4 flex items-center gap-3.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]', k.bg)}>
            <div className={cn('h-10 w-10 rounded-full bg-white/85 flex items-center justify-center shrink-0', k.iconText)}>
              <k.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[20px] font-bold text-slate-900 leading-none">{k.value}</div>
              <div className="text-[11px] font-semibold text-slate-600 mt-1">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className={cn(review ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
        <div className={cn('space-y-3 rounded-2xl border border-slate-200/80 bg-white shadow-2xs p-4', review && 'lg:col-span-7')}>
          <div className="flex flex-wrap items-end gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input className="pl-8 h-9 text-xs bg-slate-50/70" aria-label="Search registrations" placeholder="Search registrations…" maxLength={250} {...field('search')} />
            </div>
            <select className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]" aria-label="Campaign" {...field('campaign')}>
              <option value="">All Campaigns</option>
              {campaigns.map(c => <option key={c.id} value={c.Campaign_ID}>{c.Campaign_Name} · {c.Campaign_ID}</option>)}
            </select>
            <Input className="h-9 max-w-36 text-xs bg-slate-50/70" aria-label="Product" placeholder="Product" maxLength={150} {...field('product')} />
            <select className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]" aria-label="Status" {...field('stage')}>
              <option value="">All Statuses</option>{[...stages, 'Converted'].map(item => <option key={item}>{item}</option>)}
            </select>
            <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
              From <Input type="date" max={filters.todate || undefined} {...field('fromdate')} className="h-9 w-auto text-xs bg-white" />
            </label>
            <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
              To <Input type="date" min={filters.fromdate || undefined} {...field('todate')} className="h-9 w-auto text-xs bg-white" />
            </label>
            <Button type="button" size="sm" variant="outline" onClick={() => query.refetch()} className="h-9 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50 bg-white">
              Refresh
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={!count || exporting.isLoading} onClick={exportRows} className="h-9 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50 bg-white gap-1.5">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </div>

          {query.isError ? (
            <p role="alert" className="p-4 text-center text-rose-600">Could not load registrations. Check your filters or refresh.</p>
          ) : !query.currentData ? (
            <p className="p-4 text-center text-slate-500">Loading registrations…</p>
          ) : !rows.length ? (
            <p className="p-4 text-center text-slate-500">No registrations found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                    {['Registered', 'Customer', 'Contact', 'Campaign / Product', 'Owner', 'Status', 'Action'].map(text => (
                      <th className={cn('py-2.5 px-2', text === 'Action' && 'text-right')} key={text}>{text}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map(row => (
                    <tr className={cn('hover:bg-slate-50/70', review?.id === row.id && 'bg-purple-50/40')} key={row.code + '-' + row.id}>
                      <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{new Date(row.created).toLocaleDateString()}</td>
                      <td className="py-3 px-2">
                        <div className="font-semibold text-slate-900">{row.name}</div>
                        <div className="text-[11px] text-slate-500">{row.company}{row.city ? ` · ${row.city}` : ''}</div>
                      </td>
                      <td className="py-3 px-2 text-slate-700">
                        <div>{row.email}</div>
                        <div className="text-[11px] text-slate-500">{row.phone}</div>
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-medium text-slate-800">{row.campaign}</div>
                        <div className="text-[11px] text-slate-500">{row.product || '—'}</div>
                      </td>
                      <td className="py-3 px-2 text-slate-600">{row.owner || 'Unassigned'}</td>
                      <td className="py-3 px-2">
                        <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap', statusTone(row.status))}>
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setReview(row)}
                          className="h-7 text-[11px] border-purple-200 text-[#6222cc] hover:bg-purple-50 bg-white"
                        >
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span>{count} registrations · Page {page}</span>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)} className="h-8 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50">Previous</Button>
              <Button type="button" size="sm" variant="outline" disabled={page * 10 >= count} onClick={() => setPage(page + 1)} className="h-8 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50">Next</Button>
            </div>
          </div>
        </div>

        {review && (
          <div className="lg:col-span-5">
            <SalesLeadReview
              key={review.code + '-' + review.id}
              row={review}
              close={() => setReview(null)}
              saved={() => {
                setReview(null);
                if (rows.length === 1 && page > 1 && filters.stage) setPage(page - 1);
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}

function SalesLeadReview({ row, close, saved }: { row: Registration; close: () => void; saved: () => void }) {
  const [stage, setStage] = useState(row.status);
  const [owner, setOwner] = useState(row.assigned_to);
  const [notes, setNotes] = useState(row.remarks);
  const staff = useCampaignEmployeesQuery();
  const [update, { isLoading, error }] = useEditSalesRegistrationMutation();

  async function save(status: string) {
    try {
      await update({ id: row.id, Status: status, Remarks: notes, assigned_to: owner }).unwrap();
      toast.success('CRM lead updated');
      saved();
    } catch { /* The panel displays the API error. */ }
  }

  return (
    <div className="bg-white rounded-2xl border border-purple-200 shadow-2xs overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 truncate">Review Registration</h2>
          <p className="text-[11px] text-slate-500 truncate">{row.name} · {row.company}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#6222cc] text-white">
            {row.status}
          </span>
          <button
            type="button"
            disabled={isLoading}
            onClick={close}
            aria-label="Close review panel"
            className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <div>
            <span className="text-[11px] text-slate-500 block">CRM Lead ID</span>
            <span className="font-semibold text-slate-800">#{row.lead_id ?? row.id}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Campaign</span>
            <span className="font-semibold text-slate-800">{row.campaign}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Email</span>
            <span className="font-semibold text-slate-800 break-all">{row.email}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Phone</span>
            <span className="font-semibold text-slate-800">{row.phone}</span>
          </div>
        </div>

        {row.notes && (
          <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5 text-slate-700 whitespace-pre-wrap break-words">
            <span className="font-semibold text-slate-800 block mb-0.5">Customer Notes</span>
            {row.notes}
          </div>
        )}

        <p className="text-[11px] text-slate-500">Changes apply to this contact across campaigns.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-semibold text-slate-700 block">Status</span>
            <select
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]"
              value={stage}
              onChange={e => setStage(e.target.value)}
            >
              {Array.from(new Set([...stages, row.status])).map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-slate-700 block">Assigned Employee</span>
            <select
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none focus:ring-1 focus:ring-[#6222cc]"
              disabled={!staff.data}
              value={owner ?? ''}
              onChange={e => setOwner(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">Unassigned</option>
              {staff.data?.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
          </label>
        </div>

        {staff.isError && <p role="alert" className="text-rose-600">Employee directory unavailable.</p>}

        <label className="block space-y-1">
          <span className="font-semibold text-slate-700 block">Follow-up Notes</span>
          <Textarea maxLength={3000} rows={4} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add follow-up notes…" className="text-xs bg-white" />
        </label>

        {error && <p role="alert" className="text-rose-700">{problem(error, 'Could not save this registration.')}</p>}

        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
          <Button type="button" variant="outline" size="sm" disabled={isLoading} onClick={close} className="h-8 text-xs border-purple-200 text-[#6222cc] hover:bg-purple-50">
            Close
          </Button>
          <Button type="button" size="sm" disabled={isLoading} onClick={() => save(stage)} className="h-8 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white">
            {isLoading ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </div>
  );
}

