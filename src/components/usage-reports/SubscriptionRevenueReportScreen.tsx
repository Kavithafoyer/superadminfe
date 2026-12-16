'use client';

import { Layers } from 'lucide-react';
import { ReportPage } from './ReportPage';
import { Chart, Donut, Metrics, Table, pair, revenueFields, subscriptionFields } from './ReportWidgets';
import type { Trend } from '@/service/api/usageReportsApi';

function RevenueTrend({ rows }: { rows: Trend[] }) {
  const types = [...new Set(rows.flatMap(row => Object.keys(row.revenue_by_type ?? {})))];
  const points = rows.map(({ month, revenue_by_type }) => {
    const point: Trend = { month };
    if (revenue_by_type && typeof revenue_by_type === 'object') {
      types.forEach((type, i) => { point['type' + i] = revenue_by_type[type] ?? 0; });
    }
    return point;
  });
  return <Chart title="Revenue Trend by Type" rows={points}
    fields={types.map((type, i) => ['type' + i, type, 'inr'])} />;
}

export function SubscriptionRevenueReportScreen() {
  return (
    <ReportPage report="subscription-revenue" title="Subscription & Revenue" icon={Layers}
      subtitle="Track recurring revenue, renewals and subscription activity.">
      {data => <>
        <Metrics data={data} fields={[
          ...revenueFields, ['active_subscriptions', 'Active subscriptions'],
          ['renewal_rate', 'Renewal rate', 'pct'], ['subscription_revenue', 'Subscription revenue', 'inr'],
        ]} />
        <div className={pair}>
          <Chart title="MRR & ARR Trend" rows={data.trend} fields={revenueFields} toggle />
          <Donut title="Subscriptions by Plan" rows={data.by_plan} />
          <Donut title="Revenue by Product (MRR)" rows={data.by_product} metric="mrr" unit="inr" />
          <Chart title="Subscription Lifecycle" rows={data.trend}
            fields={[['active_subscriptions', 'Active'], ['new_subscriptions', 'New'], ['renewals', 'Renewals'], ['due_for_renewal', 'Due for renewal']]} />
          <RevenueTrend rows={data.trend ?? []} />
          <Donut title="Transactions by Type" rows={Array.isArray(data.kpis.transactions) ? data.kpis.transactions : []} />
        </div>
        <Metrics data={data} fields={[
          ['new_subscriptions', 'New subscriptions'], ['renewals', 'Renewals'],
          ['due_for_renewal', 'Due for renewal'], ['arpu', 'MRR per customer', 'inr'],
        ]} />
        <Table title="Subscriptions by Product" rows={data.by_product} columns={[['name', 'Product'], ...subscriptionFields]} />
        <Table title="Revenue by Type" rows={Object.entries(data.kpis.revenue_by_type ?? {}).map(([type, amount]) => ({ type, amount }))}
          columns={[['type', 'Type'], ['amount', 'Revenue', 'inr']]} />
        <Table title="Recent Subscriptions & Renewals" rows={data.recent_subscriptions} columns={[
          ['customer_name', 'Customer'], ['product', 'Product'], ['plan', 'Plan'], ['transaction_type', 'Type'],
          ['amount', 'Amount'], ['currency', 'Currency'], ['booked', 'Booked'], ['start', 'Coverage start'],
          ['end', 'Coverage end'], ['renewal', 'Renewal'], ['next_renewal', 'Next renewal'], ['status', 'Status'],
        ]} />
      </>}
    </ReportPage>
  );
}
