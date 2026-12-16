'use client';

import { Users } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, pair } from './ReportWidgets';

export function PartnerPerformanceReportScreen() {
  return (
    <ReportPage report="partner-performance" title="Partner Performance" icon={Users}
      subtitle="Track partner acquisition, engagement, deals and revenue.">
      {data => <>
        <Metrics data={data} fiveColumns fields={[
          ['total_partners', 'Total partners'], ['active_partners', 'Active partners'],
          ['certified_partners', 'Certified partners'], ['new_partners', 'New partners'], ['deals', 'Deals'],
          ['billed_customers', 'Billed customers'], ['partner_revenue', 'Partner-sourced revenue', 'inr'],
          ['leads_generated', 'Leads generated'], ['qualified_leads', 'Qualified leads'], ['training_in_progress', 'Partners in training'],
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
      </>}
    </ReportPage>
  );
}
