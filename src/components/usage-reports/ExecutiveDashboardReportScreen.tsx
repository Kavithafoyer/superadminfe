'use client';

import { BarChart3 } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, display, pair, revenueFields, productFields } from './ReportWidgets';
import { ReportCard } from './ReportsShell';

export function ExecutiveDashboardReportScreen() {
  return (
    <ReportPage report="executive-dashboard" title="Executive Dashboard" icon={BarChart3}
      subtitle="Tenant activity, recurring revenue and partner engagement.">
      {data => {
        const partnerBars = [
          { label: 'Leads Generated', value: Number(data.kpis.leads_generated ?? 0) },
          { label: 'Qualified Pipeline', value: Number(data.kpis.qualified_leads ?? 0) },
          { label: 'Billed Customers', value: Number(data.kpis.billed_customers ?? 0) },
          { label: 'Training in Progress', value: Number(data.kpis.training_in_progress ?? 0) },
        ];
        const maxBar = Math.max(1, ...partnerBars.map(b => b.value));
        return <>
          <Metrics data={data} fiveColumns fields={[
            ['total_tenants', 'Total tenants'],
            ['active_tenants', 'Active tenants'],
            ['free_core_tenants', 'Free core tenants'],
            ['paying_tenants', 'Paying tenants'],
            ['trial_tenants', 'Trial tenants'],
          ]} />
          <Metrics data={data} fields={[
            ['total_partners', 'Total partners'],
            ['active_partners', 'Active partners'],
            ['certified_partners', 'Certified partners'],
            ['mrr', 'Monthly recurring revenue (MRR)', 'inr'],
            ['arr', 'Annual recurring revenue (ARR)', 'inr'],
            ['addon_revenue', 'Add-on revenue', 'inr'],
          ]} />
          <div className={pair}>
            <Chart title="Revenue Trend" rows={data.revenue_trend}
              fields={[...revenueFields, ['subscription_revenue', 'Subscription revenue', 'inr']]} toggle />
            <Donut title="Revenue by Product (MRR)" rows={data.products} metric="mrr" unit="inr" />
            <Chart title="Tenant Growth" rows={data.tenant_growth} fields={[['total', 'Total tenants'], ['new', 'New tenants']]} />
            <Donut title="Tenants by Plan" rows={data.tenants_by_plan} />
          </div>
          <div className={pair}>
            <ReportCard title="Partner Performance">
              <div className="space-y-3">
                {partnerBars.map(item => (
                  <div key={item.label} className="flex items-center gap-3 text-xs">
                    <span className="w-36 shrink-0 text-slate-600">{item.label}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-violet-100">
                      <div className="h-full rounded-full bg-violet-600" style={{ width: `${Math.min(100, (item.value / maxBar) * 100)}%` }} />
                    </div>
                    <span className="w-14 shrink-0 text-right font-semibold text-slate-900 tabular-nums">{display(item.value)}</span>
                  </div>
                ))}
              </div>
            </ReportCard>
            <Table title="Product performance" rows={data.products} columns={productFields} />
          </div>
        </>;
      }}
    </ReportPage>
  );
}
