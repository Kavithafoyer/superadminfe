'use client';

import { Users } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, display, pair } from './ReportWidgets';
import { ReportCard } from './ReportsShell';

export function PartnerPerformanceReportScreen() {
  return (
    <ReportPage report="partner-performance" title="Partner Performance" icon={Users}
      subtitle="Track partner acquisition, engagement, deals and revenue.">
      {data => <>
        <Metrics data={data} fiveColumns fields={[
          ['total_partners', 'Total partners'], ['active_partners', 'Active partners'],
          ['certified_partners', 'Certified partners'], ['new_partners', 'New partners'], ['deals', 'Deals'],
          ['billed_customers', 'Billed customers'], ['partner_revenue', 'Partner-sourced revenue', 'inr'],
          ['commission_payout', 'Commission payout', 'inr'],
          ['leads_generated', 'Leads generated'], ['qualified_leads', 'Qualified leads'],
        ]} />
        <div className={pair}>
          <Chart title="Partner Growth Trend" rows={data.trend} fields={[['total', 'Total partners'], ['new', 'New partners']]} />
          <Donut title="Partners by Tier" rows={data.by_tier} />
          <Donut title="Revenue by Partner Source" rows={data.by_source} label="source" metric="revenue" unit="inr" emptyMessage="No positive partner revenue by source for this period." />
          <Chart title="Partner-sourced Revenue Trend" rows={data.trend} fields={[['revenue', 'Revenue', 'inr']]} />
        </div>
        <Table title="Top Performing Partners" rows={data.top_partners} columns={[
          ['name', 'Partner'], ['code', 'Partner ID'], ['partner_code', 'Partner code'],
          ['tier', 'Tier'], ['status', 'Status'], ['certified', 'Certified'],
          ['joined', 'Joined'], ['source', 'Source'], ['revenue', 'Revenue', 'inr'],
        ]} />
        <div className={pair}>
          <Donut title="Implementations by Status" rows={data.implementations} emptyMessage="No implementations match these filters." />
          <Donut title="Deals by Stage" rows={data.deals_by_stage} emptyMessage="No deals match these filters." />
        </div>
        <ReportCard title="Partner Engagement">
          <div className="space-y-3">
            {[
              { label: 'Active Partners', value: Number(data.kpis.active_partners ?? 0) },
              { label: 'Training in Progress', value: Number(data.kpis.training_in_progress ?? 0) },
              { label: 'Certified Partners', value: Number(data.kpis.certified_partners ?? 0) },
              { label: 'Active Deals', value: Number(data.kpis.deals ?? 0) },
            ].map(item => {
              const total = Math.max(1, Number(data.kpis.total_partners ?? 0));
              const pct = Math.min(100, (item.value / total) * 100);
              return (
                <div key={item.label} className="flex items-center gap-3 text-xs">
                  <span className="w-40 shrink-0 text-slate-600">{item.label}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-violet-100">
                    <div className="h-full rounded-full bg-violet-600" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-20 shrink-0 text-right font-semibold text-slate-900 tabular-nums">
                    {display(item.value)} ({pct.toFixed(1)}%)
                  </span>
                </div>
              );
            })}
          </div>
        </ReportCard>
      </>}
    </ReportPage>
  );
}
