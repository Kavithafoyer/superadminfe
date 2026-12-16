'use client';

import { BarChart3 } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, pair, revenueFields, productFields } from './ReportWidgets';

export function ExecutiveDashboardReportScreen() {
  return (
    <ReportPage report="executive-dashboard" title="Executive Dashboard" icon={BarChart3}
      subtitle="Tenant activity, recurring revenue and partner engagement.">
      {data => <>
        <Metrics data={data} overview secondary={{ total_partners: ['active_partners', 'Active partners'] }} fields={[
          ['total_tenants', 'Total tenants'], ['active_tenants', 'Active tenants'], ['paying_tenants', 'Paying tenants'],
          ['mrr', 'Monthly recurring revenue (MRR)', 'inr'], ['arr', 'Annual recurring revenue (ARR)', 'inr'],
          ['total_partners', 'Total partners'],
        ]} />
        <div className={pair}>
          <Chart title="Revenue Trend" rows={data.revenue_trend}
            fields={[...revenueFields, ['subscription_revenue', 'Subscription revenue', 'inr']]} toggle />
          <Donut title="Revenue by Product (MRR)" rows={data.products} metric="mrr" unit="inr" />
          <Chart title="Tenant Growth" rows={data.tenant_growth} fields={[['total', 'Total tenants'], ['new', 'New tenants']]} />
          <Donut title="Tenants by Plan" rows={data.tenants_by_plan} />
        </div>
        <Table title="Product performance" rows={data.products} columns={productFields} />
      </>}
    </ReportPage>
  );
}
