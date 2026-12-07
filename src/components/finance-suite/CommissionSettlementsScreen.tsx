'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Download,
  Eye,
  Hourglass,
  MoreVertical,
  PauseCircle,
  Percent,
  Play,
  Plus,
  Search,
  Settings,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DonutChartWithLegend,
  DonutSegment,
  exportCsv,
  KpiTile,
  ReportCard,
} from '@/components/usage-reports/ReportsShell';

const SETTLEMENT_TREND = [
  { month: 'Jun', paid: 4.2, rate: '72%' },
  { month: 'Jul', paid: 5.1, rate: '74%' },
  { month: 'Aug', paid: 6.0, rate: '76%' },
  { month: 'Sep', paid: 6.8, rate: '77%' },
  { month: 'Oct', paid: 7.2, rate: '77%' },
  { month: 'Nov', paid: 7.9, rate: '77%' },
];

const SETTLEMENT_STATUS: DonutSegment[] = [
  { label: 'Paid', value: 7.9, displayValue: '₹ 7.90 L', percentLabel: '90.6%', color: '#22c55e' },
  { label: 'Pending', value: 0.82, displayValue: '₹ 82,000', percentLabel: '9.4%', color: '#f59e0b' },
  { label: 'On Hold (verification/dispute)', value: 0.5, displayValue: '₹ 50,000', percentLabel: '5.7%', color: '#ec4899' },
];

const BATCHES = [
  { rank: 1, batchNo: 'SET-2026-011', period: '01 – 30 Nov 2026', partners: 18, amount: '₹ 7,90,000', deductions: '₹ 39,500', net: '₹ 7,50,500', mode: 'Bank Transfer', status: 'Paid', date: '30 Nov 2026' },
  { rank: 2, batchNo: 'SET-2026-010', period: '01 – 31 Oct 2026', partners: 16, amount: '₹ 7,20,000', deductions: '₹ 36,000', net: '₹ 6,84,000', mode: 'Bank Transfer', status: 'Paid', date: '31 Oct 2026' },
  { rank: 3, batchNo: 'SET-2026-009', period: '01 – 30 Sep 2026', partners: 15, amount: '₹ 6,80,000', deductions: '₹ 34,000', net: '₹ 6,46,000', mode: 'Bank Transfer', status: 'Paid', date: '30 Sep 2026' },
  { rank: 4, batchNo: 'SET-2026-008', period: '01 – 31 Aug 2026', partners: 14, amount: '₹ 6,00,000', deductions: '₹ 30,000', net: '₹ 5,70,000', mode: 'Bank Transfer', status: 'Paid', date: '31 Aug 2026' },
  { rank: 5, batchNo: 'SET-2026-007', period: '01 – 31 Jul 2026', partners: 12, amount: '₹ 5,10,000', deductions: '₹ 25,500', net: '₹ 4,84,500', mode: 'Bank Transfer', status: 'Paid', date: '31 Jul 2026' },
];

