'use client';

import { BarChart3 } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, pair, revenueFields } from './ReportWidgets';

export function ExecutiveDashboardReportScreen() {
  return (
    <ReportPage report="executive-dashboard" title="Executive Dashboard" icon={BarChart3}
      subtitle="Business, customer, partner and revenue performance.">
      {data => <>
        <Metrics data={data} fields={[
          ['total_tenants', 'Total tenants'], ['active_tenants', 'Active tenants'], ['new_tenants', 'New tenants in period'],
          ['free_core_tenants', 'Free core tenants'], ['paying_tenants', 'Paying tenants'], ['trial_tenants', 'Trial tenants'],
          ['unclassified_tenants', 'Unclassified tenants'],
          ['total_partners', 'Total partners'], ['active_partners', 'Active partners'], ['certified_partners', 'Certified partners'],
          ...revenueFields, ['addon_revenue', 'Add-on revenue', 'inr'], ['renewal_rate', 'Renewal rate', 'pct'],
        ]} />
        {Number(data.kpis.unclassified_tenants) > 0 && (
          <p className="text-xs text-slate-600">Unclassified tenants have no matching paid or trial subscription for their account and product, and no identified free plan.</p>
        )}
        <div className={pair}>
          <Chart title="Revenue Trend" rows={data.revenue_trend} fields={revenueFields} toggle />
          <Donut title="Revenue by Product (MRR)" rows={data.products} metric="mrr" unit="inr" />
          <Donut title="Tenants by Plan" rows={data.tenants_by_plan} />
          <Chart title="Tenant Growth" rows={data.tenant_growth} fields={[['total', 'Total tenants'], ['new', 'New tenants']]} />
        </div>
        <Table title="Partner Performance" rows={[{
          leads: data.kpis.leads_generated, qualified: data.kpis.qualified_leads,
          customers: data.kpis.billed_customers, training: data.kpis.training_in_progress,
        }]} columns={[['leads', 'Leads generated'], ['qualified', 'Qualified leads'],
          ['customers', 'Billed customers'], ['training', 'Partners in training']]} />
      </>}
    </ReportPage>
  );
}
