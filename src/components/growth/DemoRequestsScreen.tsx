'use client';

import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Users,
  CalendarCheck,
  PlayCircle,
  Handshake,
  XCircle,
  Plus,
  Download,
  Settings,
  Search,
  Eye,
  MoreVertical,
  GraduationCap,
  Monitor,
  ShoppingBag,
  Building2,
  Globe,
  Linkedin,
  Mail,
  Share2,
  Megaphone,
  CheckCircle2,
  Clock,
  FileText,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type DemoStatus = 'Completed' | 'Scheduled' | 'New' | 'Converted' | 'Cancelled';

interface DemoRequestItem {
  id: number;
  requestId: string;
  company: string;
  city: string;
  orgIcon: React.ElementType;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  product: string;
  productTone: string;
  source: string;
  sourceIcon: React.ElementType;
  requestedOn: string;
  demoDateTime: string;
  status: DemoStatus;
}

const INITIAL_DEMOS: DemoRequestItem[] = [
  { id: 1, requestId: 'DR-2026-0142', company: 'ABC Public School', city: 'Chennai', orgIcon: GraduationCap, contactName: 'Ms. Priya Sharma', contactEmail: 'priya@abcschool.in', contactPhone: '+91 98400 12345', product: 'Pegatto Education', productTone: 'bg-purple-100 text-purple-700', source: 'Website', sourceIcon: Globe, requestedOn: '29 Nov 2026', demoDateTime: '02 Dec 2026\n11:00 AM', status: 'Completed' },
  { id: 2, requestId: 'DR-2026-0141', company: 'TechNova Systems', city: 'Bengaluru', orgIcon: Monitor, contactName: 'Mr. Rahul Verma', contactEmail: 'rahul@technova.com', contactPhone: '+91 99800 56789', product: 'Pegatto IT', productTone: 'bg-sky-100 text-sky-700', source: 'LinkedIn', sourceIcon: Linkedin, requestedOn: '28 Nov 2026', demoDateTime: '01 Dec 2026\n03:00 PM', status: 'Scheduled' },
  { id: 3, requestId: 'DR-2026-0140', company: 'Indra Store', city: 'Chennai', orgIcon: ShoppingBag, contactName: 'Mr. S. Karthik', contactEmail: 'karthik@indrastore.com', contactPhone: '+91 94440 77889', product: 'Pegatto Retail', productTone: 'bg-emerald-100 text-emerald-700', source: 'Email', sourceIcon: Mail, requestedOn: '27 Nov 2026', demoDateTime: '—', status: 'New' },
  { id: 4, requestId: 'DR-2026-0139', company: 'Sunrise Realty', city: 'Hyderabad', orgIcon: Building2, contactName: 'Ms. Neha Mehta', contactEmail: 'neha@sunriserealty.in', contactPhone: '+91 90000 33445', product: 'Pegatto Real Estate', productTone: 'bg-amber-100 text-amber-700', source: 'Referral', sourceIcon: Share2, requestedOn: '27 Nov 2026', demoDateTime: '30 Nov 2026\n04:00 PM', status: 'Converted' },
  { id: 5, requestId: 'DR-2026-0138', company: 'GreenField Group', city: 'Chennai', orgIcon: Users, contactName: 'Mr. Vivek Anand', contactEmail: 'vivek@greenfield.co.in', contactPhone: '+91 98410 66777', product: 'Pegatto People', productTone: 'bg-pink-100 text-pink-700', source: 'Campaign', sourceIcon: Megaphone, requestedOn: '26 Nov 2026', demoDateTime: '29 Nov 2026\n10:30 AM', status: 'Cancelled' },
];