export function CommissionSettlementsScreen() {
  const [activeTab, setActiveTab] = useState('Settlement Batches');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return BATCHES;
    const q = search.toLowerCase();
    return BATCHES.filter((b) => b.batchNo.toLowerCase().includes(q) || b.period.toLowerCase().includes(q));
  }, [search]);

  const handleExport = () => {
    exportCsv(
      'commission-settlements.csv',
      ['Batch No.', 'Settlement Period', 'Partners', 'Commission Amount', 'Deductions', 'Net Settlement', 'Payment Mode', 'Status', 'Settlement Date'],
      filtered.map((b) => [b.batchNo, b.period, b.partners, b.amount, b.deductions, b.net, b.mode, b.status, b.date])
    );
    toast.success('Commission Settlements exported');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-50 text-[#6222cc] shadow-sm ring-1 ring-violet-200/60">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Commission Settlements
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Process partner commission payouts, track settlement status and maintain settlement history.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm">
            01 Nov 2026 – 30 Nov 2026
          </span>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Export
          </button>
          <button
            type="button"
            onClick={() => toast.info('Settlement Settings')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" /> Settlement Settings
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <KpiTile compact label="Total Commission (Earned)" value="₹ 10.24 L" tone="sky" icon={<Coins className="h-4 w-4" />} />
        <KpiTile compact label="Approved for Settlement" value="₹ 8.72 L" tone="emerald" icon={<CheckCircle2 className="h-4 w-4" />} />
        <KpiTile compact label="Settled (Paid)" value="₹ 7.90 L" tone="violet" icon={<Wallet className="h-4 w-4" />} />
        <KpiTile compact label="Pending (Next Cycle)" value="₹ 82,000" tone="amber" icon={<Hourglass className="h-4 w-4" />} />
        <KpiTile compact label="On Hold (Dispute / Verif.)" value="₹ 50,000" tone="rose" icon={<AlertTriangle className="h-4 w-4" />} />
        <KpiTile compact label="Settlement Rate" value="77.1%" tone="sky" icon={<Percent className="h-4 w-4" />} />
      </div>

      {/* Row 1 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ReportCard title="Settlement Trend" className="xl:col-span-5">
          <div className="h-44 w-full pt-2">
            <svg viewBox="0 0 380 140" className="h-full w-full overflow-visible">
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="24" x2="365" y1={18 + i * 28} y2={18 + i * 28} stroke="#f1f5f9" strokeWidth="1" />
              ))}
              {SETTLEMENT_TREND.map((d, idx) => {
                const x = 38 + idx * 54;
                const h = (d.paid / 10) * 90;
                return (
                  <g key={d.month}>
                    <rect x={x} y={118 - h} width="26" height={h} rx="3" fill="#7c3aed" />
                    <text x={x + 13} y={112 - h} textAnchor="middle" className="fill-slate-800 text-[9px] font-bold">
                      ₹ {d.paid.toFixed(2)} L
                    </text>
                    <text x={x + 13} y="134" textAnchor="middle" className="fill-slate-500 text-[10px]">
                      {d.month}
                    </text>
                  </g>
                );
              })}
              <polyline
                fill="none"
                stroke="#16a34a"
                strokeWidth="2"
                points={SETTLEMENT_TREND.map((_, idx) => `${51 + idx * 54},${32 - idx * 2}`).join(' ')}
              />
            </svg>
          </div>
          <div className="mt-1 flex items-center justify-center gap-4 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#6222cc]" />Commission Settled</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-green-600 bg-white" />Settlement Rate</span>
          </div>
        </ReportCard>

        <ReportCard title="Settlement Status (Approved Commission)" className="xl:col-span-4">
          <DonutChartWithLegend segments={SETTLEMENT_STATUS} centerPrimary="₹ 8.72 L" centerSecondary="Approved" />
        </ReportCard>

        <ReportCard title="Quick Actions" className="xl:col-span-3">
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => toast.success('Processing settlements...')}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#6222cc] py-2 text-xs font-semibold text-white hover:bg-[#521cb0]"
            >
              <Play className="h-3.5 w-3.5" /> Process Settlements
            </button>
            <button
              type="button"
              onClick={() => toast.info('Bulk Approve Commissions')}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Bulk Approve Commissions
            </button>
            <button
              type="button"
              onClick={() => toast.info('Hold / Release Commission')}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <PauseCircle className="h-3.5 w-3.5 text-[#6222cc]" /> Hold / Release Commission
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5 text-slate-600" /> Download Settlement File
            </button>
          </div>
        </ReportCard>
      </div>

      {/* Table */}
      <ReportCard
        title="Settlement Batches"
        rightSlot={
          <button
            type="button"
            onClick={() => toast.info('Create Settlement Batch')}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-[#6222cc] hover:bg-violet-100"
          >
            <Plus className="h-3.5 w-3.5" /> Create Settlement Batch
          </button>
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
          {['Settlement Batches', 'Pending Approvals (12)', 'On Hold / Disputes (4)', 'Settlement History'].map((tab) => (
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

        <div className="mb-3">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Batch No., Partner, Order or Reference..."
              className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs focus:border-violet-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Batch No.</th>
                <th className="py-2 pr-2">Settlement Period</th>
                <th className="py-2 pr-2 text-right">Partners</th>
                <th className="py-2 pr-2 text-right">Commission Amount</th>
                <th className="py-2 pr-2 text-right">Deductions (TDS/Other)</th>
                <th className="py-2 pr-2 text-right">Net Settlement</th>
                <th className="py-2 pr-2">Payment Mode</th>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2 pr-2">Settlement Date</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => (
                <tr key={b.batchNo} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-2 text-slate-500">{b.rank}</td>
                  <td className="py-2.5 pr-2 font-semibold text-blue-600">{b.batchNo}</td>
                  <td className="py-2.5 pr-2 text-slate-700">{b.period}</td>
                  <td className="py-2.5 pr-2 text-right font-medium text-slate-700">{b.partners}</td>
                  <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{b.amount}</td>
                  <td className="py-2.5 pr-2 text-right text-slate-600">{b.deductions}</td>
                  <td className="py-2.5 pr-2 text-right font-semibold text-slate-900">{b.net}</td>
                  <td className="py-2.5 pr-2 text-slate-700">{b.mode}</td>
                  <td className="py-2.5 pr-2">
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      ✓ {b.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 text-slate-600">{b.date}</td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1 text-slate-500">
                      <button type="button" onClick={() => toast.info(`Viewing ${b.batchNo}`)} className="rounded p-1 hover:bg-slate-100"><Eye className="h-4 w-4" /></button>
                      <button type="button" onClick={handleExport} className="rounded p-1 hover:bg-slate-100"><Download className="h-4 w-4" /></button>
                      <button type="button" className="rounded p-1 hover:bg-slate-100"><MoreVertical className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ReportCard>
    </div>
  );
}
