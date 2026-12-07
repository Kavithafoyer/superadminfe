'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Edit2,
  Eye,
  Hourglass,
  Mail,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { KpiTile, ReportCard } from '@/components/usage-reports/ReportsShell';

const REASONS = [
  { id: 1, name: 'Customer Cancellation', status: 'Active' },
  { id: 2, name: 'Duplicate Payment', status: 'Active' },
  { id: 3, name: 'Product Return', status: 'Active' },
  { id: 4, name: 'Billing Correction', status: 'Active' },
  { id: 5, name: 'Others', status: 'Active' },
];

export function RefundSettingsScreen() {
  const [activeTab, setActiveTab] = useState('General Settings');
  const [enableRefunds, setEnableRefunds] = useState(true);
  const [partialRefunds, setPartialRefunds] = useState(true);
  const [autoRefund, setAutoRefund] = useState(false);
  const [remarksMandatory, setRemarksMandatory] = useState(true);
  const [autoRecon, setAutoRecon] = useState(true);
  const [syncAccounting, setSyncAccounting] = useState(true);
  const [timeline, setTimeline] = useState('7');
  const [maxPeriod, setMaxPeriod] = useState('90');
  const [minAmount, setMinAmount] = useState('₹ 100');

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Refund Settings
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Configure refund policies, approval workflow, payment methods, timelines and automation rules.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toast.success('Refund settings saved')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6222cc] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#521cb0]"
          >
            <Save className="h-4 w-4" />
            Save Changes
          </button>
          <button
            type="button"
            onClick={() => toast.info('Reset to default settings')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to Default
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-5 border-b border-slate-200 text-xs font-semibold">
        {['General Settings', 'Refund Policies', 'Approval Workflow', 'Payment & Reconciliation', 'Notifications', 'Templates', 'Audit & Logs'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`border-b-2 pb-2.5 transition ${
              activeTab === tab ? 'border-[#6222cc] text-[#6222cc]' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <KpiTile compact label="Total Refunds (This FY)" value="56" tone="sky" icon={<RefreshCw className="h-4 w-4" />} />
        <KpiTile compact label="Refunded Amount" value="₹ 18.40 L" tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />} />
        <KpiTile compact label="Pending Approvals" value="8" tone="amber" icon={<Hourglass className="h-4 w-4" />} />
        <KpiTile compact label="In Process" value="₹ 2.40 L" tone="violet" icon={<RefreshCw className="h-4 w-4" />} />
        <KpiTile compact label="Rejected" value="4" tone="rose" icon={<XCircle className="h-4 w-4" />} />
        <KpiTile compact label="Refund Rate" value="2.9%" tone="sky" icon={<Percent className="h-4 w-4" />} />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Refund Configuration" className="xl:col-span-5">
          <div className="space-y-3 text-xs">
            {[
              { label: 'Enable Refunds', checked: enableRefunds, onChange: setEnableRefunds },
              { label: 'Allow Partial Refunds', checked: partialRefunds, onChange: setPartialRefunds },
              { label: 'Auto Refund (within threshold)', checked: autoRefund, onChange: setAutoRefund },
            ].map((toggle) => (
              <div key={toggle.label} className="flex items-center justify-between py-1">
                <span className="font-medium text-slate-700">{toggle.label}</span>
                <button
                  type="button"
                  onClick={() => toggle.onChange(!toggle.checked)}
                  className={`relative h-5 w-10 rounded-full transition ${
                    toggle.checked ? 'bg-[#6222cc]' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${
                      toggle.checked ? 'left-5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
            ))}

            <div className="grid grid-cols-2 items-center gap-2 pt-1">
              <span className="font-medium text-slate-700">Default Refund Timeline</span>
              <div className="flex items-center gap-2">
                <input value={timeline} onChange={(e) => setTimeline(e.target.value)} className="h-8 w-16 rounded-md border border-slate-200 px-2 text-xs" />
                <span className="text-slate-600">Business Days</span>
              </div>
            </div>

            <div className="grid grid-cols-2 items-center gap-2">
              <span className="font-medium text-slate-700">Maximum Refund Period</span>
              <div className="flex items-center gap-2">
                <input value={maxPeriod} onChange={(e) => setMaxPeriod(e.target.value)} className="h-8 w-16 rounded-md border border-slate-200 px-2 text-xs" />
                <span className="text-slate-600">Days</span>
              </div>
            </div>

            <div className="grid grid-cols-2 items-center gap-2">
              <span className="font-medium text-slate-700">Minimum Refund Amount</span>
              <input value={minAmount} onChange={(e) => setMinAmount(e.target.value)} className="h-8 w-full rounded-md border border-slate-200 px-2 text-xs" />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="font-medium text-slate-700">Refund Remarks (Mandatory)</span>
              <button
                type="button"
                onClick={() => setRemarksMandatory(!remarksMandatory)}
                className={`relative h-5 w-10 rounded-full transition ${
                  remarksMandatory ? 'bg-[#6222cc]' : 'bg-slate-200'
                }`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${remarksMandatory ? 'left-5' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </ReportCard>

        <div className="space-y-4 xl:col-span-7">
          <ReportCard
            title="Refund Policy (Default)"
            rightSlot={
              <button type="button" onClick={() => toast.info('Edit Policy')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <Edit2 className="h-3 w-3" /> Edit Policy
              </button>
            }
          >
            <ul className="space-y-1.5 text-xs text-slate-700">
              {[
                'Full refund allowed before service activation / implementation.',
                'Partial refund allowed after deduction of applicable charges.',
                'No refund after 90 days from date of purchase.',
                'Subscription refunds are pro-rated (for unused period).',
                'Refunds are credited to the original payment method.',
              ].map((line) => (
                <li key={line} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </ReportCard>

          <ReportCard
            title="Approval & Workflow"
            rightSlot={
              <button type="button" onClick={() => toast.info('Configure Workflow')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <Settings className="h-3 w-3" /> Configure Workflow
              </button>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-center text-[11px]">
              {[
                { icon: <Users className="h-4 w-4 text-[#6222cc]" />, title: 'Refund Request', sub: '(by Customer/Partner)', bg: 'bg-violet-50' },
                { icon: <ClipboardCheck className="h-4 w-4 text-sky-600" />, title: 'Review', sub: '(by Finance)', bg: 'bg-sky-50' },
                { icon: <UserCheck className="h-4 w-4 text-amber-600" />, title: 'Approval', sub: '(by Admin/MD)', bg: 'bg-amber-50' },
                { icon: <CreditCard className="h-4 w-4 text-purple-600" />, title: 'Process Refund', sub: '(by Accounts)', bg: 'bg-purple-50' },
                { icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />, title: 'Completed', sub: '(Notify Customer)', bg: 'bg-emerald-50' },
              ].map((step, idx, arr) => (
                <React.Fragment key={step.title}>
                  <div className={`flex flex-1 min-w-[100px] flex-col items-center rounded-xl p-2.5 ${step.bg}`}>
                    <div className="mb-1">{step.icon}</div>
                    <p className="font-bold text-slate-900">{step.title}</p>
                    <p className="text-[10px] text-slate-600">{step.sub}</p>
                  </div>
                  {idx < arr.length - 1 && <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />}
                </React.Fragment>
              ))}
            </div>
          </ReportCard>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard
          title="Refund Reason Master"
          className="xl:col-span-5"
          rightSlot={
            <button type="button" onClick={() => toast.info('Add Reason')} className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#6222cc] px-2.5 text-xs font-semibold text-white hover:bg-[#521cb0]">
              <Plus className="h-3.5 w-3.5" /> Add Reason
            </button>
          }
        >
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-1.5 pr-2">#</th>
                <th className="py-1.5 pr-2">Reason</th>
                <th className="py-1.5 pr-2">Status</th>
                <th className="py-1.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {REASONS.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-2 text-slate-500">{r.id}</td>
                  <td className="py-2 pr-2 font-medium text-slate-800">{r.name}</td>
                  <td className="py-2 pr-2">
                    <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">✓ {r.status}</span>
                  </td>
                  <td className="py-2 text-right">
                    <div className="inline-flex items-center gap-1 text-slate-500">
                      <button type="button" className="rounded p-1 hover:bg-slate-100"><Edit2 className="h-3.5 w-3.5" /></button>
                      <button type="button" className="rounded p-1 text-rose-500 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ReportCard>

        <ReportCard title="Payment & Reconciliation" className="xl:col-span-7">
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-semibold text-slate-700">Refund Mode(s) Allowed:</span>
              {['Same as Original Payment', 'Bank Transfer (NEFT/RTGS)', 'UPI', 'Wallet'].map((m, idx) => (
                <label key={m} className="inline-flex items-center gap-1.5 text-slate-700">
                  <input type="checkbox" defaultChecked={idx < 2} className="accent-violet-600" />
                  {m}
                </label>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="font-medium text-slate-700">Auto Reconciliation</span>
              <button
                type="button"
                onClick={() => setAutoRecon(!autoRecon)}
                className={`relative h-5 w-10 rounded-full transition ${autoRecon ? 'bg-[#6222cc]' : 'bg-slate-200'}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${autoRecon ? 'left-5' : 'left-0.5'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-slate-700">Sync with Accounting</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSyncAccounting(!syncAccounting)}
                  className={`relative h-5 w-10 rounded-full transition ${syncAccounting ? 'bg-[#6222cc]' : 'bg-slate-200'}`}
                >
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${syncAccounting ? 'left-5' : 'left-0.5'}`} />
                </button>
                <select className="h-8 rounded-md border border-slate-200 px-2.5 text-xs text-slate-700">
                  <option>Tally / Zoho Books</option>
                  <option>QuickBooks</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="font-bold text-slate-800">Notifications</p>
                <label className="flex items-center gap-2 text-slate-700">
                  <input type="checkbox" defaultChecked className="accent-violet-600" />
                  Notify customer/partner at each refund stage
                </label>
                <label className="flex items-center gap-2 text-slate-700">
                  <input type="checkbox" defaultChecked className="accent-violet-600" />
                  Send refund confirmation with reference ID and amount
                </label>
              </div>
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Mail className="h-3.5 w-3.5 text-[#6222cc]" /> Email Template
                </p>
                <div className="flex items-center gap-2">
                  <select className="h-8 flex-1 rounded-md border border-slate-200 px-2.5 text-xs text-slate-700">
                    <option>Refund Confirmation</option>
                    <option>Refund Initiated</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => toast.info('Email template preview')}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ReportCard>
      </div>
    </div>
  );
}
