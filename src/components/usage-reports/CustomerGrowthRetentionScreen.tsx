'use client';

import { Users } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Metrics, Table, pair } from './ReportWidgets';
import type { Row } from '@/service/api/usageReportsApi';
import { ReportCard } from './ReportsShell';

function CustomerSegments({ title, rows = [], active }: { title: string; rows?: Row[]; active: number }) {
  return <ReportCard title={title}>
    {!rows.length || !active ? <p className="text-sm text-slate-500">No active customers for these filters.</p> :
      <div className="space-y-3">
        <p className="text-xs text-slate-500">Share of {active} active {active === 1 ? 'customer' : 'customers'}. An account can appear in multiple groups.</p>
        {rows.map((row, i) => {
          const count = Number(row.customers);
          const percent = count / active * 100;
          return <div key={i}>
            <div className="mb-1 flex justify-between gap-2 text-xs">
              <span>{String(row.name || 'Unassigned')}</span>
              <span className="shrink-0 font-semibold">{count} ({Number(percent.toFixed(1))}%)</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-violet-50">
              <div className="h-full rounded-full bg-violet-600" style={{ width: percent + '%' }} />
            </div>
          </div>;
        })}
      </div>}
  </ReportCard>;
}

export function CustomerGrowthRetentionScreen() {
  return (
    <ReportPage report="customer-growth-retention" title="Customer Growth & Retention" icon={Users}
      subtitle="Follow customer acquisition, retention and churn across billing accounts.">
      {data => <>
        <Metrics data={data} fields={[
          ['total_customers', 'Total customers'], ['new_customers', 'New customers'], ['active_customers', 'Active customers'],
          ['churned_customers', 'Churned customers'], ['retention_rate', 'Retention rate', 'pct'],
        ]} />
        <div className={pair}>
          <Chart title="Customer Growth" rows={data.trend} fields={[
            ['total_customers', 'Total'], ['new_customers', 'New'], ['active_customers', 'Active'],
            ['churned_customers', 'Churned'],
          ]} />
          <Chart title="Churn Trend" rows={data.trend} fields={[
            ['churn_rate', 'Churn rate', 'pct'], ['retention_rate', 'Retention rate', 'pct'],
          ]} />
        </div>
        <Table title="Customer Retention by Cohort" rows={data.cohorts?.map(c => ({
          month: c.month, size: c.size, ...c.retention,
        }))} columns={[['month', 'Cohort'], ['size', 'Customers'],
          ...(data.trend ?? []).map(t => [t.month, t.month, 'pct'] as [string, string, 'pct'])]} />
        <Metrics data={data} fields={[
          ['churn_rate', 'Churn rate', 'pct'], ['net_customer_growth', 'Net customer growth'],
          ['estimated_lifetime_revenue', 'Estimated lifetime revenue', 'inr'],
          ['arpu', 'Average revenue per customer', 'inr'], ['avg_tenure_days', 'Average tenure', 'days'],
        ]} />
        <div className={pair}>
          <CustomerSegments title="Customers by Product" rows={data.by_product} active={Number(data.kpis.active_customers)} />
          <CustomerSegments title="Customer Segments by Plan" rows={data.by_plan} active={Number(data.kpis.active_customers)} />
        </div>
      </>}
    </ReportPage>
  );
}