export function DemoRequestsScreen() {
  const [demos, setDemos] = useState<DemoRequestItem[]>(INITIAL_DEMOS);
  const [tab, setTab] = useState<'All' | DemoStatus>('All');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    company: '',
    city: 'Chennai',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    product: 'Pegatto Education',
    source: 'Website',
    demoDate: '2026-12-10',
    demoTime: '11:00 AM',
    demoMode: 'Online Video Call',
    assignedTo: 'S. Karthik',
    status: 'Scheduled' as DemoStatus,
    notes: '',
  });

  const filtered = useMemo(() => {
    return demos.filter((d) => {
      if (tab !== 'All' && d.status !== tab) return false;
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;
      if (productFilter !== 'All' && d.product !== productFilter) return false;
      if (sourceFilter !== 'All' && d.source !== sourceFilter) return false;
      const q = search.toLowerCase();
      if (
        q &&
        !d.requestId.toLowerCase().includes(q) &&
        !d.company.toLowerCase().includes(q) &&
        !d.contactName.toLowerCase().includes(q) &&
        !d.contactEmail.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [demos, tab, statusFilter, productFilter, sourceFilter, search]);

  const handleExport = () => {
    const csv = [
      'Request ID,Company,City,Contact,Email,Phone,Product,Source,Requested On,Status',
      ...filtered.map((d) => `"${d.requestId}","${d.company}","${d.city}","${d.contactName}","${d.contactEmail}","${d.contactPhone}","${d.product}","${d.source}","${d.requestedOn}","${d.status}"`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'demo-requests.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported demo requests CSV');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.contactName.trim()) return toast.error('Company and contact name are required');
    if (form.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
      return toast.error('Please enter a valid contact email address');
    }
    if (form.contactPhone.trim() && form.contactPhone.replace(/\D/g, '').length < 10) {
      return toast.error('Please enter a valid phone number (at least 10 digits)');
    }
    const nextNum = 143 + (demos.length - INITIAL_DEMOS.length);
    const formattedDemoDateTime = form.demoDate
      ? `${form.demoDate}\n${form.demoTime}`
      : '—';
    setDemos((prev) => [
      {
        id: prev.length + 1,
        requestId: `DR-2026-0${nextNum}`,
        company: form.company.trim(),
        city: form.city.trim() || 'Chennai',
        orgIcon: Building2,
        contactName: form.contactName.trim(),
        contactEmail: form.contactEmail.trim() || 'contact@company.com',
        contactPhone: form.contactPhone.trim() || '+91 98400 00000',
        product: form.product,
        productTone: 'bg-indigo-100 text-indigo-700',
        source: form.source,
        sourceIcon: Globe,
        requestedOn: '09 Dec 2026',
        demoDateTime: formattedDemoDateTime,
        status: form.status,
      },
      ...prev,
    ]);
    setCreateOpen(false);
    setForm({
      company: '',
      city: 'Chennai',
      contactName: '',
      contactEmail: '',
      contactPhone: '',
      product: 'Pegatto Education',
      source: 'Website',
      demoDate: '2026-12-10',
      demoTime: '11:00 AM',
      demoMode: 'Online Video Call',
      assignedTo: 'S. Karthik',
      status: 'Scheduled',
      notes: '',
    });
    toast.success('Demo request created');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#6222cc] shrink-0">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-slate-900">Demo Requests</h1>
            <p className="text-xs text-slate-500">Capture, schedule, conduct and track product demos for prospects and customers.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setCreateOpen(true)} className="h-9 text-xs bg-[#6222cc] hover:bg-[#521cb0] text-white gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New Demo Request
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleExport} className="h-9 text-xs gap-1.5 bg-white">
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info('Demo settings opened')} className="h-9 text-xs gap-1.5 bg-white">
            <Settings className="h-3.5 w-3.5" /> Demo Settings
          </Button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Demo Requests', value: 142 + (demos.length - INITIAL_DEMOS.length), icon: Users, bg: 'from-[#eff6ff] to-[#dbeafe]/60', iconText: 'text-blue-600' },
          { label: 'Scheduled', value: 38, icon: CalendarCheck, bg: 'from-[#ecfdf5] to-[#d1fae5]/60', iconText: 'text-emerald-600' },
          { label: 'Completed', value: 27, icon: PlayCircle, bg: 'from-[#fffbeb] to-[#fef3c7]/60', iconText: 'text-amber-600' },
          { label: 'Converted (Won)', value: 16, icon: Handshake, bg: 'from-[#f5f3ff] to-[#ede9fe]/70', iconText: 'text-purple-600' },
          { label: 'Cancelled / No-show', value: 12, icon: XCircle, bg: 'from-[#fff1f2] to-[#ffe4e6]/60', iconText: 'text-rose-600' },
        ].map((k) => (
          <div key={k.label} className={cn('rounded-[20px] border border-white/90 bg-gradient-to-br p-4 flex items-center gap-3.5 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)]', k.bg)}>
            <div className={cn('h-11 w-11 rounded-full bg-white/85 flex items-center justify-center shrink-0', k.iconText)}>
              <k.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[22px] font-bold text-slate-900 leading-none">{k.value}</div>
              <div className="text-[11px] font-semibold text-slate-600 mt-1">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Table Card + Optional Right Side Panel */}
      <div className={cn(createOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start' : '')}>
      <div className={cn('bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3', createOpen && 'lg:col-span-7')}>
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 pb-2.5 text-xs font-semibold">
          {[
            { id: 'All', label: 'All Requests (142)' },
            { id: 'New', label: 'New (28)' },
            { id: 'Scheduled', label: 'Scheduled (38)' },
            { id: 'Completed', label: 'Completed (27)' },
            { id: 'Converted', label: 'Converted (16)' },
            { id: 'Cancelled', label: 'Cancelled / No-show (12)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={cn('pb-2 -mb-2.5 border-b-2 cursor-pointer', tab === t.id ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800')}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Company, Contact, Email or Request ID..." className="pl-8 h-9 text-xs bg-slate-50/70" />
          </div>
          <select value={productFilter} onChange={(e) => setProductFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Product: All</option>
            {Array.from(new Set(demos.map((d) => d.product))).map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Request Source: All</option>
            {Array.from(new Set(demos.map((d) => d.source))).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700">
            <option value="All">Status: All</option>
            <option value="New">New</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
            <option value="Converted">Converted</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <Button type="button" variant="outline" size="sm" className="h-9 text-xs gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Date Range
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">Request ID</th>
                <th className="py-2.5 px-2">Company / Organization</th>
                <th className="py-2.5 px-2">Contact Person</th>
                <th className="py-2.5 px-2">Product / Edition</th>
                <th className="py-2.5 px-2">Request Source</th>
                <th className="py-2.5 px-2">Requested On</th>
                <th className="py-2.5 px-2">Demo Date &amp; Time</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((d, idx) => {
                const OrgIcon = d.orgIcon;
                const SrcIcon = d.sourceIcon;
                return (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-2 text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-2 font-semibold text-[#521cb0] whitespace-nowrap">{d.requestId}</td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <span className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0"><OrgIcon className="h-4 w-4" /></span>
                        <div>
                          <div className="font-semibold text-slate-900">{d.company}</div>
                          <div className="text-[11px] text-slate-500">{d.city}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900">{d.contactName}</div>
                      <div className="text-[11px] text-slate-500">{d.contactEmail}</div>
                      <div className="text-[11px] text-slate-500">{d.contactPhone}</div>
                    </td>
                    <td className="py-3 px-2">
                      <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap', d.productTone)}>{d.product}</span>
                    </td>
                    <td className="py-3 px-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium"><SrcIcon className="h-3.5 w-3.5 text-[#6222cc]" /> {d.source}</span>
                    </td>
                    <td className="py-3 px-2 text-slate-600 whitespace-nowrap">{d.requestedOn}</td>
                    <td className="py-3 px-2 text-slate-700 whitespace-pre-line">{d.demoDateTime}</td>
                    <td className="py-3 px-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold',
                          d.status === 'Completed' && 'bg-emerald-50 text-emerald-700',
                          d.status === 'Scheduled' && 'bg-amber-50 text-amber-700',
                          d.status === 'New' && 'bg-sky-50 text-sky-700',
                          d.status === 'Converted' && 'bg-emerald-50 text-emerald-700',
                          d.status === 'Cancelled' && 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {d.status === 'Completed' && <CheckCircle2 className="h-3 w-3" />}
                        {d.status === 'Scheduled' && <Clock className="h-3 w-3" />}
                        {d.status === 'New' && <FileText className="h-3 w-3" />}
                        {d.status === 'Converted' && <CheckCircle2 className="h-3 w-3" />}
                        {d.status === 'Cancelled' && <XCircle className="h-3 w-3" />}
                        {d.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => toast.info(`Viewing ${d.requestId}`)} className="p-1 text-slate-500 hover:text-[#6222cc] cursor-pointer"><Eye className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => toast.info(`Actions for ${d.requestId}`)} className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"><MoreVertical className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span>Showing 1 – {filtered.length} of 142 demo requests</span>
          <div className="flex items-center gap-1">
            {['‹', '1', '2', '3', '4', '5', '...', '29', '›'].map((p, i) => (
              <span key={i} className={cn('h-7 min-w-7 px-2 rounded-lg flex items-center justify-center font-semibold', p === '1' ? 'bg-[#6222cc] text-white' : 'bg-slate-50 text-slate-600')}>
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      {createOpen && (
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-[#f3eafa] p-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">New Demo Request</h2>
              <p className="text-xs text-slate-500">Fill in prospect and schedule details for a product demo</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#6222cc] text-white">
                {form.status}
              </span>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close demo request panel"
                className="rounded-lg p-1 text-slate-500 hover:bg-purple-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <form onSubmit={handleCreate} className="p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Company / Organization *</label>
                <Input
                  required
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. ABC Public School"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">City / Location</label>
                <Input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Chennai"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contact Name *</label>
                <Input
                  required
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  placeholder="Ms. Priya Sharma"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contact Email *</label>
                <Input
                  required
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  placeholder="priya@abcschool.in"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Phone / Mobile *</label>
                <Input
                  required
                  type="tel"
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  placeholder="+91 98400 12345"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Product Interested</label>
                <select
                  value={form.product}
                  onChange={(e) => setForm({ ...form, product: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>Pegatto Education</option>
                  <option>Pegatto IT</option>
                  <option>Pegatto Retail</option>
                  <option>Pegatto Real Estate</option>
                  <option>Pegatto People</option>
                  <option>Pegatto CRM</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Request Source</label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>Website</option>
                  <option>LinkedIn</option>
                  <option>Email</option>
                  <option>Referral</option>
                  <option>Campaign</option>
                  <option>Partner</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Demo Mode</label>
                <select
                  value={form.demoMode}
                  onChange={(e) => setForm({ ...form, demoMode: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>Online Video Call</option>
                  <option>On-Site Visit</option>
                  <option>Recorded Walkthrough</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Preferred Demo Date</label>
                <Input
                  type="date"
                  value={form.demoDate}
                  onChange={(e) => setForm({ ...form, demoDate: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Preferred Time Slot</label>
                <select
                  value={form.demoTime}
                  onChange={(e) => setForm({ ...form, demoTime: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>10:00 AM</option>
                  <option>11:00 AM</option>
                  <option>02:00 PM</option>
                  <option>03:00 PM</option>
                  <option>04:00 PM</option>
                  <option>05:00 PM</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Specialist</label>
                <select
                  value={form.assignedTo}
                  onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option>S. Karthik</option>
                  <option>R. Vivek</option>
                  <option>A. Priya</option>
                  <option>M. Kumar</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as DemoStatus })}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="New">New</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Converted">Converted</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Demo Agenda / Notes</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Modules to highlight, participant count, key pain points..."
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs h-20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)} className="border-purple-200 text-[#6222cc]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-[#6222cc] hover:bg-[#521cb0] text-white">
                <Plus className="h-3.5 w-3.5 mr-1" /> Create Request
              </Button>
            </div>
          </form>
        </div>
      )}
      </div>
    </div>
  );
}
